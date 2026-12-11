/**
 * 畫整張斷面圖（編輯畫面與匯出共用）。呼叫前先把 canvas 縮放成「1 單位＝1 格」、原點是建築的左上角。
 *
 * 順序：紙 → （地圖本體的範圍裡）天空、地層、屋頂、區域（內牆、設備）、太窄的縫、通道、淹水、光、格線、
 * 樓層標示、區域名、備註 → 外框線 → 紙的老舊 → 圖框與標題欄 → （編輯畫面）選取與隔間的把手。
 *
 * 拖曳設備時的快取（draw/dragCache.ts，規格 D26）用 `part` 只畫其中一段：拖的那件之前、之後（不含那件）、
 * 從那件開始；沒有 `part` 時照舊一次畫完（指令和改版前逐個相同）。
 */
import { drawPaperWear } from '@/core/paperWear';
import { type FixtureDef, fixtureDef, glowOf } from '../model/catalog';
import {
  type Box,
  CEIL_T,
  FLOOR_T,
  interiorOf,
  isGmShaft,
  type Layout,
  type Rect,
  type RoomBox,
  touchingPairs,
  WALL_T,
} from '../model/layout';
import { clamp, ITEM_PAD } from '../model/ops';
import {
  type Audience,
  type EnvId,
  type Fixture,
  momentOfEnv,
  type Note,
  type SectionDoc,
  type SelRef,
} from '../model/types';
import {
  type Boxes,
  fixtureShown,
  nameShown,
  notePlace,
  noteShown,
  roomLook,
  shaftShown,
} from '../model/visibility';
import { drawEarth, drawSky, hatchRect } from './backdrop';
import { BREAKABLE, drawFixture } from './fixtures';
import { drawElevation, drawFrame, sheetRect } from './frame';
import { box, type Ctx, type Kit, seg } from './kit';
import { drawFlood, drawLighting, type Focus, type LightSpot } from './lighting';
import { alpha, paletteOf } from './palette';
import { drawRoof } from './roof';
import { drawGmMark, drawShaft } from './shafts';
import { drawText, fitText, textWidth, wrapText } from './text';
import { wallGrain } from './walls';

export type Crop = 'sheet' | 'map' | 'vtt';

export interface EditOverlay {
  sel: SelRef | null;
  /** 畫隔間的把手 */
  handles: boolean;
}

export interface SceneOpts {
  audience: Audience;
  env: EnvId;
  /** 淹水的水位（0＝不畫） */
  flood: number;
  crop: Crop;
  transparent?: boolean;
  edit?: EditOverlay;
  /**
   * CCFOLIA 房間 ZIP 的場景用（第二批）：祕密區域裡的東西剪在區域的範圍裡（不會畫到隔壁）、
   * 蓋在祕密區域上的區域外備註照 PL 用不畫——蓋上偽裝的面板之後和 PL 用的圖逐像素相同。
   */
  seal?: boolean;
  /** 拖曳設備時的快取：只畫一段（見 ScenePart） */
  part?: ScenePart;
}

/**
 * 整張的一段（拖曳設備時的快取用；不能和 seal 一起用）：
 * - under：畫到拖的那件之前（那件所在的區域畫外殼與排在它前面的設備），之後的都不畫；
 * - rest：接著 under 畫剩下的，不畫那件、不算它的光（under＋rest＝沒有那件的整張）；
 * - over：從那件開始畫（含那件），之前的區域不畫（光、名字照樣算）；有 focus 時，之後的區域、光、名字、備註、把手只畫碰得到的。
 */
export interface ScenePart {
  /** 拖的那件（設備的 id） */
  item: string;
  part: 'under' | 'rest' | 'over';
  /**
   * over：只需要這個範圍的像素對（S，裝置像素）。within(r)＝世界座標的矩形 r 碰不碰得到 S；
   * 碰不到的區域、光、區域名、備註、把手不畫（畫了也只改到 S 以外）。
   */
  focus?: Focus;
}

