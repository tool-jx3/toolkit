/** 棋局道具：擺棋、線索圖、玩家走對才開的殘局。規格：docs/refactor/specs/board-game.md */
import { Eraser, Undo2 } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { pictureSvg } from '@/core/vector';
import { Button, Field, Notice, Section, TextArea, useToast } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { boardAt, boardPicture, layout, pieceShapes } from './art';
import { type BoardConfig, mountBoard } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss } from './exportHtml';
import { type BoardDoc, LOOKS, MARKS, type Mark, tool } from './model';
import {
  afterMoves,
  fullName,
  GO_SIZES,
  gridOf,
  KINDS,
  type Kind,
  moveText,
  PIECES,
  parseFen,
  promoted,
  SIDES,
  setupOf,
  toFen,
} from './rules';
import { KIND_LABEL, LOOK_LABEL, MARK_LABEL, S } from './strings';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: BoardConfig) => mountBoard(root, config, libs);
/** 手上拿著什麼：棋子、記號、橡皮擦；'' 是空手（錄走法時點棋子） */
type Hold = string;
const ERASE = 'erase';
const isMark = (h: Hold): h is `mark:${Mark}` => h.startsWith('mark:');

/** 一枚棋子的按鈕 */
function PieceButton({
  kind,
  piece,
  pressed,
  onClick,
}: {
  kind: Kind;
  piece: string;
  pressed: boolean;
  onClick: () => void;
}) {
  const src = useMemo(
    () =>
      `data:image/svg+xml,${encodeURIComponent(pictureSvg({ width: 80, height: 84, items: [{ type: 'group', x: 40, y: 42, items: pieceShapes(kind, piece) }] }))}`,
    [kind, piece],
  );
  return (
    <button
      type="button"
      aria-label={fullName(kind, piece)}
      aria-pressed={pressed}
      title={fullName(kind, piece)}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-md border border-border bg-[#cdb996] p-0.5 aria-pressed:border-accent aria-pressed:ring-2 aria-pressed:ring-accent"
    >
      <img src={src} alt="" className="size-full" />
    </button>
  );
}
function Palette({
  hold,
  setHold,
  pieces,
}: {
  hold: Hold;
  setHold: (h: Hold) => void;
  pieces: readonly string[];
}) {
  const kind = tool.use((d) => d.kind);
  return (
    <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0" aria-label="棋子">
      {pieces.map((p) => (
        <PieceButton
          key={p}
          kind={kind}
          piece={p}
          pressed={hold === p}
          onClick={() => setHold(hold === p ? '' : p)}
        />
      ))}
    </fieldset>
  );
}
function setKind(
  d: BoardDoc,
  kind: Kind,
  go = d.go,
  what: 'start' | 'puzzle' | 'empty' = 'puzzle',
) {
  Object.assign(d, { kind, go, marks: [], ...setupOf(kind, go, what) });
}
function PlaceTab({ hold, setHold }: { hold: Hold; setHold: (h: Hold) => void }) {
  const kind = tool.use((d) => d.kind);
  const cells = tool.use((d) => d.cells);
  const go = tool.use((d) => d.go);
  const [fen, setFen] = useState('');
  const toast = useToast();
  const load = () => {
    const g = gridOf(kind, go);
    const next = parseFen(kind, fen, g);
    if (!next) {
      toast({ title: `讀不懂，這不是${KIND_LABEL[kind]}的盤面`, tone: 'warning' });
      return;
    }
    tool.edit((d) => {
      d.cells = next;
      d.moves = [];
      d.marks = [];
    });
    setFen('');
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="棋" persistKey="board-game:kind">
        <F.Seg
          label="種類"
          columns={2}
          get={(d) => d.kind}
          set={(d, v) => {
            if (v !== d.kind) setKind(d, v);
            setHold('');
          }}
          options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        />
        {kind === 'go' && (
          <F.Seg
            label="棋盤"
            get={(d) => d.go}
            set={(d, v) => {
              if (v !== d.go) setKind(d, 'go', v, 'empty');
            }}
            options={GO_SIZES.map((v) => ({ value: v, label: `${v} 路` }))}
          />
        )}
        <Field label="換成">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => tool.edit((d) => setKind(d, d.kind, d.go, 'puzzle'))}>
              附的殘局
            </Button>
            {kind !== 'go' && (
              <Button onClick={() => tool.edit((d) => setKind(d, d.kind, d.go, 'start'))}>
                開局
              </Button>
            )}
            <Button onClick={() => tool.edit((d) => setKind(d, d.kind, d.go, 'empty'))}>
              清空
            </Button>
          </div>
        </Field>
      </Section>
      <Section title="擺棋" persistKey="board-game:place">
        <p className="m-0 text-sm text-muted">選一枚，再點右邊的棋盤。</p>
        <Palette hold={hold} setHold={setHold} pieces={PIECES[kind]} />
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Eraser />}
            aria-pressed={hold === ERASE}
            variant={hold === ERASE ? 'primary' : undefined}
            onClick={() => setHold(hold === ERASE ? '' : ERASE)}
          >
            橡皮擦
          </Button>
          {MARKS.map((m) => (
            <Button
              key={m}
              aria-pressed={hold === `mark:${m}`}
              variant={hold === `mark:${m}` ? 'primary' : undefined}
              onClick={() => setHold(hold === `mark:${m}` ? '' : `mark:${m}`)}
            >
              {MARK_LABEL[m]}
            </Button>
          ))}
        </div>
        {kind !== 'go' && (
          <>
            <Field
              label={kind === 'shogi' ? 'SFEN' : 'FEN'}
              hint={<span className="break-all">現在的盤面：{toFen(cells, gridOf(kind, go))}</span>}
            >
              <TextArea
                rows={2}
                value={fen}
                maxLength={200}
                onChange={(e) => setFen(e.target.value)}
                data-testid="board-fen"
              />
            </Field>
            <Button disabled={!fen.trim()} onClick={load}>
              讀進來
            </Button>
          </>
        )}
      </Section>
    </div>
  );
}
function MovesTab({
  hold,
  setHold,
  grow,
  setGrow,
}: {
  hold: Hold;
  setHold: (h: Hold) => void;
  grow: boolean;
  setGrow: (v: boolean) => void;
}) {
  const d = tool.use((v) => v);
  const g = gridOf(d.kind, d.go);
  let now = d.cells;
  const list = d.moves.map((m) => {
    const t = moveText(d.kind, now, m, g);
    now = afterMoves(now, [m], d.kind, g);
    return t;
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="正確的走法" persistKey="board-game:moves">
        <p className="m-0 text-sm text-muted">
          {d.kind === 'go'
            ? '點右邊的棋盤落子，黑白輪流。'
            : '在右邊的棋盤先點要動的棋子，再點它要去的地方。'}
          接下來是{d.moves.length % 2 ? '對手' : '玩家'}的第 {Math.floor(d.moves.length / 2) + 1}{' '}
          步。
        </p>
        {d.kind === 'go' && (
          <Field label="第一步">
            <Palette hold={hold} setHold={setHold} pieces={PIECES.go} />
          </Field>
        )}
        {d.kind === 'shogi' && (
          <>
            <Button
              aria-pressed={grow}
              variant={grow ? 'primary' : undefined}
              onClick={() => setGrow(!grow)}
            >
              這一步升變
            </Button>
            <Field label="打入手上的棋子">
              <Palette
                hold={hold}
                setHold={setHold}
                pieces={PIECES.shogi.filter((p) => !p.startsWith('+') && p.toUpperCase() !== 'K')}
              />
            </Field>
          </>
        )}
        {list.length ? (
          <ol className="m-0 flex list-decimal flex-col gap-1 pl-6" data-testid="board-moves">
            {list.map((t, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 第幾步就是它的身分
              <li key={i}>
                {i % 2 ? '對手' : '玩家'}　{t}
              </li>
            ))}
          </ol>
        ) : (
          <Notice tone="info">還沒有走法。只要盤面的圖時不用錄。</Notice>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Undo2 />}
            disabled={!list.length}
            onClick={() => tool.edit((v) => void v.moves.pop())}
          >
            拿掉最後一步
          </Button>
          <Button disabled={!list.length} onClick={() => tool.edit((v) => void v.moves.splice(0))}>
            全部清掉
          </Button>
        </div>
      </Section>
      <Section title="玩家的網頁" persistKey="board-game:play">
        <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
        <F.Text label="下完之後" rows={3} maxLength={600} {...F.on('win')} />
        <F.Text label="走錯時" maxLength={120} {...F.on('wrong')} />
        <F.Num
          label="走錯幾次就重來"
          hint="0 是不限制。"
          unit="次"
          min={0}
          max={20}
          {...F.on('tries')}
        />
      </Section>
    </div>
  );
}
function LookTab() {
  return (
    <Section title="樣子" persistKey="board-game:look">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text label="下面的字" maxLength={80} {...F.on('note')} />
      <F.Seg
        label="棋盤"
        {...F.on('look')}
        options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
      />
      <F.Switch label="寫座標" {...F.on('coords')} />
      <F.Switch label="從後手那一邊看" {...F.on('flip')} />
    </Section>
  );
}
/** 疊在圖上的格子：擺棋或錄走法 */
function Cells({
  d,
  picked,
  onTap,
}: {
  d: BoardDoc;
  picked: number | null;
  onTap: (i: number) => void;
}) {
  const g = gridOf(d.kind, d.go);
  const { cw, ch, at } = layout(d.kind, g);
  const o = boardAt(d);
  const p = boardPicture(d);
  return (
    <fieldset aria-label="棋盤" className="absolute inset-0 m-0 border-0 p-0">
      {d.cells.map((c, i) => {
        const [x, y] = at(i, d.flip);
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: 格子的位置就是它的身分
            key={i}
            type="button"
            data-cell={i}
            tabIndex={i ? -1 : 0}
            aria-label={`第 ${Math.floor(i / g.w) + 1} 排第 ${(i % g.w) + 1} 格：${c ? fullName(d.kind, c) : '空的'}`}
            aria-pressed={picked === i}
            onClick={() => onTap(i)}
            onKeyDown={(e) => {
              const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -g.w, ArrowDown: g.w }[e.key];
              if (!by) return;
              e.preventDefault();
              const list = e.currentTarget.parentElement!.children;
              (list[i + (d.flip ? -by : by)] as HTMLElement | undefined)?.focus();
            }}
            className="absolute cursor-pointer border-0 bg-transparent p-0 hover:bg-[#ffffff40] focus-visible:outline-3 focus-visible:outline-focus aria-pressed:bg-[#38bdf880]"
            style={{
              left: `${((o.x + x - cw / 2) / p.width) * 100}%`,
              top: `${((o.y + y - ch / 2) / p.height) * 100}%`,
              width: `${(cw / p.width) * 100}%`,
              height: `${(ch / p.height) * 100}%`,
            }}
          />
        );
      })}
    </fieldset>
  );
}

