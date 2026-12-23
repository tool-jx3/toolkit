/**
 * 「後製」設定分頁（2026-12-23，`@/core/polish`）：整張圖畫好之後再疊的光、顏色、鏡頭與底片感。
 * 縮圖是把每一種後製套在目前這張圖上的樣子；文件用 `withPolish` 包過就能用。
 *
 *   const clip = usePolishedClip(raw, d.polish);          // 動畫：預覽與匯出都換成這個
 *   polishTab(tool, clipSample(raw))                      // 放在「匯出」前面的分頁
 *
 * `PictureToolShell` 的工具只要加 `polish={POLISH}`。
 */
import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  applyPolish,
  canPolish,
  normalizePolish,
  POLISH_PRESETS,
  type Polish,
  type PolishAmount,
  type PolishColor,
  type Polished,
  polishFinish,
  polishPreset,
  polishShows,
} from '@/core/polish';
import { drawPicture, type Picture, type PictureFinish } from '@/core/vector';
import { createDocFields } from './docFields';
import { Notice } from './Notice';
import type { PictureClip } from './PictureMotion';
import { Section } from './Section';
import { ThumbChoice } from './ThumbChoice';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 縮圖用的一張小圖：還沒加後製的樣子 */
export interface PolishSample {
  width: number;
  height: number;
  /** 畫在左上角、縮成 k 倍；ctx 已清空 */
  draw: (ctx: CanvasRenderingContext2D, k: number) => void;
}
export const pictureSample = (picture: Picture, finish?: PictureFinish): PolishSample => ({
  width: picture.width,
  height: picture.height,
  draw: (ctx, k) => {
    drawPicture(ctx, picture, k);
    finish?.(ctx, k);
  },
});
/** 動畫取其中一格（預設六成的地方：登場演完、還沒退場） */
export const clipSample = (clip: PictureClip, t = clip.duration * 0.6): PolishSample => ({
  width: clip.width,
  height: clip.height,
  draw: (ctx, k) => {
    if (!clip.render) {
      drawPicture(ctx, clip.frame(t), k);
      return;
    }
    ctx.setTransform(k, 0, 0, k, 0, 0);
    clip.render(ctx, t);
  },
});

/** 動畫加上後製：預覽、匯出都用回傳的這個；沒有後製時就是原來的 */
export function polishClip(clip: PictureClip, polish: Polish | undefined): PictureClip {
  if (!polishShows(polish)) return clip;
  const draw = (ctx: Ctx, t: number) => {
    if (clip.render) clip.render(ctx, t);
    else drawPicture(ctx, clip.frame(t), ctx.getTransform().a);
    applyPolish(ctx, polish, { time: t, duration: clip.duration });
  };
  return {
    ...clip,
    heavy: true,
    render: (ctx, t) => {
      ctx.save();
      draw(ctx, t);
      ctx.restore();
    },
  };
}
export const usePolishedClip = (clip: PictureClip, polish: Polish | undefined): PictureClip =>
  useMemo(() => polishClip(clip, polish), [clip, polish]);

/** 只用到文件工具的這三樣，自己管狀態的工具可以包一個 */
export type PolishTool<D extends Polished> = Pick<
  Parameters<typeof createDocFields<D>>[0],
  'use' | 'edit' | 'gesture'
>;

/** 除了後製以外的內容：只調後製時傳回同一個物件，底圖、縮圖都不用重畫 */
export function usePictureDoc<D extends Polished>(tool: Pick<PolishTool<D>, 'use'>): D {
  const last = useRef<D | null>(null);
  const doc = tool.use((d) => {
    const old = last.current;
    return old && sameButPolish(old, d) ? old : d;
  });
  useEffect(() => {
    last.current = doc;
  }, [doc]);
  return doc;
}
function sameButPolish<D extends Polished>(a: D, b: D): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof D>;
  keys.delete('polish');
  for (const k of keys) if (!Object.is(a[k], b[k])) return false;
  return true;
}

const NONE = 'none';
const CHOICES = [
  { value: NONE, label: '沒有' },
  ...POLISH_PRESETS.map((p) => ({ value: p.id, label: p.name, description: p.note })),
];
const THUMB = 208;
/** 滑鼠停在縮圖上時，光與浮塵幾秒動一輪 */
const LOOP = 6;

type Row =
  | { amount: PolishAmount; label: string; hint?: string }
  | { color: PolishColor; label: string };
const LIGHT: readonly Row[] = [
  { amount: 'lamp', label: '光源' },
  { color: 'light', label: '光的顏色' },
  { amount: 'rays', label: '放射光線' },
  { amount: 'streak', label: '橫向耀光' },
  { amount: 'glow', label: '光暈' },
  { amount: 'glowSize', label: '光暈範圍' },
  { amount: 'cutoff', label: '多亮才發光', hint: '光暈、光線與耀光都從這麼亮的地方散出來。' },
];
const COLOR: readonly Row[] = [
  { amount: 'tone', label: '染色' },
  { color: 'shade', label: '暗部的顏色' },
  { amount: 'dark', label: '壓暗' },
];
const AIR: readonly Row[] = [
  { amount: 'haze', label: '彩色光霧' },
  { color: 'hazeA', label: '光霧顏色 1' },
  { color: 'hazeB', label: '光霧顏色 2' },
  { amount: 'leak', label: '漏光' },
  { amount: 'dust', label: '浮塵' },
  { amount: 'ripple', label: '水波' },
];
const LENS: readonly Row[] = [
  { amount: 'shift', label: '紅藍錯位' },
  { amount: 'focus', label: '邊緣失焦' },
  { amount: 'vignette', label: '暗角' },
  { amount: 'grain', label: '底片顆粒' },
];

