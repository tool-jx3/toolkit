/**
 * 把招牌、牆、時間與燈組成一張圖。
 * 先把每一層畫好（材質、老化，和時間無關），再依時間算光：每一層的顏色 × 照到它的光；燈忽明忽暗時只重算光。
 */
import { makeCanvas } from '@/core/image';
import { awning } from './draw/awning';
import { enamel } from './draw/enamel';
import type { Beam, Circuit, Glow, Job, Lit, Made, Part, Piece } from './draw/job';
import {
  type Box,
  type Canvas,
  context,
  finish,
  raw,
  type Sheet,
  sameSheet,
  shadowOf,
  sheet,
  spread,
  stamp,
  type Work,
} from './draw/kit';
import { lantern } from './draw/lantern';
import { fillAmbient, hourOf } from './draw/light';
import { lightbox } from './draw/lightbox';
import { neon } from './draw/neon';
import { noren } from './draw/noren';
import { side } from './draw/side';
import { OUT, SPOT_RISE, spotLamps } from './draw/spot';
import { drawSky, drawWall, STRIP } from './draw/wall';
import { wood } from './draw/wood';
import { liveLamps } from './lamps';
import type { Doc, Kind, Wear } from './model';
import { angleOf, glows, wearsOf } from './model';
import type { Letters } from './text';

const PAINTERS: Record<Kind, (job: Job) => Piece> = {
  enamel,
  lightbox,
  side,
  neon,
  wood,
  noren,
  lantern,
  awning,
};

/** 100% 時長邊幾 px */
export const LONG_SIDE = 1600;

/** 每種痕跡從多舊開始出現、到 100 時多重 */
const STARTS: Record<Wear, number> = {
  fade: 0.03,
  stain: 0.05,
  yellow: 0.05,
  rust: 0.08,
  chip: 0.1,
  crack: 0.3,
  patch: 0.4,
  hole: 0.5,
};

export function wearAt(doc: Doc, id: Wear): number {
  if (doc.without.includes(id) || !wearsOf(doc).includes(id)) return 0;
  const a = STARTS[id];
  const t = (doc.age / 100 - a) / (1 - a);
  return t <= 0 ? 0 : Math.min(1, t);
}

/** 上照的燈只有不會發光的招牌才有 */
export const hasSpot = (d: Doc): boolean => d.spot && !glows(d);

export interface ScenePlan {
  doc: Doc;
  piece: Piece;
  /** 畫面的範圍（單位） */
  area: Box;
  /** 從旁邊看：轉幾度、畫面攤平時的大小（px）；0 時和 width、height 相同 */
  turn: Turn | null;
  /** 100% 時的大小（px） */
  width: number;
  height: number;
  /** 每單位幾 px（100% 時） */
  unit: number;
  name: Letters;
  small: Letters;
  remake: (k: number) => Piece;
}

/**
 * 從旁邊看的透視：畫面是一塊平面，繞著中間的直線轉。平面上的 x（中間是 0）落在畫面的哪裡、那裡放大幾倍。
 * 直的線還是直的，所以一直條一直條搬就好，字不會糊。
 */
export interface Turn {
  sin: number;
  cos: number;
  /** 眼睛離平面多遠（和 x 同單位） */
  eye: number;
}

export const turnAt = (degrees: number, wide: number): Turn => {
  const a = (degrees * Math.PI) / 180;
  return { sin: Math.sin(a), cos: Math.cos(a), eye: wide * 1.9 };
};
export const turnX = (t: Turn, x: number): number => (t.eye * x * t.cos) / (t.eye + x * t.sin);
export const turnBack = (t: Turn, x: number): number => (x * t.eye) / (t.eye * t.cos - x * t.sin);
export const turnScale = (t: Turn, x: number): number => t.eye / (t.eye + x * t.sin);

