/**
 * 各風格的背景、標題底下的裝飾、整面畫面的前景裝飾：本站自己畫的 SVG 與 CSS，不用圖檔。
 * 回傳的字串只由固定的圖形、數字和 `Paint` 的顏色（都檢查過是 #rrggbb）組成，沒有使用者的字，可以直接當 HTML。
 *
 * 給 OBS 的瀏覽器來源用：會動的東西各自是一個 HTML 元素（或一張 `<svg>`），只動 transform 與 opacity——
 * 在 `<svg>` 裡面動的話，每一格都要重畫整張 1920 × 1080 的圖；不用 filter、backdrop-filter 與 color-mix（OBS 30 以前的瀏覽器核心是
 * Chromium 103；疊在畫面上的透明背景 backdrop-filter 也模糊不到後面的遊戲畫面）。
 */
import { blend, type Paint, veil } from './looks';
import type { LookId } from './spec';

/** 固定的亂數（星星、泡泡的位置；每次畫都一樣） */
function scatter(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1103515245) + 12345) >>> 0;
    return ((a >>> 8) & 0xffff) / 0x10000;
  };
}
const n1 = (v: number) => String(Math.round(v * 10) / 10);
const full = (inner: string, cls = '') =>
  `<svg class="art ${cls}" viewBox="0 0 1920 1080" width="1920" height="1080" fill="none">${inner}</svg>`;

/** 紙的纖維（CSS 背景用；疊在紙色上） */
const FIBRE = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="420"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency=".012 .34" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .28 0 0 0 0 .18 0 0 0 0 .08 0 0 0 .55 -.2"/></filter><rect width="420" height="420" filter="url(#f)" opacity=".5"/></svg>',
)}")`;

/** 底（CSS 的 background）：整面的畫面、「框外鋪背景」都用它 */
export function groundCss(look: LookId, p: Paint): string {
  const g = p.ground;
  switch (look) {
    case 'tome':
      return `${FIBRE},radial-gradient(ellipse 75% 70% at 50% 46%,${blend(g, '#ffffff', 0.34)} 0%,${g} 58%,${blend(g, '#5a3514', 0.38)} 100%)`;
    case 'abyss':
      return `radial-gradient(ellipse 70% 60% at 50% -6%,${blend(g, p.main, 0.42)} 0%,transparent 70%),linear-gradient(180deg,${blend(g, p.main, 0.2)} 0%,${g} 62%,${blend(g, '#000000', 0.55)} 100%)`;
    case 'terminal':
      return `radial-gradient(ellipse 80% 75% at 50% 48%,${blend(g, p.main, 0.15)} 0%,${g} 78%)`;
    case 'dossier':
      return `${FIBRE},linear-gradient(168deg,${blend(g, '#ffffff', 0.16)} 0%,${g} 45%,${blend(g, '#3d2a10', 0.24)} 100%)`;
    case 'neon':
      return `linear-gradient(180deg,${g} 0%,${blend(g, p.main, 0.12)} 66%,${g} 100%)`;
    case 'sunset':
      return `linear-gradient(180deg,${g} 0%,${blend(g, p.main, 0.34)} 58%,${blend(p.main, p.sub, 0.42)} 92%)`;
    case 'retro':
      return `linear-gradient(180deg,${blend(g, '#000000', 0.35)} 0%,${g} 70%,${blend(g, p.sub, 0.18)} 100%)`;
    case 'glass':
      return `radial-gradient(circle at 16% 18%,${veil(p.main, 0.5)} 0%,transparent 44%),radial-gradient(circle at 86% 82%,${veil(p.sub, 0.5)} 0%,transparent 46%),${g}`;
    case 'magical':
      return `radial-gradient(ellipse 62% 58% at 50% 44%,#ffffff 0%,${veil(g, 0)} 100%),linear-gradient(180deg,${blend(g, p.sub, 0.34)} 0%,${g} 48%,${blend(g, p.main, 0.3)} 100%)`;
    default:
      return g;
  }
}

/* ---------- 整面畫面的背景裝飾 ---------- */

