/** 像素角色動畫：選零件配一個 Q 版像素小人，會走會跳，存成動圖、連續圖或 OBS 用的網頁。規格：docs/refactor/specs/pixel-walk.md */
import { Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { type AssetImageRef, useAssetBitmaps } from '@/core/assets';
import { downloadBlob, safeFileName } from '@/core/files';
import {
  Button,
  Field,
  Section,
  Select,
  TemplateGallery,
  type TemplateItem,
  Toggle,
  useToast,
} from '@/ui';
import { Chips } from '@/ui/Chips';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell, type PictureView } from '@/ui/PictureToolShell';
import { LoopThumb, ThumbChoice } from '@/ui/ThumbChoice';
import {
  type Bitmaps,
  boxOf,
  canvasOf,
  fpsOf,
  sheetCanvas,
  sheetPicture,
  sheetPlan,
  spriteOf,
  walkClip,
} from './clip';
import { htmlName, sheetZip, strollConfig, strollHtml } from './exporting';
import * as M from './model';
import { type Char, type OwnSheet, tool, type WalkDoc } from './model';
import * as P from './parts';
import { mountStroll, type StrollConfig, strollCss } from './player';
import { type CharSample, randomLook, SAMPLES } from './presets';
import { patchView, useView } from './session';
import * as L from './strings';

const { S } = L;
const F = createDocFields(tool);
const files = docAssets(tool, M.assets, M.imageIds);
const newId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

/** 選到的那個人，和改他的方法 */
function usePicked() {
  const chars = tool.use((d) => d.chars);
  const picked = useView((s) => s.data.picked);
  const i = pickedIndex(chars, picked);
  const char = chars[i]!;
  const change = useCallback(
    (fn: (c: Char) => void) =>
      tool.edit((d) => {
        const c = d.chars[i];
        if (c) fn(c);
      }),
    [i],
  );
  /** 選到的人的一個欄位 */
  const at = <V,>(get: (c: Char) => V, set: (c: Char, v: V) => void) => ({
    get: (d: WalkDoc) => get(d.chars[i] ?? d.chars[0]!),
    set: (d: WalkDoc, v: V) => {
      const c = d.chars[i];
      if (c) set(c, v);
    },
  });
  return { chars, char, i, change, at };
}

/* ---------- 縮圖 ---------- */

/** 從整格裡切哪一塊：x、y、寬（點） */
type Crop = readonly [x: number, y: number, size: number];
const CROP = {
  body: [16, 6, 80],
  head: [32, 18, 48],
  face: [38, 28, 36],
  feet: [38, 54, 36],
} satisfies Record<string, Crop>;
/** 縮圖的邊長：一點剛好整數個像素 */
const thumbOf = ([, , size]: Crop) => size * Math.floor(160 / size);
const PLAIN = { rim: '#0b0710', edge: 0, edgeColor: '#ffffff' };
function drawLook(
  ctx: CanvasRenderingContext2D,
  look: P.Look,
  action: P.ActionId,
  t: number,
  [x, y, size]: Crop,
) {
  const s = canvasOf(spriteOf(look, action, Math.floor(t * 6) % 6, 6, PLAIN));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s, x, y, size, size, 0, 0, ctx.canvas.width, ctx.canvas.height);
}
const SAMPLE_ITEMS: TemplateItem<CharSample>[] = SAMPLES.map((s) => ({
  id: s.id,
  name: s.name,
  tags: [L.GROUP_LABEL[s.group]],
  thumbnail: ({ playing }: { playing: boolean }) => (
    <LoopThumb
      width={256}
      height={144}
      draw={(ctx, t) => {
        ctx.imageSmoothingEnabled = false;
        const sprite = canvasOf(spriteOf(s.look, s.action, Math.floor(t * 6) % 6, 6, PLAIN));
        ctx.drawImage(sprite, 0, 16, 112, 72, 16, 0, 224, 144);
      }}
      playing={playing}
      stillTime={0.4}
      period={1}
    />
  ),
  data: s,
}));
const SAMPLE_LOOKS = new Set(SAMPLES.map((c) => JSON.stringify(c.look)));
/** 自己改過的角色（現成的不算，連著看幾個不用一直確認） */
const isOwn = (c: Char) => !!c.own || !SAMPLE_LOOKS.has(JSON.stringify(c.look));