/**
 * aspect（寬 ÷ 高）：縮圖用，畫面補到這個比例（牆或天空往外長）；
 * close：側掛只取上面一截、靠近一點看（種類的縮圖用，不然招牌只剩細細一條）。
 */
export function planScene(
  doc: Doc,
  name: Letters,
  small: Letters,
  aspect?: number,
  close = false,
): ScenePlan {
  const job: Job = {
    doc,
    k: 1,
    text: { name: doc.name, sub: doc.sub, notes: doc.notes, icon: doc.icon },
    name,
    small,
    seed: doc.seed,
    wear: (id) => wearAt(doc, id),
  };
  const paint = PAINTERS[doc.kind];
  const piece = paint(job);
  let b = piece.bounds;
  if (hasSpot(doc)) {
    /* 上面的燈也要在畫面裡 */
    const top = Math.min(b.y, (piece.aim?.box ?? b).y - SPOT_RISE);
    b = { ...b, y: top, h: b.y + b.h - top };
  }
  const span = Math.min(b.w, b.h);
  /* 從旁邊看時，離牆的層往旁邊移：沒有牆時兩邊多留這麼多，才不會切到 */
  const drift = Math.max(piece.stand, hasSpot(doc) ? OUT : 0) * Math.abs(leanOf(doc));
  const room =
    doc.wall === 'none'
      ? Math.max(10 + drift, piece.reach)
      : 30 + (doc.margin / 100) * Math.max(320, span * 0.8);
  const area: Box = { x: b.x - room, y: b.y - room, w: b.w + room * 2, h: b.h + room * 2 };
  if (piece.side && doc.wall !== 'none') {
    /* 牆那一條的寬度固定，另一邊照留白 */
    area.w = b.w + room + STRIP;
    if (piece.side.toward === 'right') area.x = b.x - STRIP;
  }
  if (aspect && close && piece.side) {
    const { face } = piece.side;
    const w = face.w * 2.4;
    area.x = piece.side.toward === 'right' ? face.x + face.w * 1.14 - w : face.x - face.w * 0.14;
    area.y = face.y - face.w * 0.16;
    area.w = w;
    area.h = w / aspect;
  } else if (aspect) {
    const w = Math.max(area.w, area.h * aspect);
    const h = w / aspect;
    area.x -= (w - area.w) / 2;
    area.y -= (h - area.h) / 2;
    area.w = w;
    area.h = h;
  }
  const angle = angleOf(doc);
  let turn = angle ? turnAt(angle, area.w) : null;
  let [w, h] = [area.w, area.h];
  if (turn) {
    const near = Math.max(turnScale(turn, -w / 2), turnScale(turn, w / 2));
    const far = Math.min(turnScale(turn, -w / 2), turnScale(turn, w / 2));
    if (doc.wall !== 'none') {
      /* 牆要填滿畫面，只取遠的那一邊也蓋得到的高度；招牌近的那一邊也不能切到 */
      const need = ((b.h + 60) * near) / far;
      if (need > h) {
        area.y -= (need - h) / 2;
        area.h = need;
        h = need;
      }
      h *= far;
    } else h *= near;
    w = turnX(turn, w / 2) - turnX(turn, -w / 2);
  }
  const unit = LONG_SIDE / Math.max(w, h);
  if (turn) turn = { ...turn, eye: turn.eye * unit };
  return {
    doc,
    piece,
    area,
    turn,
    width: Math.round(w * unit),
    height: Math.round(h * unit),
    unit,
    name,
    small,
    remake: (k) => paint({ ...job, k }),
  };
}

export interface Scene {
  plan: ScenePlan;
  k: number;
  made: Made;
  glow: Glow | null;
  beam: Beam | null;
  wall: Sheet | null;
  sky: Sheet | null;
  /** 落在牆上的影子 */
  shade: Sheet | null;
  w: number;
  h: number;
}

