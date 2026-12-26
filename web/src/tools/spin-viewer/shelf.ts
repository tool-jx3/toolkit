/** 展示架（規格 3.8）：把現在的角色拍一圈存起來、排在架子上、動圖與網頁 */
import { addImageFile } from '@/core/assets';
import { canvasToBlob } from '@/core/image';
import { type InteractiveHtml, mountedHtml } from '@/core/interactive';
import { pictureUrl } from '@/core/spin/page';
import { spinCss } from '@/core/spin/player';
import { spinRules } from '@/core/spin/rules';
import {
  mountShelf,
  paintShelf,
  type ShelfConfig,
  type ShelfFigure,
  type ShelfLive,
} from '@/core/spin/shelf';
import { paintStage, type SpinSkin, stageReach } from '@/core/spin/stage';
import { PICTURE_FONT } from '@/core/vector';
import { facesReady } from '@/core/vector/faces';
import { fitSize, lightness, linear, mix, rect, text } from '@/core/vector/kit';
import { titleFrame } from '@/core/vector/stage';
import type { PictureClip } from '@/ui/PictureMotion';
import type { Shown } from './art';
import { type Display, type Layout, layOut } from './display';
import type { SpinDoc } from './model';
import { assets } from './model';
import { type Canvas, canvasOf, penFor } from './pictures';
import type { Shelf, ShelfItem } from './shelfDoc';
import { makeSkin, over, type Skin, skinKey, wood } from './skin';
import { S } from './strings';

/* ---------- 拍一圈 ---------- */
/** 存起來的角色多高（px）、一圈最多幾張 */
const [CELL, SHOTS] = [400, 72];
/** 現在的角色一圈的圖排成一張大圖，存進資產庫；罩子和底座只記設定，畫的時候才做，轉起來邊緣才清楚 */
export async function snapFigure(
  v: Shown,
  d: Display,
  name: string,
  id: string,
): Promise<ShelfItem> {
  const rules = spinRules(v);
  const count = v.loop ? Math.min(SHOTS, v.frames.length) : Math.min(SHOTS, v.count);
  const ch = Math.round(Math.min(CELL, v.frames.find((f) => f)?.height ?? CELL));
  const cw = Math.max(1, Math.round((ch * v.box.w) / v.box.h));
  const cols = Math.max(1, Math.round(Math.sqrt((count * ch) / cw)));
  const sheet = canvasOf(cw * cols, ch * Math.ceil(count / cols));
  const g = penFor(sheet);
  g.imageSmoothingQuality = 'high';
  const step = (v.hi - v.lo) / (v.loop ? count : Math.max(1, count - 1));
  for (let i = 0; i < count; i++) {
    const pic = v.frames[rules.at(v.lo + i * step, false).a];
    if (pic) g.drawImage(pic, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch);
  }
  const webp = await canvasToBlob(sheet, 'image/webp', 0.92).catch(() => null);
  const blob = webp?.type === 'image/webp' ? webp : await canvasToBlob(sheet, 'image/png');
  const { ref } = await addImageFile(assets, blob, { name: name || '角色', maxSide: 8000 });
  const display = structuredClone(d);
  Object.assign(display, {
    scene: 'none',
    sceneImage: null,
    ratio: 'auto',
  } satisfies Partial<Display>);
  /* 只有角色的時候，放在架子上也只有角色 */
  if (!v.stage)
    Object.assign(display, {
      cover: 'none',
      base: 'none',
      card: 'none',
      bits: 'none',
      led: false,
      mirror: 0,
    } satisfies Partial<Display>);
  const { lo, hi, loop } = v;
  return { id, name, image: ref, count, cols, cw, ch, lo, hi, loop, size: 100, display };
}

/* ---------- 排版 ---------- */
/** 一層多高、角色多高、層板多厚、外框多寬、兩個之間空多少 */
const [ROW, TALL, BOARD, EDGE, GAP] = [530, 360, 40, 46, 30];
/** 排版時的高度：只是一個單位，最後都會縮放 */
const UNIT = 600;
export interface Rack {
  width: number;
  height: number;
  figures: ShelfFigure[];
  /** 每個角色的展示盒怎麼排（貼圖照它的大小畫） */
  layouts: Layout[];
  /** 每一層層板的上緣 */
  boards: number[];
  labels: { x: number; y: number; w: number; text: string }[];
}
const rackColor = (s: Shelf): string =>
  s.rack === 'wood' ? s.color : { white: '#f3f0ea', black: '#20232c', none: '#2a2d36' }[s.rack];