/**
 * 編輯畫面每一批畫布指令的開頭先畫 PRIME_STROKES 條看不見的折線（透明度 0，不改任何像素）。
 *
 * Chromium 的 2D 畫布在同一批指令裡累積到 6 條「慢的路徑」（反鋸齒、有轉角的折線）之後，後面的圖形改用另一種反鋸齒
 * （推測是 MSAA）畫，曲線的邊會差 1～6 階（2026-12-10 在 e2e 的 Chromium〔Playwright 1.63、chromium-1243，軟體繪圖〕量到：前面有 5 條時不變、6 條就變；
 * 看不見的也算，畫在畫布外、被裁掉的不算）。整張重畫時拖的那件之前早就超過 6 條，拖曳中的快取（dragCache.ts）
 * 把整張拆成幾批畫，拖的那件落在新的一批的開頭，就會和整張重畫差幾個像素。每一批開頭先畫滿，
 * 編輯畫面的每一批（整張重畫、快取的三張）從頭就是同一種畫法。匯出不加（匯出的圖和改版前逐位元組相同）。
 */
const PRIME_STROKES = 12;

export function primeBatch(c: Ctx): void {
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 0;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(2, 2);
  c.lineTo(12, 6);
  c.lineTo(2, 10);
  c.lineTo(12, 14);
  for (let i = 0; i < PRIME_STROKES; i++) c.stroke();
  c.restore();
}

/**
 * 設備畫出去最多超出它的區域幾格（傾倒、牆上的高度、選取框都算進去；e2e 逐種量過，目前最多約 1.4 格）。
 * 拖曳中的快取靠它判斷哪些區域碰不到拖的那件。
 */
export const FIXTURE_REACH = 2;

/** 這張圖的範圍（世界座標） */
export function sceneRect(doc: SectionDoc, L: { world: Rect }, crop: Crop): Rect {
  return crop === 'sheet' ? sheetRect(L, doc.frame) : { ...L.world };
}

/* ---------- 設備 ---------- */

export interface PlacedFixture {
  item: Fixture;
  /** 底部的中間（建築的座標） */
  x: number;
  y: number;
  scale: number;
  w: number;
  h: number;
  /** 事件後倒下時的角度（弧度） */
  tilt: number;
}

/** 設備在區域裡的位置與大小（太寬、太高時自動縮小到放得下） */
export function placeFixture(r: Rect, it: Fixture, after: boolean): PlacedFixture | null {
  const def = fixtureDef(it.kind);
  if (!def) return null;
  const top = r.y + CEIL_T;
  const bottom = r.y + r.h - FLOOR_T;
  const room = bottom - top;
  const inner = Math.max(0.8, r.w - ITEM_PAD * 2);
  /* 放不下就縮：寬度留一點邊、高度不碰到天花板 */
  const fit = Math.min(it.scale || 1, (0.92 * inner) / def.width, (0.96 * room) / def.height);
  const w = def.width * fit;
  const h = def.height * fit;
  const left = r.x + ITEM_PAD;
  const x = clamp(left + it.rx * inner, left + w / 2, left + inner - w / 2);
  const base: Record<typeof def.hang, () => number> = {
    floor: () => bottom,
    ceiling: () => top + h,
    wall: () => top + h / 2 + room * clamp(it.ry ?? 0.44, 0.18, 0.82),
  };
  const tilt = after && it.upset ? 0.314 * (it.flip ? -1 : 1) : 0;
  return { item: it, x, y: base[def.hang](), scale: fit, w, h, tilt };
}

/** 設備的光（光源的位置、半徑；沒有光的設備是 null） */
export function lightOf(def: FixtureDef, it: Fixture, pl: PlacedFixture): LightSpot | null {
  const glow = glowOf(def, it.variant);
  if (!glow) return null;
  return {
    x: pl.x,
    y: pl.y + pl.scale * glow.lift,
    r: pl.scale * glow.radius,
    color: glow.tone,
    keep: !!def.backup,
  };
}