/** 燈分成幾組：亮著的一組（0），忽明忽暗的每一盞自己一組（編號＋1） */
export function circuitsOf(doc: Doc): Circuit[] {
  const lamps = liveLamps(doc);
  const odd = Object.keys(lamps).map(Number);
  return [
    { id: 0, has: (lamp) => !odd.includes(lamp) },
    ...odd
      .filter((n) => lamps[n] === 'flicker')
      .map((n) => ({ id: n + 1, has: (lamp: number) => lamp === n })),
  ];
}

const lettersKey = (l: Letters): unknown => [l.face, [...l.swap]];

/**
 * 畫一塊招牌的工人：每一層各記住上一次的結果，只重畫有改到的（改時間不用重畫材質、改燈不用重畫牆）。
 * 預覽的草圖、正式的圖各用一個；匯出用新的一個，畫完就丟。
 */
export class Painter {
  private readonly slots = new Map<string, { key: string; value: unknown }>();
  /** 這一次有幾層是重畫的（測試用） */
  fresh: string[] = [];

  private *keep<T>(slot: string, parts: unknown, make: () => T | Work<T>): Work<T> {
    const key = JSON.stringify(parts);
    const old = this.slots.get(slot);
    if (old?.key === key) return old.value as T;
    const made = make();
    const value = isWork(made) ? yield* made : made;
    this.slots.set(slot, { key, value });
    this.fresh.push(slot);
    yield;
    return value;
  }

  private keys(plan: ScenePlan, k: number) {
    const { doc, area } = plan;
    const dead =
      doc.kind === 'neon' ? Object.keys(doc.lamps).filter((n) => doc.lamps[n] === 'dead') : [];
    const made = [
      k,
      doc.kind,
      doc.name,
      doc.sub,
      doc.notes,
      doc.icon,
      doc.looks[doc.kind],
      doc.age,
      doc.seed,
      doc.without,
      dead,
      lettersKey(plan.name),
      lettersKey(plan.small),
    ];
    const wall = [k, doc.wall, doc.seed, doc.age, area, plan.piece.side ?? null];
    return { made, wall };
  }

  /** 材質都還在：只要重算光（很快），不用先畫草圖 */
  warm(plan: ScenePlan, scale: number): boolean {
    const { made, wall } = this.keys(plan, plan.unit * scale);
    return (
      this.slots.get('made')?.key === JSON.stringify(made) &&
      this.slots.get('wall')?.key === JSON.stringify(wall)
    );
  }

  /** 一層一層畫，層與層之間可以停下來（讓頁面有空處理輸入） */
  *steps(plan: ScenePlan, scale: number): Work<Scene> {
    this.fresh = [];
    const k = plan.unit * scale;
    const { doc } = plan;
    const { made: madeKey, wall: wallKey } = this.keys(plan, k);
    const none = doc.wall === 'none';
    const wall = yield* this.keep('wall', wallKey, () => (none ? null : drawWall(plan, k)));
    const made = yield* this.keep('made', madeKey, () => plan.remake(k).make());
    const glow = yield* this.keep('glow', [madeKey, doc.lamps], () =>
      made.light ? made.light(circuitsOf(doc)) : null,
    );
    const beam = yield* this.keep(
      'beam',
      hasSpot(doc) && [k, plan.area, doc.time, angleOf(doc)],
      () => beamOf(plan, k),
    );
    const sky = yield* this.keep('sky', [wallKey, doc.time], () =>
      wall && plan.piece.side ? drawSky(plan, k) : null,
    );
    const shade = yield* this.keep('shade', [madeKey, plan.area, hourOf(doc), none], () =>
      wall && !plan.piece.side ? castShadows(plan, made, k) : null,
    );
    return {
      plan,
      k,
      made,
      glow,
      wall,
      beam,
      sky,
      shade,
      w: Math.round(plan.width * scale),
      h: Math.round(plan.height * scale),
    };
  }

  build(plan: ScenePlan, scale: number): Scene {
    return finish(this.steps(plan, scale));
  }
}

