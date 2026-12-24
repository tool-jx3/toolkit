/** 左邊的設定：挑圖示、顏色、樣子、自己畫、排成一張 */
import { Dices, Plus, RotateCcw, Shuffle, Trash2 } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { getImageData, resizeImage } from '@/core/image';
import { ICON_IDS, ICON_SETS, ICON_SIZE, iconName, iconSetOf } from '@/core/pixelicon';
import { PALETTES } from '@/core/pixelicon/colors';
import { RAMP_LABEL, RAMPS, type Ramp } from '@/core/pixelicon/ramps';
import { cellsToText, codeColors, textToCells } from '@/core/pixelicon/raster';
import {
  Button,
  cn,
  Field,
  ImageDrop,
  Notice,
  Section,
  Select,
  TextArea,
  TextInput,
  TextOutputPanel,
  Toggle,
  useToast,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { drawCells } from './art';
import { badgeText, rampsIn } from './compose';
import { outlined, shaded } from './draw';
import { imageCells } from './fromImage';
import {
  ANIMS,
  addOwn,
  CORNERS,
  cellsOf,
  colorsOf,
  type IconDoc,
  isOwn,
  LAYOUTS,
  NAME_MAX,
  nameOf,
  OWN_MAX,
  PLATES,
  rawCells,
  removeOwn,
  SHADOWS,
  SHEET_MAX,
  setSwap,
  toggleSheet,
  tool,
} from './model';
import { promptText } from './prompt';
import { ANIM_LABEL, CORNER_LABEL, LAYOUT_LABEL, PLATE_LABEL, SHADOW_LABEL } from './strings';

const F = createDocFields(tool);
const labels = <V extends string>(list: readonly V[], names: Record<V, string>) =>
  list.map((value) => ({ value, label: names[value] }));
const THUMB = 84;
const FOUND_MAX = 90;

/** 挑圖示的格子：分類、找名字；自己畫的排在最前面 */
function Picker({
  values,
  onToggle,
  dim,
  label,
}: {
  values: readonly string[];
  onToggle: (id: string) => void;
  dim?: boolean;
  label: string;
}) {
  const [query, setQuery] = useState('');
  const group = tool.use((d) => d.group);
  const own = tool.use((d) => d.own);
  const swaps = tool.use((d) => d.swaps);
  const palette = tool.use((d) => d.palette);
  const tweak = tool.use((d) => d.tweak);
  const ink = tool.use((d) => d.ink);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string) =>
      drawCells(
        ctx,
        cellsOf({ own, swaps }, id),
        codeColors(colorsOf({ palette, tweak, ink })),
        THUMB,
      ),
    [own, swaps, palette, tweak, ink],
  );
  const q = query.trim();
  const found = q
    ? [...own.map((o) => o.id), ...ICON_IDS].filter((id) => nameOf({ own }, id).includes(q))
    : [];
  const options = (ids: readonly string[]) =>
    ids.map((value) => ({ value, label: nameOf({ own }, value) }));
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="grid min-w-0 grid-cols-2 gap-2">
        <Field label="分類">
          <Select
            value={group}
            onValueChange={(v) => {
              setQuery('');
              tool.edit((d) => {
                d.group = v;
              });
            }}
            options={ICON_SETS.map((s) => ({
              value: s.id,
              label: `${s.label}（${s.ids.length}）`,
            }))}
          />
        </Field>
        <Field label="找名字">
          <TextInput
            value={query}
            placeholder="貓、藥水、骰…"
            maxLength={12}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Field>
      </div>
      {own.length && !q ? (
        <ThumbToggles
          aria-label={`${label}：自己畫的`}
          options={own.map((o) => ({
            value: o.id,
            label: o.name || '自己畫的',
            group: '自己畫的',
          }))}
          values={values}
          onToggle={onToggle}
          draw={draw}
          size={THUMB}
          minItemWidth={68}
          dim={dim ?? false}
        />
      ) : null}
      {q && !found.length ? (
        <p className="m-0 text-sm text-muted">沒有名字裡有「{q}」的圖示。</p>
      ) : (
        <ThumbToggles
          aria-label={label}
          options={options(
            q ? found.slice(0, FOUND_MAX) : (ICON_SETS.find((s) => s.id === group)?.ids ?? []),
          )}
          values={values}
          onToggle={onToggle}
          draw={draw}
          size={THUMB}
          minItemWidth={68}
          dim={dim ?? false}
        />
      )}
      {found.length > FOUND_MAX ? (
        <p className="m-0 text-xs text-muted">只列出前 {FOUND_MAX} 個，再多打幾個字。</p>
      ) : null}
    </div>
  );
}

