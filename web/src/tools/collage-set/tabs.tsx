/** 設定欄的分頁：風格、字與圖、角色、判定 */
import { useState } from 'react';
import { Button, cn, Field, Section, Segmented, SortableList, useToast } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { FontPicker } from '@/ui/FontPicker';
import {
  CAST_MAX,
  FLICKERS,
  FONT_ROLES,
  newCast,
  noPic,
  PIC_KEYS,
  POSES,
  type Pose,
  type Words,
} from './model';
import { assets, PicField } from './PicPicker';
import { SlotField } from './StylePicker';
import { FLICKER_LABEL, FONT_LABEL, PIC_LABEL, POSE_LABEL, S, SLOT_LABEL } from './strings';
import { applyTheme, findTheme, THEMES, tool } from './themes';

const F = createDocFields(tool);
const thumbs = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function StyleTab({ onChanged }: { onChanged: () => void }) {
  const theme = tool.use((d) => d.theme);
  const fonts = tool.use((d) => d.fonts);
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組 */}
      <div role="group" aria-label="風格" className="grid grid-cols-2 gap-2">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t.id === theme}
            onClick={() => {
              tool.edit((d) => applyTheme(d, t.id));
              onChanged();
              toast({ title: `換成「${t.label}」，按復原可以換回來`, tone: 'success' });
            }}
            className={cn(
              'focus-visible:focus-ring flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent',
              t.id === theme ? 'border-accent ring-1 ring-accent' : 'border-border',
            )}
          >
            <img
              src={thumbs[`./thumbs/${t.id}.webp`]}
              alt=""
              width={320}
              height={180}
              loading="lazy"
              className="block h-auto w-full bg-surface-3"
            />
            <span className="px-2 pt-1.5 text-sm font-medium">{t.label}</span>
            <span className="px-2 pb-1.5 text-xs text-muted">{t.hint}</span>
          </button>
        ))}
      </div>
      <Section title="顏色" persistKey="collage:colors">
        {SLOT_LABEL.map((label, i) => (
          <F.Color
            key={label}
            label={label}
            get={(d) => d.colors[i]!}
            set={(d, v) => {
              d.colors[i] = v;
            }}
          />
        ))}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                const [a, b, ...rest] = d.colors;
                d.colors = [b, a, ...rest];
              })
            }
          >
            底色和主色對調
          </Button>
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                d.colors = [...findTheme(d.theme).colors];
              })
            }
          >
            改回這個風格的顏色
          </Button>
        </div>
      </Section>
      <Section title="整體" persistKey="collage:whole">
        <F.Switch
          label="不要底圖"
          hint="底圖那一層拿掉、變成透明，可以疊在自己的背景上。"
          {...F.on('bare')}
        />
        <F.Pick
          label="黑白反轉"
          hint="底色和主色對調，像閃光一樣。"
          {...F.on('flicker')}
          options={FLICKERS.map((v) => ({ value: v, label: FLICKER_LABEL[v] }))}
        />
        <F.Slide
          label="這個版面一輪"
          min={1}
          max={12}
          unit="秒"
          get={(d) => d.boards[d.board].seconds}
          set={(d, v) => {
            d.boards[d.board].seconds = v;
          }}
        />
      </Section>
      <Section title="字型" persistKey="collage:fonts" defaultOpen={false}>
        {FONT_ROLES.map((r) => (
          <Field key={r} label={FONT_LABEL[r]}>
            <FontPicker
              value={fonts[r]}
              onChange={(v) =>
                tool.edit((d) => {
                  d.fonts[r] = v;
                })
              }
            />
          </Field>
        ))}
      </Section>
    </div>
  );
}

const WORDS: readonly [keyof Words, string, number, number?][] = [
  ['title', '標題', 40],
  ['sub', '副標', 60],
  ['en', '英文小字', 60],
  ['line', '短句', 120],
  ['note', '簡介', 400, 4],
  ['no', '編號或日期', 30],
];
export function WordsTab() {
  const pics = tool.use((d) => d.pics);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="文字" persistKey="collage:words">
        {WORDS.map(([key, label, maxLength, rows]) => (
          <F.Text
            key={key}
            label={label}
            maxLength={maxLength}
            rows={rows}
            testId={`collage-word-${key}`}
            get={(d) => d.words[key]}
            set={(d, v) => {
              d.words[key] = v;
            }}
          />
        ))}
      </Section>
      <Section
        title="圖片"
        persistKey="collage:pics"
        description="六種版面共用這六張圖，換一張，用到它的地方都會換。"
      >
        {PIC_KEYS.map((k) => (
          <PicField
            key={k}
            label={PIC_LABEL[k]}
            prefer={k.startsWith('i') ? 'item' : 'photo'}
            value={pics[k]}
            onChange={(v) =>
              tool.edit((d) => {
                d.pics[k] = v;
              })
            }
            onReset={() =>
              tool.edit((d) => {
                d.pics[k] = noPic(findTheme(d.theme).pics[k]);
              })
            }
          />
        ))}
      </Section>
    </div>
  );
}

