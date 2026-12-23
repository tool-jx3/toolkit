/**
 * 短曲（音效曲）：每一種是一個小函式，照編號挑和弦、節奏與走向；可以指定長度——拉長時前面加一段鋪陳，縮短時收掉尾音。
 * 前 11 種改寫自かんたんBGMメーカー（MIT，見 UPSTREAM_LICENSE），後面的是本站為跑團加的。
 */
import {
  type AccentHit,
  bassNear,
  chordFinder,
  drumBar,
  type Hit,
  playBlocks,
  rngOf,
  type Song,
  type SongNote,
} from './compose';
import { type BuildStyle, type JingleId, jingleOf, type Pitched } from './moods';
import { DRUMS, type DrumKey } from './patterns';
import { type Chord, chordOf, clamp, closeVoicer, mod12, nearest, pitches, SCALES } from './theory';
import { barRhythm, halfBar, type Rng, toBeats, writeTune } from './tune';
import type { AccentId } from './voices';

/** 一張空白的譜＋寫音符的小動作（時間單位是拍） */
class Sheet {
  readonly tracks: Record<Pitched, SongNote[]> = { melody: [], chords: [], pad: [], bass: [] };
  readonly hits: Hit[] = [];
  /** 主音在 G4～F♯5 之間 */
  readonly home: number;
  private readonly near = closeVoicer(53, 74);
  private readonly far = closeVoicer(55, 76);
  private readonly seen = new Map<string, Chord>();
  private low = 38;
  constructor(readonly key: number) {
    this.home = 72 + (((key + 6) % 12) - 6);
  }
  chord(symbol: string): Chord {
    const c = this.seen.get(symbol) ?? chordOf(symbol, this.key);
    this.seen.set(symbol, c);
    return c;
  }
  note(part: Pitched, t: number, d: number, pitch: number, vel: number, wobble?: [number, number]) {
    this.tracks[part].push({ t, d, pitch, vel, ...(wobble ? { wobble } : {}) });
  }
  sing(t: number, d: number, pitch: number, vel: number, wobble?: [number, number]) {
    this.note('melody', t, d, pitch, vel, wobble);
  }
  play(t: number, d: number, symbol: string, vel: number, roll = 0) {
    this.near(this.chord(symbol)).forEach((p, i) => {
      this.note('chords', t + i * roll, d, p, vel);
    });
  }
  float(t: number, d: number, symbol: string, vel: number) {
    for (const p of this.far(this.chord(symbol))) this.note('pad', t, d, p, vel);
  }
  root(t: number, d: number, symbol: string, vel: number) {
    this.low = bassNear(this.chord(symbol), this.low);
    this.note('bass', t, d, this.low, vel);
  }
  hit(t: number, key: DrumKey, vel: number) {
    this.hits.push({ t, key, vel });
  }
  roll(from: number, to: number, key: DrumKey, step: number, a: number, b: number) {
    const n = Math.max(1, Math.round((to - from) / step));
    for (let i = 0; i < n; i++) this.hit(from + i * step, key, a + ((b - a) * i) / n);
  }
  above(names: string | readonly number[], p: number, orSame = false): number {
    const set = typeof names === 'string' ? this.chord(names).tones : names;
    for (let q = p + (orSame ? 0 : 1); q < p + 25; q++) if (set.includes(mod12(q))) return q;
    return p;
  }
  below(names: string | readonly number[], p: number): number {
    const set = typeof names === 'string' ? this.chord(names).tones : names;
    for (let q = p - 1; q > p - 25; q--) if (set.includes(mod12(q))) return q;
    return p;
  }
  /** 範圍裡最中間的那個音名 */
  mid(name: number, lo: number, hi: number): number {
    const list = pitches([mod12(name)], lo, hi);
    return list[list.length >> 1] ?? lo;
  }
  get end(): number {
    return Math.max(
      0,
      ...Object.values(this.tracks).flatMap((l) => l.map((n) => n.t + n.d)),
      ...this.hits.map((h) => h.t + 0.25),
    );
  }
}
type Write = (b: Sheet, r: Rng) => void;
const boom = (b: Sheet, t: number, ...keys: DrumKey[]) => {
  for (const k of keys) b.hit(t, k, k === 'K' ? 1 : 0.9);
};
const third = 1 / 3;