function tomeArt(p: Paint): string {
  const line = blend(p.ink, p.ground, 0.25);
  const curl =
    'M6 170V60C6 30 30 6 60 6H170M22 170V74C22 46 46 22 74 22H170' +
    'M40 92c0-30 22-52 52-52 26 0 40 20 34 38-6 17-28 20-36 7-6-11 3-21 12-18' +
    'M92 40c-30 0-52 22-52 52 0 26 20 40 38 34 17-6 20-28 7-36-11-6-21 3-18 12';
  const corner = (t: string) => `<path d="${curl}" transform="${t}"/>`;
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const a = (i * Math.PI) / 12;
    const r = i % 2 ? 404 : 388;
    return `M${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}L${n1(Math.cos(a) * 420)} ${n1(Math.sin(a) * 420)}`;
  }).join('');
  const star = (points: number, r: number, step: number) =>
    `${Array.from({ length: points }, (_, i) => {
      const a = (i * step * 2 * Math.PI) / points - Math.PI / 2;
      return `${i ? 'L' : 'M'}${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}`;
    }).join('')}Z`;
  return (
    `<svg class="turn" viewBox="-424 -424 848 848" style="left:536px;top:96px;width:848px;height:848px" fill="none"><g stroke="${p.sub}" stroke-width="3" opacity=".2"><circle r="420"/><circle r="372"/><circle r="150"/><path d="${ticks}${star(9, 372, 4)}${star(9, 372, 2)}"/></g></svg>` +
    full(
      `<g stroke="${line}" stroke-width="3.5" stroke-linecap="round">${corner('translate(38 38)')}${corner('translate(1882 38) scale(-1 1)')}${corner('translate(38 1042) scale(1 -1)')}${corner('translate(1882 1042) scale(-1 -1)')}` +
        `<path d="M212 44H1708M212 60H1708M212 1036H1708M212 1020H1708M44 212V868M60 212V868M1876 212V868M1860 212V868"/></g>` +
        `<g fill="${p.main}"><path d="M960 30l22 22-22 22-22-22z"/><path d="M960 1006l22 22-22 22-22-22z"/></g>`,
    )
  );
}

function abyssArt(p: Paint): string {
  const r = scatter(41);
  /* 一道光一張小圖（不用 clip-path：會動的元素加裁切，合成時要多一層遮罩） */
  const shafts = [
    [60, 300, 0],
    [400, 210, 3],
    [760, 390, 1.4],
    [1150, 250, 4.6],
    [1460, 350, 2.2],
  ]
    .map(
      ([x, w, d], i) =>
        `<svg class="shaft" viewBox="0 0 100 900" preserveAspectRatio="none" width="${w}" height="900" style="left:${x}px;animation-delay:-${d}s">${
          i
            ? ''
            : `<defs><linearGradient id="beam" x2="0" y2="1"><stop stop-color="${blend(p.main, '#ffffff', 0.3)}" stop-opacity=".24"/><stop offset="1" stop-color="${p.main}" stop-opacity="0"/></linearGradient></defs>`
        }<path fill="url(#beam)" d="M46 0H88L100 900H0Z"/></svg>`,
    )
    .join('');
  const bubbles = Array.from({ length: 22 }, () => {
    const x = 60 + r() * 1800;
    const y = 220 + r() * 820;
    const s = 4 + r() * 13;
    const t = 11 + r() * 12;
    return `<i class="bubble" style="left:${n1(x - s)}px;top:${n1(y - s)}px;width:${n1(s * 2)}px;height:${n1(s * 2)}px;animation-duration:${n1(t)}s;animation-delay:-${n1(r() * t)}s"></i>`;
  }).join('');
  /* 海床的藻：由下往上彎的帶子，左右各一叢 */
  const weed = (side: 'west' | 'east') => {
    const blades = Array.from({ length: side === 'west' ? 7 : 6 }, (_, i) => {
      const x = side === 'west' ? 20 + i * 76 : 40 + i * 86;
      const edge = side === 'west' ? 1 - i / 8 : (i + 1) / 7;
      const h = 130 + edge * 300 * (0.6 + r() * 0.4);
      const b = (r() - 0.5) * 90;
      return `<path d="M${n1(x - 15)} 480C${n1(x - 40 + b)} ${n1(480 - h * 0.35)} ${n1(x + 50)} ${n1(480 - h * 0.65)} ${n1(x + b)} ${n1(480 - h)}C${n1(x + 74)} ${n1(480 - h * 0.6)} ${n1(x - 4 + b)} ${n1(480 - h * 0.35)} ${n1(x + 19)} 480Z"/>`;
    }).join('');
    return `<svg class="weed ${side}" viewBox="0 0 560 480" width="560" height="480" fill="${blend(p.ground, '#000000', 0.35)}">${blades}</svg>`;
  };
  const rings = [170, 290, 410, 530]
    .map(
      (q, i) =>
        `<circle r="${q}" stroke="${p.main}" stroke-width="2" stroke-dasharray="${i % 2 ? '2 16' : 'none'}"/>`,
    )
    .join('');
  return `${shafts}<svg class="rings" viewBox="-532 -532 1064 1064" width="1064" height="1064" fill="none">${rings}</svg>${weed('west')}${weed('east')}${bubbles}`;
}