/** 區域裡的設備（光收進 lights；draw 回答 false 的只算光、不畫） */
export function drawRoomFixtures(
  k: Kit,
  items: readonly Fixture[],
  rb: Box,
  audience: Audience,
  env: EnvId,
  lights: LightSpot[],
  sel: SelRef | null,
  draw?: (it: Fixture) => boolean,
): void {
  const { c, p } = k;
  const m = momentOfEnv(env);
  const after = m === 'after';
  for (const it of items) {
    if (it.room !== rb.room.id || !fixtureShown(it, audience, m)) continue;
    const def = fixtureDef(it.kind);
    const pl = placeFixture(rb, it, after);
    if (!def || !pl) continue;
    const light = lightOf(def, it, pl);
    if (light) lights.push(light);
    if (draw && !draw(it)) continue;
    c.save();
    c.translate(pl.x, pl.y);
    if (pl.tilt) c.rotate(pl.tilt);
    c.scale(it.flip ? -pl.scale : pl.scale, pl.scale);
    if (p.id === 'color' && def.hang === 'floor' && !def.flat) {
      c.beginPath();
      c.ellipse(0, 0.02, def.width * 0.46, 0.07, 0, 0, Math.PI * 2);
      c.fillStyle = alpha(p.ink, 0.16);
      c.fill();
    }
    const ceil = def.reach && !pl.tilt ? (CEIL_T + FLOOR_T - rb.h) / pl.scale : null;
    drawFixture(k, it.kind, {
      broken: after && !!it.smashed && BREAKABLE.has(it.kind),
      env,
      ceil,
      variant: it.variant,
    });
    if (sel?.kind === 'item' && sel.id === it.id) {
      c.setLineDash([0.18, 0.12]);
      box(
        k,
        -def.width / 2 - 0.1,
        -def.height - 0.1,
        def.width + 0.2,
        def.height + 0.2,
        null,
        0.08 / pl.scale,
        p.select,
      );
      c.setLineDash([]);
    }
    c.restore();
  }
}

/* ---------- 區域 ---------- */

/** PL 用：地上的祕密區域偽裝成砌石的牆 */
export function drawCamo(k: Kit, r: Rect): void {
  const { c, p } = k;
  c.fillStyle = p.disguise;
  c.fillRect(r.x, r.y, r.w, r.h);
  c.save();
  c.beginPath();
  c.rect(r.x, r.y, r.w, r.h);
  c.clip();
  c.beginPath();
  let row = 0;
  for (let y = r.y; y < r.y + r.h; y += 0.42, row++) {
    c.moveTo(r.x, y);
    c.lineTo(r.x + r.w, y);
    for (let x = r.x + (row % 2) * 0.85; x < r.x + r.w; x += 1.7) {
      c.moveTo(x, y);
      c.lineTo(x, y + 0.42);
    }
  }
  c.strokeStyle = alpha(p.ink, 0.22);
  c.lineWidth = 0.025;
  c.stroke();
  c.restore();
  box(k, r.x + 0.05, r.y + 0.05, r.w - 0.1, r.h - 0.1, null, 0.04);
}

function drawRoomShell(k: Kit, rb: RoomBox): Rect {
  const { c, p } = k;
  hatchRect(c, rb.x, rb.y, rb.w, rb.h, p.slab, p.hatch);
  const inn = interiorOf(rb);
  c.fillStyle = p.walls[rb.room.wall] ?? p.walls.plaster;
  c.fillRect(inn.x, inn.y, inn.w, inn.h);
  wallGrain(c, inn, rb.room.wall, p.grain);
  seg(
    k,
    inn.x,
    inn.y + inn.h * 0.68,
    inn.x + inn.w,
    inn.y + inn.h * 0.68,
    0.022,
    alpha(p.ink, 0.22),
  );
  c.fillStyle = alpha(p.slab, 0.45);
  c.fillRect(inn.x, inn.y + inn.h - 0.16, inn.w, 0.16);
  box(k, inn.x, inn.y, inn.w, inn.h, null, 0.042);
  box(k, rb.x + 0.05, rb.y + 0.05, rb.w - 0.1, rb.h - 0.1, null, 0.04);
  return inn;
}

