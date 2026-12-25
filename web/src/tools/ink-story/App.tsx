/** ink 分支劇情：左邊用 ink 寫、右邊馬上玩，匯出一個網頁。規格：docs/refactor/specs/ink-story.md */

import { Story } from 'inkjs';
import {
  CircleCheck,
  Download,
  FileDown,
  FolderOpen,
  Play,
  Plus,
  Route,
  TriangleAlert,
} from 'lucide-react';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createAssetStore, useAssetBitmaps } from '@/core/assets';
import { downloadText, pickFiles, readAsDataUrl, safeFileName } from '@/core/files';
import { playerKit } from '@/core/interactive/playerKit';
import { puzzleFrame } from '@/core/interactive/puzzleFrame';
import { type WorkerHandle, wrapWorker } from '@/core/worker';
import { BOX, mapLayout, mapPicture } from '@/tools/gamebook/art';
import { LOOKS } from '@/tools/gamebook/model';
import { LOOK_LABEL } from '@/tools/gamebook/strings';
import { Button, Field, Notice, ProgressBar, Section, Select, useToast } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import {
  type HighlightLine,
  HighlightTextArea,
  type HighlightTextAreaHandle,
} from '@/ui/HighlightTextArea';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { PuzzleField, readPuzzles, usePuzzleHtml } from '@/ui/PuzzleField';
import { useMediaQuery } from '@/ui/useMediaQuery';
import { type InkLibs, mountInk, type PlayConfig } from './engine';
import type { InkWorkerApi } from './ink.worker';
import { buildHtml, htmlFileName, playConfig, playCss } from './look';
import { mapBook, nodeLabel } from './map';
import {
  useSample as applySample,
  freshId,
  type InkDoc,
  LAYOUTS,
  listOf,
  MAX_PICS,
  MAX_PUZZLES,
  MAX_SOURCE,
  MAX_SPEAKERS,
  type Pic,
  type Speaker,
  type StoryPuzzle,
  TOOL_ID,
  tool,
} from './model';
import type { Problem } from './problems';
import type { TestEnd, TestReport } from './runner';
import { SAMPLES } from './samples';
import {
  type Node,
  nodeAt,
  picsOf,
  pieces,
  puzzlesOf,
  scan,
  speakersOf,
  type Tone,
  varsOf,
} from './scan';
import { LAYOUT_LABEL, S, SNIPPETS } from './strings';

const F = createDocFields(tool);
const assets = createAssetStore(TOOL_ID);
const imageIds = (d: InkDoc) => [...d.speakers, ...d.pics].map((x) => x.image?.id);
const puzzleIds = (d: InkDoc) => d.puzzles.map((x) => x.puzzle?.id);
const fileIds = (d: InkDoc) => [...imageIds(d), ...puzzleIds(d)];
const files = docAssets(tool, assets, fileIds);
const libs = { kit: playerKit, frame: puzzleFrame, ink: () => ({ Story }) } as unknown as InkLibs;
const mount = (root: HTMLElement, config: PlayConfig) => mountInk(root, config, libs);
/** 試玩選過的路：改了內文重新編譯之後照著再走一次 */
const replay: NonNullable<PlayConfig['replay']> = {
  picks: [],
  seed: 7,
  from: '',
  used: null,
  solved: [],
};
const RESIZE = { persistKey: TOOL_ID, max: 900, maxRatio: 0.6, defaultWidth: 'minmax(360px,46%)' };
const INK_FILE = '.ink,.txt,text/plain';

let worker: WorkerHandle<InkWorkerApi> | null = null;
/** 停不下來的時候結束 Worker，下次再開一個 */
async function ask<T>(job: (api: WorkerHandle<InkWorkerApi>['api']) => Promise<T>, ms: number) {
  worker ??= wrapWorker<InkWorkerApi>(
    new Worker(new URL('./ink.worker.ts', import.meta.url), { type: 'module', name: 'ink' }),
  );
  const mine = worker;
  let timer = 0;
  const late = new Promise<never>((_, no) => {
    timer = window.setTimeout(() => {
      mine.terminate();
      if (worker === mine) worker = null;
      no(new Error('timeout'));
    }, ms);
  });
  try {
    return await Promise.race([job(mine.api), late]);
  } finally {
    clearTimeout(timer);
  }
}

