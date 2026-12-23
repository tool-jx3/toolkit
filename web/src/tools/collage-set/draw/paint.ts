/** 一個元素怎麼畫：先畫內容（以框的左上角為原點），再套邊緣淡出、陰影、位置與動態 */

import { peekArt } from '@/core/artlib/sources';
import type { AssetImageRef } from '@/core/assets';
import { contrastRatio } from '@/core/color';
import { FALLBACK_STACK } from '@/core/fonts';
import type { DrawableImage } from '@/core/image';
import { imageSize } from '@/core/image';
import { drawPicture } from '@/core/vector';
import { EMBLEM_IDS, type EmblemId, emblemShapes } from '@/core/vector/emblems';
import {
  type Colors,
  type El,
  type FallStyle,
  type FontRole,
  type FrameStyle,
  fillWords,
  type Hud,
  type Look,
  type Pic,
  type Prop,
  personIndex,
  type SetDoc,
} from '../model';
import { blend, type Ctx, type Layer, layer, lum, maskPath, rgba } from './base';
import { figure } from './figure';
import { drawFrame, drawShape, printedFoot } from './frame';
import { HUD_DRAW, LIVE_HUDS } from './hud';
import { drawText, drawTitle, softInk, type TypeSpec } from './letters';
import { drawProp } from './prop';
import { type Treat, treat } from './treat';
import { drawFall, drawNet, drawSmoke, drawWash } from './weather';

export interface Env {
  d: SetDoc;
  colors: Colors;
  /** 上傳的圖 */
  bitmaps: ReadonlyMap<string, DrawableImage>;
  /** 內建圖、字型讀好時會變 */
  stamp: string;
}
interface Found {
  key: string;
  img: DrawableImage;
}
const uploaded = (env: Env, ref: AssetImageRef | null | undefined): Found | null => {
  const img = ref ? env.bitmaps.get(ref.id) : undefined;
  return ref && img ? { key: ref.id, img } : null;
};
export function findPic(env: Env, p: Pic): Found | null {
  const up = uploaded(env, p.image);
  if (up || !p.art) return up;
  const img = peekArt(p.art);
  return img ? { key: p.art, img } : null;
}
/** 元素用的圖 */
function pictureOf(env: Env, e: El): Found | null {
  if (e.src === 'own') return findPic(env, e.pic);
  if (e.src === 'verdict') return findPic(env, env.d.verdicts[env.d.verdict]!.pic);
  if (e.src === 'cast') return portrait(env, personIndex(env.d, e.who), e.pose);
  return findPic(env, env.d.pics[e.src]);
}
const portrait = (env: Env, i: number, pose: El['pose']): Found | null => {
  const c = env.d.cast[i];
  if (!c) return null;
  return uploaded(env, c.pics[pose]) ?? (pose === 'mini' ? null : uploaded(env, c.pics.main));
};
export function familyOf(d: SetDoc, role: FontRole): string {
  const name = (r: FontRole) => `"${d.fonts[r].family.replace(/["\\]/g, '')}"`;
  return role === 'body'
    ? `${name('body')}, ${FALLBACK_STACK}`
    : `${name(role)}, ${name('body')}, ${FALLBACK_STACK}`;
}
/** 主色和底色裡比較暗、比較亮的 */
const darkOf = (c: Colors) => (lum(c[0]) < lum(c[1]) ? c[0] : c[1]);
const brightOf = (c: Colors) => (lum(c[0]) < lum(c[1]) ? c[1] : c[0]);

const treatOf = (e: El, f: Found, w: number, h: number, more: Partial<Treat>): Treat => ({
  key: f.key,
  img: f.img,
  w,
  h,
  fit: 'cover',
  look: 'tone',
  dark: '#000000',
  bright: '#ffffff',
  light: e.light,
  contrast: e.contrast,
  blur: e.blur,
  grain: e.grain,
  zoom: e.zoom,
  px: e.px,
  py: e.py,
  ...more,
});
const stamp = (ctx: Ctx, c: Layer, x: number, y: number, w: number, h: number) => {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c as CanvasImageSource, x, y, w, h);
};
/** 去背圖外面的一圈（貼紙邊）：同一張圖的剪影往外挪一圈疊起來 */
function rim(
  ctx: Ctx,
  c: Layer,
  w: number,
  h: number,
  width: number,
  color: string,
  k: number,
): void {
  const pad = width + 2;
  const { canvas, ctx: q } = layer(w + pad * 2, h + pad * 2, k);
  const n = 20;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    stamp(q, c, pad + Math.cos(a) * width, pad + Math.sin(a) * width, w, h);
  }
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = color;
  q.fillRect(0, 0, w + pad * 2, h + pad * 2);
  stamp(ctx, canvas, -pad, -pad, w + pad * 2, h + pad * 2);
}

