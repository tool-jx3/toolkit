/**
 * 給玩家的 HTML 與解開之後的對照頁（規格 F100、F108、3.13、3.15）。都是單一檔案、離線可以開：
 * 地圖是內嵌的 PNG（data URL），字型用系統字，沒有任何外部資源。
 *
 * - 玩家的 HTML（A、B 各一）：自己的地圖（可以放大、拖曳、點牌看內容）、開場、怎麼玩（地圖下方玩法的文字版）、
 *   號碼鎖（有的話；結局加密放在裡面）、提示 2 段（一段一段打開）。不放答案、路線、對方的地圖、GM 備忘。
 *   第三批：那一位有隱形訊息時多一張 UV 版的地圖與「UV 燈」切換（淡入淡出；減少動態時直接換）。
 * - 對照頁：兩張地圖疊在一起或並排、可以換成解答圖標出路線、兩人的結局（解開之後才給）。
 *
 * 這裡是純函式：圖片網址、加密的內容由呼叫端給（exporting.ts 在瀏覽器裡畫圖、加密）。
 * 互動的程式是 playerEngine.ts／compareEngine.ts／reveal.ts 的自給自足函式，原樣放進 <script>（同 clue-map 的互動 HTML）。
 */
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import { scriptJson, standaloneDocument, styleText, widgetId } from '@/core/interactive';
import { type CompareConfig, mountCompare } from './compareEngine';
import type { SealedText } from './lock';
import { type Doc, PLACE_INDEXES, SHEET_H, SHEET_W, SIDES, type Side, sideLetter } from './model';
import { mountPlayer, type PlayerConfig } from './playerEngine';
import { buildCards, cardCenter, cardSize, clueText, hintLines, sheetPlay } from './puzzle';
import { playReveal, revealCss } from './reveal';
import { S } from './strings';
import { type SheetColors, sheetColors } from './themes';

/** 放大的上限（倍） */
export const PLAYER_MAX_ZOOM = 5;

const SANS =
  'system-ui,-apple-system,"Segoe UI","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const SERIF = '"Noto Serif TC","Songti TC","PMingLiU","Source Han Serif TC",serif';

const vars = (c: SheetColors): string =>
  `--ep-bg:${c.bg};--ep-panel:${c.panel};--ep-ink:${c.ink};--ep-line:${c.line};--ep-accent:${c.accent};--ep-muted:${c.muted};--ep-deep:${c.deep}`;

const pct = (v: number): string => `${Math.round(v * 10000) / 10000}%`;

/** 牌的內容（點牌時寫出來、也是按鈕的名稱） */
export function spotLabel(d: Doc, side: Side, place: number): string {
  const face = buildCards(d)[side][place];
  return S.player.spot(
    d.rooms[side][place] || S.sheet.empty,
    S.player.clue[d.clue](clueText(d, side, place) || S.sheet.empty),
    face.digit,
    d.rooms[side][face.next] || S.sheet.empty,
  );
}

/** 玩家的 HTML 給哪兩段提示：「下一個」在自己的圖上、依線索怎麼對（誰念與起點留給 GM） */
export const playerHints = (d: Doc): [string, string] => {
  const h = hintLines(d);
  return [h[1], h[2]];
};