const TONE: Record<Tone, string> = {
  head: 'text-accent',
  choice: 'text-success',
  gather: 'text-success',
  go: 'text-accent',
  logic: 'text-warning',
  tag: 'text-muted',
  note: 'text-muted',
  text: '',
};
function paint(source: string, bad: ReadonlyMap<number, boolean>): HighlightLine[] {
  let inside = false;
  return source.split('\n').map((line, i) => {
    const r = pieces(line, inside);
    inside = r.inside;
    const serious = bad.get(i + 1);
    return {
      className:
        serious === undefined
          ? r.list[0]?.tone === 'head'
            ? 'bg-accent-soft'
            : undefined
          : serious
            ? 'bg-danger-soft'
            : 'bg-warning-soft',
      content: r.list.map((p, k) =>
        p.tone === 'text' ? (
          p.text
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: 一行裡的順序就是身分
          <span key={k} className={TONE[p.tone]}>
            {p.text}
          </span>
        ),
      ),
    };
  });
}

type Jump = (line: number) => void;
function WriteTab({
  editor,
  nodes,
  problems,
  busy,
  onJump,
  onTry,
  onCaret,
}: {
  editor: RefObject<HighlightTextAreaHandle | null>;
  nodes: readonly Node[];
  problems: readonly Problem[];
  busy: boolean;
  onJump: Jump;
  onTry: (id: string) => void;
  onCaret: (line: number) => void;
}) {
  const source = tool.use((d) => d.source);
  const toast = useToast();
  const [line, setLine] = useState(0);
  const lines = useMemo(
    () => paint(source, new Map(problems.map((p) => [p.line, p.serious]))),
    [source, problems],
  );
  const here = nodeAt(nodes, line);
  const caret = (el: HTMLTextAreaElement) => {
    const n = el.value.slice(0, el.selectionStart).split('\n').length - 1;
    setLine(n);
    onCaret(n);
  };
  const open = async () => {
    const [file] = await pickFiles({ accept: INK_FILE });
    if (!file) return;
    const text = (await file.text()).replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    if (text.length > MAX_SOURCE) {
      toast({ title: '這個檔案太長了，分成幾份再讀。', tone: 'danger' });
      return;
    }
    replay.picks.length = 0;
    tool.edit((d) => {
      d.source = text;
      const tag = (k: string) =>
        new RegExp(`^\\s*#\\s*(?:${k})\\s*[:：]\\s*(.+)$`, 'im').exec(text)?.[1]?.trim();
      d.title = tag('title') ?? file.name.replace(/\.[^.]+$/, '');
      d.author = tag('author|作者') ?? '';
      d.show = '';
    });
    toast({
      title: `讀好「${file.name}」`,
      description: /^\s*INCLUDE /m.test(text)
        ? '裡面用 INCLUDE 讀了別的檔案，要自己把內容貼進來。'
        : undefined,
      tone: 'success',
    });
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" icon={<FolderOpen />} onClick={() => void open()}>
          讀 .ink
        </Button>
        <Button
          size="sm"
          icon={<Play />}
          onClick={() => onTry(here?.isFunction ? '' : (here?.id ?? ''))}
        >
          從「{nodeLabel(here?.isFunction ? '' : (here?.id ?? ''))}」開始玩
        </Button>
        <span className="min-w-0 flex-1" />
        <span className="text-xs text-muted">第 {line + 1} 行</span>
      </div>
      <Select
        aria-label="跳到哪一節"
        value={here ? `n${here.line}` : ''}
        placeholder="跳到哪一節"
        onValueChange={(v) => onJump(Number(v.slice(1)))}
        options={nodes.map((n) => ({
          value: `n${n.line}`,
          label: `${n.isFunction ? '函式 ' : ''}${nodeLabel(n.id)}`,
        }))}
      />
      <HighlightTextArea
        ref={editor}
        aria-label="ink 原始碼"
        data-testid="ink-source"
        value={source}
        lines={lines}
        maxLength={MAX_SOURCE}
        className="h-[58vh] min-h-[320px] rounded-md border border-border-strong"
        textClassName="font-mono text-[14px] leading-[1.75] py-3 px-3.5 max-sm:text-[16px]"
        onChange={(e) => {
          const v = e.target.value;
          tool.edit((d) => {
            d.source = v;
          });
        }}
        onSelect={(e) => caret(e.currentTarget)}
        onKeyDown={(e) => {
          if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
          /* Tab 縮排；按過 Esc 再按 Tab 就能離開 */
          if (e.currentTarget.dataset.leave) return;
          e.preventDefault();
          const t = e.currentTarget;
          editor.current?.insertText('    ', t.selectionStart, t.selectionEnd);
        }}
        onKeyUp={(e) => {
          if (e.key === 'Escape') e.currentTarget.dataset.leave = '1';
          else if (e.key !== 'Tab') delete e.currentTarget.dataset.leave;
        }}
        onFocus={tool.gesture.begin}
        onBlur={(e) => {
          delete e.currentTarget.dataset.leave;
          tool.gesture.commit();
        }}
      />
      {problems.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="ink-problems">
          {problems.slice(0, 20).map((p) => (
            <li key={`${p.line}${p.text}`} className="flex min-w-0 items-start gap-2 text-sm">
              <TriangleAlert
                aria-hidden
                className={`mt-0.5 size-4 shrink-0 ${p.serious ? 'text-danger' : 'text-warning'}`}
              />
              <span className="min-w-0 flex-1 break-words">
                {p.line ? `第 ${p.line} 行：` : ''}
                {p.text}
              </span>
              {p.line ? (
                <Button size="sm" onClick={() => onJump(p.line - 1)}>
                  去改
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 flex items-center gap-2 text-sm text-muted" data-testid="ink-fine">
          <CircleCheck aria-hidden className="size-4 text-success" />
          {busy ? '檢查中…' : '寫法都對。'}
        </p>
      )}
    </div>
  );
}
function CheatTab({ onInsert }: { onInsert: (text: string) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="換一個範例" persistKey="ink:samples">
        <div className="grid gap-2 sm:grid-cols-2">
          {SAMPLES.map((s) => (
            <Button
              key={s.id}
              onClick={() => {
                replay.picks.length = 0;
                replay.from = '';
                tool.edit((d) => applySample(d, s));
              }}
              className="h-auto flex-col items-start! gap-0! py-2 text-left"
            >
              <span>{s.label}</span>
              <span className="text-xs font-normal text-muted">{s.note}</span>
            </Button>
          ))}
        </div>
      </Section>
      {SNIPPETS.map((g) => (
        <Section key={g.title} title={g.title} persistKey={`ink:${g.title.slice(0, 3)}`}>
          <ul className="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2">
            {g.list.map((s) => (
              <li key={s.label}>
                <button
                  type="button"
                  title={s.text}
                  onClick={() => onInsert(s.text)}
                  className="flex size-full min-h-10 cursor-pointer flex-col items-start justify-center rounded-md border border-border bg-surface-2 px-2.5 py-1 text-left text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-focus"
                >
                  {s.label}
                  <span className="font-mono text-xs text-muted">{s.note}</span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </div>
  );
}
const NO_SPEAKER: Speaker = { id: '', name: '', color: '#7fc8ff', right: false, image: null };
const NO_PUZZLE: StoryPuzzle = { id: '', name: '', puzzle: null };
const NO_PIC: Pic = { id: '', name: '', image: null };
const COLORS = ['#7fc8ff', '#ffc27a', '#a5e08a', '#f2a0c4', '#c3b1ff', '#7fe0cf', '#ffe07a'];
function LookTab({ source }: { source: string }) {
  const speakers = tool.use((d) => d.speakers);
  const pics = tool.use((d) => d.pics);
  const show = tool.use((d) => d.show);
  const [who, setWho] = useState<string | null>(null);
  const [pic, setPic] = useState<string | null>(null);
  const i = pickedIndex(speakers, who);
  const j = pickedIndex(pics, pic);
  const vars = useMemo(() => varsOf(source), [source]);
  const names = useMemo(() => speakersOf(source), [source]);
  const used = useMemo(() => picsOf(source), [source]);
  const newNames = names.filter((n) => !speakers.some((s) => s.name === n)).slice(0, 8);
  const newPics = used.filter((n) => !pics.some((s) => s.name === n)).slice(0, 8);
  const addSpeaker = (name = ''): Speaker => ({
    ...NO_SPEAKER,
    id: freshId('s'),
    name,
    color: COLORS[tool.now().speakers.length % COLORS.length]!,
  });
  const onS = <K extends keyof Speaker>(k: K) => ({
    get: (d: InkDoc) => (d.speakers[i] ?? NO_SPEAKER)[k],
    set: (d: InkDoc, v: Speaker[K]) => {
      const s = d.speakers[i];
      if (s) s[k] = v;
    },
  });
  const shown = listOf(show);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="書名與畫面" persistKey="ink:look">
        <F.Text label="標題" maxLength={80} {...F.on('title')} />
        <F.Text label="作者" maxLength={60} {...F.on('author')} />
        <F.Seg
          label="顏色"
          columns={3}
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Seg
          label="怎麼排"
          {...F.on('layout')}
          options={LAYOUTS.map((v) => ({ value: v, label: LAYOUT_LABEL[v] }))}
        />
        <F.Slide label="字的大小" min={14} max={26} unit="px" {...F.on('size')} />
        <F.Switch label="字慢慢出現" {...F.on('slow')} />
        <F.Switch label="可以退回上一個選擇" {...F.on('back')} />
        <F.Switch label="先看到封面" hint="給別人玩的網頁才有。" {...F.on('cover')} />
      </Section>
      <Section title="上面顯示的變數" persistKey="ink:vars">
        {vars.length ? (
          <div className="flex flex-wrap gap-1.5">
            {vars.map((v) => (
              <Button
                key={v}
                size="sm"
                pressed={shown.includes(v)}
                onClick={() =>
                  tool.edit((d) => {
                    d.show = (
                      shown.includes(v) ? shown.filter((x) => x !== v) : [...shown, v]
                    ).join('、');
                  })
                }
              >
                {v}
              </Button>
            ))}
          </div>
        ) : (
          <p className="m-0 text-sm text-muted">
            內文裡用「VAR 體力 = 10」寫了變數，就能選要不要讓玩家看到。
          </p>
        )}
      </Section>
      <Section title="說話的人" persistKey="ink:speakers">
        <PickList
          aria-label="說話的人"
          items={speakers}
          selectedId={speakers[i]?.id ?? null}
          onSelect={setWho}
          onItems={(fn) => tool.edit((d) => fn(d.speakers))}
          create={() => addSpeaker()}
          name={(s) => s.name || '（沒有名字）'}
          max={MAX_SPEAKERS}
          addLabel="加一個人"
          removeLabel="拿掉這個人"
          empty="內文寫「名字：台詞」，在這裡加上同樣的名字，就會有顏色和頭像。"
        />
        {newNames.length ? (
          <Field label="內文裡出現過的">
            <div className="flex flex-wrap gap-1.5">
              {newNames.map((n) => (
                <Button
                  key={n}
                  size="sm"
                  icon={<Plus />}
                  disabled={speakers.length >= MAX_SPEAKERS}
                  onClick={() => {
                    const s = addSpeaker(n);
                    tool.edit((d) => {
                      d.speakers.push(s);
                    });
                    setWho(s.id);
                  }}
                >
                  {n}
                </Button>
              ))}
            </div>
          </Field>
        ) : null}
        {speakers[i] ? (
          <>
            <F.Text label="名字" maxLength={30} {...onS('name')} />
            <F.Color label="名字的顏色" {...onS('color')} />
            <F.Switch label="聊天時排在右邊" {...onS('right')} />
            <DocImage
              assets={assets}
              value={speakers[i]!.image}
              maxSide={400}
              label="頭像"
              onChange={(v) => tool.edit((d) => onS('image').set(d, v))}
            />
          </>
        ) : null}
      </Section>
      <Section title="圖" persistKey="ink:pics">
        <PickList
          aria-label="圖"
          items={pics}
          selectedId={pics[j]?.id ?? null}
          onSelect={setPic}
          onItems={(fn) => tool.edit((d) => fn(d.pics))}
          create={() => ({ ...NO_PIC, id: freshId('p'), name: `圖 ${pics.length + 1}` })}
          name={(p) => p.name || '（沒有名字）'}
          meta={(p) => (p.image ? '' : '還沒放圖')}
          max={MAX_PICS}
          addLabel="加一張圖"
          removeLabel="拿掉這張圖"
          empty="加好之後，內文寫「# 圖: 名字」就會出現在那一句上面。"
        />
        {newPics.length ? (
          <Field label="內文用到、還沒加的">
            <div className="flex flex-wrap gap-1.5">
              {newPics.map((n) => (
                <Button
                  key={n}
                  size="sm"
                  icon={<Plus />}
                  disabled={pics.length >= MAX_PICS}
                  onClick={() => {
                    const p = { ...NO_PIC, id: freshId('p'), name: n };
                    tool.edit((d) => {
                      d.pics.push(p);
                    });
                    setPic(p.id);
                  }}
                >
                  {n}
                </Button>
              ))}
            </div>
          </Field>
        ) : null}
        {pics[j] ? (
          <>
            <F.Text
              label="圖的名字"
              maxLength={30}
              get={(d) => (d.pics[j] ?? NO_PIC).name}
              set={(d, v) => {
                const p = d.pics[j];
                if (p) p.name = v;
              }}
            />
            <DocImage
              assets={assets}
              value={pics[j]!.image}
              maxSide={1400}
              label="放圖"
              onChange={(v) =>
                tool.edit((d) => {
                  const p = d.pics[j];
                  if (p) p.image = v;
                })
              }
            />
          </>
        ) : null}
      </Section>
      <PuzzleList source={source} />
    </div>
  );
}
/** 「# 謎題: 名字」放的謎題 */
function PuzzleList({ source }: { source: string }) {
  const puzzles = tool.use((d) => d.puzzles);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(puzzles, id);
  const one = puzzles[i];
  const missing = useMemo(() => puzzlesOf(source), [source]).filter(
    (n) => !puzzles.some((p) => p.name === n),
  );
  const make = (name: string): StoryPuzzle => ({ ...NO_PUZZLE, id: freshId('z'), name });
  return (
    <Section title="謎題" persistKey="ink:puzzles">
      <PickList
        aria-label="謎題"
        items={puzzles}
        selectedId={one?.id ?? null}
        onSelect={setId}
        onItems={(fn) => tool.edit((d) => fn(d.puzzles))}
        create={() => make(`謎題 ${puzzles.length + 1}`)}
        name={(p) => p.name || '（沒有名字）'}
        meta={(p) => (p.puzzle ? '' : '還沒放檔案')}
        max={MAX_PUZZLES}
        addLabel="加一題謎題"
        removeLabel="拿掉這一題"
        empty="內文寫「# 謎題: 名字」，玩家就在那裡直接解；解開才出現選項。"
      />
      {missing.length ? (
        <Field label="內文用到、還沒加的">
          <div className="flex flex-wrap gap-1.5">
            {missing.slice(0, 8).map((n) => (
              <Button
                key={n}
                size="sm"
                icon={<Plus />}
                disabled={puzzles.length >= MAX_PUZZLES}
                onClick={() => {
                  const p = make(n.slice(0, 30));
                  tool.edit((d) => {
                    d.puzzles.push(p);
                  });
                  setId(p.id);
                }}
              >
                {n}
              </Button>
            ))}
          </div>
        </Field>
      ) : null}
      {one ? (
        <>
          <F.Text
            label="謎題的名字"
            maxLength={30}
            get={(d) => (d.puzzles[i] ?? NO_PUZZLE).name}
            set={(d, v) => {
              const p = d.puzzles[i];
              if (p) p.name = v;
            }}
          />
          <PuzzleField
            assets={assets}
            value={one.puzzle}
            onChange={(v) =>
              tool.edit((d) => {
                const p = d.puzzles[i];
                if (p) p.puzzle = v;
              })
            }
          />
        </>
      ) : null}
    </Section>
  );
}
function TestTab({
  source,
  ready,
  nodes,
  onJump,
  onWalk,
}: {
  source: string;
  ready: boolean;
  nodes: readonly Node[];
  onJump: Jump;
  onWalk: (e: TestEnd) => void;
}) {
  const [state, setState] = useState<{
    source: string;
    report: TestReport | null;
    busy: boolean;
    failed: boolean;
  }>({ source: '', report: null, busy: false, failed: false });
  const go = async () => {
    setState((s) => ({ ...s, busy: true, failed: false }));
    try {
      const report = await ask((api) => api.autoplay(source, 400), 25_000);
      setState({ source, report, busy: false, failed: !report });
    } catch {
      setState({ source, report: null, busy: false, failed: true });
    }
  };
  const { report: r } = state;
  const old = r && state.source !== source;
  const walk = (e: TestEnd) => (
    <Button size="sm" icon={<Route />} disabled={!!old} onClick={() => onWalk(e)}>
      照著走
    </Button>
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="自動試玩" persistKey="ink:test">
        <p className="m-0 text-sm text-muted">
          自動玩 400 次，盡量選沒選過的，看看哪裡會斷、哪些結局到得了。
        </p>
        <Button
          variant="primary"
          icon={<Play />}
          disabled={!ready || state.busy}
          loading={state.busy}
          data-testid="ink-autoplay"
          onClick={() => void go()}
        >
          開始自動試玩
        </Button>
        {state.busy ? <ProgressBar value={null} label="自動試玩" /> : null}
        {ready ? null : <Notice tone="warning">內文還有寫錯的地方，先改好才能試玩。</Notice>}
        {state.failed ? (
          <Notice tone="warning">玩到一半停不下來，看看有沒有兩節互相前往、中間沒有選項的。</Notice>
        ) : null}
        {old ? <Notice>內文改過了，再試玩一次才會更新。</Notice> : null}
      </Section>
      {r ? (
        <div className="flex flex-col gap-4" data-testid="ink-report">
          <Section title="出問題的地方" persistKey="ink:bad">
            {r.bad.length ? (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {r.bad.map((b) => (
                  <li key={b.name} className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                    <TriangleAlert aria-hidden className="size-4 shrink-0 text-danger" />
                    <span className="min-w-0 flex-1 basis-52">
                      {b.name}
                      <span className="text-muted">（{b.count} 次）</span>
                    </span>
                    {b.line ? (
                      <Button size="sm" onClick={() => onJump(b.line - 1)}>
                        去改
                      </Button>
                    ) : null}
                    {walk(b)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 flex items-center gap-2 text-sm">
                <CircleCheck aria-hidden className="size-4 text-success" />
                {r.runs} 次都走到了結局。
              </p>
            )}
            {r.long ? (
              <Notice tone="warning">
                有 {r.long} 次選了 300 次還沒走到結局，可能有一圈出不去的地方。
              </Notice>
            ) : null}
          </Section>
          <Section title={`到得了的結局（${r.ends.length} 種）`} persistKey="ink:ends">
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {r.ends.slice(0, 40).map((e) => (
                <li key={e.name} className="flex min-w-0 items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{e.name || '（沒有字）'}</span>
                  <span className="shrink-0 text-muted">
                    {Math.max(1, Math.round((e.count / r.runs) * 100))}%，最少選 {e.steps} 次
                  </span>
                  {walk(e)}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="沒走到過的節" persistKey="ink:never">
            {r.never.length ? (
              <div className="flex flex-wrap gap-1.5">
                {r.never.map((id) => (
                  <Button
                    key={id}
                    size="sm"
                    onClick={() => onJump(nodes.find((n) => n.id === id)?.line ?? 0)}
                  >
                    {id}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="m-0 text-sm">每一節都走到過了。</p>
            )}
          </Section>
        </div>
      ) : null}
    </div>
  );
}

/** 停下來打字一下子之後編譯；有錯時右邊先留著上一次好的 */
function useCompiled(source: string) {
  const [state, setState] = useState<{
    source: string | null;
    json: string;
    problems: Problem[];
    good: boolean;
  }>({ source: null, json: '', problems: [], good: false });
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      ask((api) => api.compile(source), 15_000).then(
        (r) => {
          if (live)
            setState((s) => ({
              source,
              json: r.json ?? s.json,
              problems: r.problems,
              good: r.json !== null,
            }));
        },
        () => {
          if (live)
            setState((s) => ({
              ...s,
              source,
              good: false,
              problems: [
                { line: 0, serious: true, text: '檢查的時候停不下來，先復原剛才的修改。' },
              ],
            }));
        },
      );
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [source]);
  return { ...state, busy: state.source !== source };
}

export function App() {
  useAssetCleanup(tool, assets, fileIds);
  const d: InkDoc = tool.use((v) => v);
  const { source } = d;
  const { json, problems, good, busy } = useCompiled(source);
  /* 剛打開、第一次還沒檢查完 */
  const first = busy && !json;
  const nodes = useMemo(() => scan(source), [source]);
  const [tab, setTab] = useState('write');
  const [view, setView] = useState('play');
  const [from, setFrom] = useState('');
  const [round, setRound] = useState(0);
  const editor = useRef<HighlightTextAreaHandle>(null);
  const caret = useRef(0);
  const narrow = useMediaQuery('(max-width: 1023px)');
  const ids = useMemo(() => imageIds(d).filter((x): x is string => !!x), [d]);
  const { bitmaps } = useAssetBitmaps(assets, ids);
  const urls = useMemo(() => {
    const out = new Map<string, string>();
    for (const [id, b] of bitmaps) {
      const c = document.createElement('canvas');
      c.width = b.width;
      c.height = b.height;
      c.getContext('2d')?.drawImage(b, 0, 0);
      out.set(id, c.toDataURL('image/webp', 0.9));
    }
    return out;
  }, [bitmaps]);
  const puzzles = usePuzzleHtml(assets, puzzleIds(d));
  /** 影響畫面的設定；內文改了要等編譯好才換 */
  const key = JSON.stringify({ ...d, source: '' });
  // biome-ignore lint/correctness/useExhaustiveDependencies: round 用來再掛一次；內文看 json
  const config = useMemo(() => {
    replay.from = from;
    const c = playConfig({ ...(JSON.parse(key) as InkDoc) }, json, urls, { replay }, puzzles);
    return first ? { ...c, labels: { ...c.labels, broken: '正在準備…' } } : c;
  }, [key, json, urls, from, round, first, puzzles]);
  const { look, size } = d;
  const css = useMemo(() => playCss({ look, size }), [look, size]);
  /** 換到「內文」、捲到那一行、游標放過去 */
  const jump = useCallback((line: number) => {
    setTab('write');
    const go = () => {
      const h = editor.current;
      const t = h?.textarea;
      if (!h || !t) return;
      const at = t.value.split('\n').slice(0, line).join('\n').length + (line ? 1 : 0);
      t.focus({ preventScroll: true });
      t.setSelectionRange(at, at);
      h.scrollToLine(line, 0.15);
    };
    setTimeout(go, 60);
  }, []);
  const insert = useCallback((text: string) => {
    setTab('write');
    setTimeout(() => {
      const t = editor.current?.textarea;
      if (!t) return;
      /* 整行的寫法：插在游標那一行的下面 */
      const lines = t.value.split('\n');
      const n = Math.min(caret.current, lines.length - 1);
      const at = lines.slice(0, n + 1).join('\n').length;
      const add = lines[n]?.trim() ? `\n${text.replace(/\n$/, '')}` : text.replace(/\n$/, '');
      editor.current?.insertText(add, at, at);
      editor.current?.revealCaret();
    }, 60);
  }, []);
  const book = useMemo(() => mapBook(nodes), [nodes]);
  const views = useMemo(
    () => [
      {
        value: 'map',
        label: '每一節的地圖',
        picture: () => mapPicture(book),
        overlay: <Spots book={book} nodes={nodes} onJump={jump} />,
      },
    ],
    [book, nodes, jump],
  );
  const build = useCallback(async () => {
    const now = tool.now();
    const r = await ask((api) => api.compile(now.source), 15_000);
    if (!r.json) throw new Error('內文還有寫錯的地方，先改好再匯出。');
    const pics = new Map<string, string>();
    for (const id of new Set(imageIds(now))) {
      const blob = id ? await assets.get(id) : undefined;
      if (id && blob) pics.set(id, await readAsDataUrl(blob));
    }
    const { default: runtime } = await import('../../../node_modules/inkjs/dist/ink.js?raw');
    return buildHtml(now, r.json, pics, runtime, await readPuzzles(assets, puzzleIds(now)));
  }, []);
  const name = safeFileName(d.title.trim() || S.name);
  const play = nodes.filter((n) => !n.isFunction);
  const words = nodes.reduce((s, n) => s + n.words, 0);
  const again = (id: string) => {
    replay.picks.length = 0;
    setFrom(id);
    setRound((n) => n + 1);
    setView('play');
  };
  const serious = problems.filter((p) => p.serious).length;
  return (
    <PictureToolShell
      tool={tool}
      id="ink"
      name={S.name}
      title={d.title}
      usage={S.usage}
      files={files}
      pictureFonts={false}
      settingsResize={narrow ? undefined : RESIZE}
      tab={tab}
      onTab={setTab}
      view={view}
      onView={setView}
      bundle={null}
      tabs={[
        {
          value: 'write',
          label: serious ? `內文（${serious} 個錯）` : '內文',
          content: (
            <WriteTab
              editor={editor}
              nodes={nodes}
              problems={busy ? [] : problems}
              busy={busy}
              onJump={jump}
              onTry={again}
              onCaret={(n) => {
                caret.current = n;
              }}
            />
          ),
        },
        { value: 'cheat', label: '小抄', content: <CheatTab onInsert={insert} /> },
        { value: 'look', label: '樣子', content: <LookTab source={source} /> },
        {
          value: 'test',
          label: '試玩',
          content: (
            <TestTab
              source={source}
              ready={good && !busy}
              nodes={nodes}
              onJump={jump}
              onWalk={(e) => {
                replay.picks = [...e.picks];
                replay.seed = e.seed;
                setFrom('');
                setRound((n) => n + 1);
                setView('play');
              }}
            />
          ),
        },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        label: '玩玩看',
        fileName: htmlFileName(d),
        note: '一個檔案，傳給別人用瀏覽器就能玩；會記得玩到哪裡。',
        disabled: !good,
      }}
      views={views}
      below={
        <>
          {!good && json ? '內文有寫錯的地方，這裡先留著上一次能玩的。' : null}
          {from ? `從「${from}」開始玩。` : null}
          {play.length} 節、{words.toLocaleString('en-US')} 字
        </>
      }
      strip={
        from ? (
          <div>
            <Button size="sm" onClick={() => again('')}>
              改成從開頭玩
            </Button>
          </div>
        ) : null
      }
      output={
        <Section title="給遊戲引擎、別的編輯器" persistKey="ink:files">
          <div className="flex flex-wrap gap-2">
            <Button icon={<FileDown />} onClick={() => downloadText(source, `${name}.ink`)}>
              .ink 原始碼
            </Button>
            <Button
              icon={<Download />}
              disabled={!good}
              data-testid="ink-json"
              onClick={() => downloadText(json, `${name}.json`, 'application/json')}
            >
              .json（編譯好的）
            </Button>
          </div>
          <p className="m-0 text-sm text-muted">
            .ink 可以用 Inky 打開，.json 給 Unity、Godot、網頁的 ink 外掛讀。
          </p>
        </Section>
      }
    />
  );
}
/** 地圖上可以點的節 */
function Spots({
  book,
  nodes,
  onJump,
}: {
  book: ReturnType<typeof mapBook>;
  nodes: readonly Node[];
  onJump: Jump;
}) {
  const layout = useMemo(() => mapLayout(book), [book]);
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <fieldset aria-label="選一節來改" className="absolute inset-0 m-0 border-0 p-0">
      {book.parts.map((p) => {
        const at = layout.at.get(p.id);
        if (!at) return null;
        return (
          <button
            key={p.id}
            type="button"
            aria-label={p.name}
            onClick={() => onJump(nodes.find((n) => `n:${n.id}` === p.id)?.line ?? 0)}
            className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-md border-2 border-transparent bg-transparent p-0 hover:border-accent focus-visible:outline-2 focus-visible:outline-focus"
            style={{
              left: pct(at.x, layout.width),
              top: pct(at.y, layout.height),
              width: pct(BOX.w + 10, layout.width),
              height: pct(BOX.h + 10, layout.height),
            }}
          />
        );
      })}
    </fieldset>
  );
}
