/**
 * 輸出 CSS（貼到 OBS 瀏覽器來源的「自訂 CSS」，網址是 Streamkit 的語音小工具）。效果見規格 3.4：
 *
 * - 立繪：把 #root 整個換成立繪圖片（`content: url(…)` 讓元素本身變成一張圖），固定在指定位置。
 *   Streamkit 的頭像、名字都在 #root 裡面，所以一起不顯示；它們仍在 DOM 裡，可以用 :has() 判斷
 *   這個人在不在頻道、有沒有在說話。量得到圖片尺寸時寬高寫死；量不到時以圖片本身的大小繪製。
 * - 位置：左／右／上／下錨點用 left、right、top、bottom；中央用左右（上下）兩邊的距離＋自動外距置中，
 *   不用位移，所以彈跳的位移不會蓋掉置中。
 * - 說話：`#root:has(說話中的頭像)` 播放一組 keyframes（彈跳＝位移、外框光暈＝濾鏡、閃爍＝不透明度），
 *   每半段先慢後快再慢（ease-in-out）。外框光暈＝一層柔和光暈（模糊半徑 w → 4w → w）＋往四個斜角各錯開 w 的實心外框。
 * - 安靜時變暗、不在頻道時隱藏：用 `:not(:has(…))`，較舊的 OBS 不認得 :has() 時整條規則失效，
 *   立繪照常常駐顯示（不會因此永遠消失）。
 * - 名字：body::after，位置相對於立繪（3.4.6）；不跟著彈跳、不變暗。
 * - 嘴型（2026-12-06 跟進原作）：說話時另一組 keyframes 把 #root 的 content 換成張嘴的圖（前半週期立繪、後半張嘴，
 *   steps 直接切換）；週期＝說話效果的週期 ÷ 張嘴次數，和說話效果同一條規則一起開始。content 不能加 !important
 *   （important 的宣告動畫改不了）。只在量得到立繪尺寸（繪製尺寸寫死）時才加，換圖時大小才不會變。
 * - 席位（2026-12-06 跟進原作的「席」）：#root 預設不顯示；每位候選人的規則都加上「他在頻道裡、上面的候選人都不在」
 *   的條件（互斥），所以只會畫出通話中排在最上面的那一位，說話效果、嘴型、名字也只跟著他。
 */
import { STREAMKIT, streamkitUserAvatar, streamkitUserSpeaking } from '@/ccfolia';
import {
  type CssDecls,
  type CssSheet,
  createCssSheet,
  cssComment,
  cssFontWeight,
  cssString,
  cssUrl,
  fallbackKind,
  fallbackStack,
  fontFamilyList,
  fontStack,
  googleFontUrls,
  localFontNames,
  num,
  px,
  safeCssColor,
  strokeShadow8,
  withOpacity,
} from '@/core/css';
import type { FontValue } from '@/core/fonts';
import { alignLost, type Geometry, geometry, glowW, nameText, type Size } from './logic';
import {
  axesOf,
  mouthCountOf,
  mouthStepMs,
  type NameLabel,
  type Preset,
  SOURCE_SIZE,
  type TachieUser,
  userLabel,
} from './model';
import { S } from './strings';

export interface TachieCssInput {
  user: TachieUser | null;
  preset: Preset;
  /** 圖片（data URI 或網址）；沒有時 null */
  image: string | null;
  /** 量到的圖片實際尺寸；量不到時 null */
  natural: Size | null;
  /** 預設集名稱的顯示（註解用；空白時「未命名」） */
  presetLabel?: string;
  /** 預覽用：名字換成這個（例如暫定的「名字」） */
  nameOverride?: string | null;
  /** 張嘴的圖（data URI 或網址；2026-12-06）；沒有時不換圖 */
  mouth?: string | null;
}

/** 說話效果的 keyframes 名稱 */
export const TALK_ANIMATION = 'tk-tachie-talk';
/** 嘴型的 keyframes 名稱（2026-12-06） */
export const MOUTH_ANIMATION = 'tk-tachie-mouth';