/* ---------- 角色 ---------- */

/** 把一位角色畫進框裡（沒有圖就畫替身） */
function person(
  ctx: Ctx,
  env: Env,
  e: El,
  i: number,
  o: { x: number; y: number; w: number; h: number },
  k: number,
  whole: boolean,
): void {
  const c = env.d.cast[i];
  const f = portrait(env, i, e.pose);
  const dark = darkOf(env.colors);
  const bright = brightOf(env.colors);
  if (f && c) {
    const pick = treat(
      treatOf(e, f, o.w, o.h, {
        fit: whole ? 'contain' : 'cover',
        look: e.look,
        dark,
        bright,
        zoom: c.zoom,
        px: c.px,
        py: c.py,
        blur: 0,
      }),
      k,
    );
    if (whole && e.line) {
      ctx.save();
      ctx.translate(o.x, o.y);
      rim(ctx, pick, o.w, o.h, e.line, env.colors[e.c], k);
      ctx.restore();
    }
    stamp(ctx, pick, o.x, o.y, o.w, o.h);
    return;
  }
  ctx.save();
  ctx.translate(o.x, o.y);
  const back = env.colors[e.b];
  const ink = whole ? dark : lum(back) < 0.32 ? blend(back, bright, 0.24) : blend(back, dark, 0.82);
  figure(ctx, i < 0 ? 0 : i, o.w, o.h, ink, whole ? bright : env.colors[e.c], whole);
  ctx.restore();
}
/** 角色框的位置（左上角、大小、角度） */
export function panelBoxes(
  e: Pick<El, 'w' | 'h' | 'count' | 'gap' | 'arrange' | 'amount' | 'name' | 'size'>,
): {
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
}[] {
  const { count: n, gap, arrange, w: W } = e;
  const foot = e.name === 'below' ? e.size * 2.6 : 0;
  const side = e.name === 'side' ? e.size * 1.7 : 0;
  const H = e.h;
  const mid = (n - 1) / 2;
  const at = (i: number) => (mid ? (i - mid) / mid : 0);
  if (arrange === 'column') {
    const h = (H - gap * (n - 1)) / n - foot;
    return Array.from({ length: n }, (_, i) => ({
      x: 0,
      y: i * (h + foot + gap),
      w: W - side,
      h,
      turn: 0,
    }));
  }
  if (arrange === 'grid') {
    const rows = n > 3 ? 2 : 1;
    const cols = Math.ceil(n / rows);
    const w = (W - gap * (cols - 1)) / cols;
    const h = (H - gap * (rows - 1)) / rows - foot;
    return Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / cols);
      const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
      const off = ((cols - inRow) * (w + gap)) / 2;
      return { x: off + (i % cols) * (w + gap), y: r * (h + foot + gap), w: w - side, h, turn: 0 };
    });
  }
  /* 中間空出來：amount 是空的寬度 */
  const hole = arrange === 'split' ? (W * e.amount) / 125 : 0;
  const left = Math.ceil(n / 2);
  const w = (W - hole - gap * Math.max(0, n - 1 - (hole ? 1 : 0))) / n;
  const drop = arrange === 'row' || arrange === 'split' ? 0 : (H * e.amount) / 200;
  const h = H - drop - foot;
  return Array.from({ length: n }, (_, i) => {
    const q = at(i);
    const x = i * (w + gap) + (hole && i >= left ? hole - gap : 0);
    let y = 0;
    let turn = 0;
    if (arrange === 'vee') y = drop * (1 - Math.abs(q));
    else if (arrange === 'peak') y = drop * Math.abs(q);
    else if (arrange === 'arc') {
      y = drop * q * q;
      turn = q * e.amount * 0.28;
    } else if (arrange === 'stairs') y = n > 1 ? (drop * i) / (n - 1) : 0;
    return { x, y, w: w - side, h, turn };
  });
}

