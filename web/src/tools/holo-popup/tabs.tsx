/** 設定分頁：範本、內容、外觀、動態 */
import { useCallback, useDeferredValue, useMemo } from 'react';
import { addImageFiles, splitImageFiles } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import {
  Button,
  Chips,
  Field,
  FileDrop,
  FontPicker,
  Notice,
  Section,
  Segmented,
  ThumbChoice,
  useToast,
} from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PickList } from '@/ui/PickList';
import { type Ctx, drawPattern } from './frames';
import { paintPopup, type Scene, sceneOf } from './fx';
import {
  assets,
  CLOSINGS,
  type Colors,
  FRAMES,
  type FrameId,
  IDLES,
  imagePage,
  LIMITS,
  MAX_PAGES,
  newPage,
  OPENINGS,
  type OpeningId,
  PATTERNS,
  type Page,
  type PatternId,
  type PopupDoc,
  pageName,
  RATIOS,
  SLOTS,
  tool,
} from './model';
import { stillOf } from './panel';
import { applyLook, CONTENTS, contentPage, PRESETS } from './presets';
import {
  CLOSING_LABEL,
  FRAME_LABEL,
  IDLE_LABEL,
  OPENING_LABEL,
  PATTERN_LABEL,
  RATIO_LABEL,
  SLOT_LABEL,
} from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

/* ---------- 縮圖：同一張短短的範例，字放大 ---------- */
const THUMB_W = 176;
const THUMB_H = 132;
const thumbDoc = (d: PopupDoc, patch: Partial<PopupDoc>): PopupDoc => ({
  ...d,
  pages: [{ ...newPage(), id: 'thumb', tag: '緊急通報', title: '全區封鎖', slot: 'radar' }],
  ...patch,
  current: 0,
  width: 440,
  ratio: '4:3',
  size: 150,
  margin: 5,
  typing: false,
  hold: 5,
  speed: 60,
});
/** still：停在展開到哪裡（1＝成品）。滑鼠停在縮圖上時播一輪 */
function useThumb<V extends string>(patchOf: (v: V, d: PopupDoc) => Partial<PopupDoc>, still = 1) {
  const d = useDeferredValue(tool.use((v) => v));
  const scenes = useMemo(() => ({ of: d, map: new Map<V, Scene>() }), [d]);
  return useCallback(
    (ctx: CanvasRenderingContext2D, value: V, u: number) => {
      let s = scenes.map.get(value);
      if (!s) {
        const one = thumbDoc(scenes.of, patchOf(value, scenes.of));
        s = sceneOf(one, stillOf(one, one.pages[0]!, new Map()));
        scenes.map.set(value, s);
      }
      /* 暗的底：透明的面板、發光的線才看得清楚 */
      ctx.fillStyle = '#232936';
      ctx.fillRect(0, 0, THUMB_W, THUMB_H);
      const { W, H } = s.still;
      const k = Math.min(THUMB_W / W, THUMB_H / H);
      ctx.setTransform(k, 0, 0, k, (THUMB_W - W * k) / 2, (THUMB_H - H * k) / 2);
      const { plan } = s;
      const at =
        u === 0.25
          ? still < 1
            ? plan.open + (plan.settle - plan.open) * still
            : plan.close - 0.01
          : u * plan.total;
      paintPopup(ctx as Ctx, s, at);
    },
    [scenes, patchOf, still],
  );
}
const lookOf = (id: string, d: PopupDoc): Partial<PopupDoc> => {
  const { pages: _, ...look } = applyLook(d, id);
  return look;
};
const frameOf = (frame: FrameId): Partial<PopupDoc> => ({ frame, opening: 'beam' });
const openingOf = (opening: OpeningId): Partial<PopupDoc> => ({ opening });

export function PresetTab() {
  const active = tool.use((d) => d.preset);
  const draw = useThumb<string>(lookOf);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-sm text-muted">只換外觀與動態，內容照舊。滑鼠停在上面會動。</p>
      <ThumbChoice<string>
        aria-label="範本"
        options={PRESETS.map((p) => ({ value: p.id, label: p.name }))}
        value={active}
        onValueChange={(id) => tool.replace(applyLook(tool.now(), id))}
        draw={draw}
        thumbWidth={THUMB_W}
        thumbHeight={THUMB_H}
        period={3}
      />
    </div>
  );
}

