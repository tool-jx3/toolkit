/**
 * 把一段動畫寫成 SWF（純函式）：範例動畫用，也當測試的素材。只寫用得到的標籤。
 * 每一格是一串「圖形＋位置＋濃度」，同一個圖形只存一次。
 */
import { zlibSync } from 'fflate';
import { ByteWriter, signedBits } from './bytes';

/** 折線（自動收口）；曲線先切成短線再給 */
export type Outline = readonly (readonly [number, number])[];

export interface SwfShape {
  /** 奇偶規則：內圈和外圈疊在一起的地方是洞 */
  outlines: readonly Outline[];
  /** [紅, 綠, 藍, 濃度 0～1] */
  color: readonly [number, number, number, number];
}

export interface SwfPlace {
  shape: SwfShape;
  x?: number;
  y?: number;
  scale?: number;
  /** 度，順時針 */
  turn?: number;
  alpha?: number;
}

export interface SwfSoundClip {
  /** 22,050 Hz、單聲道，−1～1 */
  samples: Float32Array;
}

export interface SwfScene {
  width: number;
  height: number;
  fps: number;
  background: readonly [number, number, number];
  frames: readonly (readonly SwfPlace[])[];
  sounds?: readonly SwfSoundClip[];
  /** 第幾格（0 起算）播第幾個聲音 */
  cues?: readonly { frame: number; sound: number }[];
  /** 第幾格停住等人按 */
  stops?: readonly number[];
  /** 整個畫面都可以按：隨機跳到其中一段的開頭（格，0 起算） */
  click?: { targets: readonly number[] } | null;
}

export const SWF_SOUND_RATE = 22050;

const TWIPS = 20;
const tw = (v: number) => Math.round(v * TWIPS);

function writeRect(w: ByteWriter, x0: number, x1: number, y0: number, y1: number): void {
  const v = [x0, x1, y0, y1].map(tw);
  const n = signedBits(v);
  w.align();
  w.bits(n, 5);
  for (const x of v) w.bits(x, n);
  w.align();
}

function writeMatrix(w: ByteWriter, p: SwfPlace): void {
  const k = p.scale ?? 1;
  const a = ((p.turn ?? 0) * Math.PI) / 180;
  const f = (v: number) => Math.round(v * 65536);
  const scale = [f(Math.cos(a) * k), f(Math.cos(a) * k)];
  const skew = [f(Math.sin(a) * k), f(-Math.sin(a) * k)];
  const move = [tw(p.x ?? 0), tw(p.y ?? 0)];
  const pair = (v: readonly number[]) => {
    const n = signedBits(v);
    w.bits(n, 5);
    for (const x of v) w.bits(x, n);
  };
  w.align();
  w.bits(1, 1);
  pair(scale);
  w.bits(1, 1);
  pair(skew);
  pair(move);
  w.align();
}

function writeShape(w: ByteWriter, id: number, s: SwfShape): void {
  const points = s.outlines.flat();
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  w.u16(id);
  writeRect(w, Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys));
  w.u8(1);
  w.u8(0);
  w.bytes([s.color[0], s.color[1], s.color[2], Math.round(s.color[3] * 255)]);
  w.u8(0);
  w.bits(1, 4);
  w.bits(0, 4);
  let first = true;
  for (const line of s.outlines) {
    if (line.length < 3) continue;
    const pts = line.map(([x, y]) => [tw(x), tw(y)] as const);
    const start = pts[0] as readonly [number, number];
    /* 換位置；第一次順便選填色 */
    w.bits(first ? 0b000011 : 0b000001, 6);
    const n = signedBits(start);
    w.bits(n, 5);
    w.bits(start[0], n);
    w.bits(start[1], n);
    if (first) w.bits(1, 1);
    first = false;
    let [px, py] = start;
    for (const [x, y] of [...pts.slice(1), start]) {
      const dx = x - px;
      const dy = y - py;
      px = x;
      py = y;
      if (!dx && !dy) continue;
      const m = Math.max(2, signedBits([dx, dy]));
      w.bits(0b11, 2);
      w.bits(m - 2, 4);
      w.bits(1, 1);
      w.bits(dx, m);
      w.bits(dy, m);
    }
  }
  w.bits(0, 6);
  w.align();
}

/** ActionScript（Flash 5 起）的動作碼 */
const OP = { play: 0x06, stop: 0x07, random: 0x30, add: 0x0a, multiply: 0x0c, push: 0x96 } as const;
const GOTO_FRAME2 = 0x9f;

const pushInt = (w: ByteWriter, v: number) => {
  w.u8(OP.push);
  w.u16(5);
  w.u8(7);
  w.u32(v);
};

