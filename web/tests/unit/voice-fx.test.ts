/** 錄音道具：變調與變速、每種效果都有聲音且不爆音、消音、倒轉、提示音、讀回壞資料、不同輸入的速度 */
import { describe, expect, it } from 'vitest';
import {
  cueParts,
  noiseBed,
  peakOf,
  pitchAndSpeed,
  RATE,
  renderVoice,
  reverb,
  stretch,
} from '@/tools/voice-fx/dsp';
import {
  CUES,
  type Fx,
  matchPreset,
  NOISES,
  PLAIN,
  PRESETS,
  presetFx,
  tool,
} from '@/tools/voice-fx/model';
import { sampleVoice } from '@/tools/voice-fx/sample';

const sine = (hz: number, seconds: number, amp = 0.5) =>
  Float32Array.from(
    { length: Math.round(seconds * RATE) },
    (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / RATE),
  );
/** 用過零次數量頻率（中間那一段） */
const freq = (x: Float32Array) => {
  const a = Math.round(x.length * 0.2);
  const b = Math.round(x.length * 0.8);
  let c = 0;
  for (let i = a + 1; i < b; i++) if (x[i - 1]! <= 0 && x[i]! > 0) c++;
  return (c * RATE) / (b - a);
};
const rms = (x: Float32Array, a = 0, b = x.length) => {
  let s = 0;
  for (let i = a; i < b; i++) s += x[i]! ** 2;
  return Math.sqrt(s / Math.max(1, b - a));
};
const render = (source: Float32Array, fx: Partial<Fx>, more = {}) =>
  renderVoice({
    source,
    fx: { ...PLAIN, ...fx },
    trim: { from: 0, to: 0 },
    regions: [],
    ambience: null,
    ambienceLevel: 0,
    ...more,
  });

describe('變調與變速', () => {
  it('音高照半音變、長度不變；速度只變長度', () => {
    const x = sine(220, 1.5);
    for (const semi of [-7, -3, 4, 12]) {
      const y = pitchAndSpeed(x, semi, 1);
      expect(y.length / x.length).toBeCloseTo(1, 1);
      expect(freq(y) / (220 * 2 ** (semi / 12))).toBeCloseTo(1, 1);
    }
    for (const speed of [0.6, 1.5]) {
      const y = pitchAndSpeed(x, 0, speed);
      expect(y.length / x.length).toBeCloseTo(1 / speed, 2);
      expect(freq(y) / 220).toBeCloseTo(1, 1);
    }
  });
  it('拉長的純音沒有忽大忽小（接縫對得上）', () => {
    const y = stretch(sine(180, 1.5), 1.4);
    const parts = Array.from({ length: 12 }, (_, i) => rms(y, 8000 + i * 4000, 12000 + i * 4000));
    expect(Math.min(...parts) / Math.max(...parts)).toBeGreaterThan(0.85);
  });
});

