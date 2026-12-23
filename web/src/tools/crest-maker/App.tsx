/**
 * 紋章產生器：盾形、分割、條帶、圖案、冠冕與飾帶；可以抽一面、檢查顏色規則、寫出文字說明。
 * 規格：docs/refactor/specs/crest-maker.md。
 */
import { Copy, Dices } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { copyText } from '@/core/files';
import { ensureFont } from '@/core/fonts';
import { drawPicture } from '@/core/vector';
import { emblemName } from '@/core/vector/emblems';
import {
  Button,
  Checkbox,
  cn,
  Field,
  FontPicker,
  IssueList,
  PRESSED_CLASS,
  Section,
  Select,
  Tabs,
  ThumbChoice,
  useToast,
} from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { COLOR, crestPicture, shieldShapes } from './art';
import {
  type ChargeDef,
  CROWNS,
  type CrestDoc,
  LIMITS,
  MAX_CHARGES,
  newCharge,
  ORDINARIES,
  type Ordinary,
  PALETTES,
  PARTITIONS,
  type Partition,
  PLACES,
  type Place,
  SHIELDS,
  SIDES,
  SOLID,
  type Solid,
  STRIPED,
  TINCTURES,
  type Tincture,
  tool,
} from './model';
import { describe, randomCrest, ruleIssues } from './rules';
import {
  CROWN_LABEL,
  ORDINARY_LABEL,
  PALETTE_LABEL,
  PARTITION_LABEL,
  PLACE_LABEL,
  S,
  SHIELD_LABEL,
  SIDE_LABEL,
  TINCTURE_LABEL,
} from './strings';

const F = createDocFields(tool);
const BATCH = 12;
const newSeed = () => 1 + Math.floor(Math.random() * 999_998);

/** 顏色：色塊排成一排，毛皮用字 */
function TincturePicker<T extends Tincture>({
  label,
  value,
  onChange,
  list,
}: {
  label: string;
  value: T;
  onChange: (t: T) => void;
  list: readonly T[];
}) {
  const palette = tool.use((d) => d.palette);
  return (
    <Field label={`${label}：${TINCTURE_LABEL[value]}`}>
      <fieldset aria-label={label} className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
        {list.map((t) => {
          const color = (COLOR[palette] as Partial<Record<Tincture, string>>)[t];
          return (
            <button
              key={t}
              type="button"
              title={TINCTURE_LABEL[t]}
              aria-label={TINCTURE_LABEL[t]}
              aria-pressed={t === value}
              onClick={() => onChange(t)}
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-md border px-1.5 text-xs transition-colors',
                t === value ? PRESSED_CLASS : 'border-border hover:border-accent',
              )}
            >
              {color ? (
                <span
                  aria-hidden
                  className="block size-6 rounded-sm border border-border-strong"
                  style={{ background: color }}
                />
              ) : (
                TINCTURE_LABEL[t]
              )}
            </button>
          );
        })}
      </fieldset>
    </Field>
  );
}

/** 盾的縮圖選項：目前的顏色套上某個選項 */
function ShieldChoice<V extends string>({
  label,
  options,
  value,
  onChange,
  apply,
  testId,
}: {
  label: string;
  options: readonly { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  apply: (d: CrestDoc, v: V) => void;
  testId: string;
}): ReactNode {
  const d = tool.use((x) => x);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: V) => {
      const x: CrestDoc = { ...d, charges: [], shine: false, outline: 10 };
      apply(x, v);
      drawPicture(ctx, { width: 400, height: 480, items: shieldShapes(x) }, 0.24);
    },
    [d, apply],
  );
  return (
    <Field label={label}>
      <div data-testid={testId}>
        <ThumbChoice<V>
          aria-label={label}
          value={value}
          onValueChange={onChange}
          options={options}
          draw={draw}
          thumbWidth={96}
          thumbHeight={115}
          minItemWidth={62}
        />
      </div>
    </Field>
  );
}
const applyShield = (d: CrestDoc, v: CrestDoc['shield']) => {
  d.shield = v;
};
const applyPartition = (d: CrestDoc, v: Partition) => {
  d.partition = v;
  d.ordinary = 'none';
};
const applyOrdinary = (d: CrestDoc, v: Ordinary) => {
  d.ordinary = v;
};

function RandomButtons() {
  const [shape, setShape] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="primary"
        icon={<Dices />}
        data-testid="crest-random"
        onClick={() => {
          const next = randomCrest(tool.now(), newSeed(), shape);
          tool.edit((d) => {
            Object.assign(d, next);
          });
        }}
      >
        隨機一面
      </Button>
      <Checkbox checked={shape} onCheckedChange={setShape} label="盾形也隨機" />
    </div>
  );
}

