/** 預覽：左邊把紙型縫起來穿在人台上，右邊是全部的紙型；下面是縫製順序、排布與材料、邊長檢查。 */
import { Minus, Plus, RotateCcw } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { drawPicture, type Picture } from '@/core/vector';
import { Button, IconButton, Notice, StatGrid, Tabs } from '@/ui';
import { PictureStage } from '@/ui/DocToolShell';
import { Viewport3D } from '@/ui/Viewport3D';
import { createDresser, type Dresser } from './client';
import type { Need } from './draft';
import { boardOf, boardPicture, cuttingOf, cuttingPicture, pieceAt, stepPicture } from './drawing';
import { draftKey, draftOfDoc, measuresOf, tool } from './model';
import { finishedChain, type PartId } from './pattern';
import {
  getStage,
  HOME,
  type InfoId,
  lease,
  patchView,
  setStage,
  useView,
  viewNow,
} from './session';
import { cm, cutText, sheetsOf } from './sheet';
import { bodyFor } from './sim';
import { isToy } from './sizes';
import { createStage, type SewStage } from './stage';
import { noteText, stepsOf } from './steps';
import { NEED_NAMES, S, SEAM_NAMES } from './strings';

const BOARD = 1100;

/** 窄的螢幕上預覽在設定上面：縫製順序很長，改放在設定的下面（App.tsx） */
export const WIDE = '(min-width: 1024px)';
export const Preview = ({ wide }: { wide: boolean }) => (
  <div className="flex min-w-0 flex-col gap-4">
    <Notes />
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
      <Figure />
      <Patterns />
    </div>
    {wide ? <Info /> : null}
  </div>
);

/** 套不進去這類的提醒，附一鍵改好 */
function Notes() {
  const d = tool.use((v) => v);
  const v = draftOfDoc(d);
  if (!v.notes.length) return null;
  return (
    <div className="flex flex-col gap-2" data-testid="sew-notes">
      {v.notes.map((n) => (
        <Notice key={n.id} tone="warning">
          <span className="flex flex-wrap items-center gap-2">
            {noteText(n.id, n.a, n.b)}
            {n.id === 'armTight' ? (
              '把鬆份加大，或換成泡泡袖。'
            ) : (
              <Button
                size="sm"
                onClick={() =>
                  tool.edit((x) => {
                    x.d.open = 'zip';
                  })
                }
              >
                改成前開拉鍊
              </Button>
            )}
          </span>
        </Notice>
      ))}
    </div>
  );
}

/* ---------- 立體 ---------- */