function carved(env: Env, e: El): DrawableImage | null {
  if (e.style !== 'ornate') return null;
  const f = findPic(env, { art: 'framewide', image: null });
  if (!f) return null;
  const s = imageSize(f.img);
  return treat(
    {
      key: f.key,
      img: f.img,
      w: s.width,
      h: s.height,
      fit: 'contain',
      look: 'tone',
      dark: blend(env.colors[e.a], '#000000', 0.82),
      bright: blend(env.colors[e.a], '#ffffff', 0.35),
      light: 0,
      contrast: 12,
      blur: 0,
      grain: 0,
      zoom: 100,
      px: 50,
      py: 50,
    },
    1,
  );
}
const frameOf = (env: Env, e: El, w: number, h: number, seed: number, k: number) => ({
  style: e.style as FrameStyle,
  mask: e.mask,
  w,
  h,
  a: env.colors[e.a],
  b: env.colors[e.b],
  c: env.colors[e.c],
  line: e.line,
  seed,
  small: familyOf(env.d, 'small'),
  carved: carved(env, e),
  k,
});
/** 框自己一層：有挖洞的樣式才不會挖到下面 */
function framed(
  ctx: Ctx,
  w: number,
  h: number,
  k: number,
  cut: boolean,
  paint: (c: Ctx) => void,
): void {
  if (!cut) {
    paint(ctx);
    return;
  }
  const p = 12;
  const { canvas, ctx: c } = layer(w + p * 2, h + p * 2, k);
  c.translate(p, p);
  paint(c);
  stamp(ctx, canvas, -p, -p, w + p * 2, h + p * 2);
}
/** 自己有挖洞的小裝飾 */
const CUT_HUDS = new Set(['heart', 'lacebar']);
const cuts = (e: El) => e.style === 'lace' || e.style === 'film';