/* ---------- 角色 ---------- */

function CharsTab() {
  const { chars, char, change, at } = usePicked();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`角色（${chars.length}）`} fixed>
        <PickList<Char>
          aria-label="角色"
          items={chars}
          selectedId={char.id}
          onSelect={(id) => patchView({ picked: id })}
          onItems={(fn) => tool.edit((d) => fn(d.chars))}
          create={() => {
            const s = SAMPLES[Math.floor(Math.random() * SAMPLES.length)]!;
            return {
              id: newId(),
              name: s.name,
              look: structuredClone(s.look),
              action: char.action,
              own: null,
            };
          }}
          name={(c) => c.name || '（沒有名字）'}
          meta={(c) => (c.own ? '自己的圖' : L.ACTION_LABEL[c.action])}
          max={M.MAX_CHARS}
          min={1}
          addLabel="加一個人"
          removeLabel="拿掉選取的"
        />
        <F.Text
          label="名字"
          hint="檔名會用到；「走來走去」可以寫在腳下。"
          maxLength={20}
          {...at(
            (c) => c.name,
            (c, v: string) => {
              c.name = v;
            },
          )}
        />
      </Section>
      <Section
        title="現成的角色"
        description="換掉上面選取的那個人，之後每個零件都能再改。"
        persistKey="pixel-walk:samples"
      >
        <Button
          icon={<Dices />}
          onClick={() =>
            change((c) => {
              c.look = randomLook();
              c.own = null;
            })
          }
        >
          隨機一個
        </Button>
        <TemplateGallery
          aria-label="現成的角色"
          size="sm"
          templates={SAMPLE_ITEMS}
          confirm={isOwn(char) ? '會換掉選取的角色現在的樣子（可以復原）。' : false}
          onApply={(t) =>
            change((c) => {
              c.look = structuredClone(t.data.look);
              c.name = t.data.name;
              c.action = t.data.action;
              c.own = null;
            })
          }
        />
      </Section>
      <OwnSection />
    </div>
  );
}
/** 猜一張連續圖切成幾格：常見的格子大小剛好除得盡就用它 */
function guess(ref: AssetImageRef): Pick<OwnSheet, 'cols' | 'rows'> {
  for (const s of [64, 128, 48, 32, 96, 256, 16]) {
    const cols = ref.width / s;
    const rows = ref.height / s;
    if (Number.isInteger(cols) && Number.isInteger(rows) && cols > 1 && cols <= 16 && rows <= 16)
      return { cols, rows };
  }
  return { cols: Math.max(1, Math.min(16, Math.round(ref.width / ref.height))), rows: 1 };
}
function OwnSection() {
  const { char, change, at } = usePicked();
  const { own } = char;
  const ownAt = <K extends keyof OwnSheet>(k: K, other: OwnSheet[K]) =>
    at(
      (c) => c.own?.[k] ?? other,
      (c, v: OwnSheet[K]) => {
        if (c.own) c.own[k] = v;
      },
    );
  const pic = (key: 'walk' | 'idle', label: string) => (
    <Field label={label}>
      <DocImage
        assets={M.assets}
        value={own?.[key] ?? null}
        maxSide={4096}
        label={`拖放或貼上${label}`}
        onChange={(v) =>
          change((c) => {
            if (!c.own) return;
            const first = !c.own.walk && !c.own.idle;
            c.own[key] = v;
            if (v && first) Object.assign(c.own, guess(v), { row: 1 });
          })
        }
      />
    </Field>
  );
  return (
    <Section title="自己的連續圖" persistKey="pixel-walk:own">
      <Field
        label="用自己的連續圖"
        hint="選取的這個人改用你放的圖，不用上面的零件。"
        layout="inline"
      >
        <Toggle
          checked={!!own}
          onCheckedChange={(on) =>
            change((c) => {
              c.own = on ? M.ownSheet() : null;
            })
          }
        />
      </Field>
      {own && (
        <>
          {pic('walk', '走路的圖')}
          {pic('idle', '站著的圖（可以不放）')}
          <F.Slide label="一列幾格" min={1} max={16} unit="格" {...ownAt('cols', 4)} />
          <F.Slide
            label="總共幾列"
            min={1}
            max={16}
            unit="列"
            {...at(
              (c) => c.own?.rows ?? 1,
              (c, v: number) => {
                if (!c.own) return;
                c.own.rows = v;
                c.own.row = Math.min(c.own.row, v);
              },
            )}
          />
          {own.rows > 1 && (
            <F.Slide
              label="用第幾列"
              hint="選側面走路的那一列；另一邊會左右翻過來。"
              min={1}
              max={own.rows}
              {...ownAt('row', 1)}
            />
          )}
          <F.Seg
            label="圖裡的人朝哪裡"
            {...ownAt('faces', 'right')}
            options={[
              { value: 'right', label: '右邊' },
              { value: 'left', label: '左邊' },
            ]}
          />
        </>
      )}
    </Section>
  );
}

