/**
 * core/qr 的造型 QR 碼（embed.ts，2026-12-06；handout-maker、lock-screen 用）：預設、整理、有沒有造型、外觀＋點的形狀、
 * 依像素大小產生場景（等級 Q／有圖示時 H、四周 2 格、太小與太長）、讀得出來的判斷。
 * 畫成點陣再讀回來的部分在 e2e（handout-maker、lock-screen 的匯出 PNG 用 checkQrPixels 讀）。
 */
import { describe, expect, it } from 'vitest';
import {
  buildQrEmbed,
  decodeQrMatrix,
  normalizeQrEmbed,
  QR_EMBED_LIMITS,
  QR_EMBED_QUIET,
  QR_LOOKS,
  type QrPixelCheck,
  qrEmbedDefaults,
  qrEmbedLook,
  qrEmbedStyled,
  qrEmbedVerdict,
} from '@/core/qr';

describe('QrEmbed 的資料', () => {
  it('預設：example.com、標準外觀、照外觀的點、沒有圖示、圖示 30%', () => {
    expect(qrEmbedDefaults()).toEqual({
      data: 'https://example.com/',
      look: 'plain',
      dots: 'look',
      icon: null,
      iconSize: 0.3,
    });
    expect(qrEmbedStyled(qrEmbedDefaults())).toBe(false);
    expect(qrEmbedStyled({ ...qrEmbedDefaults(), look: 'blood' })).toBe(true);
    expect(qrEmbedStyled({ ...qrEmbedDefaults(), dots: 'dots' })).toBe(true);
  });

  it('整理：看不懂的回到預設、範圍夾回、內容截到 1000 字', () => {
    expect(normalizeQrEmbed(null)).toEqual(qrEmbedDefaults());
    const n = normalizeQrEmbed({
      data: '字'.repeat(1200),
      look: 'nope',
      dots: 'star',
      icon: { id: 'a1', name: 'x.png', width: 0, height: 2e6 },
      iconSize: 9,
    });
    expect(Array.from(n.data)).toHaveLength(QR_EMBED_LIMITS.data);
    expect(n.look).toBe('plain');
    expect(n.dots).toBe('look');
    expect(n.icon).toEqual({ id: 'a1', name: 'x.png', width: 1, height: 100_000 });
    expect(n.iconSize).toBe(0.5);
    expect(normalizeQrEmbed({ look: 'forest', dots: 'classy', icon: { id: '' } })).toMatchObject({
      look: 'forest',
      dots: 'classy',
      icon: null,
    });
  });

  it('外觀＋點的形狀：照外觀時就是外觀預設；換了點時只換點', () => {
    const blood = QR_LOOKS.find((p) => p.id === 'blood')!.look;
    expect(qrEmbedLook({ ...qrEmbedDefaults(), look: 'blood' })).toEqual(blood);
    const l = qrEmbedLook({ ...qrEmbedDefaults(), look: 'blood', dots: 'dots' });
    expect(l.dots.type).toBe('dots');
    expect(l.dots.paint).toEqual(blood.dots.paint);
    expect(l.cornerSquare).toEqual(blood.cornerSquare);
  });
});

describe('buildQrEmbed', () => {
  it('沒有圖示：等級 Q、四周 2 格、點的大小取整數', () => {
    const r = buildQrEmbed(qrEmbedDefaults(), 224, null);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.code.ecl).toBe('Q');
    expect([r.scene.width, r.scene.height]).toEqual([224, 224]);
    const g = r.scene.grid;
    expect(Number.isInteger(g.cell)).toBe(true);
    /* 留白至少 2 格 */
    expect(g.x).toBeGreaterThanOrEqual(QR_EMBED_QUIET * g.cell - 1e-6);
    expect(r.scene.image).toBeNull();
  });

  it('有圖示：等級 H、中間空出圖示的位置（拿掉後面的點）', () => {
    const e = {
      ...qrEmbedDefaults(),
      icon: { id: 'i', name: 'i.png', width: 64, height: 64 },
      iconSize: 0.3,
    };
    const r = buildQrEmbed(e, 224, { width: 64, height: 64 });
    expect(r.ok && r.code.ecl).toBe('H');
    expect(r.ok && r.scene.image).not.toBeNull();
    expect(r.ok && r.scene.hidden).not.toBeNull();
    /* 圖示沒讀到（null）時當成沒有圖示 */
    const plain = buildQrEmbed(e, 224, null);
    expect(plain.ok && plain.code.ecl).toBe('Q');
  });

  it('空白、太長、太小', () => {
    expect(buildQrEmbed({ ...qrEmbedDefaults(), data: '' }, 224, null)).toEqual({
      ok: false,
      error: 'empty',
    });
    /* 3000 位元組：等級 Q 的第 40 版也放不下 */
    expect(buildQrEmbed({ ...qrEmbedDefaults(), data: '字'.repeat(1000) }, 4000, null)).toEqual({
      ok: false,
      error: 'too-long',
    });
    /* 300 字的第 14 版（73 格）放進 60 px：每格不到 1 px */
    const long = { ...qrEmbedDefaults(), data: 'a'.repeat(300) };
    expect(buildQrEmbed(long, 60, null)).toEqual({ ok: false, error: 'too-small' });
    expect(buildQrEmbed(long, 1000, null).ok).toBe(true);
  });

  it('場景的格子照矩陣讀回來是同一段內容', () => {
    const r = buildQrEmbed({ ...qrEmbedDefaults(), data: '線索：第二章' }, 300, null);
    if (!r.ok) throw new Error('build');
    const d = decodeQrMatrix(r.code.size, (row, col) => r.code.dark(row, col));
    expect(d.ok && d.text).toBe('線索：第二章');
  });
});

describe('qrEmbedVerdict', () => {
  const ok = {
    ok: true,
    text: 'abc',
    version: 2,
    ecl: 'Q',
    mask: 0,
    modes: [],
    corrected: 0,
    capacity: 0,
    worst: 0,
  };
  const check = (o: Partial<QrPixelCheck>): QrPixelCheck =>
    ({
      decoded: ok,
      invertedDecoded: null,
      wrong: 0,
      wrongSkipped: 0,
      finders: [true, true, true],
      ...o,
    }) as QrPixelCheck;

  it('讀得出來、內容不同、找不到角、讀不出來', () => {
    expect(qrEmbedVerdict(check({}), 2, 7, 'abc')).toMatchObject({ readable: true, reason: null });
    expect(qrEmbedVerdict(check({}), 2, 7, 'abd')).toMatchObject({
      readable: false,
      reason: 'mismatch',
    });
    expect(qrEmbedVerdict(check({ finders: [true, false, true] }), 2, 7, 'abc')).toMatchObject({
      readable: false,
      reason: 'finder',
    });
    expect(
      qrEmbedVerdict(check({ decoded: { ok: false, reason: 'format' } as never }), 2, 7, 'abc'),
    ).toMatchObject({ readable: false, reason: 'fail', corrected: 0 });
    expect(
      qrEmbedVerdict(check({ decoded: { ...ok, corrected: 3, worst: 0.6 } as never }), 2, 7, 'abc'),
    ).toMatchObject({ readable: true, corrected: 3, worst: 0.6, cell: 7, version: 2 });
  });
});
