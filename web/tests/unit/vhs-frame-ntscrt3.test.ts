/**
 * 錄影帶畫面產生器 2026-12-01：照 NTSCRT `d90284c`（MIT）的新預設集加的三組樣子（規格 1.22、3.21，F112～F113；D49～D53）。
 * 期望值由 NTSCRT 的 presets/*.json 的原值照規格的換算推出來，寫在各測試裡。
 * 「既有的十二組樣子不變」由 vhs-frame-golden.test.ts 的 `vhs-frame-golden-2612.json`（加之前的程式產生的）守住。
 */
import { describe, expect, it } from 'vitest';
import { DIGITAL_PRESETS } from '@/tools/vhs-frame/look';
import { initialState, normalizeState } from '@/tools/vhs-frame/model';
import {
  applyLookPreset,
  LOOK_PRESET_IDS,
  LOOK_PRESETS,
  matchingPreset,
} from '@/tools/vhs-frame/presets';
import { DATA_VERSION } from '@/tools/vhs-frame/store';
import { S } from '@/tools/vhs-frame/strings';

/** NTSCRT 的畫質（look 第 2 版以後：(5 ＋ (√0.1 − 5)u)² 倍的量化表）→ 本站的 JPEG 畫質（IJG 的換算，規格 D44 (6)） */
const qualityV2 = (u: number) => {
  const s = (5 + (Math.sqrt(0.1) - 5) * u) ** 2;
  return Math.round(s >= 1 ? 50 / s : (200 - 100 * s) / 2);
};
const pct = (v: number) => Math.round(v * 100);

