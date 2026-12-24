/** 歌聲和聲產生器：找音高與調、和聲在調裡不撞、合成的音準、每段的音量、段落的編輯、效果、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import {
  autoSections,
  fitSections,
  LAYER_MIX,
  mergeSection,
  moveEdge,
  type Section,
  splitSection,
} from '@/tools/vocal-harmony/arrange';
import { reverb, treatVoice } from '@/tools/vocal-harmony/effects';
import { createEngine } from '@/tools/vocal-harmony/engine';
import { FX_PRESETS, type Fx, fxPreset, matchFx, plainFx } from '@/tools/vocal-harmony/fx';
import type { MixSettings, Score } from '@/tools/vocal-harmony/mixdown';
import {
  assetIds,
  initialDoc,
  MAX_SECONDS,
  normalize,
  PARTS,
  rangeOf,
} from '@/tools/vocal-harmony/model';
import { trackPitch } from '@/tools/vocal-harmony/pitch';
import { SAMPLE_NOTES, sampleVoice } from '@/tools/vocal-harmony/sample';
import { loudness, makeScene, noteIndex, openness, spotsAt } from '@/tools/vocal-harmony/scene';
import { HOP_SECONDS, RATE } from '@/tools/vocal-harmony/signal';
import { db, hzToMidi, inScale, midiToHz, pc, scaleStep } from '@/tools/vocal-harmony/theory';
import { intervalOf, pitchMarks, sing } from '@/tools/vocal-harmony/voice';

const x = sampleVoice();
const engine = createEngine();
const facts = engine.load({ mono: x, lead: [x], inst: null });
const plan = engine.plan({ key: null, endOnTonic: true, instDelay: 0 });
const score: Score = { notes: plan.notes, up: plan.up, lo: plan.lo };
const whole = (layer: Section['layer']): Section[] => [{ start: 0, end: x.length / RATE, layer }];
const settings = (more: Partial<MixSettings> = {}): MixSettings => ({
  sections: plan.sections,
  use: { up: true, lo: true },
  mellow: 1,
  width: 0.5,
  leadGain: 1,
  harmonyGain: 1,
  instGain: 0.7,
  room: 0,
  instDelay: 0,
  fx: plainFx(),
  ...more,
});
const power = (c: Float32Array, from = 0, to = c.length) => {
  let s = 0;
  for (let i = from; i < to; i++) s += c[i]! ** 2;
  return s / (to - from);
};
/** 和自己晚 lag 個取樣的樣子有多像（1＝一樣） */
const repeat = (y: Float32Array, from: number, lag: number) => {
  let [ab, aa, bb] = [0, 0, 0];
  for (let k = from; k < from + 4800; k++) {
    ab += y[k]! * y[k + lag]!;
    aa += y[k]! ** 2;
    bb += y[k + lag]! ** 2;
  }
  return ab / Math.sqrt(aa * bb);
};
const median = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1] ?? Number.NaN;

describe('找旋律', () => {
  it('示範的歌：每個音、調都對，音符不重疊', () => {
    expect(plan.notes.map((n) => n.midi)).toEqual(SAMPLE_NOTES);
    expect(plan.key).toBe(7);
    plan.notes.forEach((n, i) => {
      expect(n.end).toBeGreaterThan(n.start);
      if (i) expect(n.start).toBeGreaterThanOrEqual(plan.notes[i - 1]!.end);
    });
  });
  it('單音的頻率差不到 5 音分；安靜的地方沒有音高', () => {
    for (const midi of [45, 57, 69, 79]) {
      const hz = midiToHz(midi);
      const tone = Float32Array.from({ length: RATE }, (_, i) => {
        const p = (2 * Math.PI * hz * i) / RATE;
        return i < RATE / 2 ? 0.3 * Math.sin(p) + 0.15 * Math.sin(2 * p) : 0;
      });
      const { f0 } = trackPitch(tone);
      const sung = [...f0.slice(10, 40)].filter((v) => v > 0);
      expect(sung.length).toBeGreaterThan(25);
      expect(Math.abs(hzToMidi(median(sung)) - midi)).toBeLessThan(0.05);
      expect([...f0.slice(60, 95)].every((v) => v === 0)).toBe(true);
    }
  });
  it('指定別的調就照那個調', () => {
    expect(engine.plan({ key: 2, endOnTonic: true, instDelay: 0 }).key).toBe(2);
  });
});

