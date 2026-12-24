/** 影片的畫面：八種樣子、和弦與音名、標題、進度列。同樣的時間一定畫出同樣的圖 */
import { PICTURE_FONT, type Picture } from '@/core/vector';
import { textFace } from '@/core/vector/faces';
import { alpha, type Bitmap, mix } from '@/core/vector/kit';
import { titleFrame } from '@/core/vector/stage';
import { filmLayer } from './film';
import type { Style } from './model';
import type { Palette } from './palettes';
import {
  chance,
  ease,
  loudness,
  noteIndex,
  openness,
  type Scene,
  type Spot,
  spotsAt,
  strand,
  VOICES,
  type VoiceId,
} from './scene';
import { noteName, pitchName } from './theory';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Points = [number, number][];
const TAU = Math.PI * 2;

export interface Look {
  style: Style;
  palette: Palette;
  /** 顯示和弦與音名 */
  labels: boolean;
  title: string;
  artist: string;
  image: Bitmap | null;
  /** 原本影片的畫面；回傳 false＝還沒準備好 */
  footage: ((ctx: Ctx, W: number, H: number) => boolean) | null;
  /** 在原本的畫面上疊演出 */
  overlay: boolean;
}
interface Frame {
  g: Ctx;
  W: number;
  H: number;
  /** 1080 短邊時的 1 px */
  u: number;
  t: number;
  scene: Scene;
  c: Palette;
  labels: boolean;
  loud: number;
  open: Readonly<Record<VoiceId, number>>;
}

/** 和主唱差幾個半音 → 度數 */
const DEGREE = [
  '同音',
  '小二度',
  '大二度',
  '小三度',
  '大三度',
  '四度',
  '減五度',
  '五度',
  '小六度',
  '大六度',
  '小七度',
  '大七度',
];
const degreeOf = (semitones: number): string => {
  const n = Math.abs(semitones);
  return n === 12 ? '八度' : (DEGREE[n % 12] ?? '');
};

/* ---------- 小零件 ---------- */