function playerCss(scope: string): string {
  const s = scope;
  return [
    `${s}{box-sizing:border-box;max-width:1180px;margin:0 auto;padding:16px;color:var(--ep-ink);font:16px/1.7 ${SANS};-webkit-text-size-adjust:100%}`,
    `${s} *,${s} *::before,${s} *::after{box-sizing:inherit}`,
    `${s} h1,${s} h2,${s} p{margin:0;overflow-wrap:anywhere}`,
    `${s} button,${s} input{font:inherit;color:inherit}`,
    `${s} .ep-head{display:flex;align-items:center;gap:14px;padding-bottom:14px;margin-bottom:16px;border-bottom:2px solid var(--ep-line)}`,
    `${s} .ep-badge{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--ep-accent);color:var(--ep-bg);font:700 30px/1 ${SERIF}}`,
    `${s} .ep-kicker{font:600 12px/1.6 ui-monospace,"Roboto Mono",monospace;letter-spacing:.12em;color:var(--ep-line)}`,
    `${s} .ep-title{font:700 clamp(20px,4.5vw,28px)/1.35 ${SERIF}}`,
    `${s} .ep-grid{display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}`,
    `@media (min-width:860px){${s} .ep-grid{grid-template-columns:minmax(0,1.3fr) minmax(300px,1fr);align-items:start}${s} .ep-mapcol{position:sticky;top:12px}}`,
    `${s} .ep-zoom{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-bottom:8px}`,
    `${s} .ep-zoom output{min-width:4.2em;text-align:center;font:600 13px ui-monospace,monospace;color:var(--ep-line)}`,
    `${s} .ep-btn{min-height:40px;min-width:40px;padding:6px 14px;border-radius:10px;border:1px solid var(--ep-line);background:var(--ep-panel);cursor:pointer}`,
    `${s} .ep-btn:hover{border-color:var(--ep-accent)}`,
    `${s} .ep-btn:disabled{opacity:.45;cursor:not-allowed}`,
    `${s} .ep-btn:focus-visible,${s} .ep-view:focus-visible,${s} .ep-ending:focus-visible{outline:3px solid var(--ep-accent);outline-offset:2px}`,
    `${s} .ep-view{position:relative;overflow:hidden;aspect-ratio:${SHEET_W}/${SHEET_H};border-radius:6px;background:var(--ep-deep);box-shadow:0 10px 30px rgba(0,0,0,.28);touch-action:pan-y;user-select:none;-webkit-user-select:none}`,
    `${s} .ep-view.is-zoomed{touch-action:none;cursor:grab}`,
    `${s} .ep-view.is-dragging{cursor:grabbing}`,
    `${s} .ep-layer{position:absolute;inset:0;transform-origin:0 0}`,
    `${s} .ep-layer img{display:block;width:100%;height:100%;-webkit-user-drag:none;pointer-events:none}`,
    `${s} .ep-spot{position:absolute;transform:translate(-50%,-50%);padding:0;border:0;border-radius:8px;background:transparent;cursor:pointer}`,
    `${s} .ep-spot:hover{box-shadow:0 0 0 3px var(--ep-line)}`,
    `${s} .ep-spot:focus-visible{outline:none;box-shadow:0 0 0 4px var(--ep-accent)}`,
    `${s} .ep-spot[aria-pressed="true"]{box-shadow:0 0 0 4px var(--ep-accent),0 0 0 9px rgba(0,0,0,.25)}`,
    `${s} .ep-read{min-height:3.4em;margin-top:10px;padding:10px 14px;border-radius:10px;background:var(--ep-panel);border:1px solid var(--ep-muted);text-align:center;font-weight:600}`,
    `${s} .ep-side{display:flex;flex-direction:column;gap:14px;min-width:0}`,
    `${s} .ep-card{padding:16px;border-radius:12px;background:var(--ep-panel);border:1px solid var(--ep-muted)}`,
    `${s} .ep-card h2{font:700 15px/1.5 ${SANS};letter-spacing:.08em;color:var(--ep-accent);margin-bottom:8px}`,
    `${s} .ep-intro p{white-space:pre-wrap;font:600 16px/1.9 ${SERIF}}`,
    `${s} .ep-role{font-weight:700;margin-bottom:10px}`,
    `${s} .ep-cycle{margin:0;padding:0;list-style:none;counter-reset:ep;display:grid;gap:6px}`,
    `${s} .ep-cycle li{counter-increment:ep;display:flex;gap:10px;align-items:baseline}`,
    `${s} .ep-cycle li::before{content:counter(ep);flex:none;display:inline-grid;place-items:center;width:1.6em;height:1.6em;border-radius:50%;border:1px solid var(--ep-line);font:600 13px ui-monospace,monospace}`,
    `${s} .ep-loop,${s} .ep-note{margin-top:8px;font-size:14px;color:var(--ep-line)}`,
    `${s} .ep-ex{margin-top:8px;padding:8px 12px;border-left:3px solid var(--ep-accent);background:var(--ep-bg);border-radius:0 8px 8px 0}`,
    `${s} .ep-lockrow{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}`,
    `${s} .ep-code{flex:1 1 9em;min-width:0;min-height:48px;padding:6px 12px;border-radius:10px;border:2px solid var(--ep-line);background:var(--ep-bg);text-align:center;font:700 24px/1.2 ui-monospace,"Roboto Mono",monospace;letter-spacing:.3em}`,
    `${s} .ep-code:focus{outline:none;border-color:var(--ep-accent)}`,
    `${s} .ep-go{min-height:48px;padding:6px 22px;border-radius:10px;border:0;background:var(--ep-accent);color:var(--ep-bg);font-weight:700;cursor:pointer}`,
    `${s} .ep-go:disabled{opacity:.6;cursor:progress}`,
    `${s} .ep-go:focus-visible{outline:3px solid var(--ep-ink);outline-offset:2px}`,
    `${s} .ep-msg{min-height:1.7em;margin-top:8px;font-weight:600;color:var(--ep-accent)}`,
    `${s} .ep-ending p{white-space:pre-wrap;font:600 17px/1.9 ${SERIF}}`,
    `${s} .ep-hint+.ep-hint{margin-top:8px}`,
    `${s} .ep-hint .ep-btn{width:100%;text-align:left}`,
    `${s} .ep-hint .ep-btn[aria-expanded="true"]{border-color:var(--ep-accent)}`,
    `${s} .ep-hint p{padding:8px 4px 0}`,
    `${s} .ep-uvimg{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .5s ease,visibility 0s linear .5s}`,
    `${s}.is-uv .ep-uvimg{opacity:1;visibility:visible;transition:opacity .5s ease}`,
    `${s} .ep-uvbtn{margin-right:auto}`,
    `${s} .ep-uvbtn[aria-pressed="true"]{background:#24104a;border-color:#39f59a;color:#b9ffd8}`,
    `${s}.is-uv .ep-read{border-color:#39f59a}`,
    `@media (prefers-reduced-motion:reduce){${s} .ep-uvimg,${s}.is-uv .ep-uvimg{transition:none}}`,
    `${s} [hidden]{display:none!important}`,
    `${s} .ep-dialog{padding:0;border:0;border-radius:14px;width:min(92vw,520px);max-height:88dvh;background:transparent;color:var(--ep-ink);overflow:hidden}`,
    `${s} .ep-dialog[open]{display:flex;flex-direction:column}`,
    `${s} .ep-dialog::backdrop{background:rgba(6,8,10,.7)}`,
    `${s} .ep-dialog.is-fade::backdrop{background:#000}`,
    revealCss(s),
    `@media print{${s} .ep-zoom,${s} .ep-spot,${s} .ep-lockcard,${s} .ep-hints{display:none}}`,
  ].join('\n');
}