export function PickTab() {
  const pick = tool.use((d) => d.pick);
  return (
    <Section title="圖示" persistKey="pixel-icon:pick">
      <Button
        icon={<Dices />}
        data-testid="icon-random"
        onClick={() =>
          tool.edit((d) => {
            const rest = ICON_IDS.filter((id) => id !== d.pick);
            d.pick = rest[Math.floor(Math.random() * rest.length)]!;
            d.group = iconSetOf(d.pick);
          })
        }
      >
        隨便挑一個
      </Button>
      <Picker
        label="圖示"
        values={[pick]}
        onToggle={(id) =>
          tool.edit((d) => {
            d.pick = id;
          })
        }
      />
    </Section>
  );
}

/* ---------- 顏色 ---------- */

function PaletteCards() {
  const now = tool.use((d) => d.palette);
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="整組配色">
      {PALETTES.map(([name, c], i) => (
        <button
          key={name}
          type="button"
          aria-pressed={i === now}
          onClick={() =>
            tool.edit((d) => {
              d.palette = i;
              d.tweak = {};
              d.ink = '';
            })
          }
          className="focus-visible:focus-ring flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-md border border-border bg-surface p-2 text-left text-sm hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft"
        >
          <span className="flex h-5 overflow-hidden rounded-sm" aria-hidden>
            {[c.ink, ...RAMPS.map((r) => c.ramps[r][1])].map((v, k) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一組裡顏色可能重複
              <span key={k} className="flex-1" style={{ background: v }} />
            ))}
          </span>
          {name}
        </button>
      ))}
    </div>
  );
}
/** 只換這個圖示的某一種顏色 */
function SwapFields() {
  const own = tool.use((d) => d.own);
  const pick = tool.use((d) => d.pick);
  const swap = tool.use((d) => d.swaps[d.pick]);
  const used = useMemo(() => rampsIn(rawCells({ own }, pick)), [own, pick]);
  const palette = tool.use((d) => d.palette);
  const tweak = tool.use((d) => d.tweak);
  const ink = tool.use((d) => d.ink);
  const colors = useMemo(() => colorsOf({ palette, tweak, ink }), [palette, tweak, ink]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {used.map((from) => {
        const to = swap?.[from] ?? from;
        return (
          <Field key={from} label={`原本是${RAMP_LABEL[from]}的地方`}>
            {/* biome-ignore lint/a11y/useSemanticElements: 一排顏色按鈕，不是表單分組 */}
            <div role="group" className="grid grid-cols-12 gap-1">
              {RAMPS.map((r: Ramp) => (
                <button
                  key={r}
                  type="button"
                  aria-label={`${RAMP_LABEL[from]}換成${RAMP_LABEL[r]}`}
                  title={RAMP_LABEL[r]}
                  aria-pressed={r === to}
                  onClick={() => tool.edit((d) => setSwap(d, from, r))}
                  style={{
                    background: `linear-gradient(135deg, ${colors.ramps[r][0]} 0 26%, ${colors.ramps[r][1]} 26% 70%, ${colors.ramps[r][2]} 70%)`,
                  }}
                  className={cn(
                    'focus-visible:focus-ring aspect-square min-w-0 cursor-pointer rounded-sm border border-border',
                    r === to && 'ring-2 ring-accent ring-offset-1 ring-offset-surface',
                  )}
                />
              ))}
            </div>
          </Field>
        );
      })}
      {swap ? (
        <Button
          icon={<RotateCcw />}
          onClick={() =>
            tool.edit((d) => {
              delete d.swaps[d.pick];
            })
          }
        >
          還原這個圖示的顏色
        </Button>
      ) : null}
    </div>
  );
}
export function ColorTab() {
  const custom = tool.use((d) => !!d.ink || Object.keys(d.tweak).length > 0);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整組配色" persistKey="pixel-icon:palette">
        <PaletteCards />
      </Section>
      <Section title="只換這個圖示的顏色" persistKey="pixel-icon:swap">
        <SwapFields />
      </Section>
      <Section title="自己調每一種顏色" persistKey="pixel-icon:tweak" defaultOpen={false}>
        <p className="m-0 text-sm text-muted">選中間的顏色就好，亮的和暗的會自動算。</p>
        <F.Color
          label="外框"
          get={(d) => colorsOf(d).ink}
          set={(d, v) => {
            d.ink = v;
          }}
        />
        {RAMPS.map((r) => (
          <F.Color
            key={r}
            label={RAMP_LABEL[r]}
            get={(d) => colorsOf(d).ramps[r][1]}
            set={(d, v) => {
              d.tweak[r] = v;
            }}
          />
        ))}
        {custom ? (
          <Button
            icon={<RotateCcw />}
            onClick={() =>
              tool.edit((d) => {
                d.tweak = {};
                d.ink = '';
              })
            }
          >
            還原整組配色
          </Button>
        ) : null}
      </Section>
    </div>
  );
}