function ShieldTab() {
  const d = tool.use((x) => x);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <RandomButtons />
      <Section title="盾形與底色" persistKey="crest-maker:shield">
        <ShieldChoice
          label="盾形"
          testId="crest-shields"
          value={d.shield}
          options={SHIELDS.map((v) => ({ value: v, label: SHIELD_LABEL[v] }))}
          apply={applyShield}
          onChange={(v) => tool.edit((x) => applyShield(x, v))}
        />
        <TincturePicker
          label={d.partition === 'plain' ? '底色' : '第一個顏色'}
          list={TINCTURES}
          value={d.field}
          onChange={(v) =>
            tool.edit((x) => {
              x.field = v;
            })
          }
        />
        <ShieldChoice
          label="分割"
          testId="crest-partitions"
          value={d.partition}
          options={PARTITIONS.map((v) => ({ value: v, label: PARTITION_LABEL[v] }))}
          apply={applyPartition}
          onChange={(v) =>
            tool.edit((x) => {
              x.partition = v;
            })
          }
        />
        {d.partition !== 'plain' ? (
          <TincturePicker
            label="第二個顏色"
            list={TINCTURES}
            value={d.field2}
            onChange={(v) =>
              tool.edit((x) => {
                x.field2 = v;
              })
            }
          />
        ) : null}
        {STRIPED.includes(d.partition) ? (
          <F.Slide
            label="分成幾格"
            min={LIMITS.stripes[0]}
            max={LIMITS.stripes[1]}
            {...F.on('stripes')}
          />
        ) : null}
      </Section>
      <Section title="條帶" persistKey="crest-maker:ordinary">
        <ShieldChoice
          label="條帶"
          testId="crest-ordinaries"
          value={d.ordinary}
          options={ORDINARIES.map((v) => ({ value: v, label: ORDINARY_LABEL[v] }))}
          apply={applyOrdinary}
          onChange={(v) => tool.edit((x) => applyOrdinary(x, v))}
        />
        {d.ordinary !== 'none' ? (
          <>
            <TincturePicker
              label="條帶的顏色"
              list={d.ordinary === 'bordure' || d.ordinary === 'orle' ? SOLID : TINCTURES}
              value={d.ordinaryTincture}
              onChange={(v) =>
                tool.edit((x) => {
                  x.ordinaryTincture = v;
                })
              }
            />
            <F.Slide
              label="粗細"
              unit="%"
              min={LIMITS.ordinaryWidth[0]}
              max={LIMITS.ordinaryWidth[1]}
              step={5}
              {...F.on('ordinaryWidth')}
            />
          </>
        ) : null}
      </Section>
      <Section title="畫法" persistKey="crest-maker:style">
        <F.Seg
          label="色調"
          {...F.on('palette')}
          options={PALETTES.map((v) => ({ value: v, label: PALETTE_LABEL[v] }))}
        />
        <F.Slide
          label="外框線"
          unit="px"
          min={LIMITS.outline[0]}
          max={LIMITS.outline[1]}
          {...F.on('outline')}
        />
        <F.Switch label="反光" hint="左半邊與邊緣亮一點。" {...F.on('shine')} />
      </Section>
    </div>
  );
}