export interface PlayerHtmlInput {
  doc: Doc;
  side: Side;
  /** FILE 代碼 */
  code: string;
  /** 這一邊的地圖（PNG 的 data URL） */
  sheetSrc: string;
  /** UV 版的地圖（PNG 的 data URL；沒有隱形訊息時 null） */
  uvSrc?: string | null;
  /** 加密的結局（沒有號碼鎖時 null） */
  sealed: SealedText | null;
  id?: string;
}

/** 玩家的 HTML（獨立網頁檔） */
export function buildPlayerHtml({
  doc: d,
  side,
  code,
  sheetSrc,
  uvSrc = null,
  sealed,
  id = widgetId('ep'),
}: PlayerHtmlInput): string {
  const L = sideLetter(side);
  const era = d.eras[side] || S.sheet.empty;
  const title = d.title || S.sheet.empty;
  const colors = sheetColors(d, side);
  const [w, h] = cardSize(d);
  const spots = PLACE_INDEXES.map((i) => {
    const [cx, cy] = cardCenter(d, side, i);
    const label = spotLabel(d, side, i);
    return `<button type="button" class="ep-spot" data-ep-spot="${i}" aria-pressed="false" aria-label="${escapeHtmlAttr(label)}" style="left:${pct((cx / SHEET_W) * 100)};top:${pct((cy / SHEET_H) * 100)};width:${pct((w / SHEET_W) * 100)};height:${pct((h / SHEET_H) * 100)}"></button>`;
  }).join('');
  const play = sheetPlay(d, side);
  const n = d.answer.length;
  const hintRows = playerHints(d)
    .map(
      (text, k) =>
        `<div class="ep-hint"><button type="button" class="ep-btn" data-ep-hint="${k}" aria-expanded="false" aria-controls="${id}-hint${k}"${k ? ' disabled' : ''}>${escapeHtml(S.player.hintOpen(k + 1))}</button><p id="${id}-hint${k}" hidden>${escapeHtml(text)}</p></div>`,
    )
    .join('');
  const intro = d.story.intro.trim();
  const lockCard = sealed
    ? `<section class="ep-card ep-lockcard" aria-labelledby="${id}-lockh"><h2 id="${id}-lockh">${escapeHtml(S.player.lockTitle)}</h2>
<form data-ep="lock" novalidate><label for="${id}-code">${escapeHtml(S.player.lockLabel(n))}</label>
<div class="ep-lockrow"><input id="${id}-code" class="ep-code" data-ep="code" type="text" inputmode="numeric" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" placeholder="${'·'.repeat(n)}"><button type="submit" class="ep-go" data-ep="go">${escapeHtml(S.player.lockButton)}</button></div></form>
<p class="ep-msg" data-ep="msg" role="status" aria-live="polite"></p></section>
<section class="ep-card ep-ending" data-ep="ending" tabindex="-1" aria-labelledby="${id}-endh" hidden><h2 id="${id}-endh">${escapeHtml(S.player.endingTitle)}</h2><p data-ep="endingText"></p></section>`
    : `<section class="ep-card" aria-labelledby="${id}-lockh"><h2 id="${id}-lockh">${escapeHtml(S.player.noLockTitle)}</h2><p>${escapeHtml(S.player.noLock(n))}</p></section>`;
  const body = `<div id="${id}" class="ep" style="${vars(colors)}">
<header class="ep-head"><span class="ep-badge" aria-hidden="true">${L}</span><div><p class="ep-kicker">${escapeHtml(S.player.kicker(code, L, era))}</p><h1 class="ep-title">${escapeHtml(title)}</h1></div></header>
<div class="ep-grid">
<section class="ep-mapcol" aria-labelledby="${id}-maph"><h2 id="${id}-maph" class="ep-kicker">${escapeHtml(S.player.mapTitle(L, era))}</h2>
<div class="ep-zoom" role="group" aria-label="${escapeHtmlAttr(S.player.zoomGroup)}">${uvSrc ? `<button type="button" class="ep-btn ep-uvbtn" data-ep="uvbtn" aria-pressed="false">${escapeHtml(S.player.uv)}</button>` : ''}<button type="button" class="ep-btn" data-ep="zout" aria-label="${escapeHtmlAttr(S.player.zoomOut)}">−</button><output data-ep="zval">100%</output><button type="button" class="ep-btn" data-ep="zin" aria-label="${escapeHtmlAttr(S.player.zoomIn)}">＋</button><button type="button" class="ep-btn" data-ep="zfit">${escapeHtml(S.player.zoomFit)}</button></div>
<div class="ep-view" data-ep="view" tabindex="0" role="group" aria-label="${escapeHtmlAttr(S.player.viewLabel)}"><div class="ep-layer" data-ep="layer"><img src="${sheetSrc}" width="${SHEET_W}" height="${SHEET_H}" alt="${escapeHtmlAttr(S.player.mapAlt(L, title, era))}" draggable="false">${uvSrc ? `<img class="ep-uvimg" data-ep="uvimg" src="${uvSrc}" width="${SHEET_W}" height="${SHEET_H}" alt="" draggable="false">` : ''}${spots}</div></div>
<p class="ep-read" data-ep="read" aria-live="polite">${escapeHtml(S.player.readIdle)}</p>
</section>
<div class="ep-side">
${intro ? `<section class="ep-card ep-intro" aria-labelledby="${id}-introh"><h2 id="${id}-introh">${escapeHtml(S.player.introTitle)}</h2><p>${escapeHtml(intro)}</p></section>` : ''}
<section class="ep-card" aria-labelledby="${id}-howh"><h2 id="${id}-howh">${escapeHtml(S.player.howTitle)}</h2><p class="ep-role">${escapeHtml(play.role)}</p><ol class="ep-cycle">${play.cycle.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ol><p class="ep-loop">${escapeHtml(S.player.loop(play.loop))}</p><p class="ep-ex">${escapeHtml(play.example)}</p><p class="ep-note">${escapeHtml(play.note)}</p></section>
${lockCard}
<section class="ep-card ep-hints" aria-labelledby="${id}-hinth"><h2 id="${id}-hinth">${escapeHtml(S.player.hintsTitle)}</h2>${hintRows}</section>
</div>
</div>
</div>`;
  const config: PlayerConfig = {
    n,
    lock: sealed,
    effect: d.story.effect,
    maxZoom: PLAYER_MAX_ZOOM,
    uv: uvSrc ? { read: S.player.uvRead(d.uv[side].trim()), idle: S.player.readIdle } : null,
    labels: {
      zoom: S.player.zoomValue,
      length: S.player.lockLength(n),
      wrong: S.player.lockWrong,
      noCrypto: S.player.lockNoCrypto,
      checking: S.player.lockChecking,
      opened: S.player.lockOpened,
      revealHead: S.player.revealHead,
      close: S.player.close,
    },
  };
  const script = `(function () {
  var root = document.getElementById(${scriptJson(id)});
  if (!root || root.getAttribute('data-ready') === '1') return;
  root.setAttribute('data-ready', '1');
  var reveal = (${playReveal.toString()});
  var mount = (${mountPlayer.toString()});
  mount(root, ${scriptJson(config)}, reveal);
})();`;
  return standaloneDocument({
    title: S.player.docTitle(title, L),
    css: `html,body{margin:0}body{background:${colors.deep};min-height:100vh}`,
    body: `${body}\n<style>\n${styleText(playerCss(`#${id}`))}\n</style>\n<script>\n${script}\n</script>`,
  });
}

