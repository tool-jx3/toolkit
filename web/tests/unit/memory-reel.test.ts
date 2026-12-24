/** 走馬燈影片：時間表、彈幕不追撞、聲音的長短與音量、照片的顏色、讀檔 */
import { describe, expect, it } from 'vitest';
import { applyTone } from '@/tools/memory-reel/art';
import {
  initialDoc,
  LASTS,
  MAX_SLIDES,
  newSlide,
  normalize,
  TONES,
} from '@/tools/memory-reel/model';
import { commentsOf, FLY, LANES, planOf } from '@/tools/memory-reel/plan';
import { mixTrack } from '@/tools/memory-reel/sound';

describe('時間表', () => {
  it('照片一張接一張，前後重疊剛好是設定的秒數', () => {
    const d = initialDoc();
    const p = planOf(d);
    expect(p.leader).toBe(3);
    expect(p.opening).toEqual([3, 6.5]);
    p.shots.forEach((s, i) => {
      const next = p.shots[i + 1];
      if (next) expect(s.to - next.from).toBeCloseTo(p.fade);
    });
    expect(p.photos[1]).toBeCloseTo(p.shots.at(-1)!.to);
    expect(p.ending?.[1]).toBeCloseTo(p.duration, 1);
  });
  it('沒有開頭、結尾、倒數也可以；重疊不會比照片還長', () => {
    for (const last of LASTS) {
      const d = { ...initialDoc(), last, leader: false, opening: ' ', ending: '', fade: 4 };
      d.slides = [{ ...newSlide(), seconds: 1 }, newSlide()];
      const p = planOf(d);
      expect(p.shots[0]!.from).toBe(0);
      expect(p.fade).toBeLessThan(0.5);
      expect(p.close).toBeGreaterThanOrEqual(0);
      expect(p.close).toBeLessThan(p.duration);
    }
  });
  it('自動的鏡頭不會連續兩張一樣', () => {
    const p = planOf(initialDoc());
    p.shots.forEach((s, i) => {
      if (i) expect(s.move).not.toBe(p.shots[i - 1]!.move);
    });
  });
});
describe('彈幕', () => {
  it('寫了秒數的在那一秒出現；同一排不會追撞', () => {
    const d = initialDoc();
    d.chat = { ...d.chat, on: true, amount: 100, own: '12 哭了\n沒有寫時間的' };
    const p = planOf(d);
    const all = commentsOf(d, p);
    expect(all.find((c) => c.text === '哭了' && c.from === 12)).toBeDefined();
    expect(all.some((c) => c.text === '沒有寫時間的')).toBe(true);
    expect(commentsOf(d, p)).toEqual(all);
    for (const c of all) {
      expect(c.from).toBeLessThanOrEqual(p.duration);
      expect(c.lane).toBeLessThan(LANES);
    }
    expect(FLY).toBeGreaterThan(0);
    d.chat.onlyOwn = true;
    expect(commentsOf(d, p)).toHaveLength(2);
    d.chat.on = false;
    expect(commentsOf(d, p)).toEqual([]);
  });
});
describe('聲音', () => {
  const tone = {
    sampleRate: 8000,
    channels: [Float32Array.from({ length: 8000 }, (_, i) => Math.sin(i / 3))],
  };
  const loud = (a: Float32Array, from: number, to: number) =>
    a.slice(from, to).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const base = { seconds: 5, music: tone, loop: true, start: 0, volume: 1, projector: 0 };
  it('長度剛好、頭尾漸弱、不會爆音', () => {
    const t = mixTrack({ ...base, volume: 1.5 });
    const c = t.channels[0]!;
    expect(c).toHaveLength(40000);
    expect(t.channels).toHaveLength(2);
    expect(loud(c, 0, 20)).toBeLessThan(0.05);
    expect(loud(c, 39980, 40000)).toBeLessThan(0.05);
    expect(loud(c, 0, 40000)).toBeLessThanOrEqual(0.981);
    expect(loud(c, 20000, 24000)).toBeGreaterThan(0.8);
  });
  it('不循環的音檔放完就停；沒有音樂只剩放映機', () => {
    const c = mixTrack({ ...base, loop: false }).channels[0]!;
    expect(loud(c, 8100, 40000)).toBe(0);
    expect(loud(mixTrack({ ...base, music: null }).channels[0]!, 0, 40000)).toBe(0);
    const film = mixTrack({ ...base, music: null, projector: 1 }).channels[0]!;
    expect(loud(film, 0, film.length)).toBeGreaterThan(0.02);
  });
});
it('照片的顏色：黑白沒有色差、原本的不動', () => {
  for (const tone of TONES) {
    const px = new Uint8ClampedArray([200, 80, 40, 255]);
    applyTone(px, tone);
    expect(px[3]).toBe(255);
    if (tone === 'color') expect([...px]).toEqual([200, 80, 40, 255]);
    if (tone === 'mono')
      expect(Math.max(px[0]!, px[1]!, px[2]!) - Math.min(px[0]!, px[1]!, px[2]!)).toBeLessThan(3);
  }
});
it('讀壞掉的檔；自己存的讀回來一樣', () => {
  const d = normalize({ slides: Array.from({ length: 99 }, () => ({ seconds: 900 })), mode: 'x' });
  expect(d.slides).toHaveLength(MAX_SLIDES);
  expect(planOf(d).duration).toBeLessThan(5000);
  expect(new Set(d.slides.map((s) => s.id)).size).toBe(MAX_SLIDES);
  const own = initialDoc();
  expect(normalize(JSON.parse(JSON.stringify(own)))).toEqual(own);
});