function Figure() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dresser = useRef<Dresser | null>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const [webgl, setWebgl] = useState(true);
  const [first, setFirst] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: SewStage;
    try {
      stage = createStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    setStage(stage);
    dresser.current = createDresser({
      start: () => patchView({ busy: true }),
      garment: (g, f) => {
        const doc = tool.now();
        const v = draftOfDoc(doc);
        const m = measuresOf(doc);
        const bow = v.d.kind === 'top' && v.d.collar === 'bow' ? v.d.collarSize / 100 : 0;
        stage.setBody(bodyFor(doc.who, m), bow, 84 / m.bust, v.d.kind === 'cape' ? 1.5 : 0.45);
        stage.setGarment(g, f);
        stage.paint(doc);
        setFirst(false);
        setFailed(false);
        patchView({ busy: !f.still });
      },
      frame: (f) => {
        stage.show(f);
        if (f.still) patchView({ busy: false });
      },
      fail: () => {
        setFailed(true);
        patchView({ busy: false });
      },
    });
    let size = { w: 2, h: 2 };
    let dirty = true;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(
        Math.min(2, window.devicePixelRatio || 1),
        1500 / Math.max(r.width, r.height),
      );
      size = { w: Math.max(2, Math.round(r.width * k)), h: Math.max(2, Math.round(r.height * k)) };
      dirty = true;
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    let save = 0;
    stage.view.controls.addEventListener('end', () => {
      window.clearTimeout(save);
      save = window.setTimeout(() => patchView({ look: stage.getView() }), 250);
    });
    stage.view.controls.addEventListener('change', () => {
      dirty = true;
    });
    const render = stage.view.render;
    const mark = stage.view.invalidate;
    stage.view.invalidate = () => {
      dirty = true;
      mark();
    };
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (lease.busy) {
        dirty = true;
        return;
      }
      stage.view.controls.update();
      if (!dirty) return;
      dirty = false;
      stage.view.setSize(size.w, size.h);
      render();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(save);
      watch.disconnect();
      dresser.current?.dispose();
      dresser.current = null;
      setStage(null);
      stage.dispose();
    };
  }, []);

  const key = `${draftKey(d)}|${d.fabric}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 已經包含全部會影響形狀的設定
  useEffect(() => {
    patchView({ busy: true });
    const t = window.setTimeout(() => {
      const doc = tool.now();
      dresser.current?.want({
        d: draftOfDoc(doc).d,
        who: doc.who,
        m: measuresOf(doc),
        fabric: doc.fabric,
      });
    }, 90);
    return () => window.clearTimeout(t);
  }, [key]);
  useEffect(() => getStage()?.paint(d), [d]);
  /* 正在改的部位亮一下 */
  const spot = view.tab === 'style' ? view.part : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 樣子變了也要亮一下
  useEffect(() => {
    getStage()?.light(spot);
    const t = window.setTimeout(() => getStage()?.light(null), 1400);
    return () => window.clearTimeout(t);
  }, [spot, key]);

  const change = useCallback((yaw: number, pitch: number, zoom: number) => {
    const s = getStage();
    if (!s) return;
    const v = s.getView();
    const next = {
      yaw: v.yaw + yaw,
      pitch: Math.max(-35, Math.min(75, v.pitch + pitch)),
      zoom: Math.max(0.55, Math.min(5, v.zoom * zoom)),
    };
    s.setView(next);
    patchView({ look: next });
  }, []);
  const turn = (yaw: number) => {
    const next = { ...viewNow().look, yaw, pitch: 4 };
    getStage()?.setView(next);
    patchView({ look: next });
  };
  const reset = () => {
    getStage()?.setView(HOME);
    patchView({ look: HOME });
  };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      ArrowLeft: () => change(-10, 0, 1),
      ArrowRight: () => change(10, 0, 1),
      ArrowUp: () => change(0, 6, 1),
      ArrowDown: () => change(0, -6, 1),
      '+': () => change(0, 0, 1.2),
      '=': () => change(0, 0, 1.2),
      '-': () => change(0, 0, 1 / 1.2),
      Home: reset,
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };
  const down = useRef<[number, number] | null>(null);
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const from = down.current;
    down.current = null;
    if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 5) return;
    const r = e.currentTarget.getBoundingClientRect();
    const part = getStage()?.pick(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
    );
    if (part) patchView({ tab: 'style', part: part as PartId });
  };
  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const back = Math.cos((view.look.yaw * Math.PI) / 180) < 0;
  return (
    <Viewport3D
      canvasRef={canvas}
      aspect={3 / 4}
      background="var(--surface-2)"
      busy={first ? S.building : null}
      maxViewportHeight="min(76dvh, 720px)"
      canvasLabel={S.canvas}
      canvasProps={{
        tabIndex: 0,
        'data-testid': 'sew-canvas',
        'data-ready': !view.busy,
        onKeyDown: keys,
        onPointerDown: (e) => {
          down.current = [e.clientX, e.clientY];
        },
        onPointerUp: up,
      }}
      overlay={failed ? <Notice tone="warning">{S.failed}</Notice> : null}
      toolbar={
        <>
          <Button size="sm" pressed={!back} onClick={() => turn(back ? 0 : 22)}>
            正面
          </Button>
          <Button size="sm" pressed={back} onClick={() => turn(180)}>
            背面
          </Button>
          <span className="flex-1" />
          <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => change(0, 0, 0.8)} />
          <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => change(0, 0, 1.25)} />
          <IconButton size="sm" label="回到原本的角度" icon={<RotateCcw />} onClick={reset} />
        </>
      }
      footer={
        <p className="m-0 text-xs text-muted">
          {view.busy && !first ? '正在縫…' : '拖曳轉動、滾輪或兩指縮放；點衣服的一個部位就能改它。'}
        </p>
      }
    />
  );
}

/* ---------- 紙型 ---------- */

/** 剛剛改到的紙型：停手 1.5 秒以後再改，才重新算起 */
function useChanged(shapes: Map<string, string>): ReadonlySet<string> {
  const base = useRef(shapes);
  const last = useRef(shapes);
  const at = useRef(0);
  const [changed, setChanged] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    if (last.current === shapes) return;
    const now = performance.now();
    if (now - at.current > 1500) base.current = last.current;
    at.current = now;
    last.current = shapes;
    const list = [...shapes].filter(([id, s]) => base.current.get(id) !== s).map(([id]) => id);
    /* 全部都變（換了身體或範本）就不用標 */
    setChanged(new Set(list.length === shapes.size ? [] : list));
  }, [shapes]);
  return changed;
}
function Patterns() {
  const d = tool.use((v) => v);
  const [picked, setPicked] = useState<string | null>(null);
  const key = `${draftKey(d)}|${d.allow.seam}|${d.allow.hem}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 已經包含全部會影響紙型的設定
  const { v, sheets, board, shapes } = useMemo(() => {
    const draft = draftOfDoc(d);
    const list = sheetsOf(draft, d.allow);
    return {
      v: draft,
      sheets: list,
      board: boardOf(list, draft.s, 0.78),
      shapes: new Map(
        list.map((s) => [s.id, s.outline.map((p) => p.map((n) => n.toFixed(2)).join()).join(' ')]),
      ),
    };
  }, [key]);
  const changed = useChanged(shapes);
  const one = sheets.find((s) => s.id === picked);
  const picture = useMemo(
    () => boardPicture(board, BOARD, { changed, selected: picked, background: '#ffffff', big: 30 }),
    [board, changed, picked],
  );
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <PictureStage
        picture={picture}
        label="全部的紙型"
        testId="sew-board"
        backgrounds={[]}
        sharp
        maxViewportHeight="min(76dvh, 720px)"
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions: 下面有按鈕可以選同一片，鍵盤用按鈕 */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: 同上 */}
        <div
          className="absolute inset-0 cursor-pointer"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const id = pieceAt(
              board,
              BOARD,
              ((e.clientX - r.left) / r.width) * picture.width,
              ((e.clientY - r.top) / r.height) * picture.height,
            );
            setPicked(id === picked ? null : id);
          }}
        />
      </PictureStage>
      <div className="flex flex-wrap gap-1.5" data-testid="sew-pieces">
        {sheets.map((s) => (
          <Button
            key={s.id}
            size="sm"
            pressed={s.id === picked}
            onClick={() => setPicked(s.id === picked ? null : s.id)}
          >
            {s.name}
          </Button>
        ))}
      </div>
      <p className="m-0 text-xs text-muted" data-testid="sew-piece-info">
        {one
          ? `${one.name}：${cutText(one.piece)}，連縫份寬 ${cm(span(one.outline, 0))}、長 ${cm(span(one.outline, 1))} 公分。`
          : `一共 ${v.pieces.length} 種紙型。粗黑線是剪的線、虛線是縫的線、藍線要抽皺、紅虛線是摺線。`}
      </p>
    </div>
  );
}
const span = (l: readonly (readonly [number, number])[], k: 0 | 1): number =>
  Math.max(...l.map((p) => p[k])) - Math.min(...l.map((p) => p[k]));