function ChargesTab() {
  const charges = tool.use((d) => d.charges);
  const [picked, setPicked] = useState('');
  const c = charges[pickedIndex(charges, picked)];
  const edit = (fn: (x: ChargeDef) => void) =>
    tool.edit((d) => {
      const x = d.charges.find((e) => e.id === c?.id);
      if (x) fn(x);
    });
  const bind = <K extends 'count' | 'size' | 'mirror'>(key: K) => ({
    get: (d: CrestDoc) => d.charges.find((x) => x.id === c?.id)?.[key] as ChargeDef[K],
    set: (d: CrestDoc, v: ChargeDef[K]) => {
      const x = d.charges.find((e) => e.id === c?.id);
      if (x) x[key] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖案" persistKey="crest-maker:charges">
        <PickList
          aria-label="圖案的順序"
          data-testid="crest-charges"
          items={charges}
          selectedId={picked}
          onSelect={setPicked}
          onItems={(fn) => tool.edit((d) => fn(d.charges))}
          create={() => newCharge({ place: charges.length ? 'chief' : 'center' })}
          name={(x) => `${emblemName(x.emblem)}${x.count > 1 ? ` × ${x.count}` : ''}`}
          meta={(x) => `${TINCTURE_LABEL[x.tincture]}・${PLACE_LABEL[x.place]}`}
          max={MAX_CHARGES}
          addLabel="加圖案"
          removeLabel="刪掉選取的"
          empty="還沒有圖案。"
        />
      </Section>
      {c ? (
        <Section title={`圖案：${emblemName(c.emblem)}`} persistKey="crest-maker:charge">
          <Field label="圖案">
            <EmblemPicker
              value={c.emblem}
              data-testid="crest-emblem"
              onChange={(v) =>
                edit((x) => {
                  if (v) x.emblem = v;
                })
              }
            />
          </Field>
          <TincturePicker<Solid>
            label="圖案的顏色"
            list={SOLID}
            value={c.tincture}
            onChange={(v) =>
              edit((x) => {
                x.tincture = v;
              })
            }
          />
          <Field label="位置">
            <Select<Place>
              value={c.place}
              onValueChange={(v) =>
                edit((x) => {
                  x.place = v;
                })
              }
              options={PLACES.map((v) => ({ value: v, label: PLACE_LABEL[v] }))}
            />
          </Field>
          <F.Slide
            label="幾個"
            min={LIMITS.count[0]}
            max={LIMITS.count[1]}
            unit="個"
            {...bind('count')}
          />
          <F.Slide
            label="大小"
            unit="%"
            min={LIMITS.size[0]}
            max={LIMITS.size[1]}
            step={5}
            {...bind('size')}
          />
          <F.Switch label="左右相反" {...bind('mirror')} />
        </Section>
      ) : null}
    </div>
  );
}

function OutsideTab() {
  const d = tool.use((x) => x);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="盾的外面" persistKey="crest-maker:outside">
        <F.Seg
          label="上面"
          {...F.on('crown')}
          options={CROWNS.map((v) => ({ value: v, label: CROWN_LABEL[v] }))}
        />
        <F.Seg
          label="兩側"
          {...F.on('side')}
          options={SIDES.map((v) => ({ value: v, label: SIDE_LABEL[v] }))}
        />
      </Section>
      <Section title="飾帶上的格言" persistKey="crest-maker:motto">
        <F.Text
          label="格言"
          hint="空白就沒有飾帶。"
          maxLength={40}
          testId="crest-motto"
          {...F.on('motto')}
        />
        <Field label="字型">
          <FontPicker
            value={d.mottoFont}
            previewText="長夜將盡"
            onChange={(v) =>
              tool.edit((x) => {
                x.mottoFont = { ...v };
              })
            }
          />
        </Field>
        <F.Color label="飾帶的顏色" {...F.on('mottoColor')} />
      </Section>
    </div>
  );
}

function useMottoFont(d: CrestDoc): number {
  const [tick, setTick] = useState(0);
  const { family, weight } = d.mottoFont;
  const text = [...new Set(d.motto.replace(/\s/g, ''))].sort().join('');
  useEffect(() => {
    if (!text) return;
    let live = true;
    void ensureFont(family, weight, text)
      .catch(() => false)
      .then(() => {
        if (live) setTick((n) => n + 1);
      });
    return () => {
      live = false;
    };
  }, [family, weight, text]);
  return tick;
}

function Description({ text }: { text: string }) {
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-wrap items-start gap-2">
      <p className="m-0 min-w-0 flex-1 text-sm" data-testid="crest-text">
        {text}
      </p>
      <Button
        size="sm"
        icon={<Copy />}
        onClick={async () => {
          const ok = await copyText(text);
          toast(
            ok ? { title: '已複製說明', tone: 'success' } : { title: '複製失敗', tone: 'danger' },
          );
        }}
      >
        複製說明
      </Button>
    </div>
  );
}

export function App() {
  const d = tool.use((x) => x);
  const tick = useMottoFont(d);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick）之後要重畫
  const picture = useMemo(() => crestPicture(d), [d, tick]);
  const issues = ruleIssues(d);
  const text = describe(d);
  const name = d.motto.trim() ? `紋章-${d.motto.trim()}` : '紋章';
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="shield"
          items={[
            { value: 'shield', label: '盾', content: <ShieldTab /> },
            { value: 'charges', label: '圖案', content: <ChargesTab /> },
            { value: 'outside', label: '盾外', content: <OutsideTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name, picture }}
                  bundle={{
                    label: `隨機抽 ${BATCH} 面（ZIP）`,
                    name: '紋章',
                    build: () => {
                      const from = newSeed();
                      const all = Array.from({ length: BATCH }, (_, i) =>
                        randomCrest({ ...d, motto: '' }, from + i, true),
                      );
                      return {
                        pictures: all.map((x, i) => ({
                          name: `紋章-${String(i + 1).padStart(2, '0')}`,
                          picture: crestPicture(x),
                        })),
                        files: [
                          {
                            name: '說明.txt',
                            data: new TextEncoder().encode(
                              all.map((x, i) => `${i + 1}. ${describe(x)}`).join('\n'),
                            ),
                          },
                        ],
                      };
                    },
                  }}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <PictureStage picture={picture} label="紋章預覽" testId="crest-canvas" />
          <IssueList
            aria-label="顏色規則"
            items={
              issues.length
                ? issues.map((message) => ({ level: 'warning' as const, message }))
                : [{ level: 'info' as const, message: '符合顏色規則，遠看也分得清楚。' }]
            }
          />
          <Description text={text} />
        </div>
      }
    />
  );
}
