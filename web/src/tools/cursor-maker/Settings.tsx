/** 設定的五個分頁：角色、動作、符號、顏色、展示圖 */
import { Dices } from 'lucide-react';
import { type ReactNode, useCallback, useDeferredValue, useMemo } from 'react';
import type { AssetImageRef } from '@/core/assets';
import { Button, Field, FieldRow, Section, Select, ThumbChoice } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { LoopThumb } from '@/ui/ThumbChoice';
import type { Card } from './compose';
import { MASCOT_COLOR } from './mascots';
import {
  ANIMS,
  applyCharacter,
  applyScript,
  assets,
  BOARDS,
  CELLS,
  type CursorDoc,
  PACES,
  ROLLS,
  roll,
  tool,
} from './model';
import * as P from './parts';
import { SHAPES } from './pixelate';
import { CHARACTERS, PALETTES, SCRIPTS, type ScriptId, STYLES, type StyleId } from './presets';
import * as L from './strings';
import {
  drawCard,
  drawCharacter,
  drawMascotThumb,
  drawPart,
  drawScript,
  drawSymbolThumb,
  drawWhole,
  THUMB,
} from './thumbs';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], names: Record<V, string>) =>
  list.map((value) => ({ value, label: names[value] }));
const GRID = 'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2 p-0';
const Col = ({ children }: { children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-4">{children}</div>
);

/** 小人現在的樣子（縮圖用；拖顏色時晚一點才跟上） */
function useFigure(): { look: P.Look; colors: P.Colors } {
  const look = tool.use((d) => d.look);
  const colors = tool.use((d) => d.colors);
  return useDeferredValue(useMemo(() => ({ look, colors }), [look, colors]));
}

/* ---------- 角色 ---------- */
function Part({ k, open }: { k: P.PartKey; open?: boolean }) {
  const f = useFigure();
  const value = tool.use((d) => d.look[k]) as string;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string) => drawPart(ctx, f.look, f.colors, k, v),
    [f, k],
  );
  const { title, names } = L.PART[k] as { title: string; names: Record<string, string> };
  return (
    <Section
      title={title}
      persistKey={`cursor-maker:${k}`}
      defaultOpen={!!open}
      summary={names[value]}
    >
      <ThumbChoice
        aria-label={title}
        value={value}
        onValueChange={(v) => tool.edit((d) => void Object.assign(d.look, { [k]: v }))}
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={74}
        options={opts(P.LISTS[k] as readonly string[], names)}
      />
    </Section>
  );
}
function Characters() {
  return (
    <ul className={GRID} data-testid="cursor-characters">
      {CHARACTERS.map((c, i) => (
        <li key={c.name} className="min-w-0">
          <button
            type="button"
            onClick={() => tool.edit((d) => applyCharacter(d, i))}
            className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1 text-center hover:border-accent"
          >
            <span className="block aspect-square w-full">
              <LoopThumb width={THUMB} height={THUMB} draw={DRAW_CHARACTER[i]!} playing={false} />
            </span>
            <span className="w-full truncate text-xs text-fg">{c.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
const DRAW_CHARACTER = CHARACTERS.map(
  (c) => (ctx: CanvasRenderingContext2D) => drawCharacter(ctx, c),
);

function OwnImage() {
  const image = tool.use((d) => d.image);
  const shape = tool.use((d) => d.pixel.shape);
  return (
    <Section title="自己的圖" persistKey="cursor-maker:image">
      <DocImage
        cutout
        assets={assets}
        value={image}
        maxSide={1024}
        label="拖放或貼上去背的立繪、像素畫"
        onChange={(v) =>
          tool.edit((d) => {
            d.image = v;
          })
        }
      />
      <PixelFields />
      {image && (
        <Button
          onClick={() =>
            tool.edit((d) => {
              for (const r of P.SIZE_ROLES) setCardImage(d, r, d.image);
            })
          }
        >
          調整大小的游標也放這張圖
        </Button>
      )}
      {shape === 'auto' && (
        <p className="m-0 text-xs text-muted">長邊比點數小的圖會原樣放進去，不縮放。</p>
      )}
    </Section>
  );
}
function PixelFields() {
  return (
    <>
      <F.Slide
        label="變成幾點大"
        unit="點"
        min={20}
        max={60}
        get={(d) => d.pixel.size}
        set={(d, v) => {
          d.pixel.size = v;
        }}
      />
      <F.Slide
        label="顏色數"
        hint="0 是不減色。"
        min={0}
        max={48}
        get={(d) => d.pixel.colors}
        set={(d, v) => {
          d.pixel.colors = v;
        }}
      />
      <F.Seg
        label="形狀"
        hint="沒有去背的圖可以切成圓形。"
        columns={3}
        get={(d) => d.pixel.shape}
        set={(d, v) => {
          d.pixel.shape = v;
        }}
        options={opts(SHAPES, L.SHAPE)}
      />
      <F.Switch
        label="描一圈深色的邊"
        get={(d) => d.pixel.outline}
        set={(d, v) => {
          d.pixel.outline = v;
        }}
      />
    </>
  );
}
/** 換某一個游標自己的圖；沒有人用的圖從清單拿掉 */
export function setCardImage(d: CursorDoc, role: P.Role, v: AssetImageRef | null): void {
  d.cards[role].image = v?.id ?? null;
  if (v && !d.extra.some((x) => x.id === v.id)) d.extra.push({ ...v });
  const used = new Set(P.ROLES.map((r) => d.cards[r].image));
  d.extra = d.extra.filter((x) => used.has(x.id));
}

export function CharacterTab() {
  const source = tool.use((d) => d.source);
  return (
    <Col>
      <Section title="抽一個" persistKey="cursor-maker:roll">
        <div className="grid grid-cols-2 gap-2">
          {ROLLS.map((what) => (
            <div key={what} className={what === 'all' ? 'col-span-2 grid' : 'grid'}>
              <Button
                variant={what === 'all' ? 'primary' : undefined}
                icon={what === 'all' ? <Dices /> : undefined}
                data-testid={`cursor-roll-${what}`}
                onClick={() => tool.edit((d) => roll(d, Math.floor(Math.random() * 1e9), what))}
              >
                {L.ROLL[what]}
              </Button>
            </div>
          ))}
        </div>
        <F.Seg
          label="主角"
          {...F.on('source')}
          options={[
            { value: 'chibi', label: '像素小人' },
            { value: 'image', label: '自己的圖' },
          ]}
        />
        <F.Text
          label="這一組的名字"
          hint="安裝後在 Windows 的清單裡看到的名字。"
          maxLength={30}
          testId="cursor-name"
          {...F.on('name')}
        />
      </Section>
      {source === 'image' ? (
        <OwnImage />
      ) : (
        <>
          <Section title="範例角色" persistKey="cursor-maker:samples">
            <Characters />
          </Section>
          {P.PART_KEYS.map((k) => (
            <Part key={k} k={k} open={k === 'bangs' || k === 'back' || k === 'hat'} />
          ))}
        </>
      )}
    </Col>
  );
}

/* ---------- 動作 ---------- */
const PROP_OPTIONS = {
  front: opts(['none', ...P.FRONT_PROPS] as readonly P.PropId[], L.PROP),
  side: opts(['none', ...P.SIDE_PROPS] as readonly P.PropId[], L.PROP),
};
const onCard = <K extends keyof Card>(role: P.Role, k: K) => ({
  get: (d: CursorDoc) => d.cards[role][k],
  set: (d: CursorDoc, v: Card[K]) => {
    d.cards[role][k] = v;
  },
});
type ActKey = 'prop' | 'face' | 'pose' | 'fx';
function Act<V extends string>({
  role,
  k,
  title,
  options,
  open = true,
  persist = k,
}: {
  role: P.Role;
  k: ActKey;
  title: string;
  options: readonly { value: V; label: string }[];
  open?: boolean;
  persist?: string;
}) {
  const f = useFigure();
  const scene = useDeferredValue(tool.use((d) => d.symbol));
  const card = useDeferredValue(tool.use((d) => d.cards[role]));
  const value = tool.use((d) => d.cards[role][k]) as string;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: V, t: number) => {
      const c = { ...card, show: true, [k]: v } as Card;
      /* 看道具、姿勢時不要讓毛毯那類的姿勢蓋住 */
      if (k === 'prop') c.pose = 'auto';
      if (k === 'fx')
        drawWhole(
          ctx,
          {
            ...f,
            symbol: scene,
            mascot: 'none',
            mascotColor: '#ffffff',
            edge: 0,
            edgeColor: '#ffffff',
            flip: false,
            dx: 0,
            dy: 0,
          },
          role,
          c,
          t,
          'body',
        );
      else drawCard(ctx, f.look, f.colors, c, t, k === 'face' ? 'face' : 'all');
    },
    [f, card, k, role, scene],
  );
  const now = options.find((o) => o.value === value)?.label;
  return (
    <Section
      title={title}
      persistKey={`cursor-maker:act-${persist}`}
      defaultOpen={open}
      summary={now}
    >
      <ThumbChoice<V>
        aria-label={title}
        value={value as V}
        onValueChange={(v) => tool.edit((d) => void Object.assign(d.cards[role], { [k]: v }))}
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={74}
        options={options}
      />
    </Section>
  );
}
function Scripts() {
  const f = useFigure();
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: ScriptId, t: number) =>
      drawScript(ctx, f.look, f.colors, id, t),
    [f],
  );
  const current = tool.use((d) =>
    (Object.keys(SCRIPTS) as ScriptId[]).find((id) => {
      const s = applyScript(d.cards, id);
      return P.ROLES.every((r) =>
        (['prop', 'face', 'pose', 'fx', 'move'] as const).every((k) => s[r][k] === d.cards[r][k]),
      );
    }),
  );
  return (
    <Section
      title="一整組的安排"
      description="17 個游標的道具、表情與動作一次換好。"
      persistKey="cursor-maker:script"
    >
      <ThumbChoice
        aria-label="一整組的安排"
        value={(current ?? '') as ScriptId}
        onValueChange={(id) =>
          tool.edit((d) => {
            d.cards = applyScript(d.cards, id);
          })
        }
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={84}
        options={(Object.keys(SCRIPTS) as ScriptId[]).map((value) => ({
          value,
          label: SCRIPTS[value].name,
        }))}
      />
    </Section>
  );
}
export function ActTab({ role, setRole }: { role: P.Role; setRole: (r: P.Role) => void }) {
  const size = P.isSizeRole(role);
  const source = tool.use((d) => d.source);
  const card = tool.use((d) => d.cards[role]);
  const extra = tool.use((d) => d.extra);
  const own = extra.find((x) => x.id === card.image) ?? null;
  const chibi = source === 'chibi' && !own && !size;
  const anim = tool.use((d) => d.anim);
  return (
    <Col>
      <Scripts />
      <Section title="整組的動畫" persistKey="cursor-maker:anim">
        <F.Seg label="哪些會動" {...F.on('anim')} options={opts(ANIMS, L.ANIM)} />
        {anim !== 'none' && (
          <F.Seg
            label="快慢"
            get={(d) => String(d.pace)}
            set={(d, v) => {
              d.pace = Number(v);
            }}
            options={PACES.map((v) => ({ value: String(v), label: L.PACE[v] }))}
          />
        )}
      </Section>
      <Section title="正在改的游標" persistKey="cursor-maker:role">
        <Field label="哪一個" hint={`${L.ROLE_WHEN[role]}。也可以直接點預覽裡的格子。`}>
          <Select<P.Role>
            value={role}
            onValueChange={setRole}
            options={opts(P.ROLES, L.ROLE)}
            data-testid="cursor-role"
          />
        </Field>
        <F.Switch
          label={size ? '中間放小臉' : '放小人'}
          hint="關掉就只有符號。"
          {...onCard(role, 'show')}
        />
        {card.show && (
          <F.Pick
            label="怎麼動"
            testId="cursor-move"
            {...onCard(role, 'move')}
            options={opts(P.MOVES, L.MOVE)}
          />
        )}
        <Button
          onClick={() =>
            tool.edit((d) => {
              for (const r of P.ROLES)
                Object.assign(d.cards[r], { show: card.show, move: card.move });
            })
          }
        >
          這兩項套用到整組
        </Button>
      </Section>
      {card.show && (
        <>
          {chibi && (
            <>
              <Act role={role} k="face" title="表情" options={opts(P.FACES, L.FACE)} />
              <Act
                role={role}
                k="prop"
                title="抱在前面的東西"
                options={PROP_OPTIONS.front}
                persist="front"
              />
              <Act
                role={role}
                k="prop"
                title="舉在旁邊的東西"
                options={PROP_OPTIONS.side}
                persist="side"
              />
              <Act role={role} k="pose" title="姿勢" options={opts(P.POSES, L.POSE)} open={false} />
            </>
          )}
          {!size && (
            <Act role={role} k="fx" title="旁邊的小符號" options={opts(P.FXS, L.FX)} open={false} />
          )}
          <Section
            title="這個游標自己的圖"
            persistKey="cursor-maker:own"
            defaultOpen={false}
            summary={own ? own.name : '沒有'}
          >
            <DocImage
              cutout
              assets={assets}
              value={own}
              maxSide={1024}
              label="拖放或貼上這個游標的圖"
              library="item"
              onChange={(v) => tool.edit((d) => setCardImage(d, role, v))}
            />
            {own && source === 'chibi' && <PixelFields />}
          </Section>
        </>
      )}
    </Col>
  );
}

/* ---------- 符號 ---------- */
function SymbolPart({ k }: { k: P.SymbolKey }) {
  const symbol = useDeferredValue(tool.use((d) => d.symbol));
  const mascot = useDeferredValue(tool.use((d) => d.mascot));
  const mascotColor = useDeferredValue(tool.use((d) => d.mascotColor));
  const value = tool.use((d) => d.symbol[k]) as string;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: string, t: number) =>
      drawSymbolThumb(ctx, symbol, mascot, mascotColor, k, v, t),
    [symbol, mascot, mascotColor, k],
  );
  const { title, names } = L.SYMBOL[k] as { title: string; names: Record<string, string> };
  return (
    <Section title={title} persistKey={`cursor-maker:symbol-${k}`} summary={names[value]}>
      <ThumbChoice
        aria-label={title}
        value={value}
        onValueChange={(v) => tool.edit((d) => void Object.assign(d.symbol, { [k]: v }))}
        draw={draw}
        thumbWidth={THUMB}
        thumbHeight={THUMB}
        minItemWidth={74}
        options={opts(P.SYMBOL_LISTS[k] as readonly string[], names)}
      />
      {k === 'arrow' && (
        <F.Switch
          label="說明、背景工作也用箭頭"
          hint="開著時在箭頭旁邊加小圖示；關掉就換成大的問號、轉圈。"
          get={(d) => d.symbol.badge}
          set={(d, v) => {
            d.symbol.badge = v;
          }}
        />
      )}
    </Section>
  );
}
export function SymbolTab() {
  const symbol = useDeferredValue(tool.use((d) => d.symbol));
  const mascot = tool.use((d) => d.mascot);
  const style = (Object.keys(STYLES) as StyleId[]).find((id) =>
    (['fill', 'line', 'accent'] as const).every((k) => STYLES[id].colors[k] === symbol[k]),
  );
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: StyleId, t: number) =>
      drawSymbolThumb(
        ctx,
        { ...symbol, ...STYLES[id].colors },
        'none',
        '#ffffff',
        'arrow',
        symbol.arrow,
        t,
      ),
    [symbol],
  );
  const drawFace = useCallback(
    (ctx: CanvasRenderingContext2D, id: P.MascotId) =>
      drawMascotThumb(ctx, symbol, id, MASCOT_COLOR[id]),
    [symbol],
  );
  const on = (k: 'fill' | 'line' | 'accent') => ({
    get: (d: CursorDoc) => d.symbol[k],
    set: (d: CursorDoc, v: string) => {
      d.symbol[k] = v;
    },
  });
  return (
    <Col>
      <Section title="符號的顏色" persistKey="cursor-maker:style">
        <ThumbChoice<StyleId>
          aria-label="符號的配色"
          value={(style ?? '') as StyleId}
          onValueChange={(id) => tool.edit((d) => void Object.assign(d.symbol, STYLES[id].colors))}
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          minItemWidth={62}
          options={(Object.keys(STYLES) as StyleId[]).map((value) => ({
            value,
            label: STYLES[value].name,
          }))}
        />
        <FieldRow columns={2}>
          <F.Color label="裡面" {...on('fill')} />
          <F.Color label="外框" {...on('line')} />
          <F.Color label="點綴" {...on('accent')} />
        </FieldRow>
      </Section>
      {(Object.keys(P.SYMBOL_LISTS) as P.SymbolKey[]).map((k) => (
        <SymbolPart key={k} k={k} />
      ))}
      <Section
        title="調整大小時中間的小臉"
        persistKey="cursor-maker:mascot"
        summary={L.MASCOT[mascot]}
      >
        <ThumbChoice
          aria-label="小臉"
          value={mascot}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.mascot = v;
              d.mascotColor = MASCOT_COLOR[v];
            })
          }
          draw={drawFace}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          minItemWidth={62}
          options={opts(P.MASCOTS, L.MASCOT)}
        />
        {mascot !== 'none' && <F.Color label="小臉的顏色" {...F.on('mascotColor')} />}
      </Section>
    </Col>
  );
}