/** 外框光暈的濾鏡：柔和光暈（模糊半徑 r）＋往右下、左上、左下、右上各錯開 w 的實心外框 */
export function glowFilter(color: string, w: number, r: number): string {
  const c = safeCssColor(color);
  const d = num(w, 2);
  const n = num(-w, 2);
  return [
    `drop-shadow(0 0 ${px(r)} ${c})`,
    `drop-shadow(${d}px ${d}px 0 ${c})`,
    `drop-shadow(${n}px ${n}px 0 ${c})`,
    `drop-shadow(${n}px ${d}px 0 ${c})`,
    `drop-shadow(${d}px ${n}px 0 ${c})`,
  ].join(' ');
}

/** 名字的 font-family：空白＝沿用頁面字型（null）；電腦字型可以用逗號列多個 */
export function labelFontFamily(font: FontValue): string | null {
  const family = font.family.trim();
  if (!family) return null;
  if (font.source !== 'google' && family.includes(',')) {
    const list = fontFamilyList(family);
    return list ? `${list}, ${fallbackStack(fallbackKind({ source: 'local', family: '' }))}` : null;
  }
  return fontStack(font);
}

/** 名字實際輸出的字重（粗體 700、一般 400；Google 字型換成最接近的實有字重） */
export const labelWeight = (l: Pick<NameLabel, 'bold' | 'font'>): number =>
  cssFontWeight(l.font, l.bold ? 700 : 400);

/* ---------- 位置 ---------- */

/** 立繪的位置（3.4.2）：中央用兩邊距離＋自動外距置中 */
function portraitPosition(p: Preset): CssDecls {
  const { x, y } = axesOf(p.anchor);
  const hx = p.offsetX;
  const vy = p.offsetY;
  const h: CssDecls =
    x === 'left'
      ? { left: px(hx), right: 'auto', 'margin-left': 0, 'margin-right': 0 }
      : x === 'right'
        ? { left: 'auto', right: px(hx), 'margin-left': 0, 'margin-right': 0 }
        : { left: px(hx), right: px(-hx), 'margin-left': 'auto', 'margin-right': 'auto' };
  const v: CssDecls =
    y === 'bottom'
      ? { top: 'auto', bottom: px(vy), 'margin-top': 0, 'margin-bottom': 0 }
      : y === 'top'
        ? { top: px(vy), bottom: 'auto', 'margin-top': 0, 'margin-bottom': 0 }
        : { top: px(-vy), bottom: px(vy), 'margin-top': 'auto', 'margin-bottom': 'auto' };
  return { ...h, ...v };
}

/** calc(基準 ± 偏移)：calcPx('50%', -150) → 'calc(50% - 150px)' */
export function calcPx(base: string, offset: number): string {
  return offset < 0 ? `calc(${base} - ${px(-offset)})` : `calc(${base} + ${px(offset)})`;
}

type From = 'left' | 'right' | 'center';
type Edge = 'start' | 'middle' | 'end';

/**
 * 名字框的水平位置：參考點（距左緣 offset、距右緣 offset、中央＋offset）上放名字框的左緣／中心／右緣。
 * 回傳 left／right 與水平位移。
 */
function horizontal(from: From, offset: number, edge: Edge): { decls: CssDecls; tx: string } {
  const at = (k: From, o: number): string =>
    k === 'left' ? px(o) : k === 'right' ? calcPx('100%', -o) : calcPx('50%', o);
  if (edge === 'end') {
    /* 右緣對齊參考點：用 right 表示（距右緣時就是 offset 本身） */
    const right =
      from === 'right'
        ? px(offset)
        : from === 'left'
          ? calcPx('100%', -offset)
          : calcPx('50%', -offset);
    return { decls: { left: 'auto', right }, tx: '0' };
  }
  return { decls: { left: at(from, offset), right: 'auto' }, tx: edge === 'middle' ? '-50%' : '0' };
}