function terminalArt(p: Paint): string {
  const r = scatter(9);
  /* 右邊一欄的訊號條（長短固定） */
  const dash = Array.from({ length: 30 }, (_, i) => {
    const w = 24 + Math.floor(r() * 12) * 16;
    return `<path class="${i % 5 === 2 ? 'blip' : ''}" style="animation-delay:-${n1(r() * 4)}s" d="M${1800 - w} ${150 + i * 26}H1800"/>`;
  }).join('');
  return full(
    `<path stroke="${p.main}" stroke-opacity=".07" d="${Array.from({ length: 19 }, (_, i) => `M${96 + i * 96} 0V1080`).join('')}${Array.from({ length: 11 }, (_, i) => `M0 ${60 + i * 96}H1920`).join('')}"/>` +
      `<g stroke="${p.main}" stroke-opacity=".3" stroke-width="10">${dash}</g>` +
      `<g stroke="${p.main}" stroke-width="5"><path d="M48 128V48H128M1792 48H1872V128M1872 952V1032H1792M128 1032H48V952"/></g>`,
  );
}

function dossierArt(p: Paint): string {
  const edge = blend(p.ground, '#3d2a10', 0.4);
  const paper = blend(p.ground, '#fffdf4', 0.84);
  return full(
    `<path d="M70 118V70Q70 48 92 48H600Q616 48 624 62L654 112H1828Q1852 112 1852 136V1080H70Z" fill="${blend(p.ground, '#ffffff', 0.14)}" stroke="${edge}" stroke-opacity=".5" stroke-width="3"/>` +
      `<g transform="rotate(-.9 960 560)"><rect x="196" y="150" width="1528" height="836" fill="#000" opacity=".16" transform="translate(10 14)"/><rect x="196" y="150" width="1528" height="836" fill="${blend(paper, p.ground, 0.24)}" transform="rotate(1.6 960 560)"/><rect x="196" y="150" width="1528" height="836" fill="${paper}"/>` +
      `<path d="M196 214H1724" stroke="${p.sub}" stroke-opacity=".3" stroke-width="2"/><path d="M276 150V986" stroke="${p.main}" stroke-opacity=".28" stroke-width="2"/><g fill="${p.ground}"><circle cx="236" cy="330" r="15"/><circle cx="236" cy="568" r="15"/><circle cx="236" cy="806" r="15"/></g></g>` +
      `<g stroke="${blend(p.sub, '#dfe6ea', 0.35)}" stroke-width="7" stroke-linecap="round"><path d="M392 96V262a24 24 0 0 0 48 0V128a38 38 0 0 0-76 0V250"/></g>`,
  );
}

function neonArt(p: Paint): string {
  const y0 = 720;
  const across = Array.from({ length: 9 }, (_, i) => y0 + 360 * ((i + 1) / 9) ** 2);
  const down = Array.from({ length: 23 }, (_, i) => i - 11);
  return (
    `<div class="glow" style="left:-340px;top:-420px;background:radial-gradient(circle,${veil(p.main, 0.55)} 0%,transparent 66%)"></div>` +
    `<div class="glow late" style="right:-420px;bottom:-480px;background:radial-gradient(circle,${veil(p.sub, 0.42)} 0%,transparent 66%)"></div>` +
    full(
      `<g stroke="${p.main}" stroke-opacity=".42" stroke-width="2"><path d="${down.map((i) => `M${960 + i * 86} ${y0}L${960 + i * 400} 1080`).join('')}${across.map((y) => `M0 ${n1(y)}H1920`).join('')}"/></g>` +
        `<path d="M0 ${y0}H1920" stroke="${p.sub}" stroke-opacity=".8" stroke-width="3"/>`,
    )
  );
}

