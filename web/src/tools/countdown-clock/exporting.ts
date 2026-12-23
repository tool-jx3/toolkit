/** 輸出：OBS 用的網址、控制面板的網址、不用網路的單檔 HTML、動圖。畫面都是 clock/ 的同一份程式 */
import { safeFileName } from '@/core/files';
import { googleFontSubsetCss } from '@/core/fonts';
import { scriptJson, standaloneDocument, styleText } from '@/core/interactive';
import type { PictureClip } from '@/ui/PictureMotion';
import { addressHash, PANEL_HASH } from './clock/address';
import { drawClock } from './clock/draw';
import { makeKit } from './clock/kit';
import { goalOf, runClock } from './clock/run';
import { PAINTERS } from './clock/scenes';
import { type ClockSpec, charsOf, lookOf, SHAPES } from './clock/spec';
import { S } from './strings';

/** clock.html 在工具頁的旁邊 */
function pageUrl(href: string): string {
  const u = new URL('clock.html', href);
  u.hash = '';
  u.search = '';
  return u.href;
}
export const clockUrl = (s: ClockSpec, href: string = location.href): string =>
  pageUrl(href) + addressHash(s);
export const panelUrl = (href: string = location.href): string => pageUrl(href) + PANEL_HASH;

const kit = makeKit();
/** 畫剩下 left 秒的那一格 */
export function paintAt(
  c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  s: ClockSpec,
  left: number,
  clock: string,
): void {
  drawClock(kit, c, SHAPES[s.shape], s, lookOf(s), PAINTERS[s.scene], { left, clock, test: false });
}
const two = (n: number) => String(n).padStart(2, '0');
export const clockText = (ms: number): string => {
  const d = new Date(ms);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
};

/** 歸零前 before 秒到歸零後 tail 秒。只看得到一部分的設定（剩幾分鐘才出現、之後消失）在這裡不算 */
export function clockClip(spec: ClockSpec, before: number, tail: number): PictureClip {
  const s = { ...spec, from: 0, after: 0 };
  const goal = goalOf(s.at, s.zone);
  return {
    width: SHAPES[s.shape].w,
    height: SHAPES[s.shape].h,
    duration: before + tail,
    loop: false,
    frame: () => ({ width: 1, height: 1, items: [] }),
    render: (c, t) => paintAt(c, s, before - t, s.now ? clockText(goal + (t - before) * 1000) : ''),
  };
}

export async function offlineHtml(s: ClockSpec): Promise<{ html: string; missing: boolean }> {
  const look = lookOf(s);
  const { family, weight, web } = look.font;
  const fonts = web
    ? await googleFontSubsetCss(family, new Map([[weight, charsOf(s)]]), { space: true })
    : '';
  const parts = [
    `size:${scriptJson(SHAPES[s.shape])}`,
    `look:${scriptJson(look)}`,
    `kit:(${makeKit.toString()})()`,
    `paint:${PAINTERS[s.scene].toString()}`,
    `draw:${drawClock.toString()}`,
    `goal:${goalOf.toString()}`,
    'channel:null',
  ].join(',\n');
  return {
    missing: fonts === null,
    html: standaloneDocument({
      title: S.name,
      css: styleText(
        `html,body{margin:0;overflow:hidden;background:transparent}canvas{display:block;width:100vw;height:100vh}${fonts ?? ''}`,
      ),
      body: `<canvas></canvas>\n<script>\n(${runClock.toString()})(document.querySelector("canvas"),${scriptJson(s)},{${parts}});\n</script>`,
    }),
  };
}
export const fileBase = (s: ClockSpec): string =>
  safeFileName(s.big.trim() ? `${S.name}-${s.big.trim()}` : S.name);
