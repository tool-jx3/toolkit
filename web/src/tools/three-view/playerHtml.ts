/**
 * 給玩家的單檔 HTML（規格 F60～F66、3.11）：開頁是謎面角度，拖曳、觸控、方向鍵轉動；有答案時可以輸入。
 * 檔案裡只有立體、標題與那句話；三個面的備註不放。答案與答對的文字加密（只是演出，不是保密，介面照實寫）。
 */
import { parseColor, relativeLuminance } from '@/core/color';
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import { scriptJson, standaloneDocument, styleText, widgetId } from '@/core/interactive';
import { openSealed, type SealedText, sealText } from '@/core/interactive/seal';
import type { BuiltSolid } from './build';
import { answerList, type Doc, LIMIT, tidyAnswer, usedFaces } from './model';
import { roamView } from './motion';
import { mountPlayer, type PlayerConfig, unhush } from './playerEngine';
import { FRAGMENT_SHADER, shadeUniforms, VERTEX_SHADER } from './shade';
import { angleText, S } from './strings';
import { buildSurface, packCells, unpackCells } from './surface';
import { FACE_POSE, type Pose } from './views';

/** 頁面的底色：背景選「顏色」時用它，其他用深色 */
const DARK_PAGE = '#17161b';

function pageColors(d: Doc) {
  const page = d.look.backdrop === 'color' ? d.look.backdropColor : DARK_PAGE;
  const rgb = parseColor(page) ?? { r: 23, g: 22, b: 27, a: 1 };
  const bright = relativeLuminance(rgb) > 0.32;
  return bright
    ? {
        page,
        ink: '#1c1a20',
        soft: 'rgba(28,26,32,.72)',
        line: 'rgba(28,26,32,.34)',
        card: 'rgba(255,255,255,.55)',
        mark: '#5b3f93',
      }
    : {
        page,
        ink: '#f3f0f7',
        soft: 'rgba(243,240,247,.76)',
        line: 'rgba(243,240,247,.32)',
        card: 'rgba(255,255,255,.07)',
        mark: '#c9b3f2',
      };
}

function playerCss(id: string, c: ReturnType<typeof pageColors>): string {
  const s = `#${id}`;
  return [
    `${s}{box-sizing:border-box;max-width:760px;margin:0 auto;padding:18px 16px 40px;color:${c.ink};font:16px/1.75 system-ui,-apple-system,"Segoe UI","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;-webkit-text-size-adjust:100%}`,
    `${s} *{box-sizing:border-box}`,
    `${s} h1{margin:0;font-size:clamp(20px,5vw,28px);line-height:1.4;overflow-wrap:anywhere}`,
    `${s} p{margin:0;overflow-wrap:anywhere;white-space:pre-wrap}`,
    `${s} .tv-lead{margin-top:6px;color:${c.soft}}`,
    `${s} .tv-stage{position:relative;width:min(100%,72vh);margin:14px auto 0;aspect-ratio:1}`,
    `${s} canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab;border-radius:12px;outline:none}`,
    `${s} canvas:active{cursor:grabbing}`,
    `${s} canvas:focus-visible{box-shadow:0 0 0 3px ${c.mark}}`,
    `${s} .tv-none{position:absolute;inset:0;display:grid;place-items:center;padding:20px;text-align:center}`,
    `${s} .tv-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin-top:12px}`,
    `${s} button,${s} input{font:inherit;color:inherit}`,
    `${s} button{min-height:44px;padding:6px 16px;border:1px solid ${c.line};border-radius:10px;background:${c.card};cursor:pointer}`,
    `${s} button:hover{border-color:${c.mark}}`,
    `${s} button:focus-visible,${s} input:focus-visible,${s} .tv-ending:focus-visible{outline:3px solid ${c.mark};outline-offset:2px}`,
    `${s} .tv-tip{margin-top:8px;text-align:center;font-size:14px;color:${c.soft}}`,
    `${s} .tv-card{max-width:520px;margin:22px auto 0;padding:16px;border:1px solid ${c.line};border-radius:12px;background:${c.card}}`,
    `${s} .tv-card label{display:block;font-weight:700}`,
    `${s} .tv-ask{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}`,
    `${s} .tv-ask input{flex:1 1 9em;min-width:0;min-height:46px;padding:6px 12px;border:1px solid ${c.line};border-radius:10px;background:transparent}`,
    `${s} .tv-ask button{font-weight:700;border-color:${c.mark}}`,
    `${s} .tv-says{min-height:1.75em;margin-top:6px}`,
    `${s} [hidden]{display:none!important}`,
  ].join('\n');
}