/* ---------- 內容 ---------- */
const on = <K extends keyof Page>(key: K) => ({
  get: (d: PopupDoc) => (d.pages[d.current] ?? d.pages[0]!)[key],
  set: (d: PopupDoc, v: Page[K]) => {
    const q = d.pages[d.current];
    if (q) q[key] = v;
  },
});
const setImage = (v: Page['image']) =>
  tool.edit((d) => {
    const q = d.pages[d.current];
    if (q) q.image = v;
  });

function PanelFields() {
  const slot = tool.use(on('slot').get);
  const image = tool.use(on('image').get);
  return (
    <>
      <F.Text label="小標" maxLength={LIMITS.tag} {...on('tag')} />
      <F.Text label="標題" maxLength={LIMITS.title} testId="popup-title" {...on('title')} />
      <F.Pick label="圖" {...on('slot')} options={opts(SLOTS, SLOT_LABEL)} />
      {slot === 'image' ? (
        <>
          <Field label="圖片">
            <DocImage assets={assets} library="photo" value={image} onChange={setImage} />
          </Field>
          <F.Slide label="染成投影的顏色" min={0} max={100} unit="%" {...F.on('tint')} />
        </>
      ) : null}
      <F.Text
        label="資料"
        hint="一行一筆，用冒號分開名稱和內容。"
        rows={3}
        maxLength={LIMITS.rows}
        {...on('rows')}
      />
      <F.Text
        label="內文"
        hint="**重點**、行首 ! 警告、# 小標、- 項目、--- 分隔線。"
        rows={6}
        maxLength={LIMITS.body}
        testId="popup-body"
        {...on('body')}
      />
      <F.Text
        label="按鈕"
        hint="用｜分開，最多 4 顆；只是畫出來的。"
        maxLength={LIMITS.buttons}
        {...on('buttons')}
      />
      <F.Text label="最下面的小字" maxLength={LIMITS.foot} {...on('foot')} />
    </>
  );
}

export function ContentTab() {
  const toast = useToast();
  const pages = tool.use((d) => d.pages);
  const current = tool.use((d) => d.current);
  const page = pages[current] ?? pages[0]!;
  const full = pages.length >= MAX_PAGES;
  const add = async (files: File[]) => {
    const { images, others } = await splitImageFiles(files);
    const { loaded, failed } = await addImageFiles(assets, images, { maxSide: 1600 });
    const notes = [
      ...(others.length ? [`不是圖片：${others.map((f) => f.name).join('、')}`] : []),
      ...(failed.length ? [`讀不了：${failed.join('、')}`] : []),
      ...(loaded.some((l) => !l.persisted) ? ['有的圖沒存進瀏覽器，重新整理後會不見'] : []),
    ];
    let count = 0;
    tool.edit((d) => {
      const take = loaded.slice(0, MAX_PAGES - d.pages.length);
      count = take.length;
      if (!count) return;
      d.current = d.pages.length;
      d.pages.push(...take.map((l) => imagePage(l.ref)));
    });
    if (loaded.length > count)
      notes.push(`最多 ${MAX_PAGES} 張，有 ${loaded.length - count} 張沒放`);
    toast({
      title: count ? `加了 ${count} 張圖` : '沒有加到圖',
      description: notes.join('。') || undefined,
      tone: notes.length ? 'warning' : 'success',
    });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="每一張" persistKey="holo-popup:pages">
        <PickList
          aria-label="每一張的清單"
          data-testid="popup-list"
          items={pages}
          selectedId={page.id}
          onSelect={(id) =>
            tool.edit((d) => {
              d.current = Math.max(
                0,
                d.pages.findIndex((p) => p.id === id),
              );
            })
          }
          onItems={(fn) =>
            tool.edit((d) => {
              const id = d.pages[d.current]?.id;
              fn(d.pages);
              const at = d.pages.findIndex((p) => p.id === id);
              d.current = at < 0 ? Math.min(d.current, d.pages.length - 1) : at;
            })
          }
          create={() => contentPage('blank')}
          name={pageName}
          meta={(p) => (p.kind === 'image' ? '圖' : '面板')}
          min={1}
          max={MAX_PAGES}
          addLabel="加一張面板"
          removeLabel="刪掉這一張"
        />
        <Field label="加一張現成的">
          <Chips
            aria-label="加一張現成的"
            disabled={full}
            items={CONTENTS.filter((c) => c.id !== 'blank').map((c) => ({
              value: c.id,
              label: c.name,
            }))}
            onPick={(id) =>
              tool.edit((d) => {
                d.current = d.pages.length;
                d.pages.push(contentPage(id));
              })
            }
          />
        </Field>
        <FileDrop
          label="放已經做好的圖，可以一次很多張"
          hint="每張各做成一個檔案；透明的邊會自動裁掉。"
          multiple
          compact
          /* 下面還有一格可以貼圖時，貼上的圖給那一格 */
          paste={page.kind === 'image' || page.slot === 'image' ? 'off' : 'document'}
          disabled={full}
          onFiles={(files) => void add(files)}
        />
      </Section>
      <Section title="這一張" persistKey="holo-popup:page">
        <Segmented<Page['kind']>
          aria-label="這一張是"
          fullWidth
          value={page.kind}
          onValueChange={(v) =>
            tool.edit((d) => {
              const q = d.pages[d.current];
              if (q) q.kind = v;
            })
          }
          options={[
            { value: 'panel', label: '打字做面板' },
            { value: 'image', label: '整張用自己的圖' },
          ]}
        />
        {page.kind === 'image' ? (
          <Field label="圖片">
            <DocImage assets={assets} value={page.image} onChange={setImage} />
          </Field>
        ) : (
          <PanelFields />
        )}
        <F.Text
          label="檔名"
          placeholder={pageName({ ...page, name: '' }, current)}
          maxLength={LIMITS.name}
          {...on('name')}
        />
      </Section>
    </div>
  );
}