const isWork = <T>(v: T | Work<T>): v is Work<T> =>
  typeof (v as { next?: unknown } | null)?.next === 'function';

export const buildScene = (plan: ScenePlan, scale: number): Scene =>
  new Painter().build(plan, scale);

function beamOf(plan: ScenePlan, k: number): Beam | null {
  if (!hasSpot(plan.doc)) return null;
  const { box, base } = plan.piece.aim ?? { box: plan.piece.bounds, base: null };
  return spotLamps({
    box,
    area: plan.area,
    k,
    base,
    hour: hourOf(plan.doc),
    lean: leanOf(plan.doc),
  });
}

function castShadows(plan: ScenePlan, made: Made, k: number): Sheet {
  const hour = hourOf(plan.doc);
  const out = sheet(plan.area, Math.min(k, 0.6), false);
  for (const p of made.parts)
    if (p.lift > 0)
      spread(
        out,
        shadowOf(p.art, 3 + p.lift * 0.75, p.lift * hour.dx, p.lift * hour.dy, hour.shadow),
      );
  return out;
}

/** 從旁邊看時，離牆 1 單位往旁邊移多少 */
const leanOf = (d: Doc): number => Math.tan((angleOf(d) * Math.PI) / 180);

/** 每一組燈的亮度（0～1） */
export type Levels = (circuit: number) => number;

/** 整張圖的畫布：正面時大小剛好是 w × h（圖層的邊緣對到整數像素，可能差 1 px） */
function frame(scene: Scene): Sheet {
  const s = sheet(scene.plan.area, scene.k, false);
  if (scene.plan.turn || (s.w === scene.w && s.h === scene.h)) return s;
  const canvas = makeCanvas(scene.w, scene.h);
  const ctx = context(canvas);
  ctx.setTransform(s.k, 0, 0, s.k, -s.px, -s.py);
  return { ...s, canvas, ctx, w: scene.w, h: scene.h };
}

/** 把攤平的畫面轉個角度：一直條一直條縮放 */
function* turnFrame(flat: Sheet, scene: Scene, turn: Turn): Work<Canvas> {
  const { w, h } = scene;
  const out = makeCanvas(w, h);
  const ctx = context(out);
  ctx.imageSmoothingQuality = 'high';
  const t = { ...turn, eye: turn.eye * (scene.k / scene.plan.unit) };
  const half = flat.w / 2;
  const left = turnX(t, -half);
  const step = (turnX(t, half) - left) / w;
  /* 瀏覽器會把畫的動作留到要用時才一起做：每一段看一眼，讓它現在就畫，才不會最後卡住 */
  const eye = context(makeCanvas(1, 1));
  for (let i = 0; i < w; i++) {
    if (i && i % 240 === 0) {
      eye.drawImage(out, 0, 0, 1, 1, 0, 0, 1, 1);
      yield;
    }
    const a = turnBack(t, left + i * step) + half;
    const b = turnBack(t, left + (i + 1) * step) + half;
    const s = turnScale(t, (a + b) / 2 - half);
    const tall = flat.h * s;
    ctx.drawImage(flat.canvas, a, 0, b - a, flat.h, i, (h - tall) / 2, 1, tall);
  }
  return out;
}

/** 從旁邊看：這一層往旁邊移、實心的露出側面 */
function placePart(out: Sheet, lit: Sheet, p: Part, lean: number): void {
  const far = Math.round((p.out ?? p.lift) * lean * out.k);
  if (!far) {
    stamp(out, lit);
    return;
  }
  const deep = Math.round((p.thick ?? 0) * lean * out.k);
  if (deep) {
    const dark = sameSheet(lit, false);
    stamp(dark, lit);
    raw(dark, (x) => {
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = 'rgba(14,12,16,.62)';
      x.fillRect(0, 0, dark.w, dark.h);
    });
    const dir = Math.sign(deep);
    for (let i = far - deep; dir * (far - i) > 0; i += dir * 2)
      stamp(out, { ...dark, px: dark.px + i });
  }
  stamp(out, { ...lit, px: lit.px + far });
}

