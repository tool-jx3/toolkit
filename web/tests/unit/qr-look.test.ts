/**
 * core/qr 的外觀（look.ts，2026-12-06 從 qr-maker 搬進來）：外觀預設和搬家前逐值相同（搬家前 `presets.ts` 的
 * `LOOK_PRESETS` 存成 JSON 的雜湊）、「標準」等於 qr-maker 的預設外觀、qr-maker 的名稱照舊指到同一份；
 * 換成 QrStyle 的結果和 qr-maker 的 toStyle 相同。
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { QR_LOOKS, qrLookForeground, qrLookPreset, qrLookStyle } from '@/core/qr';
import { foregroundPaints, initialDoc, toStyle } from '@/tools/qr-maker/model';
import { activeLook, LOOK_PRESETS, pickLook } from '@/tools/qr-maker/presets';

/** 搬家前（f267b07）的 `JSON.stringify(LOOK_PRESETS)` 的 SHA-256 */
const BEFORE_SHA256 = '8265c46e1422f966a220b4a46abb7e2659f702a91a607d563fa6598f44078e19';

describe('QR 的外觀預設', () => {
  it('和搬家前逐值相同；qr-maker 的 LOOK_PRESETS 是同一份', () => {
    const sha = createHash('sha256').update(JSON.stringify(QR_LOOKS)).digest('hex');
    expect(sha).toBe(BEFORE_SHA256);
    expect(LOOK_PRESETS).toBe(QR_LOOKS);
    expect(QR_LOOKS.map((p) => p.id)).toEqual([
      'plain',
      'parchment',
      'deep-sea',
      'blood',
      'neon',
      'sakura',
      'emblem',
      'forest',
    ]);
  });

  it('「標準」等於 qr-maker 的預設外觀；找不到的 id 是「標準」', () => {
    expect(QR_LOOKS[0].look).toEqual(pickLook(initialDoc()));
    expect(activeLook(initialDoc())).toBe('plain');
    expect(qrLookPreset('nope').id).toBe('plain');
    expect(qrLookPreset('blood').name).toBe('血書');
  });

  it('qrLookStyle、qrLookForeground 和 qr-maker 的 toStyle、foregroundPaints 相同', () => {
    for (const p of QR_LOOKS) {
      const d = { ...initialDoc(), ...structuredClone(p.look) };
      expect(qrLookStyle(d, { width: d.width, height: d.height, margin: d.margin }, null)).toEqual(
        toStyle(d, null),
      );
      expect(qrLookForeground(d)).toEqual(foregroundPaints(d));
    }
  });
});
