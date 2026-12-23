/** 會動的純文字網頁：真的字，可以選取、放大都清楚。mount 要自給自足（會整個放進匯出的 HTML） */
export interface PlayConfig {
  frames: string[];
  fps: number;
  cols: number;
  /** 一格的寬 ÷ 高 */
  ratio: number;
  color: string;
  color2: string;
  back: string;
  glow: number;
  bold: boolean;
  label: string;
}
export const playCss = (s: string): string => `
${s}{overflow:hidden;border-radius:10px;container-type:inline-size}
${s} pre{margin:0;padding:2cqw;white-space:pre;overflow:hidden;font-variant-ligatures:none;letter-spacing:0;text-align:left}
`;
export function mountPlay(root: HTMLElement, c: PlayConfig): { destroy(): void } {
  const pre = document.createElement('pre');
  root.replaceChildren(pre);
  root.style.background = c.back;
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', c.label);
  const wide = c.ratio > 0.8;
  const s = pre.style;
  s.fontFamily = wide
    ? '"Noto Sans TC","PingFang TC","Microsoft JhengHei",monospace'
    : '"Cascadia Mono",Consolas,Menlo,"DejaVu Sans Mono",monospace';
  /* 字級照框的寬度算：一行剛好放得下 */
  const em = wide ? 1 : 0.602;
  s.fontSize = `${(95 / (c.cols * em)).toFixed(4)}cqw`;
  s.lineHeight = String(+(em / c.ratio).toFixed(3));
  s.fontWeight = c.bold ? '700' : '400';
  s.color = 'transparent';
  s.backgroundImage = `linear-gradient(${c.color},${c.color2})`;
  s.backgroundClip = 'text';
  s.setProperty('-webkit-background-clip', 'text');
  if (c.glow) s.filter = `drop-shadow(0 0 ${(c.glow / 100).toFixed(2)}em ${c.color})`;
  pre.textContent = c.frames[0] ?? '';
  let timer = 0;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (c.frames.length > 1 && !still) {
    const start = performance.now();
    let last = 0;
    const tick = () => {
      const n = Math.floor(((performance.now() - start) / 1000) * c.fps) % c.frames.length;
      if (n !== last) {
        last = n;
        pre.textContent = c.frames[n]!;
      }
      timer = requestAnimationFrame(tick);
    };
    timer = requestAnimationFrame(tick);
  }
  return {
    destroy() {
      cancelAnimationFrame(timer);
      root.replaceChildren();
    },
  };
}