const WRITE: Record<JingleId, Write> = {
  fanfare(b, r) {
    const lead = r.pick<[string, number][]>([
      [['V', 1]],
      [
        ['IV', 1],
        ['V', 1],
      ],
      [
        ['bVI', 1],
        ['bVII', 1],
      ],
      [
        ['I', 1],
        ['IV', 0.5],
        ['V', 0.5],
      ],
      [
        ['ii', 1],
        ['V', 1],
      ],
    ]);
    const repeat = r.next() < 0.3;
    let p = b.home - r.int(3, 8);
    let t = 0;
    for (const [c, len] of lead) {
      b.play(t, len * 0.8, c, 0.75);
      b.root(t, len * 0.8, c, 0.8);
      const cut = len < 1 ? [len] : r.pick([[third, third, third], [0.5, 0.5], [0.75, 0.25], [1]]);
      let u = t;
      cut.forEach((d, i) => {
        p = b.above(c, p, repeat && i > 0);
        b.sing(u, d * 0.82, p, 0.8 + 0.05 * i);
        u += d;
      });
      t += len;
    }
    b.roll(0, t, 'S', 1 / 8, 0.3, 0.8);
    const hold = r.pick([3, 4]);
    b.sing(t, hold, b.above([b.key], p), 1);
    b.play(t, hold, 'I', 0.9);
    b.float(t, hold, 'I', 0.8);
    b.root(t, hold, 'I', 0.9);
    boom(b, t, 'K', 'C', 'L');
  },
  clear(b, r) {
    const step = r.pick([0.25, 0.25, 1 / 6]);
    let p = b.home - r.pick([5, 8, 12]);
    let t = 0;
    const climb = (c: string, n: number, from: number) => {
      for (let i = 0; i < n; i++) {
        p = b.above(c, p);
        b.sing(t, step * 0.9, p, from + 0.05 * i);
        t += step;
      }
    };
    if (r.next() < 0.45) {
      const c = r.pick(['IV', 'V', 'ii']);
      climb(c, 3, 0.7);
      b.play(0, t, c, 0.55);
    }
    climb('I', r.int(3, 5), 0.75);
    const top = b.above([b.key, mod12(b.key + 7)], p);
    b.sing(t, 2, top, 1);
    if (r.next() < 0.5) b.sing(t + 0.5, 1.5, top + 12, 0.35);
    b.play(t, 2, r.pick(['I', 'Iadd9', 'IM7']), 0.7);
    b.float(t, 2, 'I', 0.6);
    b.root(t, 2, 'I', 0.8);
    b.hit(t, 'C', 0.5);
    b.hit(t, 'K', 0.6);
  },
  levelUp(b, r) {
    const from = r.pick([0, 4]);
    const n = r.pick([8, 10]);
    const step = r.pick([0.25, 1 / 6]);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const d = from + i;
      p = b.home - 12 + SCALES.major[d % 7]! + 12 * Math.floor(d / 7);
      b.sing(i * step, step * 0.9, p, 0.62 + (0.3 * i) / n);
    }
    let t = n * step;
    b.play(0, t, 'V', 0.45);
    b.root(0, t, 'V', 0.6);
    t += step;
    const top = b.above([b.key], p);
    b.sing(t, 0.4, b.below('V', top), 0.85);
    b.sing(t + 0.5, 2, top, 1);
    b.play(t, 0.4, 'V', 0.8);
    b.play(t + 0.5, 2, 'I', 0.9);
    b.root(t, 0.4, 'V', 0.8);
    b.root(t + 0.5, 2, 'I', 0.9);
    b.hit(t, 'S', 0.8);
    boom(b, t + 0.5, 'K', 'C');
  },
  discover(b, r) {
    const rise = [0, 4, 7, 11, 14, 18, 19, 23, 24];
    const n = r.int(6, 8);
    const step = r.pick([1 / 6, 0.25]);
    for (let i = 0; i < n; i++)
      b.sing(i * step, Math.max(step * 2, 1.4 - i * step), b.home - 12 + rise[i]!, 0.58 + 0.04 * i);
    const t = n * step;
    b.sing(t, 2.5, b.home - 12 + r.pick([24, 19, 23]), 0.8);
    b.play(0, t + 2.5, r.pick(['IM7', 'IM9']), 0.55, 0.05);
    b.float(0, t + 2.5, 'IM7', 0.6);
    b.root(0, t + 2.5, 'I', 0.6);
    b.hit(t, 'O', 0.5);
  },
  chime(b, r) {
    const steps = r.pick([
      [0, 7],
      [7, 12],
      [0, 4, 7],
      [4, 7, 12],
      [0, 7, 12],
      [12, 7],
      [4, 0],
      [0, 4, 7, 12],
      [7, 12, 16],
    ]);
    const gap = r.pick([0.5, 0.75, 1]);
    const t = (steps.length - 1) * gap;
    steps.forEach((x, i) => {
      const last = i === steps.length - 1;
      b.sing(i * gap, last ? 2.5 : gap, b.home + x, last ? 0.85 : 0.75);
    });
    b.float(0, t + 2.5, r.pick(['I', 'IM7', 'Iadd9']), 0.5);
    b.play(t, 2.5, 'I', 0.5);
    b.root(0, t + 2.5, 'I', 0.5);
  },
  logo(b, r) {
    const c = r.pick(['IV', 'bVI', 'ii', 'vi', 'IVM7']);
    b.float(0, 3, c, 0.7);
    b.play(2, 1, c, 0.55);
    let p = b.home - r.int(5, 9);
    const n = r.int(3, 4);
    for (let i = 0; i < n; i++) {
      p = b.above(c, p);
      b.sing(1 + (i * 2) / n, (2 / n) * 0.95, p, 0.65 + 0.07 * i);
    }
    b.roll(2, 3, 'L', 1 / 8, 0.3, 0.8);
    b.sing(
      3,
      4,
      b.above(
        [0, 4, 7].map((x) => mod12(b.key + x)),
        p,
      ),
      0.95,
    );
    b.play(3, 4, 'I', 0.9);
    b.float(3, 4, 'I', 0.85);
    b.root(3, 4, 'I', 0.9);
    boom(b, 3, 'K', 'C', 'L');
  },
  transition(b, r) {
    const names = r
      .pick(['I IV V I', 'vi IV V I', 'I V IV I', 'I vi V I', 'IV V iii I'])
      .split(' ');
    const chordAt = chordFinder(names.map((c, i) => ({ s: i * 8, len: 8, chord: b.chord(c) })));
    const scale = SCALES.major.map((n) => mod12(n + b.key));
    const space = { chordAt, scale, key: b.key, lo: b.home - 7, hi: b.home + 8, leap: 0.3 };
    for (const n of writeTune(r, space, [
      { kind: 'new', rhythm: barRhythm(r, 0.6) },
      { kind: 'final', rhythm: toBeats(halfBar(r, 0.6), [8]) },
    ]))
      b.sing(n.s / 4, (n.len / 4) * (n.s >= 24 ? 1 : 0.85), n.pitch, n.vel);
    const voicer = closeVoicer(53, 74);
    for (const [bar, beats] of ['x--x--x-x--x--x-', 'x--x--x-x-------'].entries())
      for (const n of playBlocks({ type: 'block', beats, gate: 0.85 }, bar * 16, chordAt, voicer))
        b.note('chords', n.s / 4, (n.len / 4) * (n.s >= 24 ? 1 : 0.85), n.pitch, n.vel);
    names.forEach((c, i) => {
      b.root(i * 2, i === 3 ? 2 : 0.7, c, 0.85);
      if (i < 3) b.root(i * 2 + 1.5, 0.45, c, 0.75);
    });
    for (const h of drumBar(DRUMS.pop.levels[2], 0)) b.hit(h.s / 4, h.key, h.vel);
    b.roll(4, 6, 'S', 0.25, 0.5, 0.95);
    b.hit(4, 'K', 0.9);
    boom(b, 6, 'K', 'C');
  },
  fail(b, r) {
    const [line, chords] = r.pick<[number[], string]>([
      [[7, 3, 2, 0], 'iv iv V i'],
      [[8, 7, 3, 0], 'bVI iv V i'],
      [[12, 10, 7, 3, 0], 'i bVII iv V i'],
      [[3, 2, -1, 0], 'i V V i'],
    ]);
    const step = r.pick([0.75, 1]);
    const names = chords.split(' ');
    line.forEach((x, i) => {
      const last = i === line.length - 1;
      const [t, d] = [i * step, last ? 3 : step];
      b.sing(t, last ? d : d * 0.95, b.home - 5 + x, last ? 0.8 : 0.75);
      b.float(t, d, names[i]!, 0.6);
      b.play(t, d, names[i]!, 0.5);
      b.root(t, d, names[i]!, 0.7);
    });
    b.hit((line.length - 1) * step, 'L', 0.6);
  },
  oops(b, r) {
    const p = b.mid(b.key + 7, 55, 66);
    const both = (t: number, d: number, x: number, wobble?: [number, number]) => {
      b.sing(t, d, p + x, 0.82, wobble);
      b.note('bass', t, d, p + x - 12, 0.72, wobble);
    };
    const kind = r.int(0, 2);
    if (kind === 0) {
      for (let i = 0; i < 3; i++) both(i * 0.75, 0.68, -i);
      both(2.25, 2.4, -3, [45, 6]);
    } else if (kind === 1) {
      both(0, 0.4, 0);
      both(0.5, 1.6, -6, [25, 7]);
    } else {
      for (let i = 0; i < 6; i++) b.sing(i * 0.25, 0.22, p + 7 - i, 0.75);
      both(1.5, 1.5, -5, [30, 6]);
    }
    b.hit(kind === 0 ? 2.25 : 1.5, 'L', 0.5);
  },
  shock(b, r) {
    const low = b.mid(b.key, 43, 54);
    const again = r.pick([0.5, 0.75, 1]);
    for (const x of [12, 13, 18, 19]) {
      b.note('chords', 0, 0.35, low + x, 1);
      b.note('chords', again, 2.6, low + x, 0.9);
    }
    b.sing(0, 3, low + 36, 0.8, [30, 7]);
    b.sing(0, 3, low + 37, 0.8, [30, 7]);
    b.note('bass', 0, 3, low > 47 ? low - 12 : low, 0.9);
    boom(b, 0, 'K', 'C', 'L');
    boom(b, again, 'K', 'L');
  },
  radio(b, r) {
    const lead = r.pick(['IV V', 'I IV V', 'vi IV V', 'ii V', 'IV iii ii V']).split(' ');
    const rhythm = r.pick([
      [0.5, 0.5, 0.5, 0.5, 1],
      [0.5, 0.25, 0.25, 0.5, 0.5, 1],
      [1, 0.5, 0.5, 1],
      [0.75, 0.25, 0.5, 0.5, 1],
    ]);
    const total = rhythm.reduce((a, n) => a + n, 0);
    let p = b.home - r.int(3, 7);
    let t = 0;
    rhythm.forEach((d, i) => {
      const c = lead[Math.min(lead.length - 1, Math.floor((t / total) * lead.length + 1e-6))]!;
      let q = r.next() < 0.65 ? b.above(c, p) : b.below(c, p);
      if (q > b.home + 7) q = b.below(c, p);
      if (q < b.home - 8) q = b.above(c, p);
      b.sing(t, d * 0.85, q, 0.78 + 0.03 * i);
      b.sing(t, d * 0.85, b.below(c, q), 0.5);
      p = q;
      t += d;
    });
    const each = total / lead.length;
    lead.forEach((c, i) => {
      b.play(each * i, each * 0.45, c, 0.6);
      b.play(each * (i + 0.5), each * 0.45, c, 0.5);
      b.root(each * i, each * 0.9, c, 0.8);
    });
    for (let i = 0; i < total; i++) {
      b.hit(i, 'K', 0.8);
      b.hit(i, 'H', 0.6);
      b.hit(i + 0.5, 'H', 0.45);
      if (i % 2) b.hit(i, 'S', 0.75);
    }
    b.roll(total - 0.5, total, 'S', 0.125, 0.5, 0.9);
    const last = r.pick(['Iadd9', 'IM7', 'I6', 'I']);
    const hold = r.pick([2.5, 3]);
    const top = b.above(
      [2, 4, 7].map((x) => mod12(b.key + x)),
      p,
    );
    b.sing(total, hold, top, 0.95);
    b.sing(total, hold, b.below(last, top), 0.62);
    b.play(total, hold, last, 0.8, 0.02);
    b.float(total, hold, last, 0.75);
    b.root(total, hold, 'I', 0.9);
    boom(b, total, 'K', 'C');
  },
  critical(b, r) {
    /* 大成功：兩下鼓點、往上衝、停在高音 */
    boom(b, 0, 'K', 'S');
    b.play(0, 0.3, 'bVI', 0.9);
    b.root(0, 0.45, 'bVI', 0.95);
    boom(b, 0.5, 'K', 'S');
    b.play(0.5, 0.3, 'bVII', 0.95);
    b.root(0.5, 0.45, 'bVII', 0.95);
    let p = b.home - 5;
    const n = r.pick([4, 6]);
    for (let i = 0; i < n; i++) {
      p = b.above(i < n / 2 ? 'bVII' : 'I', p);
      b.sing(0.5 + (i * 0.75) / n, 0.7 / n, p, 0.75 + 0.03 * i);
    }
    const t = 1.25;
    const top = b.above([b.key, mod12(b.key + 7)], p);
    b.sing(t, 3, top, 1, [14, 6]);
    b.play(t, 3, r.pick(['I', 'Iadd9', 'I6']), 1, 0.01);
    b.float(t, 3, 'I', 0.9);
    b.root(t, 3, 'I', 1);
    boom(b, t, 'K', 'C', 'L');
    if (r.next() < 0.6) for (let i = 1; i < 5; i++) b.hit(t + i * 0.5, i % 2 ? 'H' : 'O', 0.4);
  },
  madness(b, r) {
    /* 理智崩潰：音樂盒越走越歪，最後疊成刺耳的一團 */
    const line = r.pick([
      [12, 7, 3, 0],
      [7, 8, 7, 3],
      [0, 3, 7, 8],
    ]);
    let t = 0;
    line.forEach((x, i) => {
      b.sing(t, 1, b.home + x, 0.6);
      b.sing(t, 1, b.home + x + (i > 1 ? -1 : 12), 0.3 + 0.08 * i);
      t += 0.75 + i * 0.12;
    });
    b.float(0, t, 'i', 0.4);
    b.root(0, t, 'i', 0.5);
    const low = b.mid(b.key, 50, 61);
    for (const x of [0, 1, 6, 7, 11]) b.note('chords', t, 4, low + x, 0.7, [22, 5]);
    for (const x of [12, 13]) b.note('pad', t, 4, low + x, 0.7);
    b.note('bass', t, 4, bassNear(b.chord('i'), 34), 1);
    b.sing(t, 4, low + 30, 0.5, [60, 4]);
    boom(b, t, 'K', 'L', 'C');
    b.hit(t + 2, 'K', 0.5);
    b.hit(t + 2.4, 'K', 0.7);
  },
  reveal(b, r) {
    /* 揭曉：滾鼓越來越大，停一拍，答案 */
    const n = r.pick([4, 6]);
    b.roll(0, n, 'S', 0.125, 0.2, 0.95);
    for (let i = 0; i < n; i += 2) b.float(i, 2, i + 2 >= n ? 'V' : 'IV', 0.3 + (0.4 * i) / n);
    const t = n + 0.5;
    boom(b, t, 'K', 'C', 'L');
    const [c, last] = r.pick([
      ['V7', 'I'],
      ['bVII', 'I'],
      ['V', 'bVI'],
    ]) as [string, string];
    b.play(t, 0.4, c, 0.9);
    b.root(t, 0.4, c, 0.9);
    b.sing(t, 0.4, nearest(pitches(b.chord(c).tones, 60, 84), b.home), 0.9);
    b.play(t + 0.5, 3, last, 0.95);
    b.float(t + 0.5, 3, last, 0.8);
    b.root(t + 0.5, 3, last, 0.95);
    b.sing(t + 0.5, 3, nearest(pitches(b.chord(last).tones, 62, 86), b.home + 4), 1);
    boom(b, t + 0.5, 'K', 'C');
  },
  transform(b, r) {
    /* 變身：豎琴往上刷，三個和弦一路升高 */
    const names = r.pick(['bVI bVII I', 'IV V I', 'IV V VI', 'ii V I']).split(' ');
    let p = b.home - 12;
    for (let i = 0; i < 16; i++) {
      p = b.above(names[0]!, p);
      if (p > b.home + 24) p -= 24;
      b.note('chords', i / 8, 0.5, p, 0.4 + i * 0.02);
    }
    let q = b.home - 3;
    names.forEach((c, i) => {
      const last = i === 2;
      const t = 2 + i * 1.5;
      const d = last ? 4 : 1.5;
      b.float(t, d, c, 0.6 + 0.12 * i);
      b.root(t, d, c, 0.8);
      b.play(t, d, c, 0.6, 0.03);
      q = b.above(c, q);
      b.sing(t, last ? 4 : 0.7, q, 0.85 + 0.05 * i);
      if (!last) {
        q = b.above(c, q);
        b.sing(t + 0.75, 0.7, q, 0.8);
        b.hit(t, 'K', 0.8);
        b.hit(t + 0.75, 'S', 0.6);
      } else {
        for (let k = 1; k < 6; k++) b.sing(t + k * 0.25, 1.5, b.above(c, q + k * 3), 0.42);
        boom(b, t, 'K', 'C');
      }
    });
    b.roll(4.5, 5, 'S', 0.125, 0.4, 0.8);
  },
  rest(b, r) {
    /* 休息、過夜 */
    const names = r.pick(['IV iv I', 'vi IV I', 'ii7 V7 IM7', 'IVM7 V IM7']).split(' ');
    let p = b.home + 7;
    names.forEach((c, i) => {
      const [t, d] = [i * 2, i === 2 ? 4 : 2];
      b.float(t, d, c, 0.5);
      b.play(t, d, c, 0.5, 0.06);
      b.root(t, d, c, 0.55);
      const cut =
        i === 2
          ? [4]
          : r.pick([
              [1, 1],
              [1.5, 0.5],
              [0.5, 0.5, 1],
            ]);
      let u = t;
      for (const len of cut) {
        p = r.next() < 0.7 ? b.below(c, p) : b.above(c, p);
        if (p < b.home - 7) p = b.above(c, p + 7);
        b.sing(u, len, p, 0.6);
        u += len;
      }
    });
  },
};