/* ---------- 顏色 ---------- */
export function ColorTab() {
  const f = useFigure();
  const colors = tool.use((d) => d.colors);
  const edge = tool.use((d) => d.edge);
  const current = PALETTES.findIndex((p) => P.COLOR_IDS.every((k) => p.colors[k] === colors[k]));
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) =>
      drawPart(ctx, f.look, PALETTES[Number(id)]!.colors, 'seat', f.look.seat),
    [f],
  );
  return (
    <Col>
      <Section title="整組配色" persistKey="cursor-maker:palette">
        <ThumbChoice
          aria-label="整組配色"
          value={String(current)}
          onValueChange={(id) =>
            tool.edit((d) => {
              d.colors = { ...PALETTES[Number(id)]!.colors };
            })
          }
          draw={draw}
          thumbWidth={THUMB}
          thumbHeight={THUMB}
          minItemWidth={74}
          options={PALETTES.map((p, i) => ({ value: String(i), label: p.name }))}
        />
      </Section>
      <Section title="小人的顏色" persistKey="cursor-maker:colors">
        <FieldRow columns={2}>
          {P.COLOR_IDS.map((k) => (
            <F.Color
              key={k}
              label={L.COLOR[k]}
              get={(d) => d.colors[k]}
              set={(d, v) => {
                d.colors[k] = v;
              }}
            />
          ))}
        </FieldRow>
      </Section>
      <Section title="外圍的邊與位置" persistKey="cursor-maker:edge">
        <F.Slide
          label="外圍再描一圈"
          hint="在深色的畫面上比較清楚。"
          unit="點"
          min={0}
          max={2}
          {...F.on('edge')}
        />
        {edge > 0 && <F.Color label="邊的顏色" {...F.on('edgeColor')} />}
        <F.Switch label="左右翻轉" {...F.on('flip')} />
        <FieldRow columns={2}>
          <F.Num label="左右移" unit="點" min={-12} max={12} {...F.on('dx')} />
          <F.Num label="上下移" unit="點" min={-12} max={12} {...F.on('dy')} />
        </FieldRow>
      </Section>
    </Col>
  );
}