/** 隨機跳到 targets 其中一格並繼續播（各段一樣長、第一段從 targets[0] 開始） */
function writeRandomJump(w: ByteWriter, targets: readonly number[]): void {
  const from = targets[0] ?? 0;
  const gap = targets.length > 1 ? (targets[1] as number) - from : 0;
  pushInt(w, targets.length);
  w.u8(OP.random);
  pushInt(w, gap);
  w.u8(OP.multiply);
  /* 影格從 1 起算 */
  pushInt(w, from + 1);
  w.u8(OP.add);
  w.u8(GOTO_FRAME2);
  w.u16(1);
  w.u8(1);
  w.u8(0);
}

const DEPTH_BUTTON = 900;

export function buildSwf(scene: SwfScene): Uint8Array<ArrayBuffer> {
  const body = new ByteWriter();
  const tag = (code: number, fill?: (w: ByteWriter) => void) => {
    const t = new ByteWriter();
    fill?.(t);
    const bytes = t.done();
    if (bytes.length < 63) body.u16((code << 6) | bytes.length);
    else {
      body.u16((code << 6) | 63);
      body.u32(bytes.length);
    }
    body.bytes(bytes);
  };

  writeRect(body, 0, scene.width, 0, scene.height);
  body.u16(Math.round(scene.fps * 256));
  body.u16(scene.frames.length);
  tag(9, (w) => w.bytes(scene.background));

  let nextId = 1;
  const soundIds = (scene.sounds ?? []).map((s) => {
    const id = nextId++;
    tag(14, (w) => {
      w.u16(id);
      /* 16 位元、小端序、22 kHz、單聲道 */
      w.u8((3 << 4) | (2 << 2) | 2);
      w.u32(s.samples.length);
      for (const v of s.samples) w.u16(Math.round(Math.max(-1, Math.min(1, v)) * 32767) & 0xffff);
    });
    return id;
  });
  if (scene.click) {
    const { targets } = scene.click;
    const area = nextId++;
    const { width: W, height: H } = scene;
    tag(32, (w) =>
      writeShape(w, area, {
        outlines: [
          [
            [0, 0],
            [W, 0],
            [W, H],
            [0, H],
          ],
        ],
        color: [0, 0, 0, 1],
      }),
    );
    const button = nextId++;
    tag(34, (w) => {
      const records = new ByteWriter();
      /* 只有感應範圍，沒有畫面 */
      records.u8(0b1000);
      records.u16(area);
      records.u16(1);
      writeMatrix(records, { shape: { outlines: [], color: [0, 0, 0, 1] } });
      records.bits(0, 2);
      records.bits(1, 4);
      records.align();
      records.u8(0);
      const list = records.done();
      w.u16(button);
      w.u8(0);
      w.u16(list.length + 2);
      w.bytes(list);
      w.u16(0);
      /* 在上面放開滑鼠 */
      w.u16(0b1000);
      writeRandomJump(w, targets);
      w.u8(0);
    });
    tag(26, (w) => {
      w.u8(0b110);
      w.u16(DEPTH_BUTTON);
      w.u16(button);
      writeMatrix(w, { shape: { outlines: [], color: [0, 0, 0, 1] } });
    });
  }

  const ids = new Map<SwfShape, number>();
  let shown: (SwfShape | null)[] = [];
  scene.frames.forEach((places, i) => {
    for (const { shape } of places)
      if (!ids.has(shape)) {
        const id = nextId++;
        ids.set(shape, id);
        tag(32, (w) => writeShape(w, id, shape));
      }
    for (let d = places.length; d < shown.length; d++) if (shown[d]) tag(28, (w) => w.u16(d + 1));
    places.forEach((p, d) => {
      const before = shown[d] ?? null;
      const same = before === p.shape;
      tag(26, (w) => {
        /* 濃度、位置、（換圖形）、（已經有東西） */
        w.u8(0b1100 | (same ? 0 : 0b10) | (before ? 1 : 0));
        w.u16(d + 1);
        if (!same) w.u16(ids.get(p.shape) as number);
        writeMatrix(w, p);
        const alpha = Math.round((p.alpha ?? 1) * 256);
        const n = signedBits([256, alpha]);
        w.bits(0b01, 2);
        w.bits(n, 4);
        for (const v of [256, 256, 256, alpha]) w.bits(v, n);
        w.align();
      });
    });
    shown = places.map((p) => p.shape);
    for (const c of scene.cues ?? [])
      if (c.frame === i && soundIds[c.sound])
        tag(15, (w) => {
          w.u16(soundIds[c.sound] as number);
          w.u8(0);
        });
    if (scene.stops?.includes(i))
      tag(12, (w) => {
        w.u8(OP.stop);
        w.u8(0);
      });
    tag(1);
  });
  tag(0);

  const raw = body.done();
  const out = new ByteWriter();
  out.bytes([0x43, 0x57, 0x53, 8]);
  out.u32(raw.length + 8);
  out.bytes(zlibSync(raw, { level: 9 }));
  return out.done();
}