/** 對正的角度遮一下：打開原始碼時不會一眼看到要轉到哪裡（立體本身就在檔案裡，不是保密） */
export const hush = (goals: readonly Pose[]): string =>
  btoa(
    Array.from(goals.map((g) => `${g.yaw},${g.pitch}`).join(';'), (c, i) =>
      String.fromCharCode(c.charCodeAt(0) ^ ((i * 37 + 91) & 255)),
    ).join(''),
  );

/** 每個答案各鎖一份；沒有答案時是空的 */
export async function sealAnswers(d: Doc): Promise<SealedText[]> {
  const text = d.riddle.reveal.trim() || S.player.solved;
  return Promise.all(answerList(d.riddle.answer).map((a) => sealText(a, text)));
}

export interface PlayerHtmlInput {
  doc: Doc;
  solid: BuiltSolid;
  riddle: Pose;
  sealed: SealedText[];
  id?: string;
}

export function buildPlayerHtml({
  doc: d,
  solid,
  riddle,
  sealed,
  id = widgetId('tv'),
}: PlayerHtmlInput): string {
  const { nx, ny, nz, cells } = solid.volume;
  const title = d.riddle.title.trim() || S.player.title;
  const colors = pageColors(d);
  const cfg: PlayerConfig = {
    dims: [nx, ny, nz],
    cells: packCells(cells, nx * ny),
    smooth: solid.smooth,
    shade: shadeUniforms(d.look, Math.max(nx, ny, nz)),
    vertex: VERTEX_SHADER,
    fragment: FRAGMENT_SHADER,
    start: { yaw: riddle.yaw, pitch: riddle.pitch },
    pulls: d.riddle.snap ? hush(usedFaces(d).map((f) => FACE_POSE[f])) : '',
    showAngle: d.riddle.showAngle,
    view: roamView([nx, ny, nz]),
    sealed,
    words: S.player.words,
  };
  const lead = d.riddle.lead.trim();
  const ask = sealed.length
    ? `<section class="tv-card">
<form data-part="form"><label for="${id}-a">${escapeHtml(S.player.ask)}</label>
<div class="tv-ask"><input id="${id}-a" data-part="answer" type="text" autocomplete="off" maxlength="${LIMIT.answer}"><button type="submit">${escapeHtml(S.player.go)}</button></div>
<p class="tv-says" data-part="says" role="status"></p></form>
<div class="tv-ending" data-part="reveal" tabindex="-1" hidden><p data-part="ending"></p></div>
</section>`
    : '';
  const body = `<main id="${id}">
<h1>${escapeHtml(title)}</h1>${lead ? `\n<p class="tv-lead">${escapeHtml(lead)}</p>` : ''}
<div class="tv-stage"><canvas data-part="canvas" tabindex="0" role="img" aria-label="${escapeHtmlAttr(S.player.canvas)}"></canvas><p class="tv-none" data-part="noWebgl" hidden></p></div>
<div class="tv-row"><button type="button" data-part="reset">${escapeHtml(S.player.reset)}</button><button type="button" data-part="closer" aria-label="${escapeHtmlAttr(S.player.closer)}">＋</button><button type="button" data-part="farther" aria-label="${escapeHtmlAttr(S.player.farther)}">－</button></div>
<p class="tv-tip">${escapeHtml(S.player.tip)}</p>
${d.riddle.showAngle ? '<p class="tv-tip" data-part="angle"></p>\n' : ''}${ask}
</main>
<style>
${styleText(playerCss(id, colors))}
</style>
<script>
(${mountPlayer.toString()})(document.getElementById(${scriptJson(id)}), ${scriptJson(cfg)}, {
unpack: ${unpackCells.toString()},
surface: ${buildSurface.toString()},
open: ${openSealed.toString()},
tidy: ${tidyAnswer.toString()},
angle: ${angleText.toString()},
unhush: ${unhush.toString()}
});
</script>`;
  return standaloneDocument({
    title,
    css: `html,body{margin:0;background:${colors.page}}`,
    body,
  });
}