export function App() {
  const d: BoardDoc = useDeferredValue(tool.use((v) => v));
  const [tab, setTab] = useState('place');
  const [hold, setHold] = useState<Hold>('');
  const [grow, setGrow] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const recording = tab === 'moves';
  const g = gridOf(d.kind, d.go);
  const tap = (i: number) => {
    if (!recording) {
      if (!hold) return;
      tool.edit((v) => {
        if (isMark(hold)) {
          const kind = hold.slice(5) as Mark;
          const old = v.marks.find((m) => m.at === i);
          v.marks = v.marks.filter((m) => m.at !== i);
          if (old?.kind !== kind) v.marks.push({ at: i, kind });
        } else if (hold === ERASE) {
          v.cells[i] = '';
          v.marks = v.marks.filter((m) => m.at !== i);
        } else v.cells[i] = v.cells[i] === hold ? '' : hold;
      });
      return;
    }
    const now = afterMoves(d.cells, d.moves, d.kind, g);
    if (d.moves.length >= 40) return;
    const add = (m: BoardDoc['moves'][number]) => {
      tool.edit((v) => {
        v.moves.push(m);
      });
      setPicked(null);
      setGrow(false);
    };
    if (d.kind === 'go') {
      if (now[i]) return;
      const last = d.moves.at(-1)?.as;
      add({ from: -1, to: i, as: last ? (last === 'B' ? 'W' : 'B') : hold === 'W' ? 'W' : 'B' });
      return;
    }
    if (d.kind === 'shogi' && hold && PIECES.shogi.includes(hold)) {
      if (now[i]) return;
      add({ from: -1, to: i, as: hold });
      setHold('');
      return;
    }
    if (picked === null) {
      if (now[i]) setPicked(i);
      return;
    }
    if (picked === i) {
      setPicked(null);
      return;
    }
    const p = now[picked]!;
    const up = grow && PIECES.shogi.includes(`+${p}`) ? `+${p}` : promoted(d.kind, p, i, g);
    add(up ? { from: picked, to: i, as: up } : { from: picked, to: i });
  };
  const config = useMemo(() => playConfig(d), [d]);
  const { look, kind, go } = d;
  const css = useMemo(() => playCss({ look, kind, go }), [look, kind, go]);
  const board = useMemo(
    () => () => boardPicture(d, recording ? 'recording' : 'plain'),
    [d, recording],
  );
  const answer = useMemo(() => () => boardPicture(d, 'answer'), [d]);
  const views = [
    {
      value: 'board',
      label: '盤面',
      picture: board,
      overlay: <Cells d={d} picked={picked} onTap={tap} />,
    },
    { value: 'answer', label: '解答', picture: answer },
  ];
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="board"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="board"
      onTab={(t) => {
        setTab(t);
        setHold('');
        setPicked(null);
      }}
      tabs={[
        { value: 'place', label: '擺棋', content: <PlaceTab hold={hold} setHold={setHold} /> },
        {
          value: 'moves',
          label: '走法',
          content: <MovesTab hold={hold} setHold={setHold} grow={grow} setGrow={setGrow} />,
        },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        disabled: !d.moves.length,
        note: '玩家用瀏覽器打開，照順序走對每一步就看得到結尾。先在「走法」錄好才能匯出。',
      }}
      views={views}
      below={[
        d.kind === 'go' ? '' : `${SIDES[d.kind][d.flip ? 1 : 0]}在下面。`,
        d.moves.length ? `錄了 ${d.moves.length} 步。` : '還沒錄走法。',
      ].join('')}
    />
  );
}
