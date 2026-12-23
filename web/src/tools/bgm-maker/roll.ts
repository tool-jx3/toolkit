/** 曲子的圖：捲軸（每個音一條）與氣氛的縮圖（漸層＋這種氣氛作出來的旋律） */
import { composeBgm, type Song } from './compose';
import { composeJingle } from './jingle';
import {
  type JingleId,
  jingleOf,
  MOOD_IDS,
  type MoodId,
  moodOf,
  type Part,
  type Pitched,
} from './moods';

export const PART_COLOR: Readonly<Record<Part, string>> = {
  melody: '#ffd166',
  chords: '#7cc6fe',
  pad: '#8f9bd6',
  bass: '#5fd3a5',
  drums: '#c9d1e4',
  accent: '#ff8fab',
};
const DRUM_ROW: Readonly<Record<string, number>> = {
  C: 0,
  O: 1,
  H: 1,
  Z: 1,
  W: 2,
  P: 2,
  S: 2,
  T: 3,
  M: 3,
  L: 3,
  K: 4,
};
type Ctx = CanvasRenderingContext2D;
export function drawRoll(
  ctx: Ctx,
  w: number,
  h: number,
  song: Song,
  isOn: (p: Part) => boolean,
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#171a26';
  ctx.fillRect(0, 0, w, h);
  const x = (t: number) => (t / song.beats) * w;
  const top = 32;
  const drums = 58;
  const floor = h - drums;
  song.parts.forEach((p, i) => {
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(x(p.t), 0, x(p.beats), h);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label, x(p.t) + 8, top / 2 + 1, Math.max(1, x(p.beats) - 10));
  });
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let t = 0; t < song.beats; t += 4) ctx.fillRect(x(t), top, 1, h - top);
  const all = (Object.keys(song.tracks) as Pitched[]).flatMap((k) =>
    song.tracks[k].map((n) => n.pitch),
  );
  const lo = Math.min(...all, 36) - 2;
  const hi = Math.max(...all, 84) + 2;
  const row = (floor - top - 6) / (hi - lo);
  const y = (p: number) => floor - 6 - (p - lo) * row;
  for (const part of ['pad', 'chords', 'bass', 'melody'] as const) {
    ctx.fillStyle = PART_COLOR[part];
    ctx.globalAlpha = isOn(part) ? { pad: 0.4, chords: 0.6, bass: 0.9, melody: 1 }[part] : 0.08;
    const thick = Math.max(2, row * (part === 'melody' ? 1.5 : 1));
    for (const n of song.tracks[part])
      ctx.fillRect(x(n.t), y(n.pitch) - thick / 2, Math.max(1.5, x(n.d) - 1), thick);
  }
  ctx.fillStyle = PART_COLOR.drums;
  for (const k of song.hits) {
    ctx.globalAlpha = (isOn('drums') ? 1 : 0.1) * (0.35 + 0.6 * k.vel);
    ctx.fillRect(
      x(k.t),
      floor + 4 + (DRUM_ROW[k.key] ?? 2) * 10,
      Math.max(2, w / song.beats / 8),
      7,
    );
  }
  ctx.fillStyle = PART_COLOR.accent;
  ctx.globalAlpha = isOn('accent') ? 1 : 0.12;
  for (const a of song.accents) {
    ctx.beginPath();
    ctx.arc(x(a.t) + 4, top + 8, 4.5, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
/** 兩個漸層色＋線的顏色 */
const TINT: Readonly<Record<MoodId | JingleId, readonly [string, string]>> = {
  bright: ['#ffb347', '#ff7e5f'],
  fresh: ['#7fd8be', '#3fa7d6'],
  relaxed: ['#f6d186', '#c9a66b'],
  healing: ['#8ea6d8', '#4b5d9a'],
  sad: ['#7f9cb8', '#3d5168'],
  epic: ['#b5483a', '#3a1f33'],
  battle: ['#ef4b3f', '#5a1220'],
  mystery: ['#6d5bd0', '#231b4e'],
  horror: ['#4a4f57', '#101216'],
  comical: ['#ff9ecb', '#f9a03f'],
  retro: ['#3ddc84', '#1a4d3a'],
  lofi: ['#c8a27c', '#5f4a46'],
  wafu: ['#d9574c', '#702a3a'],
  dance: ['#e74694', '#4331a8'],
  jazz: ['#c08a3e', '#2f2745'],
  christmas: ['#2f8f5b', '#a3283a'],
  celtic: ['#7fb155', '#2f6149'],
  halloween: ['#f0862e', '#3a2150'],
  andes: ['#d99a5b', '#7a4b8a'],
  detective: ['#8a8371', '#2c2b33'],
  ritual: ['#8c2a2a', '#17090d'],
  abyss: ['#1f6f7a', '#05141d'],
  chase: ['#f2c230', '#8a2b17'],
  neon: ['#ff4fa3', '#1b2a7a'],
  magical: ['#ff9bd2', '#9d7bf0'],
  chapel: ['#d8c79a', '#6b6288'],
  dream: ['#b9c6ff', '#7a6fb8'],
  fanfare: ['#f0b429', '#9c4a1a'],
  clear: ['#6fd08c', '#2b8a8a'],
  levelUp: ['#4cd97b', '#205a8c'],
  discover: ['#ffe08a', '#c98a2c'],
  chime: ['#a7c7ff', '#5577c4'],
  logo: ['#9a7bff', '#2c2166'],
  transition: ['#5bc0eb', '#2b4c7e'],
  fail: ['#6c7686', '#22262f'],
  oops: ['#ffc46b', '#d86f45'],
  shock: ['#f3f0e6', '#a51f2b'],
  radio: ['#ff8f70', '#b0416a'],
  critical: ['#ffd447', '#e0482f'],
  madness: ['#7a3b86', '#180d22'],
  reveal: ['#c94c4c', '#2b1a2c'],
  transform: ['#ffa8dc', '#7fc8ff'],
  rest: ['#6f86c9', '#28335e'],
};
const lines = new Map<string, Song>();
/** 氣氛的縮圖：t 是播到哪裡（1＝整條都亮） */
export function drawThumb(ctx: Ctx, id: MoodId | JingleId, t: number): void {
  const { width: w, height: h } = ctx.canvas;
  const [a, b] = TINT[id];
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  let song = lines.get(id);
  if (!song) {
    song = (MOOD_IDS as string[]).includes(id)
      ? composeBgm({
          mood: id as MoodId,
          seed: 7,
          tune: 0,
          bpm: 120,
          key: moodOf(id as MoodId).keys[0]!,
          seconds: 16,
          end: 'loop',
          intro: false,
          chords: moodOf(id as MoodId).band.chords,
          accent: 'auto',
          often: 0,
        })
      : composeJingle({
          jingle: id as JingleId,
          seed: 7,
          tune: 0,
          bpm: jingleOf(id as JingleId).bpm,
          key: 0,
          seconds: 0,
          accent: 'auto',
        });
    lines.set(id, song);
  }
  const span = (MOOD_IDS as string[]).includes(id) ? 16 : song.beats;
  const notes = song.tracks.melody.filter((n) => n.t < span);
  const at = t * span;
  const pitches = notes.map((n) => n.pitch);
  const lo = Math.min(...pitches);
  const hi = Math.max(...pitches, lo + 6);
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  for (const n of notes) {
    const y = h * 0.82 - ((n.pitch - lo) / (hi - lo)) * h * 0.62;
    const x = 12 + (n.t / span) * (w - 24);
    ctx.strokeStyle = n.t <= at ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.32)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(Math.min(w - 12, x + Math.max(1, (n.d / span) * (w - 24) - 8)), y);
    ctx.stroke();
  }
}