export function rackOf(s: Shelf): Rack {
  const n = s.items.length;
  const per = s.row || (n <= 5 ? Math.max(1, n) : Math.ceil(n / 2));
  const all = s.items.map((it) => {
    const at = layOut(it.display, it.cw, it.ch, UNIT, rackColor(s));
    at.stage.shadow = it.display.base === 'clear' ? 0.5 : 1;
    const { side, up, down } = stageReach(at.stage);
    const half = Math.max(side, at.box.w / 2) * 1.03;
    const top = Math.max(up, at.box.h);
    /* 罩子很高、角色放很大時也不要頂到上一層 */
    const k = Math.min(((TALL / at.box.h) * it.size) / 100, (ROW - BOARD - 14) / (top + down));
    return { it, at, k, half: half * k, top: top * k, down: down * k };
  });
  const rows: (typeof all)[] = [];
  for (let i = 0; i < n; i += per) rows.push(all.slice(i, i + per));
  const wide = rows.map((r) => r.reduce((a, x) => a + x.half * 2 + GAP, GAP));
  const width = 2 * Math.ceil((Math.max(560, ...wide) + EDGE * 2) / 2);
  const height = 2 * Math.ceil((EDGE * 2 + ROW * Math.max(1, rows.length)) / 2);
  const figures: ShelfFigure[] = [];
  const labels: Rack['labels'] = [];
  const boards = rows.map((_, i) => EDGE + ROW * (i + 1) - BOARD);
  for (const [i, r] of rows.entries()) {
    const free = (width - EDGE * 2 - wide[i]!) / (r.length + 1);
    let x = EDGE + GAP + free;
    for (const { it, at, k, half, top, down } of r) {
      const { name, cols, cw, ch, count, lo, hi, loop } = it;
      const [cx, foot] = [x + half, boards[i]! + 12 - down];
      figures.push({
        ...{ name, cols, cw, ch, count, lo, hi, loop, k },
        stage: at.stage,
        box: at.box,
        dx: cx - at.stage.cx * k,
        dy: foot - at.stage.foot * k,
        x,
        y: foot - top,
        w: half * 2,
        h: top + down,
      });
      if (s.names && name)
        labels.push({ x: cx, y: boards[i]! + BOARD * 0.64, w: half * 2 + GAP, text: name });
      x += half * 2 + GAP + free;
    }
  }
  if (!boards.length) boards.push(EDGE + ROW - BOARD);
  return { width, height, figures, layouts: all.map((x) => x.at), boards, labels };
}
/** 每個角色的底座、名牌、背板：設定沒變的不重畫 */
const kept = new Map<string, Promise<Skin>>();
export function shelfSkins(s: Shelf, r: Rack, faces: number): Promise<Skin[]> {
  const keys = s.items.map(
    (it, i) => `${faces}${skinKey(it.display, it.name, r.layouts[i]!)}${it.display.cardImage?.id}`,
  );
  for (const k of kept.keys()) if (!keys.includes(k)) kept.delete(k);
  return Promise.all(
    keys.map((key, i) => {
      const old = kept.get(key);
      if (old) return old;
      const it = s.items[i]!;
      const made = makeSkin(it.display, it.name, r.layouts[i]!);
      kept.set(key, made);
      made.catch(() => kept.delete(key));
      return made;
    }),
  );
}
/** 架子：背板、層板、名字 */
export function paintRack(s: Shelf, r: Rack): Canvas {
  const { width: w, height: h } = r;
  const c = canvasOf(w, h);
  const g = penFor(c);
  const color = rackColor(s);
  const dark = lightness(color) < 0.55;
  if (s.rack !== 'none') {
    if (s.rack === 'wood') wood(g, w, h, mix(color, '#000000', 0.35), 90);
    else {
      g.fillStyle = mix(color, '#000000', s.rack === 'white' ? 0.07 : 0.3);
      g.fillRect(0, 0, w, h);
    }
    for (const y of r.boards) {
      /* 每一層上面有燈，下面暗 */
      const top = y - ROW + BOARD;
      const f = g.createLinearGradient(0, top, 0, y);
      f.addColorStop(0, 'rgba(0,0,0,.42)');
      f.addColorStop(0.09, dark ? 'rgba(255,226,170,.42)' : 'rgba(255,255,255,.75)');
      f.addColorStop(0.7, dark ? 'rgba(255,226,170,.07)' : 'rgba(255,255,255,.1)');
      f.addColorStop(1, 'rgba(0,0,0,.2)');
      g.fillStyle = f;
      g.fillRect(EDGE, top, w - EDGE * 2, y - top);
    }
  }
  const plank = (x: number, y: number, pw: number, ph: number, tone: number) => {
    const b = canvasOf(pw, ph);
    const p = penFor(b);
    const k = mix(color, tone > 0 ? '#ffffff' : '#000000', Math.abs(tone));
    if (s.rack === 'wood') {
      /* 木紋順著長的那一邊 */
      if (ph > pw) {
        p.rotate(Math.PI / 2);
        p.translate(0, -pw);
      }
      wood(p, Math.max(pw, ph), Math.min(pw, ph), k, Math.max(20, Math.min(pw, ph)));
    } else {
      p.fillStyle = k;
      p.fillRect(0, 0, pw, ph);
    }
    g.save();
    g.shadowColor = 'rgba(0,0,0,.45)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 5;
    g.drawImage(b, x, y);
    g.restore();
  };
  if (s.rack !== 'none') {
    for (const y of r.boards) {
      /* 層板：看得到一點上面，再來是前緣 */
      plank(EDGE, y, w - EDGE * 2, BOARD + 2, 0);
      g.fillStyle = linearOn(g, y, BOARD * 0.36, dark);
      g.fillRect(EDGE, y, w - EDGE * 2, BOARD * 0.36);
    }
    plank(0, 0, EDGE, h, -0.05);
    plank(w - EDGE, 0, EDGE, h, -0.05);
    plank(0, h - EDGE, w, EDGE, -0.08);
    plank(0, 0, w, EDGE, 0.02);
  }
  over(
    g,
    r.labels.flatMap(({ x, y, w: lw, text: t }) => {
      const size = fitSize(t, 20, lw - 28);
      const pw = Math.min(
        lw - 6,
        [...t].reduce((a, ch) => a + (ch < 'Ā' ? 0.6 : 1), 0) * size + 28,
      );
      return [
        rect(x - pw / 2, y - 14, pw, 29, {
          fill: linear(x, y - 14, x, y + 15, [0, '#f4e3b4'], [1, '#c9a35a']),
          stroke: '#7d5f26',
          width: 1,
          radius: 3,
        }),
        text(t, x, y + 0.5, size, { fill: '#3a2a10', weight: 700, anchor: 'middle' }),
      ];
    }),
  );
  return c;
}
function linearOn(g: CanvasRenderingContext2D, y: number, h: number, dark: boolean) {
  const f = g.createLinearGradient(0, y, 0, y + h);
  f.addColorStop(0, 'rgba(0,0,0,.3)');
  f.addColorStop(0.75, dark ? 'rgba(255,240,210,.2)' : 'rgba(255,255,255,.7)');
  f.addColorStop(1, dark ? 'rgba(255,240,210,.5)' : 'rgba(255,255,255,.95)');
  return f;
}