/* ---------- 外觀 ---------- */
function FontField({ label, pick }: { label: string; pick: 'titleFont' | 'font' | 'codeFont' }) {
  const value = tool.use((d) => d[pick]);
  return (
    <Field label={label}>
      <FontPicker
        value={value}
        previewText={pick === 'codeFont' ? 'SECTOR 07-A' : '第七區已經封鎖'}
        onChange={(v: FontValue) =>
          tool.edit((d) => {
            d[pick] = { ...v };
          })
        }
      />
    </Field>
  );
}
const color = (key: keyof Colors, label: string) => (
  <F.Color
    label={label}
    get={(v) => v.colors[key]}
    set={(v, c) => {
      v.colors[key] = c;
    }}
  />
);

export function LookTab() {
  const frame = tool.use((d) => d.frame);
  const pattern = tool.use((d) => d.pattern);
  const image = tool.use((d) => (d.pages[d.current] ?? d.pages[0]!).kind === 'image');
  const drawFrame = useThumb<FrameId>(frameOf);
  const colors = tool.use((d) => d.colors);
  /* 花紋在成品裡很淡，縮圖畫深一點 */
  const patternThumb = useCallback(
    (ctx: CanvasRenderingContext2D, id: PatternId) => {
      ctx.fillStyle = colors.base;
      ctx.fillRect(0, 0, THUMB_W, THUMB_H);
      drawPattern(ctx as Ctx, id, { w: THUMB_W, h: THUMB_H, u: 1.2, c: colors, glow: 0 }, 3);
    },
    [colors],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {image ? (
        <Notice tone="info">現在這一張是自己的圖，只用到主色、寬度與四周留的邊。</Notice>
      ) : null}
      <Section title="外框" persistKey="holo-popup:frame">
        <ThumbChoice<FrameId>
          aria-label="外框"
          options={opts(FRAMES, FRAME_LABEL)}
          value={frame}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.frame = v;
            })
          }
          draw={drawFrame}
          thumbWidth={THUMB_W}
          thumbHeight={THUMB_H}
          animate={false}
        />
      </Section>
      <Section title="顏色" persistKey="holo-popup:colors">
        {color('main', '主色（光與線）')}
        {color('sub', '配色')}
        {color('base', '底色')}
        {color('ink', '內文')}
        {color('alert', '警告')}
        <F.Slide label="底的不透明度" min={0} max={100} unit="%" {...F.on('fill')} />
        <F.Slide label="發光" min={0} max={200} unit="%" {...F.on('glow')} />
      </Section>
      <Section title="花紋" persistKey="holo-popup:pattern">
        <ThumbChoice<PatternId>
          aria-label="花紋"
          options={opts(PATTERNS, PATTERN_LABEL)}
          value={pattern}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.pattern = v;
            })
          }
          draw={patternThumb}
          thumbWidth={THUMB_W}
          thumbHeight={THUMB_H}
          animate={false}
        />
        <F.Slide label="花紋深淺" min={20} max={400} unit="%" {...F.on('grain')} />
      </Section>
      <Section title="尺寸" persistKey="holo-popup:size">
        <F.Slide
          label="寬度"
          hint="自己的圖比這個小時不會放大。"
          min={240}
          max={1200}
          step={10}
          unit="px"
          {...F.on('width')}
        />
        <F.Pick label="面板的比例" {...F.on('ratio')} options={opts(RATIOS, RATIO_LABEL)} />
        <F.Slide label="字的大小" min={60} max={180} unit="%" {...F.on('size')} />
        <F.Slide
          label="四周留的邊"
          hint="給光暈用的；0 是剛好貼齊。"
          min={0}
          max={20}
          unit="%"
          {...F.on('margin')}
        />
      </Section>
      <Section title="字型" persistKey="holo-popup:fonts">
        <FontField label="標題" pick="titleFont" />
        <FontField label="內文" pick="font" />
        <FontField label="小標與編號" pick="codeFont" />
      </Section>
    </div>
  );
}