export function drawRoomName(k: Kit, rb: Box, gmSecret: boolean): void {
  const { c, p } = k;
  const name = rb.room.name.trim();
  if (!name) return;
  const maxW = Math.max(1.4, rb.w - 0.36);
  const pad = 0.44;
  const raw = textWidth(c, name, { size: 1, weight: 700 });
  const size = clamp((maxW - pad) / Math.max(3.6, raw), 0.21, 0.32);
  const text = fitText(c, name, maxW - pad, { size, weight: 700 });
  const w = Math.min(maxW, Math.max(1.6, textWidth(c, text, { size, weight: 700 }) + pad));
  const cx = rb.x + rb.w / 2;
  box(k, cx - w / 2, rb.y + 0.06, w, 0.4, alpha(p.paper, 0.94), 0.03, gmSecret ? p.gm : p.ink, 0.1);
  drawText(c, text, cx, rb.y + 0.27, {
    size,
    weight: 700,
    align: 'center',
    baseline: 'middle',
    color: p.ink,
  });
}

/* ---------- 備註 ---------- */

export interface NoteShape {
  note: Note;
  /** 畫的中心 */
  x: number;
  y: number;
  /** 外框（世界座標） */
  rect: Rect;
  lines: string[];
  size: number;
  owner: Box | null;
}

/** 行高（字級的倍數） */
const NOTE_LINE = 1.28;
const noteFont = (size: number) => ({ size, weight: 600 });

/** 區域裡放得了備註的範圍：四周留 edge、底下留 foot；區域夠高（4 格以上）時上面讓給區域名稱 */
function noteArea(owner: Box, edge: number, foot: number): Rect {
  const head = owner.h >= 4 ? 0.56 : edge;
  return { x: owner.x + edge, y: owner.y + head, w: owner.w - 2 * edge, h: owner.h - head - foot };
}

/** 中心夾在 lo～hi 裡、兩邊各占 half；放不下就放正中間 */
const keepInside = (v: number, lo: number, hi: number, half: number): number =>
  hi - lo <= 2 * half ? (lo + hi) / 2 : clamp(v, lo + half, hi - half);

/** 備註的大小與位置（區域裡的備註收在區域裡、換行） */
export function noteShape(c: Ctx, L: Boxes, n: Note): NoteShape {
  const { x: px, y: py, owner } = notePlace(L, n);
  const base = clamp(n.size || 0.46, 0.3, 1.2);
  const made = (x: number, y: number, w: number, h: number, lines: string[], size: number) => ({
    note: n,
    x,
    y,
    rect: { x: x - w / 2, y: y - h / 2, w, h },
    lines,
    size,
    owner,
  });
  if (n.style === 'badge') {
    let r = Math.max(0.45, base * 0.95);
    if (!owner) return made(px, py, 2 * r, 2 * r, [n.text], Math.min(base, r * 1.15));
    const a = noteArea(owner, 0.12, 0.14);
    r = Math.min(r, Math.max(0.28, a.w / 2 - 0.02), Math.max(0.28, Math.max(0.6, a.h) / 2 - 0.06));
    return made(
      keepInside(px, a.x, a.x + a.w, r),
      keepInside(py, a.y, a.y + a.h, r + 0.04),
      2 * r,
      2 * r,
      [n.text],
      Math.min(base, r * 1.15),
    );
  }
  const single = Math.max(2, textWidth(c, n.text, noteFont(base)) + 0.65);
  if (!owner) return made(px, py, single, base * 1.8, [n.text], base);
  const a = noteArea(owner, 0.14, 0.16);
  const areaW = Math.max(1.2, a.w);
  const areaH = Math.max(0.8, a.h);
  /* 一行放不下時字縮小、換行 */
  const size = single > areaW ? Math.min(base, clamp(base * 0.74, 0.24, 0.32)) : base;
  const lh = size * NOTE_LINE;
  const rows = clamp(Math.floor((areaH - 0.24) / lh), 1, 8);
  const lines = wrapText(c, n.text, Math.max(0.8, areaW - 0.42), noteFont(size), rows);
  const longest = lines.reduce((m, l) => Math.max(m, textWidth(c, l, noteFont(size))), size);
  const w = Math.min(areaW, Math.max(1.6, longest + 0.48));
  const h = Math.min(areaH, lh * lines.length + 0.3);
  return made(
    keepInside(px, a.x, a.x + a.w, w / 2),
    keepInside(py, a.y, a.y + a.h, h / 2 + 0.04),
    w,
    h,
    lines,
    size,
  );
}