/** 名字框的位置與寬度（3.4.6） */
function labelPlacement(p: Preset, g: Geometry): CssDecls {
  const l = p.label;
  const { x, y } = axesOf(p.anchor);
  const hx = p.offsetX;
  const vy = p.offsetY;
  const dx = l.x;
  const W = g.baseW;
  let box: { decls: CssDecls; tx: string };
  let width: string = 'max-content';
  let textAlign: string = 'left';
  if (W !== null && (!l.bar || l.barWidth === 'fill')) {
    /* 名字框寬＝W，與立繪同一個水平位置再加水平偏移；文字在框內對齊 */
    width = px(W);
    textAlign = l.align;
    box =
      x === 'left'
        ? horizontal('left', hx + dx, 'start')
        : x === 'right'
          ? horizontal('right', hx - dx, 'end')
          : horizontal('center', hx + dx - W / 2, 'start');
  } else if (W !== null) {
    /* 字幕條配合文字：字幕條的左緣／中心／右緣對齊立繪框的左緣／中心／右緣 */
    const edge: Edge = l.align === 'left' ? 'start' : l.align === 'right' ? 'end' : 'middle';
    const k = l.align === 'left' ? 0 : l.align === 'right' ? 1 : 0.5;
    box =
      x === 'left'
        ? horizontal('left', hx + k * W + dx, edge)
        : x === 'right'
          ? horizontal('right', hx + (1 - k) * W - dx, edge)
          : horizontal('center', hx + (k - 0.5) * W + dx, edge);
  } else {
    /* 不知道寬度：縮成文字寬，對齊錨點那一側 */
    box =
      x === 'left'
        ? horizontal('left', hx + dx, 'start')
        : x === 'right'
          ? horizontal('right', hx - dx, 'end')
          : horizontal('center', hx + dx, 'middle');
  }
  let ty = '0';
  const v: CssDecls =
    y === 'bottom'
      ? { top: 'auto', bottom: px(vy + l.y) }
      : y === 'top'
        ? { top: px(vy - l.y), bottom: 'auto' }
        : { top: calcPx('50%', -(vy + l.y)), bottom: 'auto' };
  if (y === 'center') ty = '-50%';
  const transform = box.tx === '0' && ty === '0' ? 'none' : `translate(${box.tx}, ${ty})`;
  return { ...box.decls, ...v, width, 'text-align': textAlign, transform };
}

/** 字幕條的底色：色碼是 3 或 6 位時才套不透明度 */
export function barBackground(l: Pick<NameLabel, 'barColor' | 'barOpacity'>): string {
  const c = safeCssColor(l.barColor);
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)
    ? withOpacity(c, Math.min(100, Math.max(0, l.barOpacity)))
    : c;
}

function labelDecls(p: Preset, g: Geometry, text: string): CssDecls {
  const l = p.label;
  const family = labelFontFamily(l.font);
  const pad = l.bar && (l.barPadX > 0 || l.barPadY > 0) ? `${px(l.barPadY)} ${px(l.barPadX)}` : 0;
  return {
    content: cssString(text),
    display: 'block',
    position: 'fixed',
    'z-index': 2,
    margin: 0,
    'box-sizing': 'border-box',
    'white-space': 'pre',
    'pointer-events': 'none',
    ...labelPlacement(p, g),
    'font-family': family,
    'font-size': px(Math.max(1, l.size)),
    'font-weight': labelWeight(l),
    'font-style': 'normal',
    'line-height': 1.2,
    'letter-spacing': 'normal',
    color: safeCssColor(l.color),
    'text-shadow':
      l.stroke && l.strokeWidth > 0
        ? strokeShadow8(l.strokeWidth, safeCssColor(l.strokeColor))
        : 'none',
    'background-color': l.bar ? barBackground(l) : 'transparent',
    padding: pad,
    'border-radius': l.bar && l.barRadius > 0 ? px(l.barRadius) : 0,
  };
}

