/**
 * 開著的編輯器：一個編輯器換著開每一頁，每頁的游標與復原紀錄各留一份。
 * 工具列、搜尋、匯入都透過這裡改內文。
 */
import type { Editor } from '@tiptap/core';
import { Extension } from '@tiptap/core';
import { EditorState, NodeSelection, Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Doc } from './model';
import { EMPTY_DOC } from './model';
import { rangesIn, toNode } from './search';
import { setDoc, useDesk } from './store';

let editor: Editor | null = null;
let shown = '';
const states = new Map<string, { state: EditorState; stamp: number }>();

export const editorNow = (): Editor | null => (editor && !editor.isDestroyed ? editor : null);
export function bindEditor(e: Editor | null): void {
  editor = e;
  shown = '';
  states.clear();
}

const keyOf = (scenario: string | null, page: string) => `${scenario}/${page}`;

/** 內文 JSON 壞掉（別的版本存的節點）時當成空白，不讓整個工具打不開 */
function safeNode(e: Editor, doc: Doc | undefined) {
  try {
    const n = e.schema.nodeFromJSON(toNode(doc ?? EMPTY_DOC).toJSON());
    n.check();
    return n;
  } catch {
    return e.schema.nodeFromJSON(EMPTY_DOC);
  }
}

/** 換成目前的頁；同一頁而且內容沒有從外面改過時不動 */
export function syncPage(): void {
  const e = editorNow();
  const { id, page, docs, stamp } = useDesk.getState();
  if (!e || !id) return;
  const key = keyOf(id, page);
  const now = stamp[page] ?? 0;
  const kept = states.get(key);
  if (shown === key && kept?.stamp === now) return;
  if (shown && shown !== key) {
    const before = states.get(shown);
    if (before) states.set(shown, { ...before, state: e.state });
  }
  const state =
    kept?.stamp === now && shown !== key
      ? kept.state
      : EditorState.create({ doc: safeNode(e, docs[page]), plugins: e.state.plugins });
  shown = key;
  states.set(key, { state, stamp: now });
  e.view.updateState(state);
  /* 讓工具列跟著換 */
  e.view.dispatch(e.state.tr.setMeta('addToHistory', false));
}

/** 編輯器改了內文 */
export function onEdited(e: Editor): void {
  const { id, page } = useDesk.getState();
  if (shown !== keyOf(id, page)) return;
  setDoc(page, e.getJSON() as Doc);
}

/** 捲到內文裡的一個位置（搜尋結果、卡片） */
export function reveal(pos: number, length = 0): void {
  const e = editorNow();
  if (!e) return;
  const { doc } = e.state;
  if (pos > doc.content.size) return;
  const node = doc.nodeAt(pos);
  const sel =
    node && !node.isText && NodeSelection.isSelectable(node)
      ? NodeSelection.create(doc, pos)
      : TextSelection.create(doc, pos, Math.min(pos + length, doc.content.size));
  e.view.dispatch(e.state.tr.setSelection(sel));
  const dom = e.view.domAtPos(pos).node;
  const el = node && !node.isText ? (e.view.nodeDOM(pos) as Element | null) : dom.parentElement;
  (el instanceof Element ? el : dom.parentElement)?.scrollIntoView({ block: 'center' });
}

const findKey = new PluginKey('find');

/** 搜尋的字在內文裡標出來 */
export const Finder = Extension.create({
  name: 'finder',
  addProseMirrorPlugins: () => [
    new Plugin({
      key: findKey,
      props: {
        decorations(state) {
          const { find } = useDesk.getState();
          if (!find) return null;
          return DecorationSet.create(
            state.doc,
            rangesIn(state.doc, find).map((r) =>
              Decoration.inline(r.from, r.to, { class: 'sd-find' }),
            ),
          );
        },
      },
    }),
  ],
});

export function setFind(find: string): void {
  if (useDesk.getState().find === find) return;
  useDesk.setState({ find });
  const e = editorNow();
  e?.view.dispatch(e.state.tr.setMeta('addToHistory', false));
}