/* ---------- 外觀 ---------- */

interface Part {
  label: string;
  list: readonly string[];
  names: Record<string, string>;
  crop: Crop;
}
const PARTS = {
  bangs: { label: '瀏海', list: P.BANGS, names: L.BANGS_LABEL, crop: CROP.head },
  hair: { label: '後面的頭髮', list: P.BACK_HAIRS, names: L.HAIR_LABEL, crop: CROP.body },
  eyes: { label: '眼睛', list: P.EYES, names: L.EYES_LABEL, crop: CROP.face },
  mouth: { label: '嘴巴', list: P.MOUTHS, names: L.MOUTH_LABEL, crop: CROP.face },
  extra: { label: '臉上', list: P.FACE_EXTRAS, names: L.EXTRA_LABEL, crop: CROP.face },
  ears: { label: '耳朵、角', list: P.EARS, names: L.EARS_LABEL, crop: CROP.head },
  hat: { label: '帽子、頭飾', list: P.HATS, names: L.HAT_LABEL, crop: CROP.head },
  top: { label: '衣服', list: P.TOPS, names: L.TOP_LABEL, crop: CROP.body },
  bottom: { label: '褲子、裙子', list: P.BOTTOMS, names: L.BOTTOM_LABEL, crop: CROP.feet },
  legs: { label: '襪子、鞋子', list: P.LEGS, names: L.LEGS_LABEL, crop: CROP.feet },
  item: { label: '右手', list: P.ITEMS, names: L.ITEM_LABEL, crop: CROP.body },
  off: { label: '左手', list: P.OFFHANDS, names: L.OFF_LABEL, crop: CROP.body },
  back: { label: '背上', list: P.BACKS, names: L.BACK_LABEL, crop: CROP.body },
  tail: { label: '尾巴', list: P.TAILS, names: L.TAIL_LABEL, crop: CROP.body },
} satisfies Partial<Record<keyof P.Look, Part>>;
type PartKey = keyof typeof PARTS;
const PART_KEYS = Object.keys(PARTS) as PartKey[];

/** 現在用不到的顏色不列出來 */
const usesColor = (l: P.Look, k: P.ColorKey): boolean =>
  k === 'tip'
    ? l.tips !== 'none'
    : k === 'hat'
      ? l.hat !== 'none'
      : k === 'back'
        ? l.back !== 'none'
        : k === 'item'
          ? l.item !== 'none' || l.off !== 'none'
          : true;