/* ---------- 樣子 ---------- */

export function LookTab() {
  const ring = tool.use((d) => d.ring);
  const shadow = tool.use((d) => d.shadow);
  const plate = tool.use((d) => d.plate);
  const badge = tool.use((d) => d.badge);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="邊與影子" persistKey="pixel-icon:edge">
        <F.Slide
          label="外圍再描一圈"
          hint="白色的一圈看起來像貼紙。"
          min={0}
          max={3}
          unit="格"
          {...F.on('ring')}
        />
        {ring ? <F.Color label="那一圈的顏色" {...F.on('ringColor')} /> : null}
        <F.Seg label="影子" {...F.on('shadow')} options={labels(SHADOWS, SHADOW_LABEL)} />
        {shadow === 'none' ? null : <F.Color label="影子的顏色" {...F.on('shadowColor')} />}
        <F.Switch label="左右翻面" {...F.on('flip')} />
      </Section>
      <Section title="底板與角標" persistKey="pixel-icon:plate">
        <F.Seg label="底板" columns={3} {...F.on('plate')} options={labels(PLATES, PLATE_LABEL)} />
        {plate === 'none' ? null : <F.Color label="底板的顏色" {...F.on('plateColor')} />}
        <F.Text
          label="角標"
          hint="最多 3 個字：數字、＋－×！？％／。"
          placeholder="+1"
          maxLength={3}
          error={badge && !badgeText(badge) ? '這幾個字畫不出來。' : undefined}
          {...F.on('badge')}
        />
        {badgeText(badge) ? (
          <>
            <F.Seg label="位置" {...F.on('corner')} options={labels(CORNERS, CORNER_LABEL)} />
            <F.Color label="角標的顏色" {...F.on('badgeColor')} />
          </>
        ) : null}
      </Section>
      <Section title="大小" persistKey="pixel-icon:size">
        <F.Slide
          label="四周再留"
          hint="很多遊戲與網站用 32 格：留 2 格剛好。"
          min={0}
          max={16}
          unit="格"
          {...F.on('pad')}
        />
        <F.Slide
          label="一格幾個像素"
          hint="只影響存出來的圖多大，不會變糊。"
          min={1}
          max={40}
          {...F.on('dot')}
        />
      </Section>
      <Section title="動作" persistKey="pixel-icon:anim">
        <F.Seg label="動作" columns={3} {...F.on('anim')} options={labels(ANIMS, ANIM_LABEL)} />
        <F.Slide label="一輪" min={0.4} max={4} step={0.1} unit="秒" {...F.on('seconds')} />
      </Section>
    </div>
  );
}

/* ---------- 自己畫 ---------- */