export function CastTab() {
  const cast = tool.use((d) => d.cast);
  const who = tool.use((d) => d.who % d.cast.length);
  const [pose, setPose] = useState<Pose>('main');
  const c = cast[who]!;
  const text = (key: 'name' | 'tag' | 'note' | 'quote' | 'line') => ({
    get: (d: ReturnType<typeof tool.now>) => (d.cast[who] ?? d.cast[0]!)[key],
    set: (d: ReturnType<typeof tool.now>, v: string) => {
      const t = d.cast[who];
      if (t) t[key] = v;
    },
  });
  const num = (key: 'zoom' | 'px' | 'py') => ({
    get: (d: ReturnType<typeof tool.now>) => (d.cast[who] ?? d.cast[0]!)[key],
    set: (d: ReturnType<typeof tool.now>, v: number) => {
      const t = d.cast[who];
      if (t) t[key] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <SortableList
          aria-label="角色"
          items={cast.map((v, i) => ({ id: String(i), v }))}
          getId={(x) => x.id}
          mode="drop"
          selectedId={String(who)}
          onSelect={(id) =>
            tool.edit((d) => {
              d.who = Number(id);
            })
          }
          onMove={(a, b) =>
            tool.edit((d) => {
              const [x] = d.cast.splice(a, 1);
              if (x) d.cast.splice(b, 0, x);
              d.who = b;
            })
          }
          renderItem={({ v }, { index }) => (
            <div className="flex min-w-0 items-center gap-2 px-2 py-1.5 text-sm">
              <span className="text-muted">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate">{v.name || '（沒有名字）'}</span>
              <span className="shrink-0 text-xs text-muted">{v.pics.main ? '有立繪' : '剪影'}</span>
            </div>
          )}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={cast.length >= CAST_MAX}
            onClick={() =>
              tool.edit((d) => {
                d.cast.push(newCast(`角色${d.cast.length + 1}`, `NO.${d.cast.length + 1}`));
                d.who = d.cast.length - 1;
              })
            }
          >
            加一位
          </Button>
          <Button
            size="sm"
            disabled={cast.length < 2}
            onClick={() =>
              tool.edit((d) => {
                d.cast.splice(who, 1);
                d.who = Math.max(0, who - 1);
              })
            }
          >
            刪掉這一位
          </Button>
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                for (const b of Object.values(d.boards))
                  for (const e of b.els) if (e.kind === 'panels') e.count = d.cast.length;
              })
            }
          >
            角色框改成 {cast.length} 個
          </Button>
        </div>
      </div>
      <Section title={c.name || `第 ${who + 1} 位`} persistKey="collage:person">
        <F.Text label="名字" maxLength={30} testId="collage-name" {...text('name')} />
        <F.Text label="代號" maxLength={20} {...text('tag')} />
        <F.Text label="口號" maxLength={80} {...text('quote')} />
        <F.Text label="台詞" maxLength={120} {...text('line')} />
        <F.Text label="設定" maxLength={400} rows={4} {...text('note')} />
      </Section>
      <Section title="圖" persistKey="collage:poses" description={S.uploadNote}>
        <Segmented<Pose>
          fullWidth
          size="sm"
          aria-label="哪一張圖"
          value={pose}
          onValueChange={setPose}
          options={POSES.map((p) => ({
            value: p,
            label: `${POSE_LABEL[p]}${c.pics[p] ? ' ✓' : ''}`,
          }))}
        />
        <DocImage
          cutout
          key={`${who}-${pose}`}
          assets={assets}
          value={c.pics[pose]}
          label={`拖放或貼上${POSE_LABEL[pose]}（透明背景最好）`}
          onChange={(image) =>
            tool.edit((d) => {
              const t = d.cast[who];
              if (t) t.pics[pose] = image;
            })
          }
        />
        <F.Slide label="框裡放大" min={50} max={500} unit="%" {...num('zoom')} />
        <F.Slide label="左右" min={0} max={100} unit="%" {...num('px')} />
        <F.Slide label="上下" min={0} max={100} unit="%" {...num('py')} />
      </Section>
    </div>
  );
}

export function VerdictTab() {
  const verdicts = tool.use((d) => d.verdicts);
  const i = tool.use((d) => d.verdict);
  const v = verdicts[i]!;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Field label="哪一種結果">
        <Segmented<string>
          columns={3}
          value={String(i)}
          onValueChange={(k) =>
            tool.edit((d) => {
              d.verdict = Number(k);
            })
          }
          options={verdicts.map((x, k) => ({
            value: String(k),
            label: x.title || `第 ${k + 1} 種`,
          }))}
        />
      </Field>
      <F.Text
        label="結果"
        maxLength={30}
        testId="collage-verdict"
        get={(d) => d.verdicts[i]!.title}
        set={(d, t) => {
          d.verdicts[i]!.title = t;
        }}
      />
      <F.Text
        label="下面的小字"
        maxLength={80}
        get={(d) => d.verdicts[i]!.sub}
        set={(d, t) => {
          d.verdicts[i]!.sub = t;
        }}
      />
      <SlotField
        label="字的顏色"
        value={v.tone}
        onChange={(t) =>
          tool.edit((d) => {
            d.verdicts[i]!.tone = t;
          })
        }
      />
      <PicField
        label="物品"
        prefer="item"
        value={v.pic}
        onChange={(p) =>
          tool.edit((d) => {
            d.verdicts[i]!.pic = p;
          })
        }
      />
      <p className="m-0 text-sm text-muted">
        六種用同一個版面，在「元素」裡改版面，六種都會變。字錯開再歸位的時間、煙霧也在那裡改。
      </p>
    </div>
  );
}
