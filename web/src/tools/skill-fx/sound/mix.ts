/** 把排好的錄音混成一段立體聲：跟著特效左右移動、加殘響、調到差不多一樣大聲。同樣的設定一定得到同樣的聲音。 */
import type { PcmAudio } from '@/core/audio';
import { shiftAt } from '@/core/spellfx';
import type { FxSpell } from '../catalog';
import type { Marks, Mix } from '../rules';
import { type Bank, RATE } from './clips';
import { cutsOf, type Note, score } from './score';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const at = (seconds: number) => Math.round(seconds * RATE);
type Stereo = readonly [Float32Array, Float32Array];

/** 這一刻在左邊還右邊（−1～1） */
function panOf(n: Note, t: number, yaw: number, span: number): number {
  const { layer: l } = n;
  const u = clamp((t - n.start) / Math.max(1e-6, n.end - n.start), 0, 1);
  const [x, y] = shiftAt(l, t) ?? [0, 0];
  const around = l.motion === 'orbit' || l.motion === 'vortex' ? l.radius * 0.68 : 0;
  const a = u * 2 * Math.PI * l.turns + 0.43;
  const px = (l.pose?.x ?? 0) + x + around * Math.cos(a);
  const py = (l.pose?.y ?? 0) + y + around * Math.sin(a);
  return clamp(n.pan + ((px * Math.cos(yaw) + py * Math.sin(yaw)) * 2) / span + n.sweep * u, -1, 1);
}
const STEP = 256;
function play(
  out: Stereo,
  send: Float32Array,
  clip: Float32Array,
  n: Note,
  yaw: number,
  span: number,
) {
  const size = out[0].length;
  const first = at(n.start);
  const long = Math.min(
    size - first,
    at(n.end) - first,
    n.loop ? Number.POSITIVE_INFINITY : Math.floor((clip.length - 1) / n.rate),
  );
  if (long <= 1) return;
  const rise = Math.min(at(n.loop ? 0.035 : 0.0015), long * 0.2);
  const fall = Math.min(at(n.loop ? 0.105 : 0.047), long * 0.32);
  let pos = n.loop ? ((n.seed * 2654435761) >>> 0) % clip.length : 0;
  const sides = (i: number) => {
    const p = panOf(n, n.start + i / RATE, yaw, span);
    return [Math.sqrt(0.5 - 0.5 * p), Math.sqrt(0.5 + 0.5 * p)] as const;
  };
  let [l0, r0] = sides(0);
  for (let i = 0; i < long; i += STEP) {
    const end = Math.min(long, i + STEP);
    const [l1, r1] = sides(end);
    for (let j = i; j < end; j++, pos += n.rate) {
      if (pos >= clip.length) pos -= clip.length;
      const k = Math.floor(pos);
      const a = clip[k]!;
      const b = clip[k + 1 === clip.length ? 0 : k + 1]!;
      const w = Math.min(1, j / rise, (long - 1 - j) / fall);
      const v = (a + (b - a) * (pos - k)) * n.gain * w * w * (3 - 2 * w);
      const f = (j - i) / (end - i);
      out[0][first + j]! += v * (l0 + (l1 - l0) * f);
      out[1][first + j]! += v * (r0 + (r1 - r0) * f);
      send[first + j]! += v * n.room;
    }
    [l0, r0] = [l1, r1];
  }
}
/** 殘響：四條長度不同、互相回饋的延遲線，加上兩個近的回音；最後 10 毫秒收到安靜 */
function room([left, right]: Stereo, send: Float32Array) {
  const lines = [1499, 1877, 2081, 2377].map((n) => new Float32Array(n));
  const [a, b, c, d] = lines as [Float32Array, Float32Array, Float32Array, Float32Array];
  let [x, y, z, w] = [0, 0, 0, 0];
  const n = send.length;
  const out = at(0.01);
  for (let i = 0; i < n; i++) {
    const p = i % a.length;
    const q = i % b.length;
    const r = i % c.length;
    const s = i % d.length;
    x += 0.48 * (a[p]! - x);
    y += 0.39 * (b[q]! - y);
    z += 0.44 * (c[r]! - z);
    w += 0.53 * (d[s]! - w);
    const u = send[i]! * 0.22;
    a[p] = u + 0.32 * (x + y + z + w);
    b[q] = u + 0.32 * (x - y + z - w);
    c[r] = -u + 0.32 * (x + y - z - w);
    d[s] = u + 0.32 * (x - y - z + w);
    left[i]! += (i >= 541 ? send[i - 541]! * 0.126 : 0) + 0.65 * x + 0.36 * z;
    right[i]! += (i >= 827 ? send[i - 827]! * 0.11 : 0) + 0.62 * y + 0.43 * w;
    if (n - i <= out) {
      left[i]! *= (n - i - 1) / out;
      right[i]! *= (n - i - 1) / out;
    }
  }
}
/** 聽起來多大聲（LUFS，參考 ITU-R BS.1770 的加權與兩段門檻；取樣率固定 48 kHz） */
export function loudness(bus: Stereo): number {
  const hop = RATE / 10;
  const sums = new Float64Array(Math.floor(bus[0].length / hop));
  for (const x of bus) {
    let [a, b, c, d] = [0, 0, 0, 0];
    for (let j = 0, i = 0; j < sums.length; j++)
      for (let k = 0; k < hop; k++, i++) {
        const v = x[i]!;
        const y = 1.53512485958697 * v + a;
        a = -2.69169618940638 * v + 1.69065929318241 * y + b;
        b = 1.19839281085285 * v - 0.73248077421585 * y;
        const z = y + c;
        c = -2 * y + 1.99004745483398 * z + d;
        d = y - 0.99007225036621 * z;
        sums[j]! += z * z;
      }
  }
  const blocks: number[] = [];
  for (let i = 3; i < sums.length; i++) {
    const mean = (sums[i - 3]! + sums[i - 2]! + sums[i - 1]! + sums[i]!) / (hop * 4);
    if (mean > 1.1724653e-7) blocks.push(mean);
  }
  if (!blocks.length) return Number.NEGATIVE_INFINITY;
  const mean = (v: number[]) => v.reduce((x, y) => x + y, 0) / v.length;
  const gate = 0.1 * mean(blocks);
  return -0.691 + 10 * Math.log10(mean(blocks.filter((v) => v >= gate)));
}
/** 調到目標音量，太大聲的地方提前壓下來 */
function settle(bus: Stereo, gain: number) {
  const n = bus[0].length;
  const block = 120;
  const top = 0.7586;
  const count = Math.ceil(n / block);
  const allowed = new Float32Array(count + 1).fill(gain);
  for (const x of bus)
    for (let j = 0; j < count; j++) {
      let peak = 1e-8;
      for (let i = j * block; i < Math.min(n, (j + 1) * block); i++)
        peak = Math.max(peak, Math.abs(x[i]!));
      allowed[j] = Math.min(allowed[j]!, top / peak);
    }
  let now = allowed[0]!;
  for (let j = 0; j < count; j++) {
    const next = Math.min(allowed[j]!, allowed[j + 1]!, now + 0.052 * (gain - now));
    const from = j * block;
    const to = Math.min(n, from + block);
    for (let i = from; i < to; i++) {
      const g = now + ((next - now) * (i - from)) / (to - from);
      bus[0][i]! *= g;
      bus[1][i]! *= g;
    }
    now = next;
  }
}
export function mixSpell(
  bank: Bank,
  spell: FxSpell,
  marks: Marks | null,
  mix: Mix,
  { yaw = 0, solo = null as number | null } = {},
): PcmAudio {
  const size = at(spell.duration);
  const bus: Stereo = [new Float32Array(size), new Float32Array(size)];
  const send = new Float32Array(size);
  for (const n of score(spell, marks, mix, solo)) play(bus, send, bank(n.clip), n, yaw, spell.span);
  /* 招式的每一段各自收尾 */
  let from = 0;
  for (const until of [...cutsOf(marks, spell.duration).map(at), size]) {
    if (until <= from) continue;
    room([bus[0].subarray(from, until), bus[1].subarray(from, until)], send.subarray(from, until));
    from = until;
  }
  const level = loudness(bus);
  settle(bus, Number.isFinite(level) ? clamp(10 ** ((-21 - level) / 20), 0.015, 2.4) : 0.48);
  return { sampleRate: RATE, channels: [bus[0], bus[1]] };
}