function useAdd() {
  const toast = useToast();
  return (cells: Uint8Array, name: string): boolean => {
    let ok = false;
    tool.edit((d) => {
      ok = addOwn(d, cells, name);
    });
    if (!ok)
      toast({
        title: `自己畫的最多 ${OWN_MAX} 個`,
        description: '先刪掉幾個不要的。',
        tone: 'warning',
      });
    return ok;
  };
}
function FromImageSection() {
  const toast = useToast();
  const add = useAdd();
  const [cut, setCut] = useState(true);
  const [outline, setOutline] = useState(true);
  return (
    <Section title="從圖片變成圖示" persistKey="pixel-icon:image" defaultOpen={false}>
      <ImageDrop
        library="item"
        label="放一張圖"
        hint="去背的、單純的圖最好看。變好之後再改格子。"
        onImages={([img]) => {
          if (!img) return;
          const k = Math.min(1, 560 / Math.max(img.width, img.height));
          const small = k < 1 ? resizeImage(img.bitmap, img.width * k, img.height * k) : img.bitmap;
          const cells = imageCells(getImageData(small), colorsOf(tool.now()), { cut, outline });
          if (cells?.some((c) => c)) add(cells, img.file.name.replace(/\.\w+$/, ''));
          else toast({ title: '這張圖是空的', tone: 'warning' });
        }}
      />
      <Field label="去掉四周的底色" layout="inline">
        <Toggle checked={cut} onCheckedChange={setCut} />
      </Field>
      <Field label="外面描一圈" layout="inline">
        <Toggle checked={outline} onCheckedChange={setOutline} />
      </Field>
    </Section>
  );
}
function AiSection() {
  const add = useAdd();
  const d = tool.use((v) => v);
  const [want, setWant] = useState('');
  const [answer, setAnswer] = useState('');
  const [tidy, setTidy] = useState(false);
  const cells = useMemo(() => (answer.trim() ? textToCells(answer) : null), [answer]);
  const prompt = useMemo(
    () => promptText(want, colorsOf(d), { name: nameOf(d, d.pick), cells: cellsOf(d, d.pick) }),
    [want, d],
  );
  return (
    <Section title="請 AI 畫" persistKey="pixel-icon:ai" defaultOpen={false}>
      <Field label="想畫什麼" hint="範例會用現在選的圖示，選一個形狀接近的比較像。">
        <TextInput
          value={want}
          maxLength={80}
          placeholder="戴著女僕頭飾的史萊姆"
          onChange={(e) => setWant(e.target.value)}
        />
      </Field>
      <TextOutputPanel
        title="給 AI 的提示詞"
        hint="貼到任何聊天 AI。"
        text={prompt}
        wrap="off"
        font="mono"
      />
      <Field
        label="AI 的回答"
        hint="整段貼進來就好，會自己找出圖的那幾行。"
        error={
          answer.trim() && !cells
            ? '裡面找不到圖。要有好幾行只用「.」「#」和英文字母的文字。'
            : undefined
        }
      >
        <TextArea
          value={answer}
          rows={5}
          className="font-mono text-xs"
          data-testid="icon-answer"
          onChange={(e) => setAnswer(e.target.value)}
        />
      </Field>
      <Field label="順便重做外框和明暗" hint="AI 畫得亂的時候用。" layout="inline">
        <Toggle checked={tidy} onCheckedChange={setTidy} />
      </Field>
      <Button
        variant="primary"
        icon={<Plus />}
        disabled={!cells}
        data-testid="icon-read"
        onClick={() => {
          if (!cells) return;
          if (add(tidy ? outlined(shaded(cells)) : cells, want.trim() || 'AI 畫的')) setAnswer('');
        }}
      >
        變成圖示
      </Button>
    </Section>
  );
}
export function DrawTab() {
  const add = useAdd();
  const pick = tool.use((d) => d.pick);
  const text = tool.use((d) => cellsToText(cellsOf(d, d.pick)));
  const name = tool.use((d) => nameOf(d, d.pick));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="自己畫" persistKey="pixel-icon:draw">
        <p className="m-0 text-sm text-muted">
          直接在右邊的格子上畫。改站上附的圖示時會另外存一個，原本的不會變。
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Plus />}
            data-testid="icon-blank"
            onClick={() => add(new Uint8Array(ICON_SIZE * ICON_SIZE), '')}
          >
            從空白開始
          </Button>
          {isOwn(pick) ? (
            <Button icon={<Trash2 />} onClick={() => tool.edit((d) => removeOwn(d, pick))}>
              刪掉這一個
            </Button>
          ) : null}
        </div>
        {isOwn(pick) ? (
          <F.Text
            label="名字"
            maxLength={NAME_MAX}
            placeholder="自己畫的"
            get={(d) => d.own.find((o) => o.id === d.pick)?.name ?? ''}
            set={(d, v) => {
              const o = d.own.find((q) => q.id === d.pick);
              if (o) o.name = v;
            }}
          />
        ) : null}
      </Section>
      <FromImageSection />
      <AiSection />
      <Section title="這個圖示的文字" persistKey="pixel-icon:text" defaultOpen={false}>
        <TextOutputPanel
          title={name}
          hint="貼到上面「AI 的回答」就能讀回來，也可以傳給別人。"
          text={text}
          wrap="off"
          font="mono"
        />
      </Section>
    </div>
  );
}

/* ---------- 排成一張 ---------- */

