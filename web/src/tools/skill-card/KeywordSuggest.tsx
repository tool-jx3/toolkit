/**
 * 說明欄打 `[` 時的建議清單（規格 F45）：照 combobox 的無障礙寫法——焦點一直留在說明欄（aria-autocomplete="list"、
 * aria-controls 指到清單、aria-activedescendant 指到選中的那一項），清單是 listbox／option。
 * ↑／↓ 選、Enter 插入、Esc 關閉；繼續打字就是縮小範圍，游標離開 `[` 後面、打了 `]` 或換行就關閉。
 * 現有的「插入關鍵字」對話框（F42）照留。
 */
import {
  type CompositionEvent,
  type KeyboardEvent,
  type RefObject,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '@/ui';
import {
  completeMark,
  type MarkContext,
  type MarkQuery,
  markQueryAt,
  suggestMarks,
} from './markup';
import { RefIcon } from './parts';
import { S } from './strings';

interface State extends MarkQuery {
  idx: number;
}

/** 剛打的字最後是 `[` */
const endsWithBracket = (data: string | null | undefined) => !!data && data.endsWith('[');

/**
 * 掛在說明欄上的建議：回傳要加在 textarea 上的屬性與事件，以及清單（放在 textarea 下面）。
 * apply：選了一項之後的新文字（超過字數上限時回傳 false，不插入）。
 */
export function useKeywordSuggest({
  textarea,
  ctx,
  apply,
}: {
  textarea: RefObject<HTMLTextAreaElement | null>;
  ctx: MarkContext;
  apply: (text: string) => boolean;
}) {
  const listId = useId();
  const [state, setState] = useState<State | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const pendingCaret = useRef<number | null>(null);
  const query = state ? state.query : null;
  const result = useMemo(
    () => (query == null ? { items: [], total: 0 } : suggestMarks(query, ctx)),
    [query, ctx],
  );
  const items = result.items;

  /** 依游標重新判斷：open＝這次是打了 `[`（還沒開時只有這時候打開） */
  const refresh = (open: boolean) => {
    const t = textarea.current;
    if (!t) return;
    const q = t.selectionStart === t.selectionEnd ? markQueryAt(t.value, t.selectionStart) : null;
    const cur = stateRef.current;
    if (!q || (!cur && !open)) {
      if (cur) setState(null);
      return;
    }
    if (cur && cur.start === q.start && cur.query === q.query) return;
    setState({ ...q, idx: 0 });
  };

  const close = () => setState(null);

  const choose = (i: number) => {
    const t = textarea.current;
    const s = stateRef.current;
    const it = items[i];
    if (!t || !s || !it) return;
    const r = completeMark(t.value, s, t.selectionStart, it.name);
    setState(null);
    if (!apply(r.text)) return;
    pendingCaret.current = r.caret;
  };

  /* 插入之後把游標放回 `]` 後面（受控的 textarea 換了值之後） */
  useLayoutEffect(() => {
    const c = pendingCaret.current;
    const t = textarea.current;
    if (c == null || !t) return;
    pendingCaret.current = null;
    t.focus();
    t.setSelectionRange(c, c);
  });

  /* 選中的那一項捲進清單的可見範圍 */
  useLayoutEffect(() => {
    if (!state) return;
    document
      .getElementById(`${listId}-${state.idx}`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [state, listId]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const s = stateRef.current;
    /* 輸入法組字中（Safari 在組字確定時的 Enter 只有 keyCode 229）不給清單吃掉，同 MessageComposer */
    if (!s || e.nativeEvent.isComposing || e.keyCode === 229) return;
    const n = items.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!n) return;
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      setState({ ...s, idx: (s.idx + d + n) % n });
    } else if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      if (!n) {
        close();
        return;
      }
      e.preventDefault();
      choose(s.idx);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };

  const open = !!state;
  const activeId = state && items.length ? `${listId}-${state.idx}` : undefined;

  return {
    /** 加在 textarea 上（onChange、onBlur 另外呼叫 afterChange、close） */
    inputProps: {
      'aria-autocomplete': 'list' as const,
      'aria-haspopup': 'listbox' as const,
      'aria-controls': open ? listId : undefined,
      'aria-activedescendant': activeId,
      onKeyDown,
      onKeyUp: (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (stateRef.current && !['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(e.key))
          refresh(false);
      },
      onClick: () => {
        if (stateRef.current) refresh(false);
      },
      onCompositionEnd: (e: CompositionEvent<HTMLTextAreaElement>) => {
        if (endsWithBracket(e.data)) refresh(true);
      },
    },
    close,
    /** textarea 的 onChange 之後呼叫（值已經寫回之後） */
    afterChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const ie = e.nativeEvent as InputEvent;
      if (ie.isComposing) return;
      if (ie.inputType?.startsWith('insert') && endsWithBracket(ie.data)) refresh(true);
      else if (stateRef.current) refresh(false);
    },
    list: open ? (
      <SuggestList
        id={listId}
        items={items}
        total={result.total}
        active={state.idx}
        onPick={choose}
        onHover={(i) => setState((s) => (s ? { ...s, idx: i } : s))}
      />
    ) : null,
    /** 給一直掛著的 role="status"（清單打開與筆數改變時唸出來） */
    status: open ? (items.length ? S.suggest.count(result.total) : S.suggest.none) : '',
  };
}

function SuggestList({
  id,
  items,
  total,
  active,
  onPick,
  onHover,
}: {
  id: string;
  items: ReturnType<typeof suggestMarks>['items'];
  total: number;
  active: number;
  onPick: (i: number) => void;
  onHover: (i: number) => void;
}) {
  return (
    <div
      className="absolute top-full right-0 left-0 z-20 mt-1 flex max-h-64 min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-2"
      data-testid="keyword-suggest"
    >
      <div
        id={id}
        role="listbox"
        aria-label={S.suggest.label}
        className="min-h-0 flex-1 overflow-auto p-1"
        /* 點清單（含捲軸）時焦點留在說明欄 */
        onMouseDown={(e) => e.preventDefault()}
      >
        {items.map((it, i) => (
          <div
            key={`${it.kind}:${it.name}`}
            id={`${id}-${i}`}
            role="option"
            tabIndex={-1}
            aria-selected={i === active}
            className={cn(
              'flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm text-fg',
              i === active ? 'bg-accent-soft' : 'hover:bg-surface-2',
            )}
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(i);
            }}
            onMouseMove={() => {
              if (i !== active) onHover(i);
            }}
          >
            <span aria-hidden className="flex size-[18px] shrink-0 items-center justify-center">
              {it.kind === 'keyword' ? (
                <RefIcon value={it.keyword.icon} color={it.keyword.color} size={18} />
              ) : it.kind === 'pack' ? (
                <RefIcon value={`pack:${it.status.key}`} size={18} />
              ) : (
                <span className="flex size-[16px] items-center justify-center rounded-full border border-border-strong text-[10px] leading-none text-muted">
                  {it.n}
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1 truncate">{it.name}</span>
            <span className="shrink-0 text-xs text-muted">{S.suggest.kinds[it.kind]}</span>
          </div>
        ))}
        {items.length ? null : <div className="px-2 py-1 text-sm text-muted">{S.suggest.none}</div>}
      </div>
      {total > items.length ? (
        <p className="m-0 border-t border-border px-2 py-1 text-xs text-muted">
          {S.suggest.more(items.length, total)}
        </p>
      ) : null}
    </div>
  );
}