function nameTag(ctx: Ctx, env: Env, e: El, i: number, w: number, h: number): void {
  const c = env.d.cast[i];
  if (!c || e.name === 'none') return;
  const s = e.size;
  const font = (role: FontRole, size: number) =>
    `${env.d.fonts[role].weight} ${size}px ${familyOf(env.d, role)}`;
  /* 寫在框外面：看底色決定用亮的還是暗的（框的顏色常常太接近底色） */
  const outside = lum(env.colors[0]) < 0.5 ? brightOf(env.colors) : darkOf(env.colors);
  /* 底下可能是任何東西：字後面墊一圈相反的明暗 */
  const put = (text: string, x: number, y: number, max?: number) => {
    if (e.name !== 'inside') {
      ctx.strokeStyle = rgba(
        lum(String(ctx.fillStyle)) < 0.5 ? brightOf(env.colors) : darkOf(env.colors),
        0.85,
      );
      ctx.lineWidth = s * 0.2;
      ctx.strokeText(text, x, y, max);
    }
    ctx.fillText(text, x, y, max);
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.textBaseline = 'middle';
  if (e.name === 'inside') {
    const bar = s * 1.7;
    const edge = Math.min(w, h) * 0.05;
    const foot = printedFoot(e.style, w, h);
    const H = h - foot;
    const [x0, w0] = foot ? [edge, w - edge * 2] : [0, w];
    const ink = lum(env.colors[e.b]) < 0.5 ? brightOf(env.colors) : darkOf(env.colors);
    const plate = plateFor(env.colors[e.b], ink);
    const g = ctx.createLinearGradient(0, H - bar * 2.2, 0, H);
    g.addColorStop(0, rgba(plate, 0));
    g.addColorStop(0.6, rgba(plate, 0.86));
    g.addColorStop(1, plate);
    ctx.fillStyle = g;
    ctx.fillRect(x0, H - bar * 2.2, w0, bar * 2.2);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = font('display', s);
    put(c.name, w / 2, H - s * 1.05, w * 0.86);
    /* 身分的小字用重點色；重點色在墊色上看不清楚時改用名字的顏色 */
    ctx.fillStyle = contrastRatio(env.colors[e.c], plate) < 3 ? ink : env.colors[e.c];
    ctx.font = font('small', s * 0.5);
    put(c.tag, w / 2, H - s * 2, w * 0.86);
  } else if (e.name === 'side') {
    /* 直排在右邊 */
    ctx.fillStyle = outside;
    ctx.textAlign = 'center';
    ctx.font = font('display', s);
    const chars = [...c.name];
    const step = Math.min(s * 1.12, (h * 0.72) / Math.max(1, chars.length));
    chars.forEach((ch, j) => {
      const x = w + s * 0.9;
      const y = s * 0.6 + j * step;
      if (/[A-Za-z0-9]/.test(ch)) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 2);
        put(ch, 0, 0);
        ctx.restore();
      } else put(ch, x, y);
    });
    ctx.fillStyle = env.colors[e.c];
    ctx.save();
    ctx.translate(w + s * 0.9, h);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'left';
    ctx.font = font('small', s * 0.46);
    put(c.tag, 0, 0, h * 0.26);
    ctx.restore();
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = env.colors[e.c];
    ctx.font = font('small', s * 0.55);
    put(c.tag, w / 2, h + s * 0.75, w);
    ctx.fillStyle = outside;
    ctx.font = font('display', s);
    put(c.name, w / 2, h + s * 1.7, w * 1.1);
  }
  ctx.restore();
}
/** 名字底下的墊色：和字太接近（鮮豔的粉紅配白字）就往反方向調，到看得清楚為止。 */
function plateFor(base: string, ink: string): string {
  const away = lum(ink) < 0.5 ? '#ffffff' : '#000000';
  let plate = base;
  for (let t = 0.1; t < 0.7 && contrastRatio(ink, plate) < 5.5; t += 0.1)
    plate = blend(base, away, t);
  return plate;
}
function drawPanels(ctx: Ctx, env: Env, e: El, k: number): void {
  const boxes = panelBoxes(e);
  const mid = (e.count - 1) / 2;
  boxes.forEach((b, i) => {
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
    ctx.rotate((b.turn * Math.PI) / 180);
    ctx.translate(-b.w / 2, -b.h / 2);
    framed(ctx, b.w, b.h, k, cuts(e), (c) => {
      c.save();
      /* 梯形：兩邊的都朝中間斜 */
      if (e.mask === 'trap' && i > mid) {
        c.translate(b.w, 0);
        c.scale(-1, 1);
      }
      const flip = e.mask === 'trap' && i > mid;
      drawFrame(c, frameOf(env, e, b.w, b.h, e.seed + i, k), (q, o) => {
        if (flip) {
          q.translate(b.w, 0);
          q.scale(-1, 1);
        }
        const g = q.createLinearGradient(0, o.y, 0, o.y + o.h);
        g.addColorStop(0, rgba(env.colors[e.c], 0));
        g.addColorStop(1, rgba(env.colors[e.c], 0.22));
        q.fillStyle = g;
        q.fillRect(o.x, o.y, o.w, o.h);
        person(q, env, e, i, o, k, false);
      });
      c.restore();
    });
    nameTag(ctx, env, e, i, b.w, b.h);
    ctx.restore();
  });
}

/* ---------- 內容 ---------- */

const typeSpec = (env: Env, e: El, p: number): TypeSpec => ({
  text: fillWords(env.d, e.text, Math.max(0, personIndex(env.d, e.who))),
  family: familyOf(env.d, e.font),
  weight: env.d.fonts[e.font].weight,
  a: tone(env, e),
  b: env.colors[e.b],
  c: env.colors[e.c],
  p,
  enter: e.enter,
});
/** 結果的字用結果自己的顏色 */
const tone = (env: Env, e: El): string =>
  e.text.includes('{結果}') ? env.colors[env.d.verdicts[env.d.verdict]!.tone] : env.colors[e.a];
const EMBLEM = new Set<string>(EMBLEM_IDS);