export function drawNote(k: Kit, sh: NoteShape, audience: Audience, selected: boolean): void {
  const { c, p } = k;
  const n = sh.note;
  const gmMark = n.secret && audience === 'gm';
  const stroke = selected ? p.select : gmMark ? p.gm : p.ink;
  c.save();
  if (sh.owner) {
    c.beginPath();
    c.rect(sh.owner.x + 0.05, sh.owner.y + 0.05, sh.owner.w - 0.1, sh.owner.h - 0.1);
    c.clip();
  }
  if (gmMark) c.setLineDash([0.14, 0.08]);
  if (n.style === 'badge') {
    const r = sh.rect.w / 2;
    c.beginPath();
    c.arc(sh.x, sh.y, r, 0, Math.PI * 2);
    c.fillStyle = p.paper;
    c.fill();
    c.lineWidth = selected ? 0.08 : 0.045;
    c.strokeStyle = stroke;
    c.stroke();
    c.setLineDash([]);
    drawText(
      c,
      fitText(c, sh.lines[0], r * 1.8, { size: sh.size, weight: 700 }),
      sh.x,
      sh.y + 0.02,
      {
        size: sh.size,
        weight: 700,
        align: 'center',
        baseline: 'middle',
        color: p.ink,
      },
    );
  } else {
    box(
      k,
      sh.rect.x,
      sh.rect.y,
      sh.rect.w,
      sh.rect.h,
      alpha(p.paper, 0.93),
      selected ? 0.08 : 0.038,
      stroke,
      0.14,
    );
    c.setLineDash([]);
    const lineH = sh.size * NOTE_LINE;
    const start = sh.y + 0.02 - (lineH * (sh.lines.length - 1)) / 2;
    sh.lines.forEach((l, i) => {
      drawText(c, l, sh.x, start + i * lineH, {
        size: sh.size,
        weight: 600,
        align: 'center',
        baseline: 'middle',
        color: p.ink,
      });
    });
  }
  c.restore();
}

/** CCFOLIA 的場景：區域外的備註蓋在祕密區域上時照 PL 用不畫 */
export const sealedOut = (L: Boxes, n: Note, m: ReturnType<typeof momentOfEnv>): boolean =>
  !n.room && !noteShown(L, n, 'player', m);

/* ---------- 隔間的把手 ---------- */

export interface DividerHandle {
  floorId: string;
  left: string;
  right: string;
  x: number;
  y0: number;
  y1: number;
}

export function dividerHandles(L: Layout): DividerHandle[] {
  return L.floors.flatMap((f) =>
    touchingPairs(f.floor.rooms).map(([l, r]) => ({
      floorId: f.floor.id,
      left: l.id,
      right: r.id,
      x: l.x1,
      y0: f.y0,
      y1: f.y1,
    })),
  );
}

/* ---------- 整張 ---------- */

/**
 * 一間區域這一次怎麼畫：all＝整間、none＝不畫（光、內部、名字照樣算）、
 * head＝外殼與排在拖的那件前面的設備（畫完就停）、tail＝從拖的那件之後接著畫（設備、GM 的虛線框、選取框）
 */
type RoomMode = 'all' | 'none' | 'head' | 'tail';

function roomMode(
  part: ScenePart | undefined,
  stage: 'before' | 'owner' | 'after',
  rb: Rect,
): RoomMode {
  if (!part) return 'all';
  if (stage === 'before') return part.part === 'under' ? 'all' : 'none';
  if (stage === 'owner') return part.part === 'under' ? 'head' : 'tail';
  return part.part === 'over' && part.focus && !part.focus.within(grow(rb, FIXTURE_REACH))
    ? 'none'
    : 'all';
}

