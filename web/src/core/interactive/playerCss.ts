/**
 * 玩家的 HTML 共用的樣式（2026-12-23，開鎖、疊圖密碼、手電筒線索、電話謎題、管線機關、命運輪盤）：外框、封面、標題、
 * 按鈕、狀態列。`s` 是元件的選擇器，互動程式在根元素加上 class `pz`，用 `pz-cover`、`pz-title`、`pz-text`、`pz-btn`、
 * `pz-go`、`pz-bar`、`pz-status`；強調色是 CSS 變數 `--pz-accent`。
 */
export const playerCss = (
  s: string,
  { bg = '#24272d', fg = '#ecebe6', max = 760 }: { bg?: string; fg?: string; max?: number } = {},
): string =>
  [
    `${s}{--pz-accent:#e0a93a;box-sizing:border-box;width:100%;max-width:${max}px;margin:0 auto;padding:18px;border-radius:16px;background:${bg};color:${fg};font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:16px;line-height:1.65}`,
    `${s} *{box-sizing:border-box}`,
    `${s} button{font:inherit;color:inherit;cursor:pointer}${s} button:disabled{cursor:default;opacity:.45}`,
    `${s} :focus-visible{outline:3px solid #ffd166;outline-offset:2px}`,
    `${s} .pz-cover{display:flex;min-height:300px;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;text-align:center}`,
    `${s} .pz-title{margin:0;font-size:26px;line-height:1.35;overflow-wrap:anywhere}`,
    `${s} .pz-text{margin:0;max-width:36em;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .pz-btn{min-height:44px;padding:6px 20px;border:1px solid #808590;border-radius:9px;background:#454951;color:#fff}`,
    `${s} .pz-btn:hover:not(:disabled){filter:brightness(1.15)}`,
    `${s} .pz-go{border-color:var(--pz-accent);background:var(--pz-accent);color:#17181b;font-weight:700}`,
    `${s} .pz-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px}`,
    `${s} .pz-status{min-height:1.65em;margin:10px 0 0;text-align:center;overflow-wrap:anywhere}`,
    `@media (prefers-reduced-motion:reduce){${s} *{animation:none!important;transition:none!important}}`,
  ].join('\n');