/* ---------- 一個人的立繪、說話效果、變暗、名字（單人與席位共用） ---------- */

/** 一個人（單人的輸出，或席位的一位候選人）要畫的東西 */
interface Part {
  who: string;
  p: Preset;
  image: string | null;
  g: Geometry;
  text: string;
  showName: boolean;
  fx: { bounce: boolean; glow: boolean; blink: boolean };
  anyFx: boolean;
  /** 張嘴的圖：有立繪、量得到尺寸（繪製尺寸寫死，換圖時大小不變）時才用 */
  mouth: string | null;
  avatar: string;
  speaking: string;
  font: FontValue;
}

function partOf(user: TachieUser, input: Omit<TachieCssInput, 'user'>): Part {
  const p = input.preset;
  const g = geometry(p, input.image ? input.natural : null);
  const text = input.nameOverride ?? nameText(user);
  const fx = { bounce: p.bounce && p.bounceHeight > 0, glow: p.glow, blink: p.blink };
  return {
    who: userLabel(user),
    p,
    image: input.image,
    g,
    text,
    showName: p.label.show && !!text,
    fx,
    anyFx: fx.bounce || fx.glow || fx.blink,
    mouth: input.image && input.mouth && g.sized ? input.mouth : null,
    avatar: streamkitUserAvatar(user.id),
    speaking: streamkitUserSpeaking(user.id),
    font: { ...p.label.font, weight: labelWeight(p.label) },
  };
}

/** 張嘴的圖有設定，但量不到立繪的尺寸，所以嘴型沒有寫進輸出（警告用） */
export function cssMouthLost(
  p: Pick<Preset, 'width'>,
  image: string | null,
  mouth: string | null | undefined,
  natural: Size | null,
): boolean {
  return !!image && !!mouth && !geometry(p, natural).sized;
}

/**
 * 立繪（root＝選到 #root 的選擇器）、說話效果、嘴型、安靜時變暗。layer 是立繪規則前的說明。
 * 有嘴型時 content 與 object-fit 不加 !important（動畫才換得了圖），也不提高權重（「不在頻道時隱藏」要蓋得過）。
 */
function portraitRules(css: CssSheet, t: Part, root: string, layer: string): void {
  const { p, g, fx } = t;
  css.comment([
    layer,
    g.sized && g.drawW !== null && g.drawH !== null
      ? S.css.drawSize(Number(num(g.drawW, 2)), g.drawH)
      : S.css.drawFallback,
  ]);
  css.rule(
    root,
    {
      content: cssUrl(t.image ?? ''),
      display: 'block',
      position: 'fixed',
      'z-index': 1,
      'box-sizing': 'content-box',
      width: g.drawW !== null ? px(g.drawW) : 'auto',
      height: g.drawH !== null ? px(g.drawH) : 'auto',
      'min-width': 0,
      'min-height': 0,
      'max-width': 'none',
      'max-height': 'none',
      padding: 0,
      border: 0,
      background: 'none',
      'box-shadow': 'none',
      'object-fit': 'fill',
      visibility: 'visible',
      ...portraitPosition(p),
    },
    t.mouth ? { animated: ['content', 'object-fit'], noBoost: true } : undefined,
  );

  /* ---- 說話效果、嘴型 ---- */
  if (t.anyFx || t.mouth) {
    const animations: string[] = [];
    const period = Math.round(p.period);
    const fxList = [
      fx.bounce ? S.css.bounce(p.bounceHeight) : null,
      fx.glow ? S.css.glow(glowW(p)) : null,
      fx.blink ? S.css.blink : null,
    ].filter((v): v is string => !!v);
    const interval = mouthStepMs(p);
    css.comment(
      [
        t.anyFx ? S.css.effects(fxList.join('、'), period) : null,
        t.mouth ? S.css.mouth(Number(num(interval, 3)), mouthCountOf(p), period) : null,
      ].filter((v): v is string => !!v),
    );
    if (t.anyFx) {
      const w = glowW(p);
      const rest: CssDecls = {
        transform: fx.bounce ? 'translateY(0)' : undefined,
        filter: fx.glow ? glowFilter(p.glowColor, w, w) : undefined,
        opacity: fx.blink ? 1 : undefined,
      };
      const peak: CssDecls = {
        transform: fx.bounce ? `translateY(${px(-p.bounceHeight)})` : undefined,
        filter: fx.glow ? glowFilter(p.glowColor, w, 4 * w) : undefined,
        opacity: fx.blink ? 0.35 : undefined,
      };
      const name = css.keyframes(TALK_ANIMATION, { '0%, 100%': rest, '50%': peak });
      animations.push(`${name} ${num(Math.max(1, p.period), 0)}ms ease-in-out infinite`);
    }
    if (t.mouth) {
      /* 前半週期是立繪（沒寫的 0%、100% 用 #root 本來的圖），後半換成張嘴的圖；steps 讓它直接切換、不淡入淡出 */
      const name = css.keyframes(MOUTH_ANIMATION, {
        '50%': { content: cssUrl(t.mouth), 'object-fit': 'contain' },
      });
      animations.push(`${name} ${num(interval, 3)}ms steps(1, end) infinite`);
    }
    css.rule(`${root}:has(${t.speaking})`, { animation: animations.join(', ') });
  }

  /* ---- 安靜時變暗 ---- */
  if (p.dim) {
    css.comment(S.css.dim);
    css.rule(`${root}:not(:has(${t.speaking}))`, { filter: 'brightness(0.5)' });
  }
}