/* ---------- 動態 ---------- */
export function MotionTab() {
  const opening = tool.use((d) => d.opening);
  const speed = tool.use((d) => d.speed);
  const draw = useThumb<OpeningId>(openingOf, 0.62);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="怎麼打開" persistKey="holo-popup:opening">
        <ThumbChoice<OpeningId>
          aria-label="怎麼打開"
          options={opts(OPENINGS, OPENING_LABEL)}
          value={opening}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.opening = v;
            })
          }
          draw={draw}
          thumbWidth={THUMB_W}
          thumbHeight={THUMB_H}
          period={2.4}
        />
        <Field label="速度">
          <Segmented<string>
            fullWidth
            value={`${speed}`}
            onValueChange={(v) =>
              tool.edit((d) => {
                d.speed = Number(v);
              })
            }
            options={[
              { value: '50', label: '慢' },
              { value: '100', label: '一般' },
              { value: '150', label: '快' },
            ]}
          />
        </Field>
        <F.Slide label="自訂速度" min={25} max={200} step={5} unit="%" {...F.on('speed')} />
        <F.Switch label="字一行一行打出來" hint="面板打開後才開始打。" {...F.on('typing')} />
      </Section>
      <Section title="打開之後" persistKey="holo-popup:after">
        <F.Slide
          label="停多久"
          min={0.1}
          max={10}
          step={0.1}
          unit="秒"
          get={(d) => d.hold / 10}
          set={(d, v) => {
            d.hold = Math.round(v * 10);
          }}
        />
        <F.Pick label="停住時" {...F.on('idle')} options={opts(IDLES, IDLE_LABEL)} />
        <F.Pick label="最後" {...F.on('closing')} options={opts(CLOSINGS, CLOSING_LABEL)} />
        <F.Switch
          label="一直重播"
          hint="當切入用時打開；關著就播一次，停在最後一格。"
          {...F.on('repeat')}
        />
      </Section>
      <Section title="投影的感覺" persistKey="holo-popup:feel">
        <F.Slide label="雜訊錯位" min={0} max={200} unit="%" {...F.on('glitch')} />
        <F.Slide label="紅藍錯位" min={0} max={200} unit="%" {...F.on('split')} />
        <F.Slide label="展開時的掃描線" min={0} max={200} unit="%" {...F.on('scan')} />
        <F.Slide label="一直留著的掃描線" min={0} max={100} unit="%" {...F.on('keep')} />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種雜訊
        </Button>
      </Section>
    </div>
  );
}