const grow = (r: Rect, d: number): Rect => ({
  x: r.x - d,
  y: r.y - d,
  w: r.w + 2 * d,
  h: r.h + 2 * d,
});

export function drawScene(c: Ctx, doc: SectionDoc, L: Layout, o: SceneOpts): void {
  const p = paletteOf(doc.style);
  const k: Kit = { c, p };
  const sheet = sceneRect(doc, L, o.crop);
  const w = L.world;
  const sel = o.edit?.sel ?? null;
  const part = o.seal ? undefined : o.part;
  /* 拖的那件與排在它前面的設備（under 畫到這裡；rest、over 從這裡接著畫） */
  const at = part ? doc.items.findIndex((it) => it.id === part.item) : -1;
  const owner = at >= 0 ? doc.items[at].room : null;
  const early = new Set(at >= 0 ? doc.items.slice(0, at) : []);
  const head = !part || part.part === 'under';
  if (head && !o.transparent) {
    c.fillStyle = p.paper;
    c.fillRect(sheet.x, sheet.y, sheet.w, sheet.h);
  }
  c.save();
  c.beginPath();
  c.rect(w.x, w.y, w.w, w.h);
  c.clip();
  if (head) {
    drawSky(k, doc, L, o.env);
    drawEarth(k, doc, L);
    drawRoof(k, doc, L);
  }

  const items = part?.part === 'rest' ? doc.items.filter((_, i) => i !== at) : doc.items;
  const lights: LightSpot[] = [];
  const hiddenGlows: LightSpot[] = [];
  const interiors: Rect[] = [];
  const secretInteriors: Rect[] = [];
  const named: { rb: RoomBox; gm: boolean }[] = [];
  let stage: 'before' | 'owner' | 'after' = 'before';
  for (const rb of L.rooms) {
    stage = rb.room.id === owner ? 'owner' : stage === 'owner' ? 'after' : stage;
    const mode: RoomMode = roomMode(part, stage, rb);
    const look = roomLook(rb, o.audience);
    if (look === 'hidden') {
      if (mode === 'head') break;
      continue;
    }
    if (look === 'camo') {
      if (mode === 'all' || mode === 'head') drawCamo(k, rb);
      if (mode === 'head') break;
      continue;
    }
    const secret = rb.room.secret;
    const sealed = !!o.seal && secret;
    if (sealed) {
      c.save();
      c.beginPath();
      c.rect(rb.x, rb.y, rb.w, rb.h);
      c.clip();
    }
    const inn = mode === 'all' || mode === 'head' ? drawRoomShell(k, rb) : interiorOf(rb);
    (secret ? secretInteriors : interiors).push(inn);
    drawRoomFixtures(
      k,
      items,
      rb,
      o.audience,
      o.env,
      secret ? hiddenGlows : lights,
      sel,
      mode === 'all'
        ? undefined
        : mode === 'none'
          ? () => false
          : mode === 'head'
            ? (it) => early.has(it)
            : (it) => !early.has(it),
    );
    if (mode === 'head') break;
    if (sealed) c.restore();
    if (mode !== 'none' && secret && o.audience === 'gm') {
      c.setLineDash([0.26, 0.16]);
      box(k, inn.x + 0.08, inn.y + 0.08, inn.w - 0.16, inn.h - 0.16, null, 0.07, p.gm);
      c.setLineDash([]);
    }
    if (mode !== 'none' && sel?.kind === 'room' && sel.id === rb.room.id) {
      box(
        k,
        rb.x + 0.06,
        rb.y + 0.06,
        rb.w - 0.12,
        rb.h - 0.12,
        alpha(p.select, 0.08),
        0.09,
        p.select,
      );
    }
    if (doc.labels && nameShown(rb.room, o.audience))
      named.push({ rb, gm: secret && o.audience === 'gm' });
  }
  if (part?.part === 'under') {
    c.restore();
    return;
  }
  /* 太窄、放不下區域的縫畫成牆 */
  for (const f of L.floors)
    for (const g of f.slivers) {
      hatchRect(c, g.x0, f.y0, g.x1 - g.x0, f.y1 - f.y0, p.slab, p.hatch);
      box(k, g.x0, f.y0, g.x1 - g.x0, f.y1 - f.y0, null, 0.035);
    }
  for (const s of L.shafts) {
    if (!shaftShown(s.shaft, o.audience)) continue;
    const gmOnly = isGmShaft(s.shaft);
    if (!gmOnly)
      interiors.push({
        x: s.x + WALL_T,
        y: s.y + CEIL_T,
        w: s.w - WALL_T * 2,
        h: s.h - CEIL_T - FLOOR_T,
      });
    drawShaft(k, L, s, o.env);
    if (gmOnly && s.shaft.kind !== 'duct') drawGmMark(k, s);
    if (sel?.kind === 'shaft' && sel.id === s.shaft.id) {
      c.setLineDash([0.28, 0.16]);
      box(k, s.x + 0.05, s.y + 0.05, s.w - 0.1, s.h - 0.1, null, 0.1, p.select);
      c.setLineDash([]);
    }
  }
  /* 淹水（地下的部分；沒有地下時整棟） */
  if (o.flood > 0) {
    const top = L.stackDepth > L.groundY ? L.groundY : 0;
    drawFlood(k, interiors, top, L.stackDepth, o.flood);
    drawFlood(k, secretInteriors, top, L.stackDepth, o.flood);
  }
  const focus = part?.part === 'over' ? part.focus : undefined;
  const near = (r: Rect) => !focus || focus.within(r);
  drawLighting(k, o.env, interiors, lights, focus);
  drawLighting(k, o.env, secretInteriors, hiddenGlows, focus);
  if (doc.grid) {
    for (const group of [interiors, secretInteriors]) {
      if (!group.length) continue;
      c.save();
      c.beginPath();
      for (const r of group) c.rect(r.x, r.y, r.w, r.h);
      c.clip();
      c.beginPath();
      for (let x = 1; x < L.width; x++) {
        c.moveTo(x, 0);
        c.lineTo(x, L.stackDepth);
      }
      for (let y = 1; y < L.stackDepth; y++) {
        c.moveTo(0, y);
        c.lineTo(L.width, y);
      }
      c.strokeStyle = alpha(p.ink, 0.11);
      c.lineWidth = 0.022;
      c.stroke();
      c.restore();
    }
  }
  if (doc.elevation) drawElevation(k, L);
  /* 名字的牌子在區域上緣（寬最多 max(1.4, 區域寬)） */
  for (const { rb, gm } of named)
    if (near({ x: rb.x - 0.5, y: rb.y - 0.2, w: rb.w + 1, h: 1 })) drawRoomName(k, rb, gm);
  const m = momentOfEnv(o.env);
  for (const n of doc.notes) {
    if (!noteShown(L, n, o.audience, m) || (o.seal && sealedOut(L, n, m))) continue;
    const sh = noteShape(c, L, n);
    if (near(grow(sh.rect, 0.1)))
      drawNote(k, sh, o.audience, sel?.kind === 'note' && sel.id === n.id);
  }
  if (o.edit?.handles && o.audience !== 'player') {
    for (const h of dividerHandles(L)) {
      const cy = (h.y0 + h.y1) / 2;
      if (!near({ x: h.x - 0.25, y: cy - 0.7, w: 0.5, h: 1.4 })) continue;
      box(k, h.x - 0.15, cy - 0.58, 0.3, 1.16, alpha(p.paper, 0.9), 0.04, p.ink, 0.1);
      seg(k, h.x - 0.045, cy - 0.26, h.x - 0.045, cy + 0.26, 0.028);
      seg(k, h.x + 0.045, cy - 0.26, h.x + 0.045, cy + 0.26, 0.028);
    }
  }
  c.restore();
  box(k, w.x, w.y, w.w, w.h, null, 0.065);
  if (!o.transparent && doc.wear > 0) drawPaperWear(c, sheet, doc.seed, doc.wear / 100, p.dark);
  if (o.crop === 'sheet' && doc.frame)
    drawFrame(k, doc, sheet, { audience: o.audience, env: o.env, flood: o.flood });
}