describe('配和聲', () => {
  it('上面的比主唱高、下面的比主唱低，都在調裡，最後停在主和弦', () => {
    plan.notes.forEach((n, i) => {
      expect(plan.up[i]!).toBeGreaterThan(n.midi);
      expect(plan.lo[i]!).toBeLessThan(n.midi);
      expect(inScale(plan.up[i]!, 7)).toBe(true);
      expect(inScale(plan.lo[i]!, 7)).toBe(true);
      /* 和聲之間不會只差半音 */
      expect([1, 11]).not.toContain(pc(plan.up[i]! - plan.lo[i]!));
    });
    expect(plan.chords.at(-1)).toBe('G');
  });
  it('照音階走一階；音階外的音也走得動', () => {
    expect(scaleStep(60, 0, 1)).toBe(62);
    expect(scaleStep(64, 0, 1)).toBe(65);
    expect(scaleStep(60, 0, -1)).toBe(59);
    expect(scaleStep(61, 0, 1)).toBeGreaterThan(61);
    expect(scaleStep(61, 0, -1)).toBeLessThan(61);
  });
});

describe('唱出來', () => {
  const marks = pitchMarks(x, facts.f0 as Float32Array<ArrayBuffer>);
  for (const part of PARTS)
    it(`${part === 'up' ? '上' : '下'}和聲的音準（差不到 0.3 個半音）`, () => {
      const y = sing(x, facts.f0, marks, plan.notes, plan[part], {
        mellow: 1,
        take: 1,
        seed: 1,
        formant: 0,
        delayMs: 0,
      });
      const { f0 } = trackPitch(y);
      plan.notes.forEach((n, i) => {
        const cut = Math.round((n.end - n.start) * 0.2);
        const got = [...f0.slice(n.start + cut, n.end - cut)].filter((v) => v > 0).map(hzToMidi);
        const want = n.midi + intervalOf(n.midi, plan[part][i]!);
        const off = Math.abs(median(got) - want);
        /* 基音很弱時找音高的那一邊會看錯八度：改看波形是不是每隔一個週期就重複、半個週期不重複 */
        if (Math.abs(off - 12) < 0.3) {
          const from = Math.round((n.start + (n.end - n.start) * 0.3) * HOP_SECONDS * RATE);
          const lag = RATE / midiToHz(want);
          const same = repeat(y, from, Math.round(lag));
          expect(same, `第 ${i + 1} 個音`).toBeGreaterThan(0.9);
          expect(repeat(y, from, Math.round(lag / 2))).toBeLessThan(same - 0.05);
        } else expect(off, `第 ${i + 1} 個音`).toBeLessThan(0.3);
      });
    });
  it('設成不唱的音沒有聲音', () => {
    const up = plan.up.map((v, i) => (i === 5 ? null : v));
    const y = sing(x, facts.f0, marks, plan.notes, up, {
      mellow: 0.5,
      take: 1,
      seed: 1,
      formant: 0,
      delayMs: 0,
    });
    const n = plan.notes[5]!;
    const at = (t: number) => Math.round(t * HOP_SECONDS * RATE);
    const quiet = power(y, at(n.start + 15), at(n.end - 15));
    expect(quiet).toBeLessThan(power(x, at(n.start + 15), at(n.end - 15)) * 1e-4);
  });
});

describe('混音', () => {
  it('和聲比主唱小的量跟設定的差不到 2.5 dB', () => {
    for (const layer of ['both', 'full'] as const)
      for (const part of PARTS) {
        const s = settings({
          sections: whole(layer),
          width: 0,
          use: { up: part === 'up', lo: part === 'lo' },
        });
        const one = engine.render({ kind: part, score, settings: s }).channels[0]!;
        const lead = engine.render({ kind: 'lead', score, settings: s }).channels[0]!;
        const gap = 10 * Math.log10(power(one) / power(lead));
        expect(Math.abs(gap - LAYER_MIX[layer][part]!), `${layer} ${part}`).toBeLessThan(2.5);
      }
  });
  it('主唱、上、下分開存，疊回去等於整首', () => {
    const s = settings({ room: 1 });
    const get = (kind: 'mix' | 'lead' | 'up' | 'lo' | 'harmony') =>
      engine.render({ kind, score, settings: s }).channels[0]!;
    const [mix, lead, up, lo, both] = [
      get('mix'),
      get('lead'),
      get('up'),
      get('lo'),
      get('harmony'),
    ];
    let [a, b] = [0, 0];
    for (let i = 0; i < mix.length; i += 7) {
      a = Math.max(a, Math.abs(mix[i]! - lead[i]! - both[i]!));
      b = Math.max(b, Math.abs(both[i]! - up[i]! - lo[i]!));
    }
    expect(a).toBeLessThan(1e-4);
    expect(b).toBeLessThan(1e-3);
  });
  it('只有主唱的段落沒有和聲；左右對調', () => {
    const half = x.length / RATE / 2;
    const s = settings({
      sections: [
        { start: 0, end: half, layer: 'lead' },
        { start: half, end: half * 2, layer: 'both' },
      ],
    });
    const [l, r] = engine.render({ kind: 'up', score, settings: s }).channels;
    const cut = Math.round((half - 0.3) * RATE);
    expect(power(l!, 0, cut)).toBeLessThan(power(l!, cut) * 1e-4);
    expect(power(l!)).toBeGreaterThan(power(r!) * 1.5);
  });
  it('每一組效果都不爆音、沒有壞掉的數字，長度多兩秒', () => {
    for (const id of Object.keys(FX_PRESETS)) {
      const out = engine.render({ kind: 'mix', score, settings: settings({ fx: fxPreset(id) }) });
      expect(out.channels[0]!.length).toBe(x.length + 2 * RATE);
      for (const c of out.channels) expect(c.every((v) => Math.abs(v) <= 1)).toBe(true);
    }
  });
  it('伴奏照晚幾秒放進去；沒有伴奏的輸出不含它', () => {
    const own = createEngine();
    const click = new Float32Array(RATE * 3);
    click[RATE] = 1;
    own.load({ mono: x, lead: [x], inst: [click] });
    const at = (instDelay: number, instGain: number) => {
      const s = settings({ instDelay, instGain, leadGain: 0, harmonyGain: 0 });
      const c = own.render({ kind: 'mix', score, settings: s }).channels[0]!;
      return c.findIndex((v) => Math.abs(v) > 0.5);
    };
    expect(at(0, 1)).toBe(RATE);
    expect(at(0.5, 1)).toBe(RATE * 1.5);
    expect(at(-0.5, 1)).toBe(RATE * 0.5);
    expect(at(0, 0)).toBe(-1);
  });
});