/* ---------- 解開之後的對照頁 ---------- */

function afterCss(scope: string): string {
  const s = scope;
  return [
    `${s}{box-sizing:border-box;max-width:980px;margin:0 auto;padding:16px;color:var(--ep-ink);font:16px/1.7 ${SANS}}`,
    `${s} *,${s} *::before,${s} *::after{box-sizing:inherit}`,
    `${s} h1,${s} h2,${s} p{margin:0;overflow-wrap:anywhere}`,
    `${s} button,${s} input{font:inherit;color:inherit}`,
    `${s} .ec-head{text-align:center;margin-bottom:14px}`,
    `${s} .ec-kicker{font:600 12px/1.6 ui-monospace,"Roboto Mono",monospace;letter-spacing:.12em;color:var(--ep-line)}`,
    `${s} h1{font:700 clamp(20px,4.5vw,30px)/1.35 ${SERIF}}`,
    `${s} .ec-eras{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin-top:6px;font-weight:600}`,
    `${s} .ec-tag{display:inline-grid;place-items:center;width:1.7em;height:1.7em;margin-right:6px;border-radius:50%;background:var(--ep-accent);color:var(--ep-bg);font:700 14px ${SERIF}}`,
    `${s} .ec-modes{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:12px 0}`,
    `${s} .ec-mode{min-height:40px;padding:6px 16px;border-radius:999px;border:1px solid var(--ep-line);background:var(--ep-panel);cursor:pointer}`,
    `${s} .ec-mode[aria-checked="true"]{background:var(--ep-accent);border-color:var(--ep-accent);color:var(--ep-bg);font-weight:700}`,
    `${s} .ec-mode:focus-visible,${s} .ec-range input:focus-visible,${s} .ec-route input:focus-visible{outline:3px solid var(--ep-accent);outline-offset:2px}`,
    `${s} .ec-stage{position:relative;width:min(100%,62vh,640px);margin:0 auto;aspect-ratio:${SHEET_W}/${SHEET_H};touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:ew-resize;box-shadow:0 10px 30px rgba(0,0,0,.3)}`,
    `${s} .ec-stage img{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}`,
    `${s} .ec-stage[data-mode="wipe"]::after{content:"";position:absolute;top:0;bottom:0;left:var(--ec-cut);width:3px;margin-left:-1px;background:var(--ep-accent);box-shadow:0 0 0 1px rgba(0,0,0,.35)}`,
    `${s} .ec-stage[data-mode="side"]{position:static;width:100%;aspect-ratio:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;cursor:default;box-shadow:none}`,
    `${s} .ec-stage[data-mode="side"] img{position:static;height:auto;box-shadow:0 6px 20px rgba(0,0,0,.25)}`,
    `${s} .ec-range{display:flex;align-items:center;gap:10px;max-width:560px;margin:12px auto 0}`,
    `${s} .ec-range input{flex:1;min-width:0;accent-color:var(--ep-accent)}`,
    `${s} .ec-range output{min-width:4.5em;text-align:right;font:600 13px ui-monospace,monospace}`,
    `${s} .ec-stage[data-mode="side"]~.ec-range{display:none}`,
    `${s} .ec-route{display:flex;justify-content:center;align-items:center;gap:8px;margin-top:10px}`,
    `${s} .ec-route input{width:20px;height:20px;accent-color:var(--ep-accent)}`,
    `${s} .ec-endings{margin-top:18px;padding:14px 16px;border-radius:12px;background:var(--ep-panel);border:1px solid var(--ep-muted)}`,
    `${s} .ec-endings summary{cursor:pointer;font-weight:700;color:var(--ep-accent)}`,
    `${s} .ec-endings h2{margin-top:12px;font:700 14px ${SANS};color:var(--ep-line)}`,
    `${s} .ec-endings p{white-space:pre-wrap;font:600 16px/1.9 ${SERIF}}`,
  ].join('\n');
}

