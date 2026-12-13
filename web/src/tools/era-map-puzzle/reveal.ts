/**
 * 開鎖的演出（規格 F101、3.14）：無、信封、電話、門、暗轉、信。畫面與動畫都是本站自己設計的（不照原作的 CSS）：
 * - 信封：封口往上翻開，裡面的卡片升上來；
 * - 電話：話筒左右搖、兩側的聲波往外擴散，最後話筒被拿起來；
 * - 門：兩扇門往外推開，門後的光亮起來；
 * - 暗轉：整個畫面先黑掉，一圈光從中間擴大；
 * - 信：三摺的信紙先打開下面一摺、再打開上面一摺。
 * 每一種最後都寫出「鎖打開了」與結局。
 *
 * playReveal 會原樣放進玩家的 HTML（`fn.toString()`），工具裡「看演出」的預覽也用同一份，
 * 所以**不可以用到函式外面的任何東西**；文字從參數帶入，一律用 textContent。
 *
 * 動畫只用 CSS：元素的基本樣式就是動畫結束的樣子，keyframes 的起點才是開始的樣子（`both`），
 * 所以「減少動態」（prefers-reduced-motion）時把動畫關掉就直接是最後的畫面。
 */
import type { EffectKind } from './model';

export interface RevealOptions {
  kind: EffectKind;
  /** 上面的一行（例：鎖打開了） */
  head: string;
  /** 結局 */
  body: string;
  /** 關閉鈕的字 */
  close: string;
  /** 標題的 id（對話框的 aria-labelledby 用；可以不給） */
  headId?: string;
  onClose: () => void;
}

/** 在 host 裡面畫出演出（清掉 host 原本的內容）；回傳演出的根元素 */
export function playReveal(host: HTMLElement, o: RevealOptions): HTMLElement {
  const lines = '<i></i><i></i><i></i>';
  const arts: Record<string, string> = {
    envelope: `<div class="er-env"><div class="er-env-back"></div><div class="er-env-card">${lines}</div><div class="er-env-front"></div><div class="er-env-flap"></div></div>`,
    phone:
      '<div class="er-phone"><span class="er-wave er-wave-l"></span><span class="er-wave er-wave-r"></span>' +
      '<span class="er-lifter"><svg class="er-handset" viewBox="0 0 120 64" focusable="false">' +
      '<path d="M14 44C14 22 34 10 60 10s46 12 46 34l-16 7c-3-12-14-19-30-19s-27 7-30 19z"/>' +
      '<rect x="8" y="42" width="24" height="12" rx="5"/><rect x="88" y="42" width="24" height="12" rx="5"/></svg></span></div>',
    door:
      '<div class="er-door"><div class="er-door-light"></div>' +
      '<div class="er-door-leaf er-door-l"><b></b></div><div class="er-door-leaf er-door-r"><b></b></div></div>',
    fade: '<div class="er-curtain"></div><div class="er-spot"></div>',
    letter: `<div class="er-letter"><div class="er-fold er-fold-top">${lines}</div><div class="er-fold er-fold-mid">${lines}</div><div class="er-fold er-fold-bot">${lines}</div></div>`,
  };
  const art = arts[o.kind] || '';
  const box = document.createElement('div');
  box.className = `er er-is-${o.kind}`;
  box.innerHTML = `${art ? `<div class="er-stage" aria-hidden="true">${art}</div>` : ''}<div class="er-copy"><p class="er-head"></p><p class="er-body"></p></div><div class="er-foot"><button type="button" class="er-close"></button></div>`;
  const head = box.querySelector('.er-head') as HTMLElement;
  head.textContent = o.head;
  if (o.headId) head.id = o.headId;
  (box.querySelector('.er-body') as HTMLElement).textContent = o.body;
  const close = box.querySelector('.er-close') as HTMLButtonElement;
  close.textContent = o.close;
  close.addEventListener('click', () => {
    o.onClose();
  });
  host.textContent = '';
  host.appendChild(box);
  return box;
}

/**
 * 演出的樣式（範圍是 scope 這個選擇器底下）。顏色用 CSS 變數（玩家 HTML 的根元素、工具預覽的外框設定）：
 * --ep-bg、--ep-panel、--ep-ink、--ep-line、--ep-accent、--ep-muted、--ep-deep。
 */