describe('效果', () => {
  const sine = (hz: number, amp: number) =>
    Float32Array.from({ length: RATE }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / RATE));
  const change = (hz: number, amp: number, fx: Partial<Fx>) =>
    10 *
    Math.log10(
      power(treatVoice(sine(hz, amp), { ...plainFx(), ...fx }), RATE / 2) /
        power(sine(hz, amp), RATE / 2),
    );
  it('什麼都不加就原封不動', () => {
    expect(treatVoice(sine(440, 0.5), plainFx())).toEqual(sine(440, 0.5));
  });
  it('每一項都作用在該作用的地方', () => {
    expect(change(40, 0.5, { lowCut: 100 })).toBeLessThan(-12);
    expect(change(12000, 0.2, { air: 6 })).toBeGreaterThan(4);
    expect(change(9000, 0.3, { deess: 100 })).toBeLessThan(-6);
    expect(Math.abs(change(300, 0.3, { deess: 100 }))).toBeLessThan(1);
    expect(change(440, 0.002, { gate: 100 })).toBeLessThan(-20);
    expect(change(440, 0.8, { comp: 100 })).toBeLessThan(change(440, 0.05, { comp: 100 }) - 3);
  });
  it('殘響：聲音停了還有尾巴，慢慢變小', () => {
    const hit = new Float32Array(RATE * 2);
    hit[100] = 1;
    const [l, r] = reverb(hit, hit, 1.3, RATE * 2);
    expect(power(l!, 0, 1000)).toBeLessThan(1e-9);
    const early = power(l!, 2000, 12000);
    expect(early).toBeGreaterThan(0);
    expect(power(l!, 50000, 60000)).toBeLessThan(early * 0.05);
    expect(l).not.toEqual(r);
  });
  it('整組的設定認得出來', () => {
    for (const id of Object.keys(FX_PRESETS)) expect(matchFx(fxPreset(id))).toBe(id);
    expect(matchFx({ ...plainFx(), comp: 99 })).toBeNull();
  });
});

describe('段落', () => {
  const list: Section[] = [
    { start: 0, end: 4, layer: 'lead' },
    { start: 4, end: 10, layer: 'full' },
  ];
  const joined = (l: readonly Section[], end: number) => {
    expect(l[0]!.start).toBe(0);
    expect(l.at(-1)!.end).toBe(end);
    l.forEach((s, i) => {
      expect(s.end).toBeGreaterThan(s.start);
      if (i) expect(s.start).toBe(l[i - 1]!.end);
    });
  };
  it('自動分段：接起來、補滿，最後是結尾', () => {
    joined(plan.sections, x.length / RATE);
    expect(plan.sections[0]!.layer).toBe('lead');
    expect(plan.sections.at(-1)!.layer).toBe('last');
    expect(plan.sections.some((s) => s.layer === 'full')).toBe(true);
    const none = { f0: new Float32Array(100), rms: new Float32Array(100) };
    joined(autoSections([], none, 1), 1);
  });
  it('切開、併回來、拖交界', () => {
    const cut = splitSection(list, 6, 1)!;
    expect(cut.index).toBe(2);
    joined(cut.list, 10);
    expect(mergeSection(cut.list, 2)!.list).toEqual(list);
    expect(mergeSection(list, 0)!.list).toEqual([{ start: 0, end: 10, layer: 'lead' }]);
    expect(mergeSection([list[0]!], 0)).toBeNull();
    joined(moveEdge(list, 0, 7), 10);
    expect(moveEdge(list, 0, 99)[0]!.end).toBeCloseTo(9.7);
    /* 太靠近邊界：切正中間 */
    expect(splitSection(list, 4.01, 1)!.list[1]!.end).toBe(7);
    expect(splitSection([{ start: 0, end: 0.4, layer: 'lead' }], 0.2, 0)).toBeNull();
  });
  it('長度變了照樣接得起來', () => {
    joined(fitSections(list, 20), 20);
    joined(fitSections(list, 3), 3);
    joined(fitSections([], 5), 5);
  });
});