function LookTab() {
  const { char, change, at } = usePicked();
  const [key, setKey] = useState<PartKey>('bangs');
  const { look } = char;
  const p: Part = PARTS[key];
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, value: string, t: number) =>
      drawLook(ctx, { ...look, [key]: value } as P.Look, 'walk', t, p.crop),
    [look, key, p],
  );
  const options = useMemo(() => p.list.map((value) => ({ value, label: p.names[value]! })), [p]);
  if (char.own)
    return (
      <p className="m-0 text-sm text-muted">
        {char.name || '這個角色'}用的是自己的連續圖。要換零件，先到「角色」關掉「用自己的連續圖」。
      </p>
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`${char.name || '這個角色'}的零件`} fixed>
        <Field label="換哪裡">
          <Select<PartKey>
            value={key}
            onValueChange={setKey}
            options={PART_KEYS.map((k) => ({
              value: k,
              label: `${PARTS[k].label}：${(PARTS[k].names as Record<string, string>)[look[k]]}`,
            }))}
          />
        </Field>
        <ThumbChoice
          key={key}
          aria-label={p.label}
          options={options}
          value={look[key] as string}
          draw={draw}
          stillTime={0.4}
          thumbWidth={thumbOf(p.crop)}
          thumbHeight={thumbOf(p.crop)}
          minItemWidth={76}
          onValueChange={(v) =>
            change((c) => {
              Object.assign(c.look, { [key]: v });
            })
          }
        />
        <F.Seg
          label="身高"
          {...at(
            (c) => c.look.height,
            (c, v: P.HeightId) => {
              c.look.height = v;
            },
          )}
          options={opts(P.HEIGHTS, L.HEIGHT_LABEL)}
        />
        <F.Seg
          label="頭髮染第二個顏色"
          {...at(
            (c) => c.look.tips,
            (c, v: P.HairTipId) => {
              c.look.tips = v;
            },
          )}
          options={opts(P.HAIR_TIPS, L.TIPS_LABEL)}
        />
        <F.Switch
          label="呆毛"
          {...at(
            (c) => c.look.ahoge,
            (c, v: boolean) => {
              c.look.ahoge = v;
            },
          )}
        />
      </Section>
      <Section title="顏色" persistKey="pixel-walk:colors">
        {P.COLOR_KEYS.filter((k) => usesColor(look, k)).map((k) => (
          <F.Color
            key={k}
            label={L.COLOR_LABEL[k]}
            {...at(
              (c) => c.look.colors[k],
              (c, v: string) => {
                c.look.colors[k] = v;
              },
            )}
          />
        ))}
      </Section>
    </div>
  );
}

/* ---------- 動作 ---------- */

const ACTION_OPTIONS = opts(P.ACTIONS, L.ACTION_LABEL);
const OWN_OPTIONS = ACTION_OPTIONS.filter((o) => o.value === 'walk' || o.value === 'idle');
const FACINGS = [
  { value: 'left', label: '左邊' },
  { value: 'right', label: '右邊' },
] as const;

function MovesTab() {
  const { chars, char, change } = usePicked();
  const { look } = char;
  const own = !!char.own;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, a: P.ActionId, t: number) =>
      drawLook(ctx, look, a, t, CROP.body),
    [look],
  );
  const setAction = (a: P.ActionId) =>
    change((c) => {
      c.action = a;
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`${char.name || '這個角色'}做什麼`} fixed>
        {own ? (
          <F.Seg
            label="動作"
            get={(d) =>
              (d.chars.find((c) => c.id === char.id) ?? char).action === 'idle' ? 'idle' : 'walk'
            }
            set={(d, v: P.ActionId) => {
              const c = d.chars.find((x) => x.id === char.id);
              if (c) c.action = v;
            }}
            options={OWN_OPTIONS}
          />
        ) : (
          <ThumbChoice<P.ActionId>
            aria-label="動作"
            options={ACTION_OPTIONS}
            value={char.action}
            draw={draw}
            stillTime={0.4}
            thumbWidth={thumbOf(CROP.body)}
            thumbHeight={thumbOf(CROP.body)}
            minItemWidth={76}
            onValueChange={setAction}
          />
        )}
        {chars.length > 1 && (
          <>
            <Button
              onClick={() =>
                tool.edit((d) => {
                  for (const c of d.chars) c.action = char.action;
                })
              }
            >
              大家都{L.ACTION_LABEL[char.action]}
            </Button>
            <F.Switch
              label="大家排成一排"
              hint="動畫裡放全部的人；關掉只放選到的這一個。"
              {...F.on('together')}
            />
          </>
        )}
      </Section>
      <Section title="怎麼動" fixed>
        <F.Seg label="朝哪裡" {...F.on('facing')} options={FACINGS} />
        <F.Slide label="速度" min={25} max={250} step={5} unit="%" {...F.on('speed')} />
        <F.Seg
          label="一輪幾格"
          hint="少一點比較像老遊戲。自己的連續圖照圖裡的格數。"
          get={(d) => String(d.frames)}
          set={(d, v) => {
            d.frames = M.FRAMES.find((n) => String(n) === v) ?? 6;
          }}
          options={M.FRAMES.map((n) => ({ value: String(n), label: `${n} 格` }))}
        />
        <F.Switch label="特效" hint="刀光、魔法的光、揚起的灰塵、受傷的閃光。" {...F.on('fx')} />
      </Section>
    </div>
  );
}