export function SheetTab() {
  const sheet = tool.use((d) => d.sheet);
  const own = tool.use((d) => d.own);
  const layout = tool.use((d) => d.layout);
  const group = tool.use((d) => d.group);
  const clear = tool.use((d) => d.sheetClear);
  const [selected, setSelected] = useState<string | null>(null);
  const rows = sheet.map((s) => ({ ...s, id: s.icon }));
  const at = pickedIndex(rows, selected);
  const item = sheet[at];
  const values = useDeferredValue(sheet).map((s) => s.icon);
  const panel = layout === 'slots' || layout === 'cards';
  const put = (ids: readonly string[]) =>
    tool.edit((d) => {
      for (const id of ids) if (!d.sheet.some((s) => s.icon === id)) toggleSheet(d, id);
    });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="排法" persistKey="pixel-icon:layout">
        <F.Seg<IconDoc['layout']>
          label="樣子"
          columns={2}
          {...F.on('layout')}
          options={labels(LAYOUTS, LAYOUT_LABEL)}
        />
        <F.Slide label="一排幾個" min={1} max={layout === 'tile' ? 8 : 16} {...F.on('columns')} />
        <F.Slide label="間隔" min={0} max={20} unit="格" {...F.on('gap')} />
        {panel ? (
          <>
            <F.Text label="標題" maxLength={30} placeholder="背包" {...F.on('sheetTitle')} />
            <F.Color label="面板的顏色" {...F.on('panelColor')} />
          </>
        ) : null}
        <F.Switch label="透明的背景" {...F.on('sheetClear')} />
        {clear ? null : <F.Color label="背景的顏色" {...F.on('sheetBack')} />}
        <F.Slide label="一格幾個像素" min={1} max={16} {...F.on('sheetDot')} />
      </Section>
      <Section title={`放哪些（${sheet.length}）`} persistKey="pixel-icon:sheet">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Plus />}
            onClick={() => put(ICON_SETS.find((s) => s.id === group)?.ids ?? [])}
          >
            這一類全部
          </Button>
          <Button
            size="sm"
            icon={<Shuffle />}
            onClick={() =>
              tool.edit((d) => {
                const pool = [...ICON_IDS];
                const n = Math.max(4, Math.min(d.sheet.length || 12, 48));
                d.sheet = Array.from({ length: n }, () => ({
                  icon: pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!,
                  count: 1,
                  name: '',
                }));
              })
            }
          >
            隨機換一批
          </Button>
          <Button
            size="sm"
            icon={<Trash2 />}
            disabled={!sheet.length}
            onClick={() =>
              tool.edit((d) => {
                d.sheet = [];
              })
            }
          >
            清空
          </Button>
        </div>
        {sheet.length >= SHEET_MAX ? (
          <Notice tone="info">一張最多放 {SHEET_MAX} 個。</Notice>
        ) : null}
        <Picker
          label="放進這一張"
          values={values}
          dim
          onToggle={(id) => {
            setSelected(id);
            tool.edit((d) => toggleSheet(d, id));
          }}
        />
      </Section>
      <Section title="順序、數量、名字" persistKey="pixel-icon:order" defaultOpen={false}>
        <PickList
          aria-label="這一張的圖示"
          items={rows}
          selectedId={item?.icon ?? null}
          onSelect={setSelected}
          onItems={(fn) =>
            tool.edit((d) => {
              const list = d.sheet.map((s) => ({ ...s, id: s.icon }));
              fn(list);
              d.sheet = list.slice(0, SHEET_MAX).map(({ id: _, ...s }) => s);
            })
          }
          create={() => {
            const used = new Set(tool.now().sheet.map((s) => s.icon));
            const icon = ICON_IDS.find((id) => !used.has(id))!;
            return { id: icon, icon, count: 1, name: '' };
          }}
          name={(s) => s.name || nameOf({ own }, s.icon)}
          meta={(s) => (s.count === 1 ? null : `× ${s.count}`)}
          max={SHEET_MAX}
          addLabel="加一個"
          removeLabel="拿掉"
          empty="還沒有放圖示。"
        />
        {item ? (
          <>
            <F.Num
              label="數量"
              hint="物品欄用；0 是空的格子，1 不寫數字。"
              min={0}
              max={999}
              get={(d) => d.sheet[at]?.count ?? 1}
              set={(d, v) => {
                if (d.sheet[at]) d.sheet[at].count = v;
              }}
            />
            <F.Text
              label="名字"
              hint="圖鑑卡用。"
              maxLength={NAME_MAX}
              placeholder={isOwn(item.icon) ? nameOf({ own }, item.icon) : iconName(item.icon)}
              get={(d) => d.sheet[at]?.name ?? ''}
              set={(d, v) => {
                if (d.sheet[at]) d.sheet[at].name = v;
              }}
            />
          </>
        ) : null}
      </Section>
    </div>
  );
}