/** 拉長時前面的鋪陳，長 span 拍 */
function buildUp(b: Sheet, style: BuildStyle, span: number, minor: boolean): void {
  const names = minor ? ['V', 'iv', 'bVI', 'i'] : ['V', 'IV', 'ii', 'vi'];
  const n = Math.ceil(span / 4);
  let p = style === 'sad' ? b.home + 3 : b.home - 12;
  let creep = b.home - 7;
  for (let i = 0; i < n; i++) {
    const t = i * 4;
    const len = Math.min(4, span - t);
    const end = t + len - 0.01;
    const c = names[(n - 1 - i) % 4]!;
    const k = (i + 1) / n;
    const last = i === n - 1;
    const every = (step: number, fn: (u: number, j: number) => void) => {
      for (let u = t, j = 0; u < end; u += step, j++) fn(u, j);
    };
    if (style === 'tension') {
      const low = b.mid(b.key, 33, 44);
      b.float(t, len, last ? 'io7' : 'i', 0.4 + 0.3 * k);
      every(0.5, (u) => b.note('bass', u, 0.4, low, 0.5 + (0.4 * u) / span));
      every(2, (u) => b.sing(u, Math.min(2, t + len - u), creep++, 0.5 + 0.3 * k, [15, 5]));
      every(1, (u) => b.hit(u, 'K', 0.4 + 0.5 * k));
      if (last) b.roll(t, t + len, 'L', 0.125, 0.3, 0.9);
    } else if (style === 'tiptoe') {
      const on = i % 2 ? 'V' : 'I';
      const steps = pitches(b.chord(on).tones, b.home - 5, b.home + 5);
      every(0.5, (u, j) =>
        b.sing(u, 0.15, steps[[0, 1, 2, 1][j % 4]!] ?? steps[0]!, 0.55 + 0.2 * k),
      );
      every(1, (u) => {
        b.root(u, 0.25, on, 0.6);
        b.hit(u, 'W', 0.4);
      });
    } else if (style === 'sad') {
      b.float(t, len, c, 0.5);
      b.root(t, len, c, 0.55);
      every(1, (u) => {
        p = b.below(c, p);
        if (p < b.home - 9) p = b.above(c, p + 12, true);
        b.sing(u, 0.95, p, 0.55);
      });
    } else {
      const soft = style === 'gentle';
      const step = soft ? 1 : last ? 0.25 : 0.5;
      b.float(t, len, c, 0.45 + 0.35 * k);
      every(step, (u) => {
        p = b.above(c, p);
        if (p > b.home + 7) p = b.above(c, b.home - 12 + Math.round(k * 5), true);
        b.sing(u, soft ? 1.6 : step * 0.85, p, (soft ? 0.42 : 0.5) + 0.3 * k);
      });
      if (soft) b.root(t, len, c, 0.45);
      else {
        b.play(t, len * 0.95, c, 0.35 + 0.3 * k);
        every(1, (u) => {
          b.root(u, 0.9, c, 0.55 + 0.35 * k);
          if (k > 0.5) b.hit(u, 'K', 0.5 + 0.4 * k);
        });
        every(0.5, (u) => b.hit(u, 'H', 0.35 + 0.3 * k));
        if (last) b.roll(t, t + len, 'S', 0.125, 0.3, 0.9);
      }
    }
  }
}