describe('整條', () => {
  const voice = sampleVoice();
  it('示範聲音每次一樣，大小正常', () => {
    expect(peakOf(voice)).toBeGreaterThan(0.1);
    expect(sampleVoice().slice(9000, 9100)).toEqual(voice.slice(9000, 9100));
  });
  it('每一個預設集都有聲音、不超過 1、沒有 NaN，而且彼此不同', () => {
    const seen = new Set<string>();
    for (const p of PRESETS) {
      const y = render(voice, p.fx);
      expect(y.every(Number.isFinite), p.id).toBe(true);
      expect(peakOf(y), p.id).toBeCloseTo(0.89, 2);
      expect(rms(y), p.id).toBeGreaterThan(0.01);
      expect(Math.abs(y[0]!), p.id).toBeLessThan(0.001);
      seen.add(`${y.length}:${rms(y).toFixed(6)}`);
      expect(matchPreset(presetFx(p.id))).toBe(p.id);
    }
    expect(seen.size).toBe(PRESETS.length);
  }, 30_000);
  it('電話把低音與高音切掉', () => {
    const low = render(sine(100, 1), { lowCut: 320, highCut: 3300, noise: 'none' }, {});
    const mix = sine(100, 1);
    const mid = sine(1000, 1);
    for (let i = 0; i < mix.length; i++) mix[i] = mix[i]! * 0.8 + mid[i]! * 0.4;
    expect(freq(render(mix, { lowCut: 320, highCut: 3300 }))).toBeGreaterThan(900);
    expect(peakOf(low)).toBeLessThanOrEqual(0.9);
  });
  it('只留一段、倒轉、消音的位置都對', () => {
    const x = new Float32Array(3 * RATE);
    x.set(sine(300, 1), 0);
    x.set(sine(900, 1), RATE);
    x.set(sine(300, 1), 2 * RATE);
    const cut = render(x, {}, { trim: { from: 1, to: 2 } });
    expect(cut.length / RATE).toBeCloseTo(1.12, 1);
    expect(freq(cut)).toBeGreaterThan(850);
    const region = [{ from: 0.2, to: 0.6, kind: 'mute' as const }];
    const at = (y: Float32Array, t: number) =>
      rms(y, Math.round((t + 0.06) * RATE), Math.round((t + 0.16) * RATE));
    const muted = render(x, {}, { regions: region });
    expect(at(muted, 0.35)).toBeLessThan(0.001);
    expect(at(muted, 0.8)).toBeGreaterThan(0.1);
    const back = render(x, { reverse: true }, { regions: region });
    expect(at(back, 2.55)).toBeLessThan(0.001);
    expect(at(back, 0.35)).toBeGreaterThan(0.1);
    const slow = render(x, { speed: 0.5 }, { regions: region });
    expect(at(slow, 0.8)).toBeLessThan(0.001);
    expect(at(slow, 1.5)).toBeGreaterThan(0.1);
    const beep = render(x, {}, { regions: [{ ...region[0]!, kind: 'beep' }] });
    expect(at(beep, 0.35)).toBeGreaterThan(0.1);
  });
  it('殘響會拖尾、慢慢變小；倒著的殘響在聲音前面', () => {
    const click = new Float32Array(2000);
    click[0] = 1;
    const y = reverb(click, 1, 0.5);
    expect(y.length).toBeGreaterThan(2 * RATE);
    expect(rms(y, 3000, 20000)).toBeGreaterThan(rms(y, 60000, 77000) * 2);
    const x = sine(400, 0.5);
    const b = render(x, { reverb: 60, reverbBack: true });
    expect(b.length).toBeGreaterThan(render(x, {}).length + RATE);
    expect(rms(b, 0, b.length / 2)).toBeLessThan(rms(b, b.length / 2));
  });
  it('底噪與提示音', () => {
    for (const k of NOISES) expect(rms(noiseBed(k, RATE, 1)) > 0.001).toBe(k !== 'none');
    for (const c of CUES) expect(cueParts(c, 1).head.length > 0).toBe(c !== 'none');
    expect(render(voice, { cue: 'phone' }).length).toBeGreaterThan(
      render(voice, {}).length + 3 * RATE,
    );
  });
  it('空的與很短的聲音不會壞', () => {
    for (const n of [1, 10, 3000])
      expect(render(new Float32Array(n), presetFx('ghost')).every(Number.isFinite)).toBe(true);
  });
});

it('讀回：夾在範圍裡、壞的消音段拿掉', () => {
  const d = tool.normalize({
    source: { id: 'x', name: 'a', seconds: 5 },
    trim: { from: 3, to: 1 },
    regions: [
      { from: 2, to: 1 },
      { from: 1, to: 2, kind: '?' },
    ],
    fx: { pitch: 99, noise: 'boom' },
    ambience: 'nope',
    kbps: 1,
  });
  expect(d.fx.pitch).toBe(12);
  expect(d.fx.noise).toBe('hiss');
  expect(d.trim).toEqual({ from: 0, to: 0 });
  expect(d.regions).toEqual([{ from: 1, to: 2, kind: 'beep' }]);
  expect(d.ambience).toBe('');
  expect(tool.normalize(null)).toEqual(tool.initial());
});