export function content(ctx: Ctx, env: Env, e: El, t: number, p: number, k: number): void {
  const { w, h } = e;
  const a = env.colors[e.a];
  const b = env.colors[e.b];
  const c = env.colors[e.c];
  switch (e.kind) {
    case 'photo': {
      const f = pictureOf(env, e);
      const path = maskPath(e.mask, w, h, e.seed);
      ctx.save();
      ctx.clip(path);
      if (f)
        stamp(
          ctx,
          treat(treatOf(e, f, w, h, { look: e.style as Look, dark: a, bright: b }), k),
          0,
          0,
          w,
          h,
        );
      else if (e.src !== 'own' || e.pic.image || !e.pic.art) {
        ctx.fillStyle = rgba(blend(a, b, 0.5), 0.35);
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
      if (e.line) {
        ctx.strokeStyle = c;
        ctx.lineWidth = e.line;
        ctx.lineJoin = 'round';
        ctx.stroke(path);
      }
      break;
    }
    case 'item': {
      const f = pictureOf(env, e);
      if (!f) break;
      const pick = treat(
        treatOf(e, f, w, h, { fit: 'contain', look: e.style as Look, dark: a, bright: b }),
        k,
      );
      if (e.line && e.style !== 'edge') rim(ctx, pick, w, h, e.line, c, k);
      if (e.style === 'edge') {
        ctx.save();
        ctx.shadowColor = b;
        ctx.shadowBlur = 14 * k;
        stamp(ctx, pick, 0, 0, w, h);
        ctx.restore();
      }
      stamp(ctx, pick, 0, 0, w, h);
      break;
    }
    case 'shape':
      drawShape(
        ctx,
        {
          style: e.style,
          mask: e.mask,
          w,
          h,
          a,
          b,
          c,
          line: e.line,
          amount: e.amount,
          seed: e.seed,
          grain: e.grain,
        },
        k,
      );
      break;
    case 'screen':
      framed(ctx, w, h, k, cuts(e), (q) =>
        drawFrame(q, frameOf(env, e, w, h, e.seed, k), (g, o) => {
          const f = pictureOf(env, e);
          if (f)
            stamp(
              g,
              treat(
                treatOf(e, f, o.w, o.h, {
                  look: e.look,
                  dark: darkOf(env.colors),
                  bright: brightOf(env.colors),
                }),
                k,
              ),
              o.x,
              o.y,
              o.w,
              o.h,
            );
          const label = fillWords(env.d, e.text);
          if (label) {
            g.font = `${env.d.fonts.small.weight} ${e.size}px ${familyOf(env.d, 'small')}`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillStyle = softInk(
              f ? brightOf(env.colors) : lum(b) < 0.5 ? brightOf(env.colors) : darkOf(env.colors),
            );
            g.fillText(label, o.x + o.w / 2, o.y + o.h / 2, o.w * 0.9);
          }
        }),
      );
      break;
    case 'panels':
      drawPanels(ctx, env, e, k);
      break;
    case 'person': {
      const i = personIndex(env.d, e.who);
      if (e.style === 'cut') person(ctx, env, e, i, { x: 0, y: 0, w, h }, k, true);
      else
        framed(ctx, w, h, k, cuts(e), (q) =>
          drawFrame(q, frameOf(env, e, w, h, e.seed, k), (g, o) =>
            person(g, env, e, i, o, k, false),
          ),
        );
      break;
    }
    case 'title': {
      const f = e.style === 'photo' ? pictureOf(env, e) : null;
      drawTitle(
        ctx,
        e,
        typeSpec(env, e, p),
        k,
        f ? treat(treatOf(e, f, w, h, { look: e.look, dark: b, bright: a }), k) : null,
      );
      break;
    }
    case 'text':
      drawText(ctx, e, typeSpec(env, e, p));
      break;
    case 'hud':
      framed(ctx, w, h, k, CUT_HUDS.has(e.style), (q) => {
        q.save();
        q.fillStyle = a;
        q.strokeStyle = a;
        HUD_DRAW[e.style as Hud](q, {
          w,
          h,
          a,
          b,
          c,
          line: e.line,
          amount: e.amount,
          seed: e.seed,
          text: fillWords(env.d, e.text),
          small: familyOf(env.d, 'small'),
          t: (t * e.times) % 1,
        });
        q.restore();
      });
      break;
    case 'prop':
      drawProp(
        ctx,
        {
          style: e.style as Prop,
          w,
          h,
          a,
          b,
          c,
          line: e.line,
          amount: e.amount,
          seed: e.seed,
        },
        k,
      );
      break;
    case 'emblem': {
      const id = (EMBLEM.has(e.pic.art) ? e.pic.art : EMBLEM_IDS[0]) as EmblemId;
      const s = Math.min(w, h) / 104;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      paintShapes(ctx, emblemShapes(id, { fill: a, line: b }), s);
      ctx.restore();
      break;
    }
    case 'net':
      ctx.save();
      drawNet(ctx, { style: e.style, w, h, a, c, line: e.line, amount: e.amount, seed: e.seed }, t);
      ctx.restore();
      break;
    case 'fall':
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      drawFall(
        ctx,
        {
          style: e.style as FallStyle,
          w,
          h,
          a,
          b: c,
          amount: e.amount,
          power: e.power,
          seed: e.seed,
          times: e.times,
        },
        t,
      );
      ctx.restore();
      break;
    case 'smoke':
      drawSmoke(
        ctx,
        { style: e.style, w, h, a, amount: e.amount, seed: e.seed, times: e.times },
        t,
        k,
      );
      break;
    default:
      drawWash(ctx, { style: e.style, w, h, a, amount: e.amount, seed: e.seed });
  }
}
/** `@/core/vector` 的圖元畫在目前的位置（drawPicture 會重設變換，所以先畫到自己的畫布） */
function paintShapes(ctx: Ctx, items: Parameters<typeof drawPicture>[1]['items'], s: number): void {
  const n = 104 * s;
  const k = Math.max(0.5, Math.hypot(ctx.getTransform().a, ctx.getTransform().b));
  const { canvas, ctx: c } = layer(n, n, k);
  drawPicture(
    c,
    { width: 104, height: 104, items: [{ type: 'group', x: 52, y: 52, items }] },
    s * k,
  );
  stamp(ctx, canvas, -n / 2, -n / 2, n, n);
}

/* ---------- 淡出、陰影、動態 ---------- */

/** 每一格都要重畫內容的 */
export const isLive = (e: El): boolean =>
  e.kind === 'fall' ||
  e.kind === 'smoke' ||
  (e.kind === 'net' && e.style !== 'thread' && e.style !== 'fan') ||
  (e.kind === 'hud' && LIVE_HUDS.includes(e.style as Hud));
export const isMoving = (e: El): boolean => isLive(e) || e.move !== 'none';

function fadeOut(c: Ctx, e: El, x: number, y: number, W: number, H: number): void {
  const q = Math.max(0.01, e.fadeSize / 100);
  const { w, h } = e;
  c.save();
  c.globalCompositeOperation = 'destination-in';
  const ramp = (x1: number, y1: number, x2: number, y2: number, both: boolean) => {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    const s = both ? q / 2 : q;
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(s * 0.5, 'rgba(0,0,0,0.42)');
    g.addColorStop(s, '#000');
    if (both) {
      g.addColorStop(1 - s, '#000');
      g.addColorStop(1 - s * 0.5, 'rgba(0,0,0,0.42)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
    }
    c.fillStyle = g;
    c.fillRect(x, y, W, H);
  };
  switch (e.fade) {
    case 'bottom':
      ramp(0, h, 0, 0, false);
      break;
    case 'top':
      ramp(0, 0, 0, h, false);
      break;
    case 'left':
      ramp(0, 0, w, 0, false);
      break;
    case 'right':
      ramp(w, 0, 0, 0, false);
      break;
    case 'sides':
      ramp(0, 0, w, 0, true);
      break;
    case 'all':
      ramp(0, 0, w, 0, true);
      ramp(0, 0, 0, h, true);
      break;
    default: {
      c.scale(w / 2, h / 2);
      const g = c.createRadialGradient(1, 1, 0, 1, 1, 1);
      g.addColorStop(0, '#000');
      g.addColorStop(Math.max(0, 1 - q), '#000');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(-1, -1, 4, 4);
    }
  }
  c.restore();
}
/** 框外還會畫到多遠（看板的腳、發光、錯位的字） */
export function bleed(e: El): number {
  const m = Math.max(e.w, e.h);
  let q = 14 + e.line * 3 + e.shadow * 0.9;
  if ((e.kind === 'screen' || e.kind === 'panels' || e.kind === 'person') && e.style === 'board')
    q += e.h * 0.46;
  if (e.style === 'neon' || e.style === 'edge') q += 60;
  if (e.kind === 'panels') q += e.size * 3 + (e.arrange === 'arc' ? m * 0.06 : 0);
  if (e.kind === 'title') q += e.h * 0.3 + 24;
  if (e.style === 'hud') q += 40;
  return Math.ceil(q);
}
/** 內容加上淡出，畫成一張（畫布比框大一圈） */
export function sprite(
  env: Env,
  e: El,
  t: number,
  p: number,
  k: number,
): { canvas: Layer; pad: number } {
  const pad = bleed(e);
  const { canvas, ctx } = layer(e.w + pad * 2, e.h + pad * 2, k);
  ctx.translate(pad, pad);
  content(ctx, env, e, t, p, k);
  if (e.fade !== 'none') fadeOut(ctx, e, -pad, -pad, e.w + pad * 2, e.h + pad * 2);
  return { canvas, pad };
}
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const TAU = Math.PI * 2;

/** 擺到畫面上：位置、動態（t＝一輪的進度）、登場（p＝0～1） */
export function placeEl(
  ctx: Ctx,
  e: El,
  t: number,
  p: number,
  k: number,
  paint: (c: Ctx) => void,
): void {
  if (p <= 0) return;
  ctx.save();
  let alpha = e.opacity / 100;
  let x = e.x;
  let y = e.y;
  let turn = e.turn;
  let sx = e.flip ? -1 : 1;
  let sy = 1;
  const m = Math.min(e.w, e.h);
  const q = TAU * t * e.times;
  const s = e.power / 100;
  switch (e.move) {
    case 'float':
      y += Math.sin(q + e.seed) * (6 + m * 0.05) * s * 1.4;
      break;
    case 'sway':
      turn += Math.sin(q + e.seed) * 9 * s;
      break;
    case 'spin':
      turn += 360 * t * e.times * (e.flip ? -1 : 1);
      break;
    case 'pulse': {
      const v = 1 + Math.sin(q) * 0.09 * s;
      sx *= v;
      sy *= v;
      break;
    }
    case 'blink':
      alpha *= 1 - s * (0.5 + 0.5 * Math.cos(q + e.seed));
      break;
    case 'pan':
      x += Math.sin(q) * e.w * 0.045 * s;
      break;
    case 'shake':
      x += (Math.sin(q * 7) + Math.sin(q * 11 + 1)) * 5 * s;
      y += Math.sin(q * 9 + 2) * 6 * s;
      break;
  }
  if (p < 1) {
    const v = easeOut(p);
    const far = 90;
    switch (e.enter) {
      case 'fade':
        alpha *= p;
        break;
      case 'up':
        y += (1 - v) * far;
        alpha *= v;
        break;
      case 'down':
        y -= (1 - v) * far;
        alpha *= v;
        break;
      case 'left':
        x -= (1 - v) * far * 4;
        alpha *= v;
        break;
      case 'right':
        x += (1 - v) * far * 4;
        alpha *= v;
        break;
      case 'zoom': {
        const z = 0.6 + 0.4 * back(p);
        sx *= z;
        sy *= z;
        alpha *= Math.min(1, p * 2);
        break;
      }
      case 'stamp': {
        const z = 1 + (1 - v) * 1.5;
        sx *= z;
        sy *= z;
        alpha *= Math.min(1, p * 1.6);
        break;
      }
    }
  }
  ctx.translate(x, y);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.scale(sx, sy);
  ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
  if (e.blend !== 'normal') ctx.globalCompositeOperation = e.blend;
  if (e.shadow) {
    ctx.shadowColor = `rgba(0,0,0,${0.25 + e.shadow / 160})`;
    ctx.shadowBlur = (6 + e.shadow * 0.5) * k;
    ctx.shadowOffsetY = e.shadow * 0.18 * k;
  }
  if (p < 1 && e.enter === 'wipe') {
    ctx.beginPath();
    const w = e.w + 80;
    ctx.rect(-w / 2, -e.h, w * easeOut(p), e.h * 2);
    ctx.clip();
  }
  ctx.translate(-e.w / 2, -e.h / 2);
  paint(ctx);
  ctx.restore();
}
/** 直接畫一格（編輯時每次都重畫，圖片的質感有快取） */
export function drawEl(ctx: Ctx, env: Env, e: El, t: number, p: number, k: number): void {
  placeEl(ctx, e, t, p, k, (c) => {
    if (e.fade === 'none' && !e.shadow && e.blend === 'normal') return content(c, env, e, t, p, k);
    const s = sprite(env, e, t, p, k);
    stamp(c, s.canvas, -s.pad, -s.pad, e.w + s.pad * 2, e.h + s.pad * 2);
  });
}