export interface JingleSpec {
  jingle: JingleId;
  seed: number;
  tune: number;
  bpm: number;
  key: number | null;
  /** 指定總長（秒）；0 是自然的長度 */
  seconds: number;
  accent: AccentId | 'auto';
}
export function composeJingle(o: JingleSpec): Song {
  const kind = jingleOf(o.jingle);
  const r = rngOf('jingle', o.seed, o.tune, o.jingle);
  const key = o.key ?? r.pick([0, 2, 3, 5, 7, 8, 10]);
  const minor = !!kind.minor;
  const b = new Sheet(key);
  WRITE[o.jingle](b, r);
  const notes = () => Object.values(b.tracks).flat();
  /* 決定性的那一下：最後開始的旋律音 */
  let peak = Math.max(0, ...b.tracks.melody.filter((n) => n.vel >= 0.45).map((n) => n.t));
  let end = b.end;
  let bpm = o.bpm;
  let built = 0;
  if (o.seconds > 0) {
    const want = Math.max(1, ((o.seconds - clamp(o.seconds * 0.12, 0.3, 1.2)) * bpm) / 60);
    if (want > end + 1.5) {
      built = Math.min(32, Math.floor(want - end));
      if (built >= 4) built -= built % 2;
      if (built >= 2) {
        for (const n of notes()) n.t += built;
        for (const h of b.hits) h.t += built;
        buildUp(b, kind.build, built, minor);
        end += built;
        peak += built;
      } else built = 0;
      const more = clamp(want - end, 0, 6);
      for (const n of notes()) if (n.t + n.d > end - 0.05) n.d += more;
      end += more;
      if (want - end > 0.25) bpm = Math.max(bpm * 0.75, (bpm * end) / want);
    } else if (want < end) {
      const keep = Math.max(peak + 0.75, want);
      if (keep < end) {
        for (const part of Object.keys(b.tracks) as Pitched[])
          b.tracks[part] = b.tracks[part]
            .filter((n) => n.t < keep)
            .map((n) => ({ ...n, d: Math.min(n.d, keep - n.t) }));
        b.hits.splice(0, b.hits.length, ...b.hits.filter((h) => h.t < keep));
        end = keep;
      }
      if (want < end) bpm = Math.min(bpm * 1.6, (bpm * end) / want);
    }
  }
  const accent: AccentHit = {
    t: peak,
    id: o.accent === 'auto' ? rngOf('accent-kind', o.seed, o.jingle).pick(kind.accents) : o.accent,
    vel: 0.9,
    tones: b.chord(minor ? 'i' : 'I').tones,
    pan: 0,
    down: !!kind.accentDown,
  };
  return {
    bpm,
    key,
    minor,
    beats: end,
    loop: false,
    fadeFrom: null,
    maxSeconds: o.seconds || null,
    parts: [
      ...(built ? [{ label: '鋪陳', t: 0, beats: built }] : []),
      { label: '主題', t: built, beats: end - built },
    ],
    chords: [],
    tracks: b.tracks,
    hits: b.hits,
    accents: [accent],
    reverb: [2, 0.22],
    lofi: false,
    stiff: !!kind.stiff,
  };
}