/* ---------- 畫面 ---------- */

function ViewTab() {
  const { edge, backdrop, sheet, sheetActions } = tool.use((d) => d);
  const manyRows = sheet === 'all' || sheet === 'allBoth';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="線條" fixed>
        <F.Seg label="外框" {...F.on('rim')} options={opts(M.RIMS, L.RIM_LABEL)} />
        <F.Slide
          label="外圍再描一圈"
          hint="深色背景上加一圈白的會比較清楚。"
          min={0}
          max={2}
          unit="點"
          {...F.on('edge')}
        />
        {edge > 0 && <F.Color label="那一圈的顏色" {...F.on('edgeColor')} />}
      </Section>
      <Section title="大小與背景" fixed>
        <F.Slide
          label="動畫一點幾個像素"
          hint="角色大約 50 點高；CCFOLIA 的棋子用 4～6 就很清楚。"
          min={1}
          max={12}
          unit="px"
          {...F.on('zoom')}
        />
        <F.Seg
          label="一格多大"
          hint="「剛好放得下」從 64 開始，武器或翅膀超出去就自動加大。固定大小時，超出去的會被切掉。"
          {...F.on('cell')}
          options={opts(M.CELLS, L.CELL_LABEL)}
        />
        <F.Switch label="有底色" hint="關掉就是透明的。" {...F.on('backdrop')} />
        {backdrop && <F.Color label="底色" {...F.on('back')} />}
      </Section>
      <Section title="連續圖" persistKey="pixel-walk:sheet">
        <F.Pick label="排法" {...F.on('sheet')} options={opts(M.SHEETS, L.SHEET_LABEL)} />
        {manyRows && (
          <Field label="放哪些動作">
            <Chips
              aria-label="放哪些動作"
              items={ACTION_OPTIONS}
              values={sheetActions}
              onPick={(v) =>
                tool.edit((d) => {
                  const next = P.ACTIONS.filter((a) => d.sheetActions.includes(a) !== (a === v));
                  if (next.length) d.sheetActions = next;
                })
              }
            />
          </Field>
        )}
        <F.Slide
          label="連續圖一點幾個像素"
          hint="放進遊戲引擎用 1，在引擎裡再放大。"
          min={1}
          max={8}
          unit="px"
          {...F.on('sheetZoom')}
        />
      </Section>
    </div>
  );
}

/* ---------- 走來走去 ---------- */

type Stroll = WalkDoc['stroll'];
const on = <K extends keyof Stroll>(k: K) => ({
  get: (d: WalkDoc) => d.stroll[k],
  set: (d: WalkDoc, v: Stroll[K]) => {
    d.stroll[k] = v;
  },
});
const ACT_OPTIONS = opts(M.ACTS, L.ACTION_LABEL);