/* ---------- 展示圖 ---------- */
const onBoard = <K extends keyof CursorDoc['board']>(k: K) => ({
  get: (d: CursorDoc) => d.board[k],
  set: (d: CursorDoc, v: CursorDoc['board'][K]) => {
    d.board[k] = v;
  },
});
export function BoardTab() {
  const pattern = tool.use((d) => d.board.pattern);
  return (
    <Col>
      <Section title="上面的字" persistKey="cursor-maker:board-text">
        <F.Text
          label="標題"
          hint="空的就用這一組的名字。"
          maxLength={24}
          testId="cursor-title"
          {...onBoard('text')}
        />
        <F.Text label="小字" maxLength={40} {...onBoard('note')} />
        <F.Text
          label="製作的人"
          hint="也會寫進安裝檔附的說明。"
          maxLength={30}
          {...F.on('author')}
        />
      </Section>
      <Section title="底" persistKey="cursor-maker:board-back">
        <F.Seg label="底紋" columns={3} {...onBoard('pattern')} options={opts(BOARDS, L.BOARD)} />
        {pattern !== 'none' && (
          <FieldRow columns={2}>
            <F.Color label="底色" {...onBoard('color')} />
            {pattern !== 'plain' && <F.Color label="花紋的顏色" {...onBoard('color2')} />}
          </FieldRow>
        )}
        <F.Seg label="每一格的框" columns={3} {...onBoard('cell')} options={opts(CELLS, L.CELL)} />
      </Section>
    </Col>
  );
}