export function revealCss(scope: string): string {
  const s = scope;
  return [
    `${s} .er{display:flex;flex-direction:column;align-items:stretch;min-height:0;max-height:100%;background:var(--ep-panel);color:var(--ep-ink);border-radius:14px;overflow:hidden}`,
    `${s} .er-stage{position:relative;flex:none;height:176px;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 50% 110%,var(--ep-muted),var(--ep-deep) 72%)}`,
    `${s} .er-copy{flex:1 1 auto;min-height:0;overflow-y:auto;padding:20px clamp(16px,5vw,34px) 8px;animation:er-rise .55s ease-out 1.25s both}`,
    `${s} .er-is-none .er-copy{animation-delay:0s}`,
    `${s} .er-head{margin:0 0 10px;font:700 13px/1.4 ui-monospace,"Roboto Mono",monospace;letter-spacing:.2em;color:var(--ep-accent);text-align:center}`,
    `${s} .er-body{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:600 17px/1.9 "Noto Serif TC","Songti TC","PMingLiU",serif}`,
    `${s} .er-foot{flex:none;display:flex;justify-content:center;padding:12px 16px 16px;border-top:1px solid var(--ep-muted)}`,
    `${s} .er-close{font:inherit;font-size:15px;padding:9px 26px;border-radius:999px;border:1px solid var(--ep-accent);background:var(--ep-accent);color:var(--ep-panel);cursor:pointer}`,
    `${s} .er-close:focus-visible{outline:3px solid var(--ep-ink);outline-offset:2px}`,
    `${s} .er i{display:block;height:3px;margin:7px 12px 0;border-radius:2px;background:var(--ep-line);opacity:.55}`,
    /* 信封 */
    `${s} .er-env{position:relative;width:156px;height:98px;margin-top:56px;perspective:640px}`,
    `${s} .er-env-back,${s} .er-env-front{position:absolute;inset:0;border-radius:4px}`,
    `${s} .er-env-back{background:var(--ep-line);z-index:1}`,
    `${s} .er-env-front{z-index:3;background:var(--ep-accent);clip-path:polygon(0 26%,50% 64%,100% 26%,100% 100%,0 100%)}`,
    `${s} .er-env-card{position:absolute;left:12px;right:12px;top:8px;height:84px;z-index:2;background:var(--ep-bg);border-radius:3px;padding-top:6px;transform:translateY(-46px);box-shadow:0 4px 12px rgba(0,0,0,.25);animation:er-card-up .8s cubic-bezier(.2,.8,.3,1) .55s both}`,
    `${s} .er-env-flap{position:absolute;left:0;right:0;top:0;height:62%;background:var(--ep-accent);filter:brightness(.82);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:50% 0;transform:rotateX(180deg);z-index:0;animation:er-flap .6s ease-in-out both}`,
    `@keyframes er-flap{0%{transform:rotateX(0);z-index:4}49%{z-index:4}50%{z-index:0}100%{transform:rotateX(180deg);z-index:0}}`,
    `@keyframes er-card-up{from{transform:translateY(0)}}`,
    /* 電話 */
    `${s} .er-phone{position:relative;width:150px;height:110px;display:grid;place-items:center}`,
    `${s} .er-lifter{display:block;transform:translateY(-12px);animation:er-lift .45s ease-out .96s backwards}`,
    `${s} .er-handset{display:block;width:120px;height:64px;fill:var(--ep-accent);transform:rotate(-6deg);animation:er-ring .16s ease-in-out 0s 6 alternate backwards}`,
    `${s} .er-wave{position:absolute;top:22px;width:46px;height:62px;border:4px solid var(--ep-accent);border-radius:50%;opacity:0;animation:er-wave .5s ease-out 0s 2 backwards}`,
    `${s} .er-wave-l{left:0;border-color:transparent transparent transparent var(--ep-accent)}`,
    `${s} .er-wave-r{right:0;border-color:transparent var(--ep-accent) transparent transparent}`,
    `@keyframes er-ring{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}`,
    `@keyframes er-lift{from{transform:translateY(0)}}`,
    `@keyframes er-wave{from{opacity:.9;transform:scale(.55)}to{opacity:0;transform:scale(1.25)}}`,
    /* 門 */
    `${s} .er-door{position:relative;width:118px;height:150px;margin-top:26px;border:6px solid var(--ep-line);border-bottom:0;perspective:520px;background:var(--ep-deep)}`,
    `${s} .er-door-light{position:absolute;inset:0;background:radial-gradient(circle at 50% 60%,#fff6d8,var(--ep-accent) 45%,transparent 80%);animation:er-glow 1.2s ease-out .35s both}`,
    `${s} .er-door-leaf{position:absolute;top:0;bottom:0;width:50%;background:var(--ep-panel);box-shadow:inset 0 0 0 2px var(--ep-muted)}`,
    `${s} .er-door-leaf b{position:absolute;top:50%;width:6px;height:6px;border-radius:50%;background:var(--ep-accent)}`,
    `${s} .er-door-l{left:0;transform-origin:0 50%;transform:rotateY(-76deg);animation:er-door-l 1.1s ease-in-out .3s both}`,
    `${s} .er-door-r{right:0;transform-origin:100% 50%;transform:rotateY(76deg);animation:er-door-r 1.1s ease-in-out .3s both}`,
    `${s} .er-door-l b{right:7px}`,
    `${s} .er-door-r b{left:7px}`,
    `@keyframes er-door-l{from{transform:rotateY(0)}}`,
    `@keyframes er-door-r{from{transform:rotateY(0)}}`,
    `@keyframes er-glow{from{opacity:.08}}`,
    /* 暗轉 */
    `${s} .er-is-fade .er-stage{background:#050506}`,
    `${s} .er-curtain{position:absolute;inset:0;background:#000;opacity:0;animation:er-curtain 1.3s ease both}`,
    `${s} .er-spot{width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,rgba(255,244,214,.95),rgba(255,214,140,.35) 45%,transparent 70%);animation:er-spot 1.1s ease-out .45s both}`,
    `@keyframes er-curtain{0%,35%{opacity:1}100%{opacity:0}}`,
    `@keyframes er-spot{from{transform:scale(0);opacity:0}}`,
    /* 信 */
    `${s} .er-letter{position:relative;width:118px;height:138px;perspective:560px}`,
    `${s} .er-fold{position:absolute;left:0;right:0;height:46px;background:var(--ep-bg);box-shadow:0 1px 0 var(--ep-muted)}`,
    `${s} .er-fold-top{top:0;transform-origin:50% 100%;animation:er-fold-top .6s ease-in-out .7s both}`,
    `${s} .er-fold-mid{top:46px}`,
    `${s} .er-fold-bot{top:92px;transform-origin:50% 0;animation:er-fold-bot .6s ease-in-out .15s both}`,
    `@keyframes er-fold-top{from{transform:rotateX(-178deg)}}`,
    `@keyframes er-fold-bot{from{transform:rotateX(178deg)}}`,
    `@keyframes er-rise{from{opacity:0;transform:translateY(10px)}}`,
    `@media (prefers-reduced-motion:reduce){${s} .er,${s} .er *{animation:none!important;transition:none!important}}`,
  ].join('\n');
}