/** 畫一格：回傳整張圖（背景透明或有牆） */
export const paintFrame = (scene: Scene, levels: Levels): Canvas =>
  finish(paintSteps(scene, levels));

/** 同 paintFrame，一層一層讓出 */
export function* paintSteps(scene: Scene, levels: Levels): Work<Canvas> {
  const { plan, made, glow, beam, wall, sky, shade: dark } = scene;
  const { doc, area } = plan;
  const hour = hourOf(doc);
  const out = frame(scene);
  const soft = Math.min(scene.k, 0.35);
  const on = (l: Lit) => hour.lamp * levels(l.circuit);
  const lean = leanOf(doc);
  const halos = (glow?.halos ?? []).filter((l) => on(l) > 0);
  const add = (to: Sheet, lits: readonly Lit[], mode: GlobalCompositeOperation, f = 1) => {
    for (const l of lits) if (on(l) > 0) spread(to, l.art, mode, on(l) * f);
  };

  if (wall) {
    const l = sheet(area, soft, false);
    fillAmbient(l.ctx, area, hour);
    if (dark) spread(l, dark);
    if (beam?.cast) spread(l, beam.cast);
    add(l, halos, 'lighter');
    if (beam && hour.lamp > 0) spread(l, beam.light, 'lighter', hour.lamp);
    if (sky) {
      /* 天空不受招牌的光影響，牆只有旁邊一條 */
      const strip = sameSheet(wall, false);
      stamp(strip, wall);
      spread(strip, l, 'multiply');
      stamp(strip, wall, 'destination-in');
      stamp(out, sky);
      stamp(out, strip);
    } else {
      stamp(out, wall);
      yield;
      spread(out, l, 'multiply');
    }
  } else add(out, halos, 'source-over');

  for (const [i, p] of made.parts.entries()) {
    yield;
    const tmp = sameSheet(p.art, false);
    stamp(tmp, p.art);
    const l = sheet(area, soft, false);
    fillAmbient(l.ctx, area, hour);
    if (beam?.cast) spread(l, beam.cast);
    const inside = glow?.through?.part === i ? glow.through.lits : [];
    /* 自己會透光的面幾乎不靠外面的光暈，壞掉的那一格才暗得下來 */
    add(l, halos, 'lighter', inside.length ? 0.16 : 0.6);
    if (beam && hour.lamp > 0) spread(l, beam.light, 'lighter', hour.lamp);
    if (inside.length) {
      const m = sameSheet(p.art, false);
      spread(m, l);
      add(m, inside, 'lighter');
      stamp(tmp, m, 'multiply');
    } else spread(tmp, l, 'multiply');
    stamp(tmp, p.art, 'destination-in');
    for (const g of glow?.over ?? [])
      if (g.part === i)
        for (const o of g.lits) if (on(o) > 0) stamp(tmp, o.art, 'source-over', on(o));
    yield;
    placePart(out, tmp, p, lean);
  }
  yield;
  if (beam) {
    const tmp = sameSheet(beam.lamp, false);
    stamp(tmp, beam.lamp);
    const l = sheet(area, soft, false);
    fillAmbient(l.ctx, area, hour);
    if (hour.lamp > 0) {
      l.ctx.globalAlpha = 0.5;
      l.ctx.fillStyle = 'rgb(255,226,176)';
      l.ctx.fillRect(area.x, area.y, area.w, area.h);
    }
    spread(tmp, l, 'multiply');
    stamp(tmp, beam.lamp, 'destination-in');
    stamp(out, tmp);
  }
  /* 鏡頭看到的光暈：亮的地方往外暈開 */
  add(out, halos, wall ? 'screen' : 'source-atop', wall ? 0.42 : 0.22);
  yield;
  return plan.turn ? yield* turnFrame(out, scene, plan.turn) : out.canvas;
}
