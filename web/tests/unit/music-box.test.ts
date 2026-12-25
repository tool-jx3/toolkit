/** 音樂盒：音、曲子、作曲、時間表、MIDI、資料整理、紙帶、分享連結 */
import { describe, expect, it } from 'vitest';
import { compose, MOOD_IDS } from '@/tools/music-box/compose';
import { readMidi, writeMidi } from '@/tools/music-box/midi';
import { initialDoc, type MusicBoxDoc, normalize, planSet } from '@/tools/music-box/model';
import {
  COMB_IDS,
  COMBS,
  chordOf,
  fitComb,
  HIGH,
  harmonize,
  LOW,
  MAX_BEATS,
  MAX_NOTES,
  missing,
  noteName,
  readScore,
  TICKS,
  tidy,
} from '@/tools/music-box/music';
import { planKit } from '@/tools/music-box/plan';
import { SAMPLES, sampleDoc } from '@/tools/music-box/samples';
import { SONGS, songTune } from '@/tools/music-box/songs';
import { printPages, printPlan, stripPicture } from '@/tools/music-box/strip';

const doc = (over: Partial<MusicBoxDoc> = {}): MusicBoxDoc => ({ ...initialDoc(), ...over });
const plan = (over: Partial<MusicBoxDoc> = {}) => planKit().make(planSet(doc(over)));
const FOUR = [60, 64, 67, 72].map((p, i) => ({ t: i * TICKS, p }));

describe('音與音梳', () => {
  it('三種音梳：48 音是整排半音，30 音與 15 音都在裡面', () => {
    expect(COMBS.full).toHaveLength(HIGH - LOW + 1);
    expect(COMBS.n30).toHaveLength(30);
    expect(COMBS.n15).toHaveLength(15);
    for (const id of COMB_IDS) for (const p of COMBS[id]) expect(COMBS.full).toContain(p);
    expect([noteName(60), noteName(69), noteName(100)]).toEqual(['C4', 'A4', 'E7']);
  });
  it('整理：排好、同一格同一個音只留一個、超出長度的拿掉', () => {
    const out = tidy(
      [
        { t: 24, p: 60 },
        { t: 0, p: 64 },
        { t: 24, p: 60 },
        { t: 400, p: 60 },
      ],
      4,
    );
    expect(out).toEqual([
      { t: 0, p: 64 },
      { t: 24, p: 60 },
    ]);
  });
  it('搬到音梳有的音：搬完一個都不缺，時間不變', () => {
    for (const s of SONGS)
      for (const id of COMB_IDS) {
        const { notes } = songTune(s);
        const out = fitComb(notes, id).notes;
        expect(missing(out, id), `${s.name} ${id}`).toEqual([]);
        const times = new Set(notes.map((n) => n.t));
        for (const n of out) expect(times.has(n.t)).toBe(true);
      }
  });
  it('和弦名稱與猜和弦', () => {
    expect(chordOf('C').tones.map((x) => x % 12)).toEqual([0, 4, 7]);
    expect(chordOf('Am').root % 12).toBe(9);
    expect(chordOf('Am').tones).toEqual([0, 3, 7]);
    expect(harmonize(FOUR, 4, 4, 60, false)).toHaveLength(1);
    expect(readScore('C4 D4').notes.map((n) => n.p)).toEqual([60, 62]);
  });
});

describe('曲子與作曲', () => {
  it('15 首都在 48 音的範圍裡，長度剛好是整數小節', () => {
    expect(SONGS).toHaveLength(15);
    for (const s of SONGS) {
      const t = songTune(s);
      expect(missing(t.notes, 'full'), s.name).toEqual([]);
      expect(t.beats % t.bar, s.name).toBe(0);
      expect(t.beats).toBeLessThanOrEqual(MAX_BEATS);
      expect(t.notes.length).toBeGreaterThan(20);
      expect(Math.max(...t.notes.map((n) => n.t))).toBeLessThan(t.beats * TICKS);
    }
  });
  it('隨機作曲：同一個號碼一樣，不同號碼不一樣，都彈得出來', () => {
    for (const m of MOOD_IDS) {
      expect(compose(m, 7)).toEqual(compose(m, 7));
      expect(compose(m, 7).notes).not.toEqual(compose(m, 8).notes);
      for (let seed = 1; seed < 30; seed++) {
        const t = compose(m, seed);
        expect(missing(t.notes, 'full')).toEqual([]);
        expect(t.notes.length).toBeGreaterThan(20);
        expect(t.notes.length).toBeLessThanOrEqual(MAX_NOTES);
      }
    }
  });
});