function StrollTab() {
  const s = tool.use((d) => d.stroll);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="怎麼走" fixed>
        <F.Pick label="走法" {...on('mode')} options={opts(M.STROLLS, L.STROLL_LABEL)} />
        {s.mode !== 'cross' && (
          <Field label="停下來的時候做什麼">
            <Chips
              aria-label="停下來的時候做什麼"
              items={ACT_OPTIONS}
              values={s.acts}
              onPick={(v) =>
                tool.edit((d) => {
                  d.stroll.acts = M.ACTS.filter((a) => d.stroll.acts.includes(a) !== (a === v));
                })
              }
            />
          </Field>
        )}
        <F.Slide label="走多快" min={25} max={300} step={5} unit="%" {...on('speed')} />
        <F.Slide label="一點幾個像素" min={1} max={8} unit="px" {...on('zoom')} />
      </Section>
      <Section title="畫面" fixed>
        <F.Slide label="腳下離底邊" min={0} max={80} unit="%" {...on('ground')} />
        <F.Switch label="腳下的影子" {...on('shadow')} />
        <F.Switch label="寫名字" {...on('names')} />
        <F.Switch label="有底色" hint="OBS 用的不要開，才是透明的。" {...on('backdrop')} />
        {s.backdrop && <F.Color label="底色" {...on('back')} />}
        <F.Text
          label="標題"
          hint="檔名會用到，不會出現在畫面上。"
          maxLength={40}
          {...F.on('title')}
        />
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */

function SheetOutput({ picked, images }: { picked: number; images: Bitmaps }) {
  const toast = useToast();
  const count = tool.use((d) => d.chars.length);
  const [each, setEach] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async (all: boolean) => {
    setBusy(true);
    try {
      const d = tool.now();
      const chars = all ? d.chars : [d.chars[picked] ?? d.chars[0]!];
      const blob = await sheetZip(d, chars, images, each);
      const name = `${safeFileName(d.title.trim() || (all ? S.name : chars[0]!.name.trim()) || S.name)}-連續圖.zip`;
      downloadBlob(blob, name);
      toast({ title: `已下載 ${name}`, tone: 'success' });
    } catch (e) {
      toast({
        title: '沒有存成功',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title="給遊戲引擎" persistKey="pixel-walk:engine">
      <p className="m-0 text-sm text-muted">
        連續圖的 PNG，加一份 JSON 說明（一格多大、每一列是什麼動作、每一格停多久、腳底在哪裡）。
      </p>
      <Field label="也放一格一張的 PNG" layout="inline">
        <Toggle checked={each} onCheckedChange={setEach} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button loading={busy} disabled={busy} onClick={() => void save(false)}>
          連續圖＋說明（ZIP）
        </Button>
        {count > 1 && (
          <Button disabled={busy} onClick={() => void save(true)}>
            全部 {count} 個人（ZIP）
          </Button>
        )}
      </div>
    </Section>
  );
}

/* ---------- 整頁 ---------- */

const CHECKER = 'repeating-conic-gradient(#8881 0 25%, #0000 0 50%) 0 0 / 16px 16px';
const EMPTY: StrollConfig = {
  title: '',
  height: 360,
  mode: 'stay',
  zoom: 1,
  speed: 100,
  extra: [],
  ground: 0,
  names: false,
  shadow: false,
  back: '',
  sprites: [],
};
declare global {
  interface Window {
    /** 測試用 */
    __pixelWalk?: { doc: () => WalkDoc; edit: typeof tool.edit; replace: typeof tool.replace };
  }
}

export function App() {
  const now = tool.use((d) => d);
  const d = useDeferredValue(now);
  const { tab, view, picked: id } = useView((s) => s.data);
  const picked = pickedIndex(d.chars, id);
  const char = d.chars[picked]!;
  const ids = useMemo(() => M.imageIds(now).filter((v): v is string => !!v), [now]);
  const { bitmaps, missing, pending } = useAssetBitmaps(M.assets, ids);
  useAssetCleanup(tool, M.assets, M.imageIds);
  useEffect(() => {
    window.__pixelWalk = { doc: tool.now, edit: tool.edit, replace: tool.replace };
    return () => {
      window.__pixelWalk = undefined;
    };
  }, []);

  const motion = useMemo(() => {
    const fps = fpsOf(d, d.together ? d.chars : [d.chars[picked]!]);
    return {
      label: '動畫',
      clip: walkClip(d, picked, bitmaps),
      fps,
      fpsOptions: [fps],
      scaleOptions: [1],
    };
  }, [d, picked, bitmaps]);
  const views = useMemo<PictureView[]>(
    () => [
      {
        value: 'sheet',
        label: '連續圖',
        name: `${char.name.trim() || S.name}-連續圖`,
        picture: () => sheetPicture(d, char, bitmaps),
        /* 放大、縮小看的時候邊緣也不要糊掉 */
        finish: (ctx) => {
          const c = sheetCanvas(d, char, bitmaps);
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
          ctx.drawImage(c, 0, 0, ctx.canvas.width, ctx.canvas.height);
          ctx.restore();
        },
      },
    ],
    [d, char, bitmaps],
  );
  const strolling = view === 'play';
  /* 每個人的每個動作都要畫，看到這一頁才算 */
  const config = useMemo(() => {
    if (!strolling) return EMPTY;
    const c = strollConfig(d, bitmaps, 360);
    /* 透明的時候鋪格子，看得出畫面到哪裡（存出來的網頁沒有） */
    return c.back ? c : { ...c, back: CHECKER };
  }, [strolling, d, bitmaps]);
  const build = useCallback(() => strollHtml(tool.now(), bitmaps), [bitmaps]);

  const plan = view === 'sheet' ? sheetPlan(d, char, bitmaps) : null;
  const box = boxOf(d, d.together ? d.chars : [char], (c) => [c.action], bitmaps);
  const empty = char.own && !char.own.walk && !char.own.idle;
  const note = missing.length
    ? '有圖片讀不到，可能已經從這個瀏覽器清掉了，請重新放一次。'
    : pending
      ? '圖片讀取中…'
      : empty
        ? '還沒有放連續圖：到「角色」最下面放走路的圖。'
        : plan
          ? `一格 ${plan.box.w * plan.zoom} × ${plan.box.h * plan.zoom}，${plan.frames} 格 × ${plan.rows.length} 列，共 ${plan.width} × ${plan.height}${plan.zoom < d.sheetZoom ? `（太大了，一點改成 ${plan.zoom} 個像素）` : ''}`
          : strolling
            ? '點一下角色會跳。這裡只是試走，匯出的網頁會用整個視窗。'
            : `一格 ${box.w} × ${box.h} 點，存成 ${motion.clip.width} × ${motion.clip.height}`;
  return (
    <PictureToolShell
      tool={tool}
      id="pixel-walk"
      name={S.name}
      title={d.title.trim() || (d.together ? '' : char.name)}
      usage={S.usage}
      files={files}
      exact
      pictureFonts={false}
      view={view}
      onView={(v) => patchView({ view: v })}
      tab={tab}
      onTab={(t) => {
        patchView(t === 'stroll' ? { tab: t, view: 'play' } : { tab: t });
      }}
      tabs={[
        { value: 'chars', label: '角色', content: <CharsTab /> },
        { value: 'look', label: '外觀', content: <LookTab /> },
        { value: 'moves', label: '動作', content: <MovesTab /> },
        { value: 'view', label: '畫面', content: <ViewTab /> },
        { value: 'stroll', label: '走動', content: <StrollTab /> },
      ]}
      motion={motion}
      views={views}
      play={{
        label: '走來走去',
        config,
        css: strollCss,
        mount: mountStroll,
        build,
        fileName: htmlName(now),
        note: '全部的角色在畫面底部走動，背景透明。在 OBS 加「瀏覽器來源」、勾「本機檔案」選這個檔，寬高照直播畫面填；也可以直接用瀏覽器打開。',
        words: { section: '直播用', button: 'OBS 用的 HTML' },
      }}
      below={note}
      output={<SheetOutput picked={picked} images={bitmaps} />}
    />
  );
}