describe('畫面的資料', () => {
  const scene = makeScene({
    wave: x,
    f0: facts.f0,
    seconds: x.length / RATE,
    sections: [
      { start: 0, end: 4, layer: 'lead' },
      { start: 4, end: 30, layer: 'both' },
    ],
    notes: plan.notes.map((n, i) => ({
      from: n.start * HOP_SECONDS,
      to: n.end * HOP_SECONDS,
      lead: n.midi,
      up: plan.up[i]!,
      lo: plan.lo[i]!,
      chord: plan.chords[i]!,
    })),
  });
  it('只有主唱的段落不畫和聲', () => {
    expect(scene.notes[0]!.up).toBeNull();
    expect(scene.notes.at(-1)!.up).not.toBeNull();
    expect(openness(scene, 'up', 1)).toBe(0);
    expect(openness(scene, 'up', 12)).toBe(1);
    expect(spotsAt(scene, 2, 1920, 1080).every((s) => s.voice === 'lead')).toBe(true);
  });
  it('音量與位置都在範圍裡，同樣的時間一樣', () => {
    expect(noteIndex(scene, 0)).toBe(-1);
    for (let t = 0; t < 18; t += 0.31) {
      expect(loudness(scene, t)).toBeGreaterThanOrEqual(0);
      expect(loudness(scene, t)).toBeLessThanOrEqual(1);
      const spots = spotsAt(scene, t, 1080, 1920);
      for (const s of spots) {
        expect(s.x).toBeGreaterThan(0.08);
        expect(s.x).toBeLessThan(0.92);
        expect(s.y).toBeGreaterThan(0.2);
        expect(s.y).toBeLessThan(0.8);
      }
      expect(spotsAt(scene, t, 1080, 1920)).toEqual(spots);
    }
  });
});

describe('文件', () => {
  it('讀回一樣；壞資料夾回範圍裡', () => {
    const d = initialDoc();
    expect(normalize(d)).toEqual(d);
    const full = {
      ...d,
      voice: { id: 'a', name: '歌', seconds: 12, video: { width: 640, height: 360 } },
      inst: { id: 'b', name: '伴奏', seconds: 12 },
      key: 3,
      edits: [
        { part: 'up' as const, at: 40, midi: 70 },
        { part: 'lo' as const, at: 40, midi: null },
      ],
      sections: [{ start: 0, end: 12, layer: 'full' as const }],
      fx: fxPreset('rock'),
    };
    expect(normalize(JSON.parse(JSON.stringify(full)))).toEqual(full);
    expect(assetIds(full)).toEqual(['a', 'b']);
    const bad = normalize({
      key: 99,
      mellow: 'x',
      width: 900,
      to: 3,
      from: 8,
      style: '?',
      fx: { boost: 99, deessHz: 1 },
      sections: [{ start: 5, end: 2 }, null],
      edits: 'no',
      voice: { id: 5 },
    });
    expect(bad).toMatchObject({ key: 11, mellow: 100, width: 100, to: 0, style: 'film' });
    expect(bad).toMatchObject({ sections: null, edits: [], voice: null });
    expect(bad.fx).toMatchObject({ boost: 9, deessHz: '6500' });
    expect(normalize(null)).toEqual(d);
  });
  it('範圍：0 是到最後、最多六分鐘、不會超過歌', () => {
    expect(rangeOf({ from: 0, to: 0 }, 30)).toEqual([0, 30]);
    expect(rangeOf({ from: 10, to: 20 }, 15)).toEqual([10, 15]);
    expect(rangeOf({ from: 5, to: 0 }, 4000)).toEqual([5, 5 + MAX_SECONDS]);
    const [a, b] = rangeOf({ from: 99, to: 0 }, 10);
    expect(b - a).toBeGreaterThan(0.4);
  });
  it('分貝', () => expect(db(-6)).toBeCloseTo(0.501, 2));
});