function say(
  g: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  {
    color,
    weight = 400,
    align = 'center',
    max,
  }: {
    color: string;
    weight?: number;
    align?: CanvasTextAlign;
    max?: number;
  },
): number {
  const face = textFace(
    { type: 'text', x, y, text, size, weight, family: PICTURE_FONT },
    PICTURE_FONT,
    null,
  );
  g.font = `${face.weight} ${size}px ${face.family}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  const wide = g.measureText(text).width;
  const k = max && wide > max ? max / wide : 1;
  if (k < 1) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.fillText(text, 0, 0);
    g.restore();
  } else g.fillText(text, x, y);
  return wide * k;
}
/** 經過每一點中間的平滑曲線 */
function trace(g: Ctx, pts: Points, start = true): void {
  const [first] = pts;
  if (!first) return;
  if (start) g.moveTo(...first);
  else g.lineTo(...first);
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]] as [Points[0], Points[0]];
    g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  g.lineTo(...(pts.at(-1) as Points[0]));
}
const dot = (g: Ctx, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
};

/* ---------- 背景 ---------- */

function backdrop({ g, W, H, t, c, loud }: Frame, image: Bitmap | null): void {
  const wash = g.createLinearGradient(0, 0, W * 0.3, H);
  wash.addColorStop(0, c.from);
  wash.addColorStop(1, c.to);
  g.fillStyle = wash;
  g.fillRect(0, 0, W, H);
  if (image) {
    const k = Math.max(W / image.width, H / image.height);
    const [w, h] = [image.width * k, image.height * k];
    g.imageSmoothingQuality = 'high';
    g.drawImage(image.source, (W - w) / 2, (H - h) / 2, w, h);
    g.fillStyle = alpha(c.from, 0.5);
    g.fillRect(0, 0, W, H);
  }
  /* 三團慢慢飄的光 */
  const r = Math.max(W, H) * (0.3 + 0.05 * loud);
  for (const [color, x, y, turn] of [
    [c.up, 0.22, 0.3, 0],
    [c.lo, 0.8, 0.68, 2.4],
    [mix(c.up, c.from, 0.35), 0.62, 0.16, 4.1],
  ] as const) {
    const px = W * (x + 0.07 * Math.sin(t * 0.23 + turn));
    const py = H * (y + 0.06 * Math.cos(t * 0.19 + turn));
    const glow = g.createRadialGradient(px, py, 0, px, py, r);
    glow.addColorStop(0, alpha(color, c.dark ? 0.2 : 0.16));
    glow.addColorStop(1, alpha(color, 0));
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
  }
}

/** 每個音開始時飛出來的小點與小星星 */
function sparks({ g, W, H, u, t, scene, c, open }: Frame, spread: number): void {
  for (let i = noteIndex(scene, t); i >= 0; i--) {
    const age = t - (scene.notes[i]?.from ?? 0);
    if (age > 1.6) break;
    VOICES.forEach((voice, j) => {
      if (open[voice] < 0.3) return;
      g.fillStyle = c[voice];
      for (let k = 0; k < 5; k++) {
        const n = i * 97 + j * 13 + k;
        const x = W * (0.12 + 0.76 * chance(n)) + Math.sin(age * 3 + n) * 14 * u;
        const y =
          H * (0.5 + (chance(n + 1) - 0.5) * spread) + (voice === 'lo' ? 1 : -1) * age * 60 * u;
        const r = (2 + 7 * chance(n + 2)) * u * (1 - age / 2.4);
        g.globalAlpha = (1 - age / 1.6) * 0.8 * open[voice];
        if (k % 2) {
          const long = r * 1.7;
          g.beginPath();
          for (let a = 0; a < 8; a++) {
            const d = a % 2 ? r * 0.35 : long;
            g.lineTo(x + Math.cos((a * TAU) / 8) * d, y + Math.sin((a * TAU) / 8) * d);
          }
          g.closePath();
        } else dot(g, x, y, r * 0.7);
        g.fill();
      }
    });
  }
  g.globalAlpha = 1;
}

/* ---------- 餘韻薄膜 ---------- */

function drawFilm(f: Frame): void {
  const { g, W, H, u, t, scene, c, labels, loud } = f;
  const spots = spotsAt(scene, t, W, H);
  const short = Math.min(W, H);
  const film = filmLayer(
    W,
    H,
    t,
    spots.map((s) => {
      const lead = s.voice === 'lead';
      const r = 0.11 + 0.05 * ease(s.age / 1.5) + (s.live && lead ? 0.05 * loud : 0);
      return {
        x: (s.x * W) / short,
        y: (s.y * H) / short,
        r: r * (lead ? 1.1 : 0.9),
        strength: s.strength * 1.25,
        tint: lead ? 0.5 : s.voice === 'up' ? 0 : 1,
      };
    }),
    { line: mix(c.ink, c.from, 0.25), cool: c.up, warm: c.lo },
  );
  if (film) g.drawImage(film, 0, 0, W, H);

  g.lineCap = 'round';
  const leads = spots.filter((s) => s.voice === 'lead');
  g.strokeStyle = c.lead;
  g.lineWidth = 2 * u;
  leads.forEach((s, i) => {
    const last = leads[i - 1];
    if (!last) return;
    g.globalAlpha = 0.55 * Math.min(last.strength, s.strength);
    g.beginPath();
    g.moveTo(last.x * W, last.y * H);
    const top = Math.min(last.y, s.y) * H - 40 * u;
    g.quadraticCurveTo(((last.x + s.x) / 2) * W, top, s.x * W, s.y * H);
    g.stroke();
  });
  for (const s of spots) {
    const [x, y] = [s.x * W, s.y * H];
    const lead = s.voice === 'lead' ? null : leads.find((l) => l.index === s.index);
    const r = (s.voice === 'lead' ? 11 : 8) * u;
    g.fillStyle = c[s.voice];
    g.strokeStyle = c[s.voice];
    if (lead) {
      g.globalAlpha = 0.6 * s.strength;
      g.lineWidth = 1.5 * u;
      g.beginPath();
      g.moveTo(lead.x * W, lead.y * H);
      g.lineTo(x, y);
      g.stroke();
    }
    g.globalAlpha = s.strength;
    dot(g, x, y, r * (1 + Math.max(0, 1 - s.age / 0.2)));
    g.fill();
    if (s.age < 0.9) {
      g.globalAlpha = 0.6 * (1 - s.age / 0.9);
      g.lineWidth = 2 * u;
      dot(g, x, y, r + 90 * u * s.age);
      g.stroke();
    }
    if (!labels || !s.live) continue;
    g.globalAlpha = 0.9;
    say(g, pitchName(s.midi), x, y - 30 * u, 20 * u, { color: c.ink, weight: 700 });
    if (lead)
      say(
        g,
        degreeOf(s.midi - lead.midi),
        ((lead.x + s.x) / 2) * W + 12 * u,
        ((lead.y + s.y) / 2) * H,
        20 * u,
        { color: c.sub, align: 'left' },
      );
  }
  g.globalAlpha = 1;
}

/* ---------- 方塊追蹤 ---------- */

/** 還在畫面上的音變成一格一格的方塊，連在一起的一團框起來，像電腦在追蹤聲音 */
function drawTrack(f: Frame): void {
  const { g, W, H, u, t, scene, c, labels, loud } = f;
  const short = Math.min(W, H);
  const spots = spotsAt(scene, t, W, H);
  /* 同一部的下一個音從上一個音的位置滑過來 */
  const before: Partial<Record<VoiceId, Spot>> = {};
  const moving = spots.map((s) => {
    const from = before[s.voice] ?? s;
    before[s.voice] = s;
    const k = 1 - (1 - Math.min(1, s.age / 0.35)) ** 3;
    return { ...s, px: (from.x + (s.x - from.x) * k) * W, py: (from.y + (s.y - from.y) * k) * H };
  });

  interface Lump {
    x: number;
    y: number;
    r: number;
    voice: VoiceId;
    weight: number;
  }
  const lumps: Lump[] = moving.flatMap((s) => {
    const lead = s.voice === 'lead';
    const body = {
      x: s.px,
      y: s.py,
      r: short * (lead ? 0.06 : 0.042) * s.strength * (1 + (s.live ? 0.55 * loud : 0)),
      voice: s.voice,
      weight: s.strength,
    };
    if (s.age > 1.2) return [body];
    /* 剛開始唱的時候往八個方向噴出小塊再收回來 */
    const q = s.age / 1.2;
    const seed = s.index * 31 + VOICES.indexOf(s.voice) * 7;
    const chips = Array.from({ length: lead ? 5 : 3 }, (_, k): Lump => {
      const way = (Math.floor(chance(seed + k) * 8) * TAU) / 8;
      const far = short * (0.09 + 0.1 * chance(seed + k + 1)) * Math.sin(Math.PI * q ** 0.55);
      return {
        x: s.px + Math.cos(way) * far,
        y: s.py + Math.sin(way) * far,
        r: short * 0.012 * (1 - q),
        voice: s.voice,
        weight: 1 - q,
      };
    });
    return [body, ...chips];
  });

  const cell = short / 46;
  const [nx, ny] = [Math.ceil(W / cell), Math.ceil(H / cell)];
  const solid = new Uint8Array(nx * ny);
  const falloff = 26 / short;
  const blocks: Record<VoiceId, [number, number, number][]> = { lead: [], up: [], lo: [] };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [x, y] = [(i + 0.5) * cell, (j + 0.5) * cell];
      let [field, near] = [0, Number.POSITIVE_INFINITY];
      let voice: VoiceId = 'lead';
      for (const l of lumps) {
        const [dx, dy] = [Math.abs(x - l.x), Math.abs(y - l.y)];
        if (dx > short * 0.26 || dy > short * 0.26) continue;
        /* 介於圓和方之間 */
        const d = 0.65 * Math.max(dx, dy) + 0.35 * Math.hypot(dx, dy) - l.r;
        if (d < near) {
          near = d;
          voice = l.voice;
        }
        if (d < short * 0.2) field += l.weight * Math.exp(-d * falloff);
      }
      if (field <= 0.35) continue;
      const edge = -Math.log(field) / falloff / cell;
      blocks[voice].push([x, y, cell * 0.88 * Math.min(1, Math.max(0.18, 0.62 - edge * 0.42))]);
      if (edge < 0) solid[j * nx + i] = 1;
    }
  for (const voice of ['lo', 'up', 'lead'] as const) {
    g.fillStyle = c[voice];
    g.globalAlpha = 0.6;
    g.beginPath();
    for (const [x, y, s] of blocks[voice]) g.rect(x - s / 2, y - s / 2, s, s);
    g.fill();
  }

  const thin = 1.4 * u;
  const leads = moving.filter((s) => s.voice === 'lead');
  const now = leads.at(-1);
  g.lineCap = 'round';
  g.strokeStyle = c.ink;
  g.lineWidth = thin;
  if (now?.live) {
    g.globalAlpha = 0.16;
    g.beginPath();
    g.moveTo(now.px, 0);
    g.lineTo(now.px, H);
    g.moveTo(0, now.py);
    g.lineTo(W, now.py);
    g.stroke();
  }
  const link = (x1: number, y1: number, x2: number, y2: number) => {
    const m = (x1 + x2) / 2;
    g.beginPath();
    g.moveTo(x1, y1);
    g.bezierCurveTo(m, y1, m, y2, x2, y2);
    g.stroke();
  };
  leads.forEach((s, i) => {
    const last = leads[i - 1];
    if (!last) return;
    g.globalAlpha = 0.6 * Math.min(last.strength, s.strength);
    link(last.x * W, last.y * H, s.x * W, s.y * H);
  });
  g.setLineDash([6 * u, 6 * u]);
  for (const s of moving) {
    const lead = s.voice === 'lead' ? null : leads.find((l) => l.index === s.index);
    if (!lead) continue;
    g.strokeStyle = c[s.voice];
    g.globalAlpha = 0.85 * s.strength;
    link(lead.px, lead.py, s.px, s.py);
  }
  g.setLineDash([]);

  /* 連在一起的方塊框成一塊 */
  const boxes: [number, number, number, number][] = [];
  for (let k = 0; k < solid.length; k++) {
    if (solid[k] !== 1) continue;
    solid[k] = 2;
    const todo = [k];
    let [x0, x1, y0, y1, n] = [nx, 0, ny, 0, 0];
    for (let p = todo.pop(); p !== undefined; p = todo.pop()) {
      const i = p % nx;
      const j = (p - i) / nx;
      n++;
      [x0, x1, y0, y1] = [Math.min(x0, i), Math.max(x1, i), Math.min(y0, j), Math.max(y1, j)];
      for (const q of [i ? p - 1 : -1, i < nx - 1 ? p + 1 : -1, p - nx, p + nx])
        if (solid[q] === 1) {
          solid[q] = 2;
          todo.push(q);
        }
    }
    if (n > 3)
      boxes.push([(x0 - 0.8) * cell, (y0 - 0.8) * cell, (x1 + 1.8) * cell, (y1 + 1.8) * cell]);
  }
  boxes.sort((a, b) => a[0] - b[0]);
  boxes.forEach(([x0, y0, x1, y1], k) => {
    const arm = Math.min(x1 - x0, y1 - y0) * 0.24;
    g.strokeStyle = c.ink;
    g.globalAlpha = 0.3;
    g.lineWidth = thin;
    g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.globalAlpha = 0.95;
    g.lineWidth = thin * 2.8;
    g.beginPath();
    for (const [x, y, sx, sy] of [
      [x0, y0, 1, 1],
      [x1, y0, -1, 1],
      [x0, y1, 1, -1],
      [x1, y1, -1, -1],
    ] as const) {
      g.moveTo(x, y + sy * arm);
      g.lineTo(x, y);
      g.lineTo(x + sx * arm, y);
    }
    g.stroke();
    const tag = String(k + 1).padStart(2, '0');
    g.fillStyle = c.ink;
    g.fillRect(x0, y0 - 32 * u, 44 * u, 26 * u);
    say(g, tag, x0 + 22 * u, y0 - 18 * u, 18 * u, { color: c.from, weight: 700 });
  });
  g.globalAlpha = 1;
  if (!labels) return;
  for (const s of moving) {
    if (!s.live) continue;
    const lead = leads.find((l) => l.index === s.index);
    const name = noteName(s.midi);
    const text = s.voice === 'lead' || !lead ? name : `${name}　${degreeOf(s.midi - lead.midi)}`;
    g.font = `700 ${19 * u}px ${PICTURE_FONT}`;
    const wide = g.measureText(text).width + 24 * u;
    /* 右邊放不下就放左邊 */
    const x = s.px + 40 * u + wide > W - 10 * u ? s.px - 40 * u - wide : s.px + 40 * u;
    g.beginPath();
    g.roundRect(x, s.py - 17 * u, wide, 34 * u, 11 * u);
    g.fillStyle = c.from;
    g.fill();
    g.strokeStyle = c[s.voice];
    g.lineWidth = thin * 1.6;
    g.stroke();
    say(g, text, x + wide / 2, s.py, 19 * u, { color: c.ink, weight: 700, max: wide });
  }
}

/* ---------- 波形：絲帶、極光、圓環、三條線 ---------- */

const N = 220;
const SIDE: Readonly<Record<VoiceId, number>> = { lead: 0, up: -1, lo: 1 };

function drawWaves(f: Frame, style: 'ribbon' | 'aurora' | 'ring' | 'lanes'): void {
  const { g, W, H, u, t, scene, c, open, loud } = f;
  const short = Math.min(W, H);
  const middle = H * (style === 'ring' ? 0.47 : 0.5);
  /** 第 back 次殘影的線 */
  const line = (voice: VoiceId, back: number): Points => {
    const y = strand(scene, voice, t - back * 0.045, N);
    const side = SIDE[voice];
    const near = voice === 'lead';
    if (style === 'ring') {
      const base = short * (0.19 - side * 0.065 * open[voice]) + back * 8 * u;
      const turn = t * 0.12 * (voice === 'lo' ? -1 : 1) + side * 0.7;
      return Array.from(y, (v, k) => {
        const a = (k / (N - 1)) * TAU + turn;
        const r = base + v * short * (near ? 0.1 : 0.075);
        return [W / 2 + Math.cos(a) * r, middle + Math.sin(a) * r];
      });
    }
    const flat = style === 'lanes';
    const gap = H * (flat ? 0.17 : style === 'aurora' ? 0.05 : 0.095) * (flat ? 1 : open[voice]);
    const tall = H * (flat ? 0.085 : near ? 0.21 : 0.15);
    return Array.from(y, (v, k) => {
      const s = k / (N - 1);
      const lens = flat ? 1 : Math.sin(Math.PI * s) ** 0.7;
      return [W * (0.05 + 0.9 * s), middle + side * (gap * lens + back * 11 * u) + v * tall];
    });
  };
  const front: Partial<Record<VoiceId, Points>> = {};
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const voice of ['lo', 'up', 'lead'] as const) {
    if (open[voice] < 0.01) continue;
    const color = c[voice];
    const across = g.createLinearGradient(W * 0.05, 0, W * 0.95, 0);
    across.addColorStop(0, mix(color, c.from, 0.4));
    across.addColorStop(0.5, color);
    across.addColorStop(1, mix(color, c.from, 0.4));
    for (let back = 5; back >= 0; back--) {
      const pts = line(voice, back);
      if (!back) {
        front[voice] = pts;
        if (style === 'aurora') {
          /* 從線往外垂下來的光 */
          const far = middle + (voice === 'up' ? -1 : 1) * H * 0.3;
          const curtain = g.createLinearGradient(0, middle, 0, middle + (far - middle) * 0.7);
          curtain.addColorStop(0, alpha(color, 0.5 * open[voice]));
          curtain.addColorStop(1, alpha(color, 0));
          g.fillStyle = curtain;
          g.beginPath();
          trace(g, pts);
          g.bezierCurveTo(W * 0.8, far, W * 0.2, far, W * 0.05, middle);
          g.fill();
        }
      }
      g.globalAlpha = (back ? 0.22 / back + 0.03 : 1) * open[voice];
      g.strokeStyle = across;
      if (!back) {
        /* 先描一條淡的粗線當光暈（canvas 的陰影每格算很慢） */
        g.save();
        g.globalAlpha *= c.dark ? 0.24 : 0.14;
        g.lineWidth = (c.dark ? 26 : 18) * u;
        g.beginPath();
        trace(g, pts);
        g.stroke();
        g.restore();
      }
      g.lineWidth = (back ? 2 : voice === 'lead' ? 6.5 : 4.5) * u;
      g.beginPath();
      trace(g, pts);
      g.stroke();
    }
  }
  if (style === 'ribbon' && front.lead)
    for (const voice of ['up', 'lo'] as const) {
      const edge = front[voice];
      if (!edge) continue;
      g.globalAlpha = 0.14 * open[voice];
      g.fillStyle = c[voice];
      g.beginPath();
      trace(g, edge);
      trace(g, [...front.lead].reverse(), false);
      g.closePath();
      g.fill();
    }
  g.globalAlpha = 1;
  if (style === 'ring') {
    const r = short * (0.1 + 0.08 * loud);
    const core = g.createRadialGradient(W / 2, middle, 0, W / 2, middle, r);
    core.addColorStop(0, alpha(c.up, 0.55));
    core.addColorStop(1, alpha(c.lo, 0));
    g.fillStyle = core;
    dot(g, W / 2, middle, r);
    g.fill();
  }
  sparks(f, style === 'lanes' ? 0.55 : 0.42);
}

/* ---------- 捲動音符 ---------- */

/** 三部的音是一條一條的音符，唱到的地方亮起來 */
function drawScore(f: Frame): void {
  const { g, W, H, u, t, scene, c, labels, loud } = f;
  const speed = Math.min(W, H) * 0.24;
  const line = W * 0.36;
  const [top, bottom] = [H * 0.22, H * 0.74];
  const rows = Math.max(8, scene.high - scene.low + 2);
  const row = (bottom - top) / rows;
  const thick = Math.min(row * 0.82, 34 * u);
  const yOf = (midi: number) => bottom - (midi - scene.low + 1) * row;
  g.fillStyle = alpha(c.ink, 0.05);
  for (let m = scene.low - 1; m <= scene.low + rows; m += 1)
    if (m % 2 === 0) g.fillRect(0, yOf(m) - row / 2, W, row);
  g.fillStyle = alpha(c.ink, 0.35);
  g.fillRect(line - u, top - 20 * u, 2 * u, bottom - top + 40 * u);
  for (const n of scene.notes) {
    const [x0, x1] = [line + (n.from - t) * speed, line + (n.to - t) * speed];
    if (x1 < -60 * u) continue;
    if (x0 > W + 60 * u) break;
    for (const voice of ['lo', 'up', 'lead'] as const) {
      const midi = n[voice];
      if (midi === null) continue;
      const live = t >= n.from && t < n.to;
      const y = yOf(midi);
      const h = thick * (live ? 1.12 + 0.35 * loud * (voice === 'lead' ? 1 : 0.6) : 1);
      const wide = Math.max(h, x1 - x0 - 4 * u);
      g.beginPath();
      g.roundRect(x0, y - h / 2, wide, h, h / 2);
      g.globalAlpha = live ? 1 : t >= n.to ? 0.42 : 0.7;
      g.fillStyle = c[voice];
      g.fill();
      if (live) {
        g.globalAlpha = 0.3;
        g.lineWidth = 10 * u;
        g.strokeStyle = c[voice];
        g.stroke();
      }
      g.globalAlpha = 1;
      if (labels && wide > 46 * u && h > 20 * u)
        say(g, pitchName(midi), x0 + h * 0.75, y + u, h * 0.62, { color: c.from, weight: 700 });
    }
  }
  /* 唱到哪裡：每一部一顆球，跟著音高跳 */
  const i = noteIndex(scene, t);
  const [now, last] = [scene.notes[i], scene.notes[i - 1]];
  if (!now) return;
  const k = ease((t - now.from) / 0.12);
  for (const voice of ['lo', 'up', 'lead'] as const) {
    const to = now[voice];
    if (to === null) continue;
    const y = yOf((last?.[voice] ?? to) * (1 - k) + to * k);
    g.fillStyle = c.from;
    dot(g, line, y, 15 * u + 9 * u * loud);
    g.fill();
    g.fillStyle = c[voice];
    dot(g, line, y, 10 * u + 7 * u * loud);
    g.fill();
  }
}

/* ---------- 合唱團 ---------- */

/** 三個圓圓的小人：在唱的張嘴，音越高站得越高 */
function drawChoir(f: Frame): void {
  const { g, W, H, u, t, scene, c, open, loud, labels } = f;
  const i = noteIndex(scene, t);
  const note = scene.notes[i];
  const singing = !!note && t < note.to;
  const size = Math.min(W * 0.27, H * 0.34);
  const ground = H * 0.76;
  const span = Math.max(1, scene.high - scene.low);
  for (const [voice, place] of [
    ['up', -1],
    ['lo', 1],
    ['lead', 0],
  ] as const) {
    const on = voice === 'lead' ? 1 : open[voice];
    const midi = note?.[voice] ?? null;
    const before = scene.notes[i - 1]?.[voice] ?? midi;
    const k = note ? ease((t - note.from) / 0.14) : 0;
    const height =
      midi === null ? 0 : (((before ?? midi) * (1 - k) + midi * k - scene.low) / span) * 0.5;
    const loudNow = singing && midi !== null ? loud : 0;
    const w = size * (voice === 'lead' ? 1 : 0.84);
    const x = W / 2 + place * size * 1.02 + Math.sin(t * 1.7 + place * 2) * 5 * u;
    const up = height * size * 0.8 + 10 * u * loudNow;
    const y = ground - w * 0.5 - up;
    const body = c[voice];
    const shade = mix(body, c.ink, 0.35);
    g.save();
    g.globalAlpha = 0.18 + 0.82 * on;
    /* 影子 */
    g.fillStyle = alpha(c.ink, 0.16);
    g.beginPath();
    g.ellipse(x, ground, w * (0.42 - height * 0.2), w * 0.06, 0, 0, TAU);
    g.fill();
    g.translate(x, y);
    const squash = 1 + 0.05 * loudNow;
    g.scale(1 / squash, squash);
    const skin = g.createLinearGradient(0, -w / 2, 0, w / 2);
    skin.addColorStop(0, mix(body, '#ffffff', 0.22));
    skin.addColorStop(1, body);
    g.fillStyle = skin;
    g.beginPath();
    g.moveTo(-w * 0.45, w * 0.36);
    g.bezierCurveTo(-w * 0.55, -w * 0.64, w * 0.55, -w * 0.64, w * 0.45, w * 0.36);
    g.bezierCurveTo(w * 0.46, w * 0.52, w * 0.3, w * 0.52, 0, w * 0.52);
    g.bezierCurveTo(-w * 0.3, w * 0.52, -w * 0.46, w * 0.52, -w * 0.45, w * 0.36);
    g.fill();
    /* 眼睛：唱得大聲就瞇起來 */
    const face = mix(body, '#101018', c.dark ? 0.82 : 0.72);
    g.strokeStyle = face;
    g.fillStyle = face;
    g.lineWidth = 6 * u;
    g.lineCap = 'round';
    const blink = (t + place * 0.9) % 3.7 < 0.12;
    for (const s of [-1, 1]) {
      const ex = s * w * 0.16;
      const ey = -w * 0.08;
      g.beginPath();
      if (loudNow > 0.55) g.arc(ex, ey + w * 0.02, w * 0.045, Math.PI * 1.1, Math.PI * 1.9);
      else if (blink) {
        g.moveTo(ex - w * 0.04, ey);
        g.lineTo(ex + w * 0.04, ey);
      } else {
        g.ellipse(ex, ey, w * 0.028, w * 0.04, 0, 0, TAU);
        g.fill();
        continue;
      }
      g.stroke();
    }
    g.fillStyle = alpha('#ff7a8a', 0.4);
    for (const s of [-1, 1]) {
      dot(g, s * w * 0.27, w * 0.03, w * 0.05);
      g.fill();
    }
    /* 嘴巴 */
    const wide = w * 0.055 * (1 + 0.5 * loudNow);
    const deep = w * (0.012 + 0.13 * loudNow);
    g.fillStyle = face;
    g.beginPath();
    g.ellipse(0, w * 0.1 + deep * 0.5, wide, deep, 0, 0, TAU);
    g.fill();
    if (loudNow > 0.25) {
      g.fillStyle = '#ff8f9c';
      g.beginPath();
      g.ellipse(0, w * 0.1 + deep * 1.05, wide * 0.62, deep * 0.32, 0, 0, TAU);
      g.fill();
    }
    g.restore();
    if (labels && singing && midi !== null && on > 0.5)
      say(g, noteName(midi), x, y - w * 0.8, 26 * u, { color: shade, weight: 700 });
    /* 歌聲：從嘴邊飛出去的小圈 */
    if (note && midi !== null && t - note.from < 0.9) {
      const age = (t - note.from) / 0.9;
      g.globalAlpha = (1 - age) * on;
      g.strokeStyle = body;
      g.lineWidth = 4 * u;
      dot(g, x, y, w * (0.52 + 0.16 * age));
      g.stroke();
      g.globalAlpha = 1;
    }
  }
}

/* ---------- 整張 ---------- */

function words({ g, W, H, u, t, scene, c, labels, open }: Frame, look: Look): void {
  const i = noteIndex(scene, t);
  const note = scene.notes[i];
  if (labels && note) {
    let chord = '';
    for (let k = i; k >= 0 && !chord; k--) chord = scene.notes[k]?.chord ?? '';
    if (chord) say(g, chord, W / 2, H * 0.075, 58 * u, { color: c.ink, weight: 700 });
    if (t < note.to) {
      const names = (['up', 'lead', 'lo'] as const).flatMap((v) => {
        const midi = note[v];
        return midi !== null && open[v] > 0.5 ? [pitchName(midi)] : [];
      });
      say(g, [...new Set(names)].join('・'), W / 2, H * 0.075 + 46 * u, 25 * u, { color: c.sub });
    }
  }
  const { title, artist } = look;
  if (title) say(g, title, W / 2, H * 0.84, 50 * u, { color: c.ink, weight: 700, max: W * 0.86 });
  if (artist) say(g, artist, W / 2, H * 0.84 + 44 * u, 25 * u, { color: c.sub, max: W * 0.8 });

  const step = (W * 0.72) / scene.bars.length;
  const done = t / scene.seconds;
  scene.bars.forEach((v, k) => {
    const at = k / scene.bars.length;
    const past = at <= done;
    const h = Math.max(3, v * 44) * u;
    g.globalAlpha = past ? 1 : 0.28;
    g.fillStyle = past ? mix(c.up, c.lo, at) : c.sub;
    g.fillRect(W * 0.14 + k * step, H * 0.935 - h / 2, step * 0.55, h);
  });
  g.globalAlpha = 1;
}

const DRAW: Readonly<Record<Style, (f: Frame) => void>> = {
  film: drawFilm,
  track: drawTrack,
  ribbon: (f) => drawWaves(f, 'ribbon'),
  aurora: (f) => drawWaves(f, 'aurora'),
  ring: (f) => drawWaves(f, 'ring'),
  lanes: (f) => drawWaves(f, 'lanes'),
  score: drawScore,
  choir: drawChoir,
};

export function drawShow(g: Ctx, W: number, H: number, t: number, scene: Scene, look: Look): void {
  const f: Frame = {
    g,
    W,
    H,
    u: Math.min(W, H) / 1080,
    t,
    scene,
    c: look.palette,
    labels: look.labels,
    loud: loudness(scene, t),
    open: {
      lead: 1,
      up: openness(scene, 'up', t),
      lo: openness(scene, 'lo', t),
    },
  };
  g.save();
  const filmed = look.footage?.(g, W, H) ?? false;
  if (!filmed) backdrop(f, look.image);
  if (!filmed || look.overlay) {
    /* 疊在影片上時，上下各壓一點底色，字才看得清楚 */
    if (filmed)
      for (const [from, to] of [
        [0, 0.2],
        [1, 0.72],
      ] as const) {
        const veil = g.createLinearGradient(0, H * from, 0, H * to);
        veil.addColorStop(0, alpha(f.c.from, 0.72));
        veil.addColorStop(1, alpha(f.c.from, 0));
        g.fillStyle = veil;
        g.fillRect(0, Math.min(from, to) * H, W, Math.abs(to - from) * H);
      }
    DRAW[look.style](f);
    words(f, look);
  }
  g.restore();
}

/** 給「圖上的字型」看畫面上有哪些字（不會真的畫） */
export const showWords = (W: number, H: number, look: Look): Picture =>
  titleFrame(
    W,
    H,
    PICTURE_FONT,
    [
      look.title,
      look.artist,
      look.labels ? 'ABCDEFGbm#0123456789・大小三四五六七八度同音減' : '',
    ].filter(Boolean),
  );