/** 名字（body＝選到 body 的選擇器；名字畫在它的 ::after） */
function nameRules(css: CssSheet, t: Part, body: string): void {
  const { g } = t;
  css.comment(
    [
      S.css.name(t.text),
      g.baseW !== null
        ? g.baseFromActual
          ? S.css.nameBaseActual(Number(num(g.baseW, 2)))
          : S.css.nameBase(Number(num(g.baseW, 2)))
        : null,
    ].filter((v): v is string => !!v),
  );
  /* 不提高權重：「不在頻道時隱藏」的規則要蓋得過這條（名字沒有動畫，位移不必讓給動畫） */
  css.rule(`${body}::after`, labelDecls(t.p, g, t.text), { noBoost: true });
}

/** 開頭與 Streamkit 的部分（單人與席位共用） */
function pageRules(css: CssSheet, hideNote: string): void {
  css.rule('html, body', {
    margin: 0,
    padding: 0,
    background: 'transparent',
    overflow: 'hidden',
  });
  css.comment(hideNote);
  css.rule(STREAMKIT.container, { display: 'none' });
}

/** 一組「人 × 預設集」的 CSS */
export function buildTachieCss(input: TachieCssInput): string {
  const { user, preset: p } = input;
  if (!user) return `${cssComment(S.css.noUser)}\n`;

  const t = partOf(user, input);
  const obsFeatures = [
    t.anyFx || t.mouth ? '說話偵測' : null,
    p.dim ? '安靜時變暗' : null,
    p.hideAway ? '不在頻道時隱藏' : null,
  ].filter((v): v is string => !!v);

  const css = createCssSheet({ animated: ['transform', 'filter', 'opacity'] });
  css.header({
    title: S.css.title(t.who, input.presetLabel ?? (p.name.trim() || '未命名')),
    toolName: S.toolName,
    exampleUrl: S.css.exampleUrl,
    urlNote: S.css.urlNote,
    size: { ...SOURCE_SIZE, note: S.css.sizeNote },
    obs: obsFeatures.length ? { version: 31, features: obsFeatures } : null,
    localFonts: t.showName ? localFontNames([t.font]) : [],
    notes: [S.css.oneSource],
  });
  if (t.showName) for (const u of googleFontUrls([t.font])) css.import(u);
  pageRules(css, S.css.hideStreamkit);

  /* ---- 立繪 ---- */
  if (input.image) {
    portraitRules(css, t, '#root', S.css.layer(t.who));
  } else {
    css.comment(S.css.noImage);
    css.rule('#root', { display: 'none' });
  }

  /* ---- 不在頻道時隱藏 ---- */
  if (p.hideAway) {
    css.comment(t.showName ? S.css.hideWithName : S.css.hide);
    const sels = [
      input.image ? `#root:not(:has(${t.avatar}))` : null,
      t.showName ? `body:not(:has(${t.avatar}))::after` : null,
    ].filter((v): v is string => !!v);
    if (sels.length) css.rule(sels, { display: 'none' });
  }

  /* ---- 名字 ---- */
  if (t.showName) nameRules(css, t, 'body');
  return css.toString();
}

