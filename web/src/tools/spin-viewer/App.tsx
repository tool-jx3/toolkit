/** 旋轉立繪：放立繪、三視圖或轉圈的影片，做成可以用手指轉一圈的角色。規格：docs/refactor/specs/spin-viewer.md */
import { Copy } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type AssetImageRef, addImageFile } from '@/core/assets';
import { copyText } from '@/core/files';
import { canvasToBlob, loadImage } from '@/core/image';
import { mountSpin, type SpinConfig, type SpinLive, spinCss } from '@/core/spin/player';
import { paintSpin, spinRules } from '@/core/spin/rules';
import type { Picture } from '@/core/vector';
import { PRESET_BY_ID } from '@/tools/chara-prompt/presets';
import { drawChara, THUMB_W, thumbHeight } from '@/tools/chara-prompt/thumbs';
import { Button, ExportPanel, Field, Notice, Section, Slider, useToast } from '@/ui';
import { ThumbButton } from '@/ui/ChibiFields';
import { exportClipMovie } from '@/ui/clipMovie';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { ImageDrop } from '@/ui/ImageDrop';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { Segmented } from '@/ui/Segmented';
import {
  type ArtState,
  lookOf,
  type SpinArt,
  spinClip,
  stillAt,
  useSpinArt,
  usesFrames,
} from './art';
import { buildHtml, htmlFileName, spinConfig } from './exporting';
import { FilmPanel } from './FilmPanel';
import {
  assets,
  CAST,
  COUNTS,
  HEIGHTS,
  imageIds,
  MAX_FACES,
  SIDES,
  type Side,
  type SpinDoc,
  tool,
  uid,
} from './model';
import { cut, prepared, splitSheet } from './pictures';
import { PROMPTS, S, SIDE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
/** 檢視器直接拿畫布；改設定重新掛上時接著轉 */
const live: SpinLive = {
  frames: [],
  faces: [],
  angle: 0,
  playing: null,
  speed: 1,
  fade: null,
  face: -1,
};
const libs = { rules: spinRules, paint: paintSpin, live };
const mount = (root: HTMLElement, c: SpinConfig) => mountSpin(root, c, libs);

const onSolid = <K extends keyof SpinDoc['solid']>(k: K) => ({
  get: (d: SpinDoc): SpinDoc['solid'][K] => d.solid[k],
  set: (d: SpinDoc, v: SpinDoc['solid'][K]) => {
    d.solid[k] = v;
  },
});

/* ---------- 素材 ---------- */
const TH = thumbHeight('whole');
function CastPicker() {
  const who = tool.use((d) => d.who);
  const own = tool.use((d) => !!d.solid.front);
  const draws = useMemo(
    () =>
      CAST.map(
        (id) => (ctx: CanvasRenderingContext2D) => drawChara(ctx, PRESET_BY_ID.get(id)!.chara),
      ),
    [],
  );
  return (
    <Section
      title="先用內建的人物試"
      description="放了自己的正面圖就換成自己的。"
      persistKey="spin-viewer:cast"
      defaultOpen={!own}
      summary={PRESET_BY_ID.get(who)!.chara.name}
    >
      <ul className="m-0 grid max-h-72 list-none grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2 overflow-y-auto p-0.5">
        {CAST.map((id, i) => (
          <li key={id} className="min-w-0">
            <ThumbButton
              label={PRESET_BY_ID.get(id)!.chara.name}
              draw={draws[i]!}
              width={THUMB_W}
              height={TH}
              pressed={!own && id === who}
              onClick={() =>
                tool.edit((d) => {
                  d.who = id;
                  for (const k of SIDES) d.solid[k] = null;
                })
              }
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}

const ORDERS = {
  'front-side-back': '正面、側面、背面',
  'front-back-side': '正面、背面、側面',
  'side-front-back': '側面、正面、背面',
  'front-x-side-back': '正面、斜前方、側面、背面',
} as const;
type Order = keyof typeof ORDERS;
function SheetDrop() {
  const toast = useToast();
  const [order, setOrder] = useState<Order>('front-side-back');
  const split = async (file: File) => {
    const d = tool.now();
    try {
      const img = await loadImage(file);
      const { canvas, state } = prepared(img, true, d.tolerance, 3000);
      img.close();
      if (state === 'busy') throw new Error('背景不是單一顏色，切不開。請用白底或去背的三視圖。');
      const people = splitSheet(canvas);
      const roles = order.split('-');
      if (people.length < 2)
        throw new Error('只找到一個人。人和人之間要有空白，或改成一張一張放。');
      const got: Partial<Record<Side, AssetImageRef>> = {};
      for (const [i, r] of people.entries()) {
        const role = roles[i];
        if (role !== 'front' && role !== 'side' && role !== 'back') continue;
        const blob = await canvasToBlob(cut(canvas, r), 'image/png');
        const name = `${SIDE_LABEL[role]}（${file.name}）`;
        got[role] = (await addImageFile(assets, blob, { name, maxSide: 1600 })).ref;
      }
      if (!got.front) throw new Error('照這個順序找不到正面，請換一個順序。');
      tool.edit((doc) => {
        for (const k of SIDES) doc.solid[k] = got[k] ?? null;
      });
      toast({
        title: `切成 ${people.length} 個人，用了${SIDES.filter((k) => got[k])
          .map((k) => SIDE_LABEL[k])
          .join('、')}`,
        tone: 'success',
      });
    } catch (e) {
      toast({
        title: '這張三視圖沒有切開',
        description: e instanceof Error ? e.message : `讀不了「${file.name}」。`,
        tone: 'danger',
      });
    }
  };
  return (
    <Section title="一張三視圖" persistKey="spin-viewer:sheet" defaultOpen={false}>
      <Field label="由左到右是">
        <Segmented<Order>
          value={order}
          onValueChange={setOrder}
          columns={1}
          options={(Object.keys(ORDERS) as Order[]).map((value) => ({
            value,
            label: ORDERS[value],
          }))}
        />
      </Field>
      <ImageDrop
        label="拖放三視圖"
        aria-label="三視圖"
        hint="白底或去背，人和人之間要有空白。"
        paste="off"
        compact
        onFiles={([f]) => (f ? split(f) : undefined)}
      />
    </Section>
  );
}
function Drop({ k }: { k: Side }) {
  const value = tool.use((d) => d.solid[k]);
  return (
    <Field
      label={k === 'front' ? '正面' : `${SIDE_LABEL[k]}（選填）`}
      hint={
        k === 'side'
          ? '有了側面，前後的厚度就照它的。'
          : k === 'back'
            ? '沒有的話，背後用邊緣的顏色塗滿。'
            : undefined
      }
    >
      <DocImage
        cutout
        assets={assets}
        value={value}
        label={`拖放${k === 'front' ? '或貼上' : ''}「${SIDE_LABEL[k]}」`}
        onChange={(v) =>
          tool.edit((d) => {
            d.solid[k] = v;
          })
        }
      />
    </Field>
  );
}
function SolidPanel() {
  const { front, side, back } = tool.use((d) => d.solid);
  const lost = !front && (side || back);
  return (
    <>
      <Section title="立繪" description="去背的全身圖最好。" persistKey="spin-viewer:solid">
        <Drop k="front" />
        <Drop k="side" />
        {side && (
          <F.Seg
            label="側面的臉朝"
            {...onSolid('faces')}
            options={[
              { value: 'left', label: '左邊' },
              { value: 'right', label: '右邊' },
            ]}
          />
        )}
        <Drop k="back" />
        {front && !side && !back && (
          <Notice>
            只有正面時，側面和背面是猜的。想自然一點，可以到「畫面」選「只在正面左右擺」。
          </Notice>
        )}
        {lost && <Notice tone="warning">還沒有正面的圖，所以先顯示內建的人物。</Notice>}
      </Section>
      <SheetDrop />
      <CastPicker />
      <Section title="立體的樣子" persistKey="spin-viewer:shape" defaultOpen={!!front}>
        <p className="m-0 text-sm text-muted">{S.solidNote}</p>
        {front && !side && (
          <F.Slide
            label="鼓多厚"
            hint="太厚像氣球，太薄像紙板。"
            unit="%"
            min={10}
            max={150}
            {...onSolid('thick')}
          />
        )}
        {front && !back && (
          <F.Seg
            label="背後"
            {...onSolid('rear')}
            options={[
              { value: 'fill', label: '用邊緣的顏色塗滿' },
              { value: 'same', label: '和正面一樣' },
            ]}
          />
        )}
        <F.Slide
          label="轉軸往右移"
          hint="拿著長武器、身體不在正中間時調。"
          unit="%"
          min={-30}
          max={30}
          {...onSolid('axis')}
        />
        <F.Slide label="轉過去的面變暗" unit="%" min={0} max={100} {...onSolid('shade')} />
      </Section>
    </>
  );
}
function PromptPanel() {
  const toast = useToast();
  const copy = async (text: string) => {
    const ok = await copyText(text);
    toast(
      ok
        ? { title: '已複製提示詞', tone: 'success' }
        : { title: '複製失敗，請自己選取文字', tone: 'danger' },
    );
  };
  return (
    <Section
      title="沒有三視圖或轉圈影片"
      description="這裡不會幫你畫圖。把立繪和提示詞交給外部的 AI 做好，再放回來。"
      persistKey="spin-viewer:prompt"
      defaultOpen={false}
    >
      {(
        [
          ['sheet', '畫三視圖（圖片生成 AI）'],
          ['film', '做轉圈影片（影片生成 AI）'],
        ] as const
      ).map(([k, label]) => (
        <div key={k} className="flex min-w-0 flex-col gap-2">
          <h4 className="m-0 text-sm font-semibold">{label}</h4>
          <p className="m-0 rounded-md bg-surface-2 p-3 text-sm">{PROMPTS[k]}</p>
          <Button icon={<Copy />} onClick={() => void copy(PROMPTS[k])}>
            複製「{label.slice(0, label.indexOf('（'))}」的提示詞
          </Button>
        </div>
      ))}
    </Section>
  );
}
function SourceTab() {
  const source = tool.use((d) => d.source);
  const key = tool.use((d) => d.key);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <F.Seg
        label="用什麼做"
        {...F.on('source')}
        columns={1}
        options={[
          { value: 'solid', label: '一到三張立繪' },
          { value: 'frames', label: '轉圈影片或很多張圖' },
        ]}
      />
      {source === 'solid' ? <SolidPanel /> : <FilmPanel />}
      <Section title="背景" persistKey="spin-viewer:key">
        <F.Switch label="去掉素色的背景" hint="已經去背的圖不受影響。" {...F.on('key')} />
        {key && (
          <F.Slide
            label="去掉多少"
            hint={
              source === 'frames'
                ? '邊緣還有白邊就調大。改了要按「照現在的設定重做」。'
                : '邊緣還有白邊就調大，衣服被去掉就調小。'
            }
            min={0}
            max={40}
            {...F.on('tolerance')}
          />
        )}
      </Section>
      <PromptPanel />
    </div>
  );
}

/* ---------- 表情 ---------- */
function FaceTab() {
  const faces = tool.use((d) => d.faces);
  const [id, setId] = useState<string | null>(null);
  const n = pickedIndex(faces, id);
  const face = faces[n];
  return (
    <Section
      title="表情"
      description="正面的差分圖。點一下角色就換下一個，轉開時變回原本的樣子。"
      persistKey="spin-viewer:faces"
    >
      <PickList
        aria-label="表情"
        items={faces}
        selectedId={face?.id ?? null}
        onSelect={setId}
        onItems={(fn) => tool.edit((d) => fn(d.faces))}
        create={() => ({ id: uid(), name: `表情 ${faces.length + 1}`, image: null })}
        name={(f) => f.name || '（沒有名字）'}
        meta={(f) => (f.image ? '' : '還沒放圖')}
        max={MAX_FACES}
        addLabel="加一個表情"
        removeLabel="刪掉這個表情"
        empty="還沒有表情。"
      />
      {face && (
        <>
          <F.Text
            label="表情的名字"
            maxLength={12}
            get={(d) => d.faces[n]?.name ?? ''}
            set={(d, v) => {
              if (d.faces[n]) d.faces[n].name = v;
            }}
          />
          <Field label="圖" hint="全身的正面，會放大縮小到和正面一樣高。">
            <DocImage
              cutout
              assets={assets}
              value={face.image}
              label="拖放或貼上差分圖"
              onChange={(v) =>
                tool.edit((d) => {
                  if (d.faces[n]) d.faces[n].image = v;
                })
              }
            />
          </Field>
        </>
      )}
    </Section>
  );
}

/* ---------- 怎麼轉、畫面 ---------- */
function LookTab() {
  const range = tool.use((d) => d.range);
  const backOn = tool.use((d) => d.backOn);
  const frames = tool.use(usesFrames);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="轉動" persistKey="spin-viewer:play">
        <F.Seg
          label="範圍"
          hint="只有正面的圖時，左右擺比較自然。"
          {...F.on('range')}
          options={[
            { value: 'full', label: '轉一整圈' },
            { value: 'swing', label: '只在正面左右擺' },
          ]}
        />
        {range === 'swing' && (
          <F.Slide label="左右各幾度" unit="°" min={10} max={90} step={5} {...F.on('swing')} />
        )}
        <F.Switch label="打開就自動轉" {...F.on('auto')} />
        <F.Slide
          label="一圈幾秒"
          hint="檢視器 1 倍速的時候。"
          unit="秒"
          min={2}
          max={60}
          {...F.on('seconds')}
        />
        <F.Switch
          label="兩張之間淡入淡出"
          hint="張數少的時候會看到疊影，可以關掉。"
          {...F.on('fade')}
        />
      </Section>
      <Section title="畫面" persistKey="spin-viewer:look">
        <F.Text
          label="角色的名字"
          hint="檔名和網頁標題用，不會出現在畫面上。"
          maxLength={40}
          {...F.on('title')}
        />
        <F.Switch label="腳下的影子" {...F.on('shadow')} />
        <F.Switch label="角色後面加底色" {...F.on('backOn')} />
        {backOn && <F.Color label="底色" {...F.on('back')} />}
        <F.Color label="網頁的底色" hint="匯出的 HTML 用。" {...F.on('page')} />
      </Section>
      <Section title="清晰度" persistKey="spin-viewer:size">
        <F.Seg
          label="多高"
          {...F.on('height')}
          options={HEIGHTS.map((v) => ({ value: v, label: `${v} px` }))}
        />
        {!frames && (
          <F.Seg
            label="一圈做幾張"
            hint="越多越順，匯出的檔案也越大。"
            {...F.on('count')}
            options={COUNTS.map((v) => ({ value: v, label: `${v} 張` }))}
          />
        )}
      </Section>
    </div>
  );
}

/* ---------- 匯出 ---------- */
function MovieExport({ clip, name }: { clip: () => ReturnType<typeof spinClip>; name: string }) {
  return (
    <ExportPanel
      title="影片"
      formats={[
        { id: 'mp4', label: 'MP4', description: '有底色；剪輯軟體都能用。', animated: true },
        {
          id: 'webm',
          label: '透明 WebM',
          description: '背景透明，直接疊在別的影片上。',
          animated: true,
        },
      ]}
      defaultSettings={{ format: 'mp4', fps: 30, scale: 1 }}
      fpsOptions={[24, 30, 60]}
      scaleOptions={[1]}
      resetKey={clip}
      onExport={(s, ctx) => {
        const made = clip();
        return exportClipMovie(
          s.format === 'mp4' ? onColor(made, tool.now().page) : made,
          null,
          { format: s.format, fps: s.fps, name, fallback: S.name },
          ctx,
        );
      }}
    />
  );
}
/** MP4 沒有透明：沒加底色時鋪網頁的底色 */
const onColor = (clip: ReturnType<typeof spinClip>, color: string): typeof clip => ({
  ...clip,
  render(ctx, t) {
    clip.render?.(ctx, t);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, clip.width, clip.height);
    ctx.restore();
  },
});

/** 還沒做出第一張之前先放一個空的畫面，預覽的選項才不會一開始少幾個 */
const NONE: SpinArt = {
  count: 1,
  lo: 0,
  hi: 360,
  loop: true,
  width: 360,
  height: 720,
  box: { x: 0, y: 0, w: 360, h: 720 },
  foot: 0,
  frames: [null],
  home: 0,
  faces: [],
  parts: [],
};
const pictureOf = (c: HTMLCanvasElement): Picture => ({
  width: c.width,
  height: c.height,
  items: [{ type: 'image', source: c, x: 0, y: 0, w: c.width, h: c.height }],
});
/** 八個方向排成一張 */
function wheelPicture(art: SpinArt, d: SpinDoc): Picture {
  const list = spinRules(art).jumps;
  const cols = Math.min(4, list.length);
  const rows = Math.ceil(list.length / cols);
  const k = 480 / art.height;
  const [w, h] = [Math.round(art.width * k), 480];
  const look = lookOf(d, art);
  const dark = d.backOn;
  return {
    width: w * cols,
    height: (h + 34) * rows,
    background: dark ? d.back : undefined,
    items: list.flatMap((j, i) => {
      const x = (i % cols) * w;
      const y = Math.floor(i / cols) * (h + 34);
      return [
        {
          type: 'image' as const,
          source: stillAt(art, { ...look, back: '' }, j.angle),
          x,
          y,
          w,
          h,
        },
        {
          type: 'text' as const,
          x: x + w / 2,
          y: y + h + 16,
          text: j.label,
          size: 18,
          fill: '#6b7280',
          anchor: 'middle' as const,
        },
      ];
    }),
  };
}
function partsPicture(art: SpinArt): Picture {
  const gap = 40;
  let x = gap;
  const items: Picture['items'][number][] = [];
  let h = 1;
  for (const p of art.parts) {
    h = p.canvas.height;
    items.push(
      { type: 'image', source: p.canvas, x, y: gap, w: p.canvas.width, h },
      {
        type: 'text',
        x: x + p.canvas.width / 2,
        y: h + gap + 30,
        text: p.label,
        size: 22,
        fill: '#6b7280',
        anchor: 'middle',
      },
    );
    x += p.canvas.width + gap;
  }
  return { width: Math.max(480, x), height: h + gap * 2 + 30, items };
}

/** 做到哪裡了、哪裡有問題 */
function Below({ state, d, play }: { state: ArtState; d: SpinDoc; play: boolean }) {
  if (state.error) return <span className="text-danger">{state.error}</span>;
  if (state.progress < 1)
    return `正在做每個角度的圖 ${Math.round(state.progress * 100)}%，做好再匯出。`;
  if (d.source === 'frames' && !usesFrames(d)) return '還沒有影片或圖，先顯示用立繪做的樣子。';
  return play ? '左右拖角色就會轉。點一下角色後可以用左右鍵轉、空白鍵播放。' : null;
}

export function App() {
  const d = tool.use((x) => x);
  useAssetCleanup(tool, assets, imageIds);
  const state = useSpinArt(d);
  const { whenReady } = state;
  const now = state.live ?? NONE;
  const shown = state.ready ?? now;
  const [view, setView] = useState('play');
  const [angle, setAngle] = useState(0);
  const [every, setEvery] = useState<'eight' | 'all'>('eight');
  const name = d.title.trim() || S.name;

  live.frames = now.frames;
  live.faces = now.faces.filter((f) => !!f);
  const { title, auto, seconds, fade, page, faces, shadow, backOn, back } = d;
  /* 圖一張一張做好時檢視器自己會拿到，只有大小、張數、角度變了才重新掛上 */
  const { count, width, height, box, foot } = now;
  const shape = JSON.stringify([count, now.lo, now.hi, now.loop, width, height, box, foot]);
  const worn = now.faces.map((f) => (f ? 1 : 0)).join('');
  // biome-ignore lint/correctness/useExhaustiveDependencies: 跟著 shape、worn，不跟著每一張圖
  const config = useMemo(
    () => spinConfig({ title, auto, seconds, fade, page, faces, shadow, backOn, back }, now),
    [shape, worn, title, auto, seconds, fade, page, faces, shadow, backOn, back],
  );
  /* 設定改了「自動轉」「淡入淡出」時，檢視器照新的 */
  const first = useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在設定變的時候
  useEffect(() => {
    if (first.current) first.current = false;
    else live.playing = null;
  }, [auto]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  useEffect(() => {
    live.fade = null;
  }, [fade]);

  const build = useCallback(async () => buildHtml(tool.now(), await whenReady()), [whenReady]);
  const { clipSeconds } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: spinClip 只用到這些
  const clip = useMemo(() => spinClip(d, shown), [shown, clipSeconds, fade, shadow, backOn, back]);
  const lo = shown.lo;
  const hi = shown.loop ? shown.hi - 1 : shown.hi;
  const at = Math.min(hi, Math.max(lo, angle));
  // biome-ignore lint/correctness/useExhaustiveDependencies: 同上
  const views = useMemo(
    () => [
      {
        value: 'still',
        label: '停住的圖',
        name: `${name}_${Math.round(at)}度`,
        picture: () => pictureOf(stillAt(shown, lookOf(d, shown), at)),
      },
      {
        value: 'wheel',
        label: '八個方向',
        name: `${name}_八個方向`,
        picture: () => wheelPicture(shown, d),
      },
      ...(shown.parts.length
        ? [
            {
              value: 'parts',
              label: '用到的圖',
              name: `${name}_用到的圖`,
              picture: () => partsPicture(shown),
            },
          ]
        : []),
    ],
    [shown, name, at, shadow, backOn, back],
  );
  const bundle = {
    label: every === 'all' ? '每一張（ZIP）' : '每個方向各一張（ZIP）',
    pictures: () => {
      const look = lookOf(d, shown);
      const step =
        (shown.hi - shown.lo) / (shown.loop ? shown.count : Math.max(1, shown.count - 1));
      const list =
        every === 'all'
          ? shown.frames.map((_, i) => ({ angle: shown.lo + i * step, label: '' }))
          : spinRules(shown).jumps;
      return list.map((j, i) => ({
        name: `${name}_${String(i + 1).padStart(3, '0')}_${j.label || `${Math.round(j.angle)}度`}`,
        picture: pictureOf(stillAt(shown, look, j.angle)),
      }));
    },
  };
  return (
    <PictureToolShell<SpinDoc, SpinConfig>
      tool={tool}
      id="spin"
      name={S.name}
      title={d.title}
      usage={S.usage}
      files={files}
      pictureFonts={false}
      view={view}
      onView={(v) => {
        if (v === 'still') setAngle(Math.round(live.angle));
        setView(v);
      }}
      tabs={[
        { value: 'source', label: '素材', content: <SourceTab /> },
        { value: 'faces', label: '表情', content: <FaceTab /> },
        { value: 'look', label: '畫面', content: <LookTab /> },
      ]}
      play={{
        label: '檢視器',
        config,
        css: spinCss,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '一個檔案就能轉，不用連網。放進 OBS 的瀏覽器來源時只有角色，背景透明。',
        disabled: !!state.error,
        words: { section: '可以轉的網頁', button: '檢視器 HTML' },
      }}
      motion={{ label: '動圖', clip, fps: 20, fpsOptions: [12, 15, 20, 24, 30] }}
      views={views}
      bundle={bundle}
      options={
        <Field label="ZIP 裡放">
          <Segmented
            value={every}
            onValueChange={setEvery}
            options={[
              { value: 'eight', label: '每個方向各一張' },
              { value: 'all', label: `每一張（${shown.count} 張）` },
            ]}
          />
        </Field>
      }
      below={<Below state={state} d={d} play={view === 'play'} />}
      strip={
        view === 'still' ? (
          <Field label="角度">
            <Slider value={at} min={lo} max={hi} step={1} unit="°" onChange={setAngle} />
          </Field>
        ) : view === 'motion' ? (
          <F.Slide
            label={!shown.loop ? '動圖左右擺一次幾秒' : '動圖一圈幾秒'}
            hint="越長檔案越大。"
            unit="秒"
            min={1}
            max={20}
            step={0.5}
            {...F.on('clipSeconds')}
          />
        ) : undefined
      }
      output={
        <Section title="影片" persistKey="spin-viewer:movie" defaultOpen={false}>
          <MovieExport clip={() => clip} name={name} />
        </Section>
      }
    />
  );
}