describe('時間表', () => {
  it('播完停：每個音照速度排，前面留上發條的時間', () => {
    const p = plan({ notes: FOUR, beats: 4, bpm: 120, end: 'stop', laps: 2, wind: true });
    expect(p.hits).toHaveLength(8);
    expect(p.hits[1]!.at - p.hits[0]!.at).toBeCloseTo(0.5);
    expect(p.hits[4]!.at - p.hits[0]!.at).toBeCloseTo(2);
    expect(p.hits[0]!.at).toBe(p.lead);
    expect(p.lead).toBeGreaterThan(1);
  });
  it('發條轉完：越來越慢；時間與拍子換算得回來', () => {
    const p = plan({ notes: FOUR, beats: 4, bpm: 120, end: 'slow', laps: 4, stopAt: 100 });
    const gaps = p.hits.slice(1).map((h, i) => h.at - p.hits[i]!.at);
    expect(gaps.at(-1)!).toBeGreaterThan(gaps[0]! * 2);
    for (let i = 8; i < gaps.length; i++) expect(gaps[i]!).toBeGreaterThanOrEqual(gaps[i - 1]!);
    for (const b of [0, 1.5, 7, 12.25, 15.9]) expect(p.beatAt(p.secAt(b))).toBeCloseTo(b, 2);
    expect(p.speedAt(p.lead + 0.1)).toBe(1);
    expect(p.speedAt(p.total)).toBe(0);
    /* 停在一半：後面的音不彈 */
    const half = plan({ notes: FOUR, beats: 4, end: 'slow', laps: 1, stopAt: 50 });
    expect(half.hits.map((h) => h.p)).toEqual([60, 64]);
  });
  it('一直重複：剛好一輪', () => {
    const p = plan({ notes: FOUR, beats: 4, bpm: 120, end: 'loop', laps: 5 });
    expect(p.total).toBeCloseTo(2);
    expect(p.lead).toBe(0);
    expect(p.hits).toHaveLength(4);
  });
});

describe('MIDI', () => {
  it('寫出去讀回來一樣', () => {
    for (const s of SONGS) {
      const t = songTune(s);
      const back = readMidi(writeMidi({ ...t }), MAX_BEATS, MAX_NOTES);
      expect(back.notes, s.name).toEqual(t.notes);
      expect(back.bpm).toBe(t.bpm);
    }
  });
  it('不是 MIDI 的檔案會說不是', () => {
    expect(() => readMidi(new Uint8Array([1, 2, 3, 4]), MAX_BEATS, MAX_NOTES)).toThrow();
    const bytes = writeMidi({ ...songTune(SONGS[0]!) });
    /* 斷掉的檔案不可以卡住 */
    for (let n = 15; n < bytes.length; n += 97)
      try {
        readMidi(bytes.slice(0, n), MAX_BEATS, MAX_NOTES);
      } catch (e) {
        expect(e).toBeInstanceOf(Error);
      }
  });
});

describe('資料', () => {
  it('範本存了讀回來一模一樣，音梳上都有那些音', () => {
    expect(SAMPLES).toHaveLength(8);
    for (const s of SAMPLES) {
      const d = sampleDoc(s);
      expect(normalize(JSON.parse(JSON.stringify(d))), s.name).toEqual(d);
      expect(missing(d.notes, d.comb), s.name).toEqual([]);
    }
  });
  it('壞資料整理成可以用的', () => {
    for (const bad of [null, 3, 'x', []]) expect(normalize(bad)).toEqual(initialDoc());
    const d = normalize({
      beats: 9999,
      bpm: -3,
      notes: [{ t: 0, p: 60 }, { t: 'x' }, null, { t: 1.5, p: 60 }],
      wood: 'gold bar',
      sound: { volume: 900, broken: [60, 60, 'a'] },
    });
    expect(d.beats).toBe(MAX_BEATS);
    expect(d.notes).toEqual([{ t: 0, p: 60 }]);
    expect(d.wood).toBe(initialDoc().wood);
    expect([d.sound.volume, d.sound.broken]).toEqual([100, [60]]);
    /* 連結裡的寫法 */
    expect(normalize({ beats: 4, notes: [0, 60, 12, 64] }).notes).toEqual([
      { t: 0, p: 60 },
      { t: 12, p: 64 },
    ]);
  });
});

describe('紙帶', () => {
  const d = () => {
    const t = songTune(SONGS[0]!);
    return doc({ ...t, comb: 'n30', notes: fitComb(t.notes, 'n30').notes });
  };
  it('印出來的尺寸：30 音是 70 公釐寬；洞的數目不多不少', () => {
    const p = printPlan(d());
    expect(p.wide).toBe(70);
    expect(p.missing).toBe(0);
    expect(p.pages).toBe(printPages(d()).length);
    expect(p.long).toBeGreaterThan(d().beats * 8);
    const wider = d();
    wider.print = { ...wider.print, beat: 16 };
    expect(printPlan(wider).pages).toBeGreaterThan(p.pages);
  });
  it('同一個音連太近會提醒', () => {
    const close = doc({
      comb: 'n30',
      beats: 4,
      notes: [
        { t: 0, p: 72 },
        { t: 6, p: 72 },
      ],
    });
    expect(printPlan(close).tight).toBe(1);
  });
  it('道具紙帶：幾小節換一條；不寫曲名就沒有曲名', () => {
    const a = d();
    const b = { ...a, strip: { ...a.strip, bars: a.strip.bars * 2 } };
    expect(stripPicture(a).height).toBeGreaterThan(stripPicture(b).height);
    expect(JSON.stringify(stripPicture(a))).toContain(a.title);
    const c = { ...a, strip: { ...a.strip, heading: false } };
    expect(JSON.stringify(stripPicture(c))).not.toContain(a.title);
  });
});