function sunsetArt(p: Paint): string {
  const hill = (y: number, seed: number, color: string) => {
    const r = scatter(seed);
    let d = `M0 1080V${y}`;
    for (let x = 0; x < 1920; x += 320)
      d += `C${x + 110} ${n1(y - 30 - r() * 90)} ${x + 210} ${n1(y + 30 + r() * 40)} ${x + 320} ${n1(y - 10 + r() * 30)}`;
    return `<path d="${d}V1080Z" fill="${color}"/>`;
  };
  const cloud = (x: number, y: number, w: number, d: number) =>
    `<i class="cloud" style="left:${x}px;top:${y}px;width:${w}px;animation-delay:-${d}s"></i>`;
  return (
    full(
      `<defs><radialGradient id="su"><stop stop-color="${blend(p.sub, '#ffffff', 0.45)}"/><stop offset=".5" stop-color="${p.sub}"/><stop offset="1" stop-color="${p.sub}" stop-opacity="0"/></radialGradient></defs>` +
        `<circle cx="1440" cy="900" r="330" fill="url(#su)" opacity=".75"/>` +
        hill(880, 3, blend(p.ground, p.main, 0.5)) +
        hill(940, 11, blend(p.ground, p.main, 0.28)) +
        hill(1004, 23, p.ground),
    ) +
    `${cloud(110, 182, 440, 4)}${cloud(250, 218, 220, 9)}${cloud(1330, 252, 480, 14)}${cloud(1490, 292, 200, 2)}`
  );
}

function retroArt(p: Paint): string {
  const r = scatter(77);
  const stars = Array.from({ length: 70 }, (_, i) => {
    const s = 6 * (1 + Math.floor(r() * 2));
    const x = Math.floor(r() * 318) * 6;
    const y = Math.floor(r() * 140) * 6;
    return `<rect class="${i % 3 ? '' : 'blink'}" style="animation-delay:-${n1(r() * 3)}s" x="${x}" y="${y}" width="${s}" height="${s}" fill="${i % 4 ? p.ink : p.sub}" opacity="${n1(0.4 + r() * 0.6)}"/>`;
  }).join('');
  /* 地面的方塊：兩排，磚縫錯開 */
  const bricks = [0, 1]
    .flatMap((j) =>
      Array.from({ length: 22 }, (_, i) => {
        const x = i * 96 - (j ? 48 : 0);
        return `<rect x="${x}" y="${984 + j * 48}" width="90" height="42" fill="${blend(p.main, p.ground, j ? 0.72 : 0.5)}"/>`;
      }),
    )
    .join('');
  return full(stars + bricks);
}

function glassArt(p: Paint): string {
  return (
    `<div class="glow" style="left:-200px;top:-300px;background:radial-gradient(circle,${veil(p.main, 0.4)} 0%,transparent 66%)"></div>` +
    `<div class="glow late" style="right:-260px;bottom:-420px;background:radial-gradient(circle,${veil(p.sub, 0.4)} 0%,transparent 66%)"></div>` +
    full(
      `<g stroke="${p.ink}" stroke-opacity=".12" stroke-width="2"><circle cx="1560" cy="230" r="150"/><circle cx="1610" cy="280" r="90"/><circle cx="330" cy="830" r="190"/></g>`,
    )
  );
}

