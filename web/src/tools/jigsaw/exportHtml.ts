/** 玩家的 HTML：一個檔案，圖內嵌、不用連網（程式＝engine.ts 的 mountJigsaw 原樣放進去） */
import {
  type InteractiveHtml,
  interactiveFileName,
  scriptJson,
  standaloneDocument,
  styleText,
  widgetId,
} from '@/core/interactive';
import type { Cut } from './cut';
import { type JigsawConfig, mountJigsaw } from './engine';
import type { JigsawDoc } from './model';
import { S } from './strings';

/** 32 位元 FNV-1a（內容改了就不沿用舊進度） */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function playConfig(
  d: JigsawDoc,
  cut: Cut,
  image: string,
  { remember = false }: { remember?: boolean } = {},
): JigsawConfig {
  const gone = new Set(d.missing);
  const kept = cut.pieces.map((p, i) => ({ p, i })).filter(({ p }) => !gone.has(p.name));
  const at = new Map(kept.map(({ i }, n) => [i, n]));
  const pieces = kept.map(({ p }) => ({
    d: p.d,
    x: p.x,
    y: p.y,
    w: p.w,
    h: p.h,
    cx: p.cx,
    cy: p.cy,
    n: p.neighbors.map((j) => at.get(j)).filter((n): n is number => n !== undefined),
  }));
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    image,
    width: cut.width,
    height: cut.height,
    pieces,
    missing: cut.pieces.length - pieces.length,
    rotate: d.rotate,
    guide: d.guide,
    peek: d.peek,
    reveal: d.reveal.trim(),
    seed: d.cut.seed,
    storageKey: remember
      ? `trpg-toolkit:jigsaw:progress:${hash(JSON.stringify([d.title, d.missing, d.rotate, d.guide, cut.lines, image.length]))}`
      : null,
    accent: d.accent,
    labels: { ...S.player },
  };
}

export function playCss(s: string): string {
  return [
    `${s}{box-sizing:border-box;width:100%;max-width:1280px;margin:0 auto;padding:16px;border-radius:14px;background:#23262c;color:#eceae5;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:15px;line-height:1.6}`,
    `${s} .jg-title{margin:0 0 4px;font-size:22px;line-height:1.35;overflow-wrap:anywhere}`,
    `${s} .jg-intro{margin:0 0 10px;color:#b5bac1;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .jg-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px}`,
    `${s} .jg-status{margin-right:auto;padding:3px 14px;border:1px solid #454b55;border-radius:999px;font-weight:700;font-variant-numeric:tabular-nums}`,
    `${s}[data-done] .jg-status{border-color:var(--jg-accent);color:var(--jg-accent)}`,
    `${s} .jg-btn{margin:0;padding:6px 14px;border:1px solid #454b55;border-radius:8px;background:#2e333b;color:inherit;font:inherit;font-size:14px;cursor:pointer}`,
    `${s} .jg-btn:hover{background:#3a404a}`,
    `${s} .jg-btn[aria-pressed="true"]{border-color:var(--jg-accent);color:var(--jg-accent)}`,
    `${s} .jg-btn[data-confirm]{border-color:#ff7b72;color:#ff7b72}`,
    `${s} .jg-btn:focus-visible,${s} .jg-canvas:focus-visible{outline:2px solid var(--jg-accent);outline-offset:2px}`,
    `${s} .jg-box{border-radius:10px;background:#363b44;overflow:hidden}`,
    `${s} .jg-canvas{display:block;width:100%;touch-action:none;user-select:none;-webkit-user-select:none}`,
    `${s} .jg-card{margin:12px 0 0;padding:14px 18px;border-left:4px solid var(--jg-accent);border-radius:8px;background:#2e333b;font-size:17px;overflow-wrap:anywhere}`,
    `${s} .jg-card[hidden]{display:none}`,
    `${s} .jg-hint{margin:10px 0 0;font-size:13px;color:#9aa1ab}`,
  ].join('\n');
}

export function buildHtml(d: JigsawDoc, cut: Cut, image: string): InteractiveHtml {
  const id = widgetId('jg');
  const snippet = `<!-- ${S.html.commentStart} -->
<div id="${id}"></div>
<style>
${styleText(playCss(`#${id}`))}
</style>
<script>
(function () {
  var root = document.getElementById(${scriptJson(id)});
  if (!root || root.getAttribute('data-ready')) return;
  var mount = (${mountJigsaw.toString()});
  mount(root, ${scriptJson(playConfig(d, cut, image, { remember: true }))});
})();
</script>
<!-- ${S.html.commentEnd} -->`;
  return {
    snippet,
    standalone: standaloneDocument({
      title: d.title.trim() || S.name,
      css: 'html,body{margin:0}body{box-sizing:border-box;min-height:100vh;padding:16px;background:#17191d}',
      body: snippet,
    }),
  };
}

export const htmlFileName = (d: JigsawDoc): string => interactiveFileName(S.name, d.title);
