// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { mountClueMap } from '@/tools/clue-map/engine';
import { contentFingerprint, playConfig } from '@/tools/clue-map/markup';
import { DEFAULT_PANO, looksPanoramic, normalizeState } from '@/tools/clue-map/model';
import { CELLAR, dirToPct, faceBox, facePoint } from '@/tools/clue-map/pano';
import { panoSampleState, sampleState } from '@/tools/clue-map/sample';
import { cleanShared, toShared } from '@/tools/clue-map/share';

describe('360 度場景', () => {
  it('方向換成圖上的位置：正前方在中央，右邊 90 度在 75%', () => {
    expect(dirToPct([0, 0, 1])).toEqual({ x: 50, y: 50 });
    expect(dirToPct([1, 0, 0]).x).toBeCloseTo(75);
    expect(dirToPct([-1, 0, 0]).x).toBeCloseTo(25);
    expect(dirToPct([0, 1, 0]).y).toBeCloseTo(0);
    /* 牆與牆的接縫是同一個點 */
    const a = facePoint('n', 1024, 100);
    const b = facePoint('e', 0, 100);
    for (let i = 0; i < 3; i++) expect(a[i]).toBeCloseTo(b[i] as number);
  });

  it('地下室的物件都落在圖裡，門在前方、書桌在背後', () => {
    for (const r of Object.values(CELLAR)) {
      const b = faceBox(r);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(100);
      expect(b.y + b.h).toBeLessThanOrEqual(100);
      expect(b.w).toBeGreaterThan(2);
    }
    const door = faceBox(CELLAR.door);
    expect(Math.abs(door.x + door.w / 2 - 50)).toBeLessThan(4);
  });

  it('設定：沒開就沒有這一項（舊資料不變），開了夾在範圍裡', () => {
    expect('pano' in normalizeState(sampleState())).toBe(false);
    expect(normalizeState({ pano: { yaw: 999, pitch: 'x', fov: 1 } }).pano).toEqual({
      yaw: 180,
      pitch: 0,
      fov: 50,
    });
    expect('pano' in playConfig(sampleState(), () => 'x')).toBe(false);
    expect(playConfig(panoSampleState(), () => 'x').pano).toEqual(DEFAULT_PANO);
  });

  it('分享連結帶著 360 度的設定；開頭的方向不影響進度的鍵', () => {
    const d = panoSampleState();
    expect(cleanShared(JSON.parse(JSON.stringify(toShared(d))))?.pano).toEqual(DEFAULT_PANO);
    expect('pano' in (cleanShared(toShared(sampleState())) ?? {})).toBe(false);
    const turned = { ...d, pano: { yaw: 90, pitch: 0, fov: 80 } };
    expect(contentFingerprint(turned)).toBe(contentFingerprint(d));
  });

  it('2:1 而且夠大才提醒可能是全景圖', () => {
    expect(looksPanoramic(4096, 2048)).toBe(true);
    expect(looksPanoramic(2000, 1000)).toBe(false);
    expect(looksPanoramic(1920, 1080)).toBe(false);
  });

  it('沒有 WebGL 時照平面圖玩', () => {
    const root = document.createElement('div');
    const h = mountClueMap(
      root,
      playConfig(panoSampleState(), () => 'data:,x'),
    );
    expect(root.querySelector('.cm-img')).not.toBeNull();
    expect(root.querySelector('[data-pano]')).toBeNull();
    expect(h.view()).toBeNull();
    (root.querySelector('[data-spot="hpdoor1"]') as HTMLElement).click();
    expect(h.found()).toEqual(['hpdoor1']);
    h.destroy();
  });
});