/** 四角的閃光、愛心、蝴蝶結：中心 (0, 0) */
const GLINT = 'M0-50Q4-4 50 0Q4 4 0 50Q-4 4-50 0Q-4-4 0-50Z';
const HEART = 'M0 42C-62-4-44-46-18-42C-8-40-2-32 0-24C2-32 8-40 18-42C44-46 62-4 0 42Z';
function ribbon(p: Paint, w: number, tails = true): string {
  const dark = blend(p.main, '#5a1238', 0.35);
  const pale = blend(p.main, '#ffffff', 0.4);
  return (
    `<svg viewBox="-150 -70 300 230" width="${w}" height="${n1((w * 230) / 300)}" fill="none"><g stroke="${dark}" stroke-width="5" stroke-linejoin="round">` +
    (tails
      ? `<path fill="${blend(p.main, '#5a1238', 0.16)}" d="M-8 10C-24 60-54 104-84 140L-52 134L-36 156C-8 110 2 60 8 14ZM8 10C24 60 54 104 84 140L52 134L36 156C8 110-2 60-8 14Z"/>`
      : '') +
    `<path fill="${p.main}" d="M0 0C-40-56-112-72-136-46C-150-26-150 26-136 44C-112 70-40 50 0 0ZM0 0C40-56 112-72 136-46C150-26 150 26 136 44C112 70 40 50 0 0Z"/>` +
    `<path fill="${pale}" stroke="none" d="M-34-16C-62-42-104-50-122-34C-106-34-68-26-34-16ZM34-16C62-42 104-50 122-34C106-34 68-26 34-16Z"/>` +
    `<rect x="-24" y="-26" width="48" height="50" rx="14" fill="${p.main}"/><path fill="#fff" stroke="none" transform="scale(.3)" d="${HEART}"/></g></svg>`
  );
}
function magicalArt(p: Paint): string {
  const r = scatter(52);
  const pale = blend(p.main, '#ffffff', 0.5);
  /* 中間慢慢轉的魔法陣 */
  const ring = (q: number, n: number, size: number, shape: string, color: string, shift = 0) =>
    Array.from({ length: n }, (_, k) => {
      const i = k + shift;
      const a = (i / n) * Math.PI * 2;
      return `<path fill="${color}" transform="translate(${n1(Math.cos(a) * q)} ${n1(Math.sin(a) * q)}) rotate(${n1((i / n) * 360 + 90)}) scale(${size})" d="${shape}"/>`;
    }).join('');
  const five = Array.from({ length: 5 }, (_, i) => {
    const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    return `${i ? 'L' : 'M'}${n1(Math.cos(a) * 330)} ${n1(Math.sin(a) * 330)}`;
  }).join('');
  const circle =
    `<svg class="spin" viewBox="-460 -460 920 920" width="920" height="920" style="left:500px;top:80px" fill="none"><g opacity=".5"><g stroke="${pale}" stroke-width="5"><circle r="446"/><circle r="424" stroke-width="2"/><circle r="332"/><circle r="150" stroke-width="3"/><path stroke-width="4" stroke-linejoin="round" d="${five}Z"/></g>` +
    `${ring(378, 10, 0.5, HEART, pale)}${ring(378, 10, 0.32, GLINT, pale, 0.5)}</g></svg>`;
  const lace = (y: number, flip: boolean) => {
    const dots = Array.from({ length: 33 }, (_, i) => i * 60);
    return `<g transform="translate(0 ${y})${flip ? ' scale(1 -1)' : ''}"><path fill="#fff" d="M0-20H1920V26${dots
      .slice(0, 32)
      .reverse()
      .map((x) => `A30 30 0 0 1 ${x} 26`)
      .join(
        '',
      )}Z"/><g fill="${blend(p.main, '#ffffff', 0.45)}">${dots.map((x) => `<circle cx="${x + 30}" cy="34" r="7"/>`).join('')}</g><path stroke="${p.main}" stroke-width="6" d="M0 6H1920"/></g>`;
  };
  /* 兩邊垂下來的緞帶 */
  const drape = (t: string) =>
    `<g transform="${t}"><path fill="${blend(p.main, '#ffffff', 0.32)}" d="M0 0H92C70 130 150 210 96 340C60 430 96 500 60 590L36 560L8 588C40 500 4 430 34 336C74 214 6 140 0 90Z"/><path fill="${p.main}" opacity=".55" d="M92 0H132C104 120 184 214 128 344C96 430 128 490 96 566L76 546C98 490 66 430 100 338C150 210 74 130 92 0Z"/></g>`;
  const cloud = (x: number, y: number, k: number, color: string) =>
    `<path fill="${color}" transform="translate(${x} ${y}) scale(${k})" d="M-190 130V40C-190-20-120-40-90-8C-80-90 30-110 62-34C96-70 170-40 160 20C200 24 210 60 206 130Z"/>`;
  const glints = Array.from({ length: 34 }, () => {
    const s = 12 + r() * 38;
    const x = r() * 1880;
    const y = 90 + r() * 900;
    const c = [p.main, p.sub, '#ffc94d', '#ffffff'][Math.floor(r() * 4)];
    const shape = r() > 0.24 ? GLINT : HEART;
    return `<svg class="glint" viewBox="-50 -50 100 100" width="${n1(s)}" height="${n1(s)}" style="left:${n1(x)}px;top:${n1(y)}px;animation-delay:-${n1(r() * 4)}s;animation-duration:${n1(2.4 + r() * 2.4)}s"><path fill="${c}" d="${shape}"/></svg>`;
  }).join('');
  return (
    circle +
    full(
      `${cloud(120, 960, 1.3, '#fff')}${cloud(1800, 950, 1.4, '#fff')}${cloud(520, 1010, 1, blend(p.ground, '#ffffff', 0.6))}${cloud(1400, 1004, 1.1, blend(p.ground, '#ffffff', 0.6))}${cloud(960, 1030, 1.2, '#fff')}` +
        `${drape('translate(0 20)')}${drape('translate(1920 20) scale(-1 1)')}${lace(0, false)}${lace(1080, true)}`,
    ) +
    glints +
    `<div class="bowtie" style="left:18px;top:10px">${ribbon(p, 250)}</div><div class="bowtie" style="right:18px;top:10px">${ribbon(p, 250)}</div>`
  );
}