export interface AfterHtmlInput {
  doc: Doc;
  code: string;
  /** 地圖 A、B 與解答圖 A、B（data URL） */
  sheets: [string, string];
  keys: [string, string];
  id?: string;
}

/** 對照頁的骨架（工具的預覽與匯出共用）：data-ec 屬性給 compareEngine 找元素 */
function afterMarkup(d: Doc, code: string, id: string): string {
  const title = d.title || S.sheet.empty;
  const eras = SIDES.map(
    (s) =>
      `<span><span class="ec-tag" aria-hidden="true">${sideLetter(s)}</span>${escapeHtml(S.after.era(sideLetter(s), d.eras[s] || S.sheet.empty))}</span>`,
  ).join('<span aria-hidden="true">⇄</span>');
  const modes = (
    [
      ['wipe', S.after.wipe],
      ['fade', S.after.fade],
      ['side', S.after.side],
    ] as const
  )
    .map(
      ([m, label], i) =>
        `<button type="button" role="radio" class="ec-mode" data-ec-mode="${m}" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${escapeHtml(label)}</button>`,
    )
    .join('');
  const endings = d.story.separateEndings
    ? SIDES.map(
        (s) =>
          `<h2>${escapeHtml(S.after.endingFor(sideLetter(s)))}</h2><p>${escapeHtml(d.story.endings[s].trim() || S.after.noEnding)}</p>`,
      ).join('')
    : `<p>${escapeHtml(d.story.ending.trim() || S.after.noEnding)}</p>`;
  return `<div id="${id}" class="ec" style="${vars(sheetColors(d, 1))}">
<header class="ec-head"><p class="ec-kicker">${escapeHtml(S.after.kicker(code, d.answer))}</p><h1>${escapeHtml(title)}</h1><p class="ec-eras">${eras}</p></header>
<div class="ec-modes" role="radiogroup" aria-label="${escapeHtmlAttr(S.after.modes)}">${modes}</div>
<div class="ec-stage" data-ec="stage" data-mode="wipe"><img data-ec="a" alt="${escapeHtmlAttr(S.after.alt('A', d.eras[0] || S.sheet.empty))}" width="${SHEET_W}" height="${SHEET_H}"><img data-ec="b" alt="${escapeHtmlAttr(S.after.alt('B', d.eras[1] || S.sheet.empty))}" width="${SHEET_W}" height="${SHEET_H}"></div>
<div class="ec-range"><span aria-hidden="true">A</span><input type="range" min="0" max="100" value="50" data-ec="range"><span aria-hidden="true">B</span><output data-ec="val">50%</output></div>
<label class="ec-route"><input type="checkbox" data-ec="route">${escapeHtml(S.after.route)}</label>
<details class="ec-endings"><summary>${escapeHtml(S.after.endings)}</summary>${endings}</details>
</div>`;
}

/** 解開之後的對照頁（獨立網頁檔） */
export function buildAfterHtml({
  doc: d,
  code,
  sheets,
  keys,
  id = widgetId('ec'),
}: AfterHtmlInput): string {
  const config: CompareConfig = {
    sheets,
    keys,
    labels: { rangeWipe: S.after.rangeWipe, rangeFade: S.after.rangeFade, value: S.after.value },
  };
  const script = `(function () {
  var root = document.getElementById(${scriptJson(id)});
  if (!root || root.getAttribute('data-ready') === '1') return;
  root.setAttribute('data-ready', '1');
  var mount = (${mountCompare.toString()});
  mount(root, ${scriptJson(config)});
})();`;
  return standaloneDocument({
    title: S.after.docTitle(d.title || S.sheet.empty),
    css: `html,body{margin:0}body{background:${sheetColors(d, 1).deep};min-height:100vh}`,
    body: `${afterMarkup(d, code, id)}\n<style>\n${styleText(afterCss(`#${id}`))}\n</style>\n<script>\n${script}\n</script>`,
  });
}