/* ---------- 播放與匯出 ---------- */
const room: { c: HTMLCanvasElement | null } = { c: null };
const how = { rules: spinRules, stage: paintStage };
export function shelfConfig(
  d: Pick<SpinDoc, 'seconds' | 'auto' | 'page'>,
  r: Rack,
  urls: { sheets: string[]; skins: SpinSkin<string>[]; back: string } = {
    sheets: [],
    skins: [],
    back: '',
  },
): ShelfConfig {
  const { seconds, auto, page } = d;
  const { width, height, figures } = r;
  return { title: '', width, height, figures, seconds, auto, page, ...urls };
}
export function shelfClip(seconds: number, r: Rack, live: ShelfLive): PictureClip {
  const rules = r.figures.map((f) => spinRules(f));
  const { width, height, figures } = r;
  const words = r.labels.map((l) => l.text);
  return {
    width,
    height,
    duration: seconds,
    loop: true,
    frame: () => titleFrame(width, height, PICTURE_FONT, words),
    render(ctx, t) {
      const angles = rules.map((x) => x.auto(t / seconds));
      paintShelf(ctx, width, height, figures, live, angles, how, room);
    },
  };
}
export function shelfStill(r: Rack, live: ShelfLive, turn: number): Canvas {
  const c = canvasOf(r.width, r.height);
  const angles = r.figures.map((f) => spinRules(f).keep(turn));
  paintShelf(penFor(c), r.width, r.height, r.figures, live, angles, how, room);
  return c;
}
const dataUrl = (blob: Blob): Promise<string> =>
  new Promise((ok, no) => {
    const f = new FileReader();
    f.onload = () => ok(String(f.result));
    f.onerror = () => no(new Error('圖片存不進網頁。'));
    f.readAsDataURL(blob);
  });
export async function shelfHtml(d: SpinDoc): Promise<InteractiveHtml> {
  const r = rackOf(d.shelf);
  const sheets = await Promise.all(
    d.shelf.items.map(async (x) => {
      const blob = await assets.get(x.image.id);
      if (!blob) throw new Error('有角色的圖不在這個瀏覽器裡了，請拿掉再放一次。');
      return dataUrl(blob);
    }),
  );
  const { labels } = r;
  if (labels.length)
    await facesReady(() => [
      titleFrame(
        1,
        1,
        PICTURE_FONT,
        labels.map((l) => l.text),
      ),
    ]);
  const urlOf = async (c: Canvas | null) => (c ? await pictureUrl(c) : null);
  const skins: SpinSkin<string>[] = [];
  for (const v of await shelfSkins(d.shelf, r, 0)) {
    const [top, side, card] = await Promise.all([v.top, v.side, v.card].map(urlOf));
    skins.push({ top: top ?? null, side: side ?? null, card: card ?? null, scene: null });
  }
  const urls = { sheets, skins, back: await pictureUrl(paintRack(d.shelf, r)) };
  return mountedHtml({
    name: S.name,
    prefix: 'sv',
    title: S.shelf,
    page: 'html,body{margin:0;background:transparent}body{box-sizing:border-box;min-height:100vh;padding:12px}',
    css: shelfCss,
    mount: mountShelf,
    config: shelfConfig(d, r, urls),
    libs: { ...how, paint: paintShelf },
  });
}
export const shelfCss = (s: string): string =>
  `${spinCss(s)}\n${s}{max-width:1100px}${s} .sv-panel{max-width:760px;margin-left:auto;margin-right:auto}`;