/** 框的角上掛的圖（CSS 背景用） */
export const magicalPin = (kind: 'heart' | 'glint', fill: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-62 -58 124 116"><path fill="${fill}" stroke="#fff" stroke-width="${kind === 'heart' ? 12 : 8}" stroke-linejoin="round" d="${kind === 'heart' ? HEART : GLINT}"/></svg>`,
  )}")`;

export function backArt(look: LookId, p: Paint): string {
  switch (look) {
    case 'tome':
      return tomeArt(p);
    case 'abyss':
      return abyssArt(p);
    case 'terminal':
      return terminalArt(p);
    case 'dossier':
      return dossierArt(p);
    case 'neon':
      return neonArt(p);
    case 'sunset':
      return sunsetArt(p);
    case 'retro':
      return retroArt(p);
    case 'glass':
      return glassArt(p);
    case 'magical':
      return magicalArt(p);
    default:
      return '';
  }
}

/* ---------- 標題底下的裝飾 ---------- */

const strip = (w: number, h: number, inner: string) =>
  `<svg class="rule" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">${inner}</svg>`;

/** 會跳動的長條（霓虹、夕陽、黑白、街機、柔光玻璃） */
function meter(): string {
  const r = scatter(5);
  return `<div class="rule meter">${Array.from({ length: 28 }, () => {
    const h = 0.25 + r() * 0.75;
    return `<i style="height:${Math.round(h * 100)}%;animation-duration:${n1(0.8 + r() * 0.9)}s;animation-delay:-${n1(r() * 1.6)}s"></i>`;
  }).join('')}</div>`;
}

export function titleRule(look: LookId, p: Paint): string {
  switch (look) {
    case 'tome':
      return strip(
        760,
        36,
        `<g stroke="${blend(p.ink, p.ground, 0.2)}" stroke-width="2.5" stroke-linecap="round"><path d="M10 18H310M450 18H750M40 24H300M460 24H720"/><path d="M310 18c14-16 30-16 40 0-10 16-26 16-40 0M450 18c-14-16-30-16-40 0 10 16 26 16 40 0"/></g><path d="M380 2l16 16-16 16-16-16z" fill="${p.main}"/>`,
      );
    case 'abyss': {
      const wave = Array.from({ length: 24 }, (_, i) => `q10 ${i % 2 ? 14 : -14} 20 0`).join('');
      return `<div class="rule tide"><svg viewBox="0 0 480 24" width="480" height="24" fill="none"><path d="M0 12${wave}" stroke="${p.sub}" stroke-width="3"/></svg><svg viewBox="0 0 480 24" width="480" height="24" fill="none"><path d="M0 12${wave}" stroke="${p.sub}" stroke-width="3"/></svg></div>`;
    }
    case 'terminal':
      return `<div class="rule load">${Array.from({ length: 32 }, (_, i) => `<i style="animation-delay:${n1(i * 0.12)}s"></i>`).join('')}</div>`;
    case 'dossier':
      return strip(
        980,
        20,
        `<path d="M6 9C160 3 330 15 500 8S830 4 974 11" stroke="${p.main}" stroke-width="5" stroke-linecap="round" opacity=".85"/>`,
      );
    case 'magical': {
      const heart = (x: number, k: number, c: string) =>
        `<path fill="${c}" transform="translate(${x} 34) scale(${k})" d="${HEART}"/>`;
      const glint = (x: number, k: number) =>
        `<path fill="#ffb92e" transform="translate(${x} 34) scale(${k})" d="${GLINT}"/>`;
      return strip(
        760,
        68,
        `<g stroke="${p.main}" stroke-width="5" stroke-linecap="round"><path d="M20 34H236M524 34H740"/></g>${glint(270, 0.44)}${heart(320, 0.44, p.sub)}${heart(380, 0.68, p.main)}${heart(440, 0.44, p.sub)}${glint(490, 0.44)}${glint(20, 0.3)}${glint(740, 0.3)}`,
      );
    }
    default:
      return meter();
  }
}