export function PolishPanel<D extends Polished>({
  tool,
  sample,
  note,
}: {
  tool: PolishTool<D>;
  /** 用 useMemo 記住 */
  sample: PolishSample;
  /** 哪些輸出沒有後製（向量檔、給玩家的 HTML…） */
  note?: ReactNode;
}) {
  const F = useMemo(
    () => createDocFields<D>(tool as Parameters<typeof createDocFields<D>>[0]),
    [tool],
  );
  const polish = tool.use((d) => d.polish);
  const k = Math.min(1, THUMB / Math.max(sample.width, sample.height));
  const w = Math.max(1, Math.round(sample.width * k));
  const h = Math.max(1, Math.round(sample.height * k));
  /* 底圖只畫一次，每種後製都從它開始 */
  const base = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) sample.draw(ctx, k);
    return canvas;
  }, [sample, w, h, k]);
  /* 第一次畫的先放底圖，再一格一格補上後製：沒有顯示卡加速的電腦一次畫完會卡住 */
  const jobs = useMemo(() => {
    const waiting = new Map<string, () => void>();
    return { base, waiting, seen: new Set<string>() };
  }, [base]);
  useEffect(() => {
    let raf = 0;
    const next = () => {
      const [id, job] = jobs.waiting.entries().next().value ?? [];
      if (id === undefined || !job) return;
      jobs.waiting.delete(id);
      job();
      raf = requestAnimationFrame(next);
    };
    raf = requestAnimationFrame(next);
    return () => cancelAnimationFrame(raf);
  }, [jobs]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: string, t: number) => {
      ctx.drawImage(jobs.base, 0, 0);
      const polish = polishPreset(id)?.polish;
      if (!polish) return;
      const paint = () => applyPolish(ctx, polish, { time: t * LOOP, duration: LOOP });
      if (jobs.seen.has(id)) {
        jobs.waiting.delete(id);
        paint();
        return;
      }
      jobs.seen.add(id);
      jobs.waiting.set(id, paint);
    },
    [jobs],
  );
  const row = (r: Row) =>
    'amount' in r ? (
      <F.Slide
        key={r.amount}
        label={r.label}
        hint={r.hint}
        get={(d) => d.polish?.[r.amount] ?? 0}
        set={(d, v) => {
          if (d.polish) d.polish[r.amount] = v;
        }}
        min={0}
        max={100}
        unit="%"
      />
    ) : (
      <F.Color
        key={r.color}
        label={r.label}
        get={(d) => d.polish?.[r.color] ?? '#ffffff'}
        set={(d, v) => {
          if (d.polish) d.polish[r.color] = v;
        }}
      />
    );
  const slide = (
    key: 'amount' | 'x' | 'y' | 'contrast' | 'saturation',
    label: string,
    min: number,
    max: number,
  ) => (
    <F.Slide
      label={label}
      get={(d) => d.polish?.[key] ?? 0}
      set={(d, v) => {
        if (d.polish) d.polish[key] = v;
      }}
      min={min}
      max={max}
      unit="%"
    />
  );
  if (!canPolish())
    return (
      <Notice tone="warning">
        這個瀏覽器不能加後製（要用 WebGL2）。請更新瀏覽器，或在瀏覽器設定打開「硬體加速」。
      </Notice>
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ThumbChoice
        aria-label="後製風格"
        options={CHOICES}
        value={polish ? polish.preset || 'custom' : NONE}
        onValueChange={(id) =>
          tool.edit((d) => {
            const next = normalizePolish(polishPreset(id)?.polish);
            if (next) d.polish = next;
            else delete d.polish;
          })
        }
        draw={draw}
        thumbWidth={w}
        thumbHeight={h}
        period={LOOP}
      />
      {note ? <p className="m-0 text-sm text-muted">{note}</p> : null}
      {polish ? (
        <>
          {slide('amount', '整體強度', 0, 150)}
          <Section title="光" defaultOpen={false} persistKey="polish:light">
            {slide('x', '光源左右', -20, 120)}
            {slide('y', '光源上下', -20, 120)}
            {LIGHT.map(row)}
          </Section>
          <Section title="顏色" defaultOpen={false} persistKey="polish:color">
            {COLOR.map(row)}
            {slide('contrast', '對比', -50, 50)}
            {slide('saturation', '鮮豔', -100, 100)}
          </Section>
          <Section title="空氣" defaultOpen={false} persistKey="polish:air">
            {AIR.map(row)}
          </Section>
          <Section title="鏡頭與底片" defaultOpen={false} persistKey="polish:lens">
            {LENS.map(row)}
          </Section>
        </>
      ) : null}
    </div>
  );
}

/** 設定分頁的一頁 */
export const polishTab = <D extends Polished>(
  tool: PolishTool<D>,
  sample: PolishSample,
  note?: ReactNode,
) => ({
  value: 'polish',
  label: '後製',
  content: <PolishPanel tool={tool} sample={sample} note={note} />,
});

function ShellPolishTab({
  tool,
  picture,
  finish,
  clip,
}: {
  tool: PolishTool<Polished>;
  picture: Picture;
  finish?: PictureFinish;
  /** 正在看動畫時用動畫的一格 */
  clip?: PictureClip;
}) {
  const sample = useMemo(
    () => (clip ? clipSample(clip) : pictureSample(picture, finish)),
    [clip, picture, finish],
  );
  return <PolishPanel tool={tool} sample={sample} />;
}

/** 給 `PictureToolShell` 的 `polish`：由工具傳進去，沒用到的工具就不會載到後製的程式 */
export const POLISH = { Tab: ShellPolishTab, finish: polishFinish, clip: polishClip };
export type PolishKit = typeof POLISH;