/* ---------- 席位（2026-12-06 跟進原作的「席」） ---------- */

export interface SeatCandidateInput extends Omit<TachieCssInput, 'user'> {
  user: TachieUser;
}

export interface SeatCssInput {
  /** 席位的名稱（空白時「未命名」） */
  name: string;
  /** 候選人，上面的優先；preset 已經換成席位的位置（presetInSeat） */
  candidates: readonly SeatCandidateInput[];
}

/**
 * 候選人 k（0 起算）顯示的條件：他在頻道裡，而且排在他上面的候選人都不在。
 * 每一位的條件互斥，所以每一位的立繪、說話效果、名字可以各寫各的，不會互相蓋掉。
 */
export function seatActive(avatars: readonly string[], k: number): string {
  return [`:has(${avatars[k]})`, ...avatars.slice(0, k).map((a) => `:not(:has(${a}))`)].join('');
}

/** 一個席位的 CSS（一個瀏覽器來源）：通話中的候選人裡排在最上面的那一位，畫在席位的位置；沒有人時什麼都不畫 */
export function buildSeatCss(input: SeatCssInput): string {
  const seatName = input.name.trim() || S.css.seatUnnamed;
  if (!input.candidates.length) return `${cssComment(S.css.seatEmpty(seatName))}\n`;

  const parts = input.candidates.map((c) => partOf(c.user, c));
  const named = parts.filter((t) => t.showName);
  /* 席位整個靠 :has()，較舊的 OBS 什麼都不顯示（不是「只有效果不會動」），所以 OBS 版本寫在說明裡 */
  const css = createCssSheet({ animated: ['transform', 'filter', 'opacity'] });
  css.header({
    title: S.css.seatTitle(seatName, parts.length),
    toolName: S.toolName,
    exampleUrl: S.css.exampleUrl,
    urlNote: S.css.urlNote,
    size: { ...SOURCE_SIZE, note: S.css.sizeNote },
    obs: null,
    localFonts: localFontNames(named.map((t) => t.font)),
    notes: [S.css.seatNote, S.css.seatObs],
  });
  for (const u of googleFontUrls(named.map((t) => t.font))) css.import(u);
  pageRules(css, S.css.hideStreamkitSeat);
  css.comment(S.css.seatBase);
  css.rule('#root', { display: 'none' });

  const avatars = parts.map((t) => t.avatar);
  parts.forEach((t, k) => {
    const active = seatActive(avatars, k);
    const label = input.candidates[k].presetLabel ?? (t.p.name.trim() || '未命名');
    if (t.image) portraitRules(css, t, `#root${active}`, S.css.candidate(k + 1, t.who, label));
    else css.comment(S.css.candidateNoImage(k + 1, t.who, label));
    if (t.showName) nameRules(css, t, `body${active}`);
  });
  return css.toString();
}

/** 對齊有沒有寫進輸出（F59 的警告用） */
export function cssAlignLost(p: Preset, image: string | null, natural: Size | null): boolean {
  return alignLost(p, geometry(p, image ? natural : null));
}