describe('2026-12-01 的三組樣子', () => {
  it('共 15 組；新的三組接在最後，前十二組的順序不變', () => {
    expect(LOOK_PRESET_IDS).toEqual([
      'plain',
      'clean',
      'webcam',
      'ntsc',
      'minidv',
      'loop',
      'chunky',
      'cdrom',
      'camcorder',
      'mild',
      'static',
      'corner',
      'aperture',
      'dvtape',
      'dataloss',
    ]);
    for (const id of ['aperture', 'dvtape', 'dataloss'] as const) {
      expect(S.lookNames[id]).toBeTruthy();
      expect(S.lookDesc[id]).toBeTruthy();
    }
  });

  it('Webcam Glitchy Dataloss：只用到本站已有的設定（換算照規格 3.21）', () => {
    /* presets/Webcam Glitchy Dataloss.json（look 第 3 版）的 digital.values 與 downscale.width */
    const up = {
      width: 320,
      frame_rate: 8,
      fields: 1,
      sensor_noise: 0.44258516328828829,
      low_light_noise: 0.053703385354380948,
      noise_reduction: 0.63481841216216217,
      ccd_response: 0.32832647892825256,
      saturation: 1.3027167792792793,
      sharpening: 1,
      sharpening_width: 1,
      chroma: 2,
      quality: 0.67651369169000075,
      keyframe_interval: 0.94548845720720742,
      data_loss: 0.38575197202300171,
    };
    expect(qualityV2(up.quality)).toBe(15);
    /* 關鍵影格：NTSCRT 每 round(0.945 × 8)＝8 格一個；本站 round(間隔 ÷ 10 × 8)＝8 → 1.0 秒（0.9 秒會是 7 格） */
    expect(Math.round(up.keyframe_interval * up.frame_rate)).toBe(8);
    expect(Math.round((10 / 10) * 8)).toBe(8);
    expect(LOOK_PRESETS.dataloss).toMatchObject({ wear: 0 });
    expect(LOOK_PRESETS.dataloss.digital).toEqual({
      on: true,
      format: 'webcam',
      codec: 'dct',
      width: up.width,
      fps: up.frame_rate,
      interlace: up.fields === 1,
      fieldScan: false,
      lens: 0,
      alias: 0,
      rainbow: 0,
      noise: pct(up.sensor_noise),
      lowLight: pct(up.low_light_noise),
      denoise: pct(up.noise_reduction),
      exposure: 0,
      warmth: 0,
      tint: 0,
      ccd: pct(up.ccd_response),
      saturation: pct(up.saturation),
      black: 0,
      sharpen: pct(up.sharpening),
      halo: up.sharpening_width,
      chroma: up.chroma,
      quality: qualityV2(up.quality),
      keyframe: 10,
      blockSmooth: 0,
      loss: pct(up.data_loss),
      mosh: 0,
    });
  });

  it('MiniDV tape：單片感測器以外照換算（4:1:1、每秒 24 格、彩虹鋸齒 82、銳利化的寬度 1.27 → 1）', () => {
    const up = {
      width: 480,
      frame_rate: 24,
      aliasing: 0.82097761824324333,
      sensor_noise: 0.37214335851899205,
      low_light_noise: 0.135962134009009,
      ccd_response: 0.16154631193693694,
      sharpening: 0.25078594219219219,
      sharpening_width: 1.2710830023435595,
      chroma: 3,
      quality: 0.749,
    };
    expect(LOOK_PRESETS.dvtape.digital).toEqual({
      on: true,
      format: 'minidv',
      codec: 'dct',
      width: up.width,
      fps: up.frame_rate,
      interlace: true,
      fieldScan: false,
      lens: 0,
      alias: 0,
      rainbow: pct(up.aliasing),
      noise: pct(up.sensor_noise),
      lowLight: pct(up.low_light_noise),
      denoise: 0,
      exposure: 0,
      warmth: 0,
      tint: 0,
      ccd: pct(up.ccd_response),
      saturation: 100,
      black: 0,
      sharpen: pct(up.sharpening),
      halo: Math.round(up.sharpening_width),
      chroma: up.chroma,
      quality: qualityV2(up.quality),
      keyframe: 0,
      blockSmooth: 0,
      loss: 0,
      mosh: 0,
    });
    expect(qualityV2(up.quality)).toBe(22);
  });

  it('CRT aperture mask：NTSC（EP、拖影 67、錯位 2、雜訊 100）＋光柵 35%、3 px、補償、光暈 16%；錄放影機以磨損度與掉訊代替', () => {
    const up = {
      luma_smear: 0.6692,
      chroma_delay_horizontal: 1.7279639582876793,
      composite_noise_intensity: 0.23016282458537507,
      MASK_STRENGTH: 0.35,
      GLOW_HALATION: 0.14,
    };
    const p = LOOK_PRESETS.aperture;
    expect(p.wear).toBe(30);
    expect(p.effects).toEqual({ chroma: false, tear: false, tracking: false });
    expect(p.digital).toBeUndefined();
    expect(p.loop).toBeUndefined();
    expect(p.ntsc).toEqual({
      on: true,
      tape: 'ep',
      smear: pct(up.luma_smear),
      bleed: Math.round(up.chroma_delay_horizontal),
      noise: Math.min(100, Math.round(up.composite_noise_intensity * 500)),
      snow: 0,
      wave: 0,
      loss: 0,
      headSwitch: true,
      tracking: false,
      ringing: true,
    });
    expect(p.crt).toEqual({
      mask: 'aperture',
      maskStrength: pct(up.MASK_STRENGTH),
      maskSize: 3,
      maskBoost: true,
      glow: Math.round((up.GLOW_HALATION / 0.9) * 100),
    });
  });

  it('套用後認得出來、和別組不同；值都在範圍內（整理之後不變）；只有數位攝影的兩組把錄影帶的效果全關', () => {
    const seen = new Set<string>();
    for (const id of LOOK_PRESET_IDS) {
      const d = initialState();
      applyLookPreset(d, id);
      expect(matchingPreset(d)).toBe(id);
      const key = JSON.stringify([d.wear, d.effects, d.crt, d.digital, d.ntsc, d.loop]);
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      expect(normalizeState(JSON.parse(JSON.stringify(d)))).toEqual(d);
    }
    for (const id of ['dvtape', 'dataloss'] as const) {
      const d = initialState();
      applyLookPreset(d, id);
      expect(d.wear).toBe(0);
      expect(Object.values(d.effects).some(Boolean)).toBe(false);
      expect([d.ntsc.on, d.loop.on, d.crt.mask, d.crt.glow]).toEqual([false, false, 'none', 0]);
    }
  });

  it('既有的格式與資料版本不變（樣子只用既有的欄位）', () => {
    expect(DATA_VERSION).toBe(4);
    expect(DIGITAL_PRESETS.webcam).toMatchObject({ width: 320, fps: 15, quality: 35 });
    expect(DIGITAL_PRESETS.minidv).toMatchObject({ width: 720, fps: 30, quality: 90 });
  });

  it('樣子不改照片、文字、色調、畫面與動畫', () => {
    const d = { ...initialState(), caption: '字幕', osd: 'CAM 01' };
    d.picture = { ...d.picture, tone: 'night', curve: 0 };
    const before = structuredClone(d);
    for (const id of ['aperture', 'dvtape', 'dataloss'] as const) {
      applyLookPreset(d, id);
      expect([d.caption, d.osd, d.picture, d.anim, d.photo, d.view]).toEqual([
        before.caption,
        before.osd,
        before.picture,
        before.anim,
        before.photo,
        before.view,
      ]);
    }
  });
});