/* ---------- 縫製順序、材料、檢查 ---------- */

export function Info() {
  const info = useView((s) => s.data.info);
  return (
    <Tabs<InfoId>
      aria-label="做法"
      value={info}
      onValueChange={(v) => patchView({ info: v })}
      items={[
        { value: 'steps', label: '縫製順序', content: <Steps /> },
        { value: 'cutting', label: '布與材料', content: <CuttingInfo /> },
        { value: 'check', label: '邊長檢查', content: <Check /> },
      ]}
    />
  );
}
function SmallPicture({ picture, label }: { picture: Picture; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (ctx) drawPicture(ctx, picture, 2);
  }, [picture]);
  return (
    <canvas
      ref={ref}
      width={picture.width * 2}
      height={picture.height * 2}
      role="img"
      aria-label={label}
      className="block h-auto max-w-full rounded-sm bg-white"
      style={{ width: picture.width }}
    />
  );
}
function Steps() {
  const d = tool.use((v) => v);
  const key = `${draftKey(d)}|${d.allow.seam}|${d.allow.hem}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 已經包含全部會影響做法的設定
  const list = useMemo(() => {
    const v = draftOfDoc(d);
    return stepsOf(v, d.allow).map((s) => ({ ...s, picture: stepPicture(v, s) }));
  }, [key]);
  return (
    <div className="flex flex-col gap-3">
      <Notice tone="info">{S.trial}</Notice>
      <ol className="m-0 flex list-none flex-col gap-3 p-0" data-testid="sew-steps">
        {list.map((s, i) => (
          <li
            key={s.id}
            className="flex flex-col gap-3 rounded-md border border-border bg-surface p-3 sm:flex-row"
          >
            <div className="min-w-0 flex-1">
              <h3 className="m-0 mb-1 text-sm font-bold text-fg">
                {i + 1}. {s.title}
              </h3>
              {s.lines.map((l) => (
                <p key={l} className="m-0 text-sm leading-relaxed text-muted">
                  {l}
                </p>
              ))}
            </div>
            {s.picture ? <SmallPicture picture={s.picture} label={`${s.title}要縫的邊`} /> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
/** 袖口和前面都有釦子：加在一起 */
const merged = (list: readonly Need[]): Need[] => {
  const out: Need[] = [];
  for (const n of list) {
    const same = n.id === 'button' ? out.find((q) => q.id === n.id) : undefined;
    if (same) same.n = (same.n ?? 0) + (n.n ?? 0);
    else out.push({ ...n });
  }
  return out;
};
function CuttingInfo() {
  const d = tool.use((v) => v);
  const key = `${draftKey(d)}|${d.allow.seam}|${d.allow.hem}|${d.bolt}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 已經包含全部會影響排布的設定
  const { v, c, picture, over } = useMemo(() => {
    const draft = draftOfDoc(d);
    const sheets = sheetsOf(draft, d.allow);
    const cut = cuttingOf(draft, sheets, d.bolt);
    return {
      v: draft,
      c: cut,
      picture: cuttingPicture(cut, sheets),
      over: cut.over.map((id) => sheets.find((s) => s.id === id)?.name ?? ''),
    };
  }, [key]);
  const length = Math.ceil(c.length * (isToy(d.who) ? 1.05 : 1.08));
  return (
    <div className="flex flex-col gap-3" data-testid="sew-cutting">
      <StatGrid
        items={[
          { label: '布', value: `寬 ${c.width}、長 ${length} 公分` },
          ...merged(v.needs).map((n) => ({
            label: NEED_NAMES[n.id],
            value:
              [
                n.n && n.id !== 'elastic'
                  ? `${n.n} ${n.id === 'button' ? '顆' : n.id === 'hook' ? '組' : '條'}`
                  : '',
                n.len ? `${cm(n.len)} 公分` : '',
              ]
                .filter(Boolean)
                .join('、') || '少許',
          })),
        ]}
      />
      {over.length ? (
        <Notice tone="warning">{over.join('、')}比布還寬，要換寬一點的布，或在中間接一道。</Notice>
      ) : null}
      <div className="overflow-x-auto">
        <SmallPicture picture={picture} label={`紙型排在寬 ${c.width} 公分的布上`} />
      </div>
      <p className="m-0 text-xs text-muted">
        長度多留了一點。格子布、有方向的花色要對花，再多買三成。
        {d.two ? '領子、袖口和腰頭用另一塊布的話，主要的布可以少一點。' : ''}
      </p>
    </div>
  );
}
function Check() {
  const d = tool.use((v) => v);
  const v = draftOfDoc(d);
  const find = (id: string) => v.cores.find((c) => c.id === id)!;
  const rows = v.seams.flatMap((s) => {
    const label = SEAM_NAMES[s.id];
    return label
      ? [{ id: s.id, label, a: finishedChain(find, s.a), b: finishedChain(find, s.b) }]
      : [];
  });
  return (
    <div className="flex flex-col gap-2" data-testid="sew-check">
      <p className="m-0 text-sm text-muted">
        縫在一起的兩條邊，縫好（抽皺、收褶之後）的長度要一樣。
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="py-1.5 pr-3 font-normal">縫線</th>
              <th className="py-1.5 pr-3 text-right font-normal">一邊</th>
              <th className="py-1.5 pr-3 text-right font-normal">另一邊</th>
              <th className="py-1.5 text-right font-normal">差</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-border">
                <td className="py-1.5 pr-3">{r.label}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{r.a.toFixed(2)}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{r.b.toFixed(2)}</td>
                <td className="py-1.5 text-right tabular-nums">{Math.abs(r.a - r.b).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-xs text-muted">
        單位是公分，左右對稱的只列一邊；袖山比袖襱長的縮份已經扣掉。
      </p>
    </div>
  );
}
