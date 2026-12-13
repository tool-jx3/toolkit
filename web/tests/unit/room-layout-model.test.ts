/**
 * 房間版面設計：讀回的整理、主題與自動配色的對比、挖洞的範圍、原作作業檔的對應（規格 3.1、3.3、3.9、3.12）。
 */
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../../src/core/color';
import { alignedSpots, spreadSpots } from '../../src/tools/room-layout/arrange';
import {
  buildHarmonies,
  harmoniesFromPixels,
  MIN_CONTRAST,
  paletteContrasts,
  pickColors,
} from '../../src/tools/room-layout/autoPalette';
import { toOklch } from '../../src/tools/room-layout/colors';
import { holeOnImage } from '../../src/tools/room-layout/cutout';
import { initialDoc, normalizeDoc } from '../../src/tools/room-layout/doc';
import { frameHole } from '../../src/tools/room-layout/draw/items';
import { importKiin, looksLikeKiin } from '../../src/tools/room-layout/kiin';
import { cleanText, THEME_IDS } from '../../src/tools/room-layout/model';
import { imageCells } from '../../src/tools/room-layout/parts';
import { activePalette, THEME_PALETTES } from '../../src/tools/room-layout/themes';
import { bandOps } from '../../src/tools/room-layout/timeBands';

/** 幾種測試圖：條紋、單色、全白、全黑、透明、雜訊、粉彩、夕陽（紅到暗紫的漸層＋半徑 3 px 的小黃太陽） */
function img(kind: string, w = 64, h = 48) {
  const data = new Uint8ClampedArray(w * h * 4);
  let s = 3;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      let c: [number, number, number, number] = [0, 0, 0, 255];
      if (kind === 'stripes') c = Math.floor(x / 8) % 3 ? [40, 70, 130, 255] : [235, 150, 40, 255];
      else if (kind === 'green') c = [40, 140, 60, 255];
      else if (kind === 'white') c = [255, 255, 255, 255];
      else if (kind === 'clear') c = [0, 0, 0, 0];
      else if (kind === 'noise') {
        s = (Math.imul(s, 1103515245) + 12345) >>> 0;
        c = [s >>> 24, (s >>> 16) & 255, (s >>> 8) & 255, 255];
      } else if (kind === 'pastel') c = y < h / 2 ? [250, 220, 230, 255] : [220, 235, 250, 255];
      else if (kind === 'sunset') {
        const t = y / (h - 1);
        const [r0, g0, b0] = [214, 72, 44];
        const [r1, g1, b1] = [44, 18, 66];
        c = [r0 + (r1 - r0) * t, g0 + (g1 - g0) * t, b0 + (b1 - b0) * t, 255].map(
          Math.round,
        ) as typeof c;
        const dx = x - w * 0.7;
        const dy = y - h * 0.35;
        if (dx * dx + dy * dy < 9) c = [242, 208, 80, 255];
      }
      data.set(c, o);
    }
  return { data, width: w, height: h };
}

describe('主題', () => {
  it('7 個主題的字、次要的字、強調色對外框的底都 ≥ 4.5', () => {
    for (const id of THEME_IDS) {
      const c = paletteContrasts(THEME_PALETTES[id]);
      expect(c.text, id).toBeGreaterThanOrEqual(7);
      expect(c.textSub, id).toBeGreaterThanOrEqual(MIN_CONTRAST);
      expect(c.accent, id).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }
  });

  it('強調色換掉主題的強調色；自動配色優先', () => {
    const d = initialDoc();
    expect(activePalette({ ...d, accent: '#123456' }).accent).toBe('#123456');
    const h = buildHarmonies(pickColors([]))[1].palette;
    expect(activePalette({ ...d, palette: h, accent: h.accent }).panel).toBe(h.panel);
  });
});

describe('自動配色', () => {
  for (const kind of ['stripes', 'green', 'white', 'black', 'clear', 'noise', 'pastel', 'sunset']) {
    it(`${kind}：三組，字 ≥ 7、次要的字與強調色 ≥ 4.5`, () => {
      const hs = harmoniesFromPixels(img(kind));
      expect(hs.map((h) => h.id)).toEqual(['deep', 'light', 'contrast']);
      for (const h of hs) {
        const c = paletteContrasts(h.palette);
        expect(c.text, `${kind} ${h.id}`).toBeGreaterThanOrEqual(7);
        expect(c.textSub, `${kind} ${h.id}`).toBeGreaterThanOrEqual(MIN_CONTRAST);
        expect(c.accent, `${kind} ${h.id}`).toBeGreaterThanOrEqual(MIN_CONTRAST);
        expect(contrastRatio(h.palette.line, h.palette.panel)).toBeGreaterThanOrEqual(MIN_CONTRAST);
      }
      expect(hs[0].palette.dark).toBe(true);
      expect(hs[1].palette.dark).toBe(false);
    });
  }

  it('夕陽：點綴色挑小而亮的黃太陽（不是占比大的暗紫）', () => {
    for (const h of harmoniesFromPixels(img('sunset'))) {
      const { h: hue, C } = toOklch(h.palette.accent);
      expect(C, h.id).toBeGreaterThan(0.08);
      expect(hue, h.id).toBeGreaterThan(70);
      expect(hue, h.id).toBeLessThan(115);
    }
  });

  it('同一張圖每次結果相同', () => {
    expect(harmoniesFromPixels(img('stripes'))).toEqual(harmoniesFromPixels(img('stripes')));
  });
});

describe('讀回的整理', () => {
  it('看不懂的東西換成預設、數值夾在範圍內', () => {
    expect(normalizeDoc(null).skeleton).toBe('wide');
    const d = normalizeDoc({
      skeleton: 'portrait',
      variant: 'alt',
      theme: 'nope',
      accent: 'javascript:alert(1)',
      room: { fieldWidth: 999, fieldHeight: -3, bgMode: 'photo', bgColor: 'rgb(255, 0, 0)' },
      items: [
        {
          kind: 'title',
          id: 'a',
          x: 1e9,
          y: 'x',
          width: 0,
          height: 3,
          z: 999,
          text: 'x'.repeat(500),
        },
        { kind: 'image', id: 'b', x: 0, y: 0, width: 2, height: 2 },
        { kind: 'evil', id: 'c' },
        { kind: 'title', id: 'a', x: 0, y: 0, width: 2, height: 2 },
      ],
    });
    expect(d.variant).toBe('alt');
    expect(d.theme).toBe('deepsea');
    expect(d.accent).toBe(THEME_PALETTES.deepsea.accent);
    expect([d.room.fieldWidth, d.room.fieldHeight]).toEqual([120, 1]);
    expect(d.room.bgColor).toBe('#ff0000');
    expect(d.items).toHaveLength(2);
    expect(d.items[0]).toMatchObject({ kind: 'title', x: 400, y: 0, width: 1, z: 200 });
    expect(d.items[0].kind === 'title' && Array.from(d.items[0].text).length).toBe(80);
    /* 重複的 id 換新的 */
    expect(d.items[1].id).not.toBe('a');
  });

  it('沒有第二種窗的骨架一律 main', () => {
    expect(normalizeDoc({ skeleton: 'compact', variant: 'alt' }).variant).toBe('main');
  });

  it('文字：單行的控制字元換成空白，多行保留換行', () => {
    expect(cleanText('a\u0007b\nc', 10)).toBe('a b c');
    expect(cleanText('a\u0007b\r\nc', 10, '', true)).toBe('ab\nc');
  });
});

describe('前景窗與挖洞', () => {
  it('外框的洞：前景左上角照本站的 −W/2、−H/2（奇數高 27 → −13.5）', () => {
    expect(frameHole({ x: -40, y: -22 }, { fieldWidth: 48, fieldHeight: 27 }, 24)).toEqual({
      x: 384,
      y: 204,
      width: 1152,
      height: 648,
    });
  });

  it('圖上的洞照部件的大小換算，翻轉時對調', () => {
    const it0 = { x: -40, y: -22, width: 80, height: 45, flipH: false, flipV: false };
    const room = { fieldWidth: 48, fieldHeight: 27 };
    expect(holeOnImage(it0, room, 1920, 1080)).toEqual({
      x: 384,
      y: 204,
      width: 1152,
      height: 648,
    });
    expect(holeOnImage({ ...it0, flipV: true }, room, 1920, 1080)).toEqual({
      x: 384,
      y: 228,
      width: 1152,
      height: 648,
    });
    expect(holeOnImage({ ...it0, flipH: true, x: -38 }, room, 1920, 1080)).toEqual({
      x: 1920 - (336 + 1152),
      y: 204,
      width: 1152,
      height: 648,
    });
    /* 圖是 960 × 540（一半）時洞也是一半 */
    expect(holeOnImage(it0, room, 960, 540)).toEqual({ x: 192, y: 102, width: 576, height: 324 });
  });

  it('圖片的格數：round(px ÷ 24)，至少 2 格，長邊最多 80 格', () => {
    expect(imageCells(96, 72)).toEqual({ width: 4, height: 3 });
    expect(imageCells(10, 10)).toEqual({ width: 2, height: 2 });
    expect(imageCells(4800, 1200)).toEqual({ width: 80, height: 20 });
  });
});

describe('時間帶', () => {
  it('5 種都有濾鏡，原圖沒有', () => {
    expect(bandOps('none')).toEqual([]);
    for (const b of ['dusk', 'midnight', 'blackout', 'eerie', 'flashback'] as const)
      expect(bandOps(b).length).toBeGreaterThan(0);
  });
});

describe('原作的作業檔', () => {
  it('看得出來是原作的作業檔', () => {
    expect(looksLikeKiin({ skeletonId: 'wide_16_9', items: [], room: {} })).toBe(true);
    expect(looksLikeKiin({ format: 'trpg-toolkit-project' })).toBe(false);
  });

  it('骨架、人數、主題、部件與鎖定照對應換成本站的', async () => {
    const r = await importKiin({
      skeletonId: 'compact_4_3',
      windowVariant: 'alt',
      playerMode: 'taiman',
      themeId: 'black_gold',
      accentColor: '#D4AF6A',
      room: { fieldWidth: 36, fieldHeight: 22, bgMode: 'solid', bgColor: '#0C0B0A' },
      scenePack: { enabledVariants: { sunset: true, anomaly: true }, previewVariant: 'anomaly' },
      mapScene: { enabled: false, fieldWidth: 32, fieldHeight: 24 },
      customPalette: { frameBg: 'rgba(20, 18, 16, 0.88)', text: '#F5EBD6', isDark: true },
      items: [
        {
          id: 'main_frame',
          kind: 'cutoutFrame',
          name: 'F',
          x: -29,
          y: -18,
          width: 58,
          height: 39,
          z: 1,
          locked: true,
          freezed: true,
          frameStyle: 'gold_double',
          hasCutout: true,
        },
        {
          id: 'standee_1',
          kind: 'standeeSlot',
          name: 'S',
          x: -28,
          y: -11,
          width: 8,
          height: 24,
          z: 2,
          locked: false,
          freezed: true,
          tag: 'KPC',
          slotStyle: 'minimal',
          sceneScope: 'scene1_marker',
        },
        {
          id: 'memo_x',
          kind: 'memoZone',
          name: 'M',
          x: 0,
          y: 0,
          width: 3,
          height: 2,
          z: 5,
          locked: false,
          freezed: false,
          guideLabel: '備忘 (imageUrl: null)',
        },
        { id: 'u', kind: 'uploadedImage', name: 'no image', x: 0, y: 0, width: 2, height: 2, z: 3 },
      ],
    });
    const d = r.doc;
    expect([d.skeleton, d.variant, d.players, d.theme]).toEqual(['compact', 'main', 'duo', 'gold']);
    expect(d.accent).toBe('#d4af6a');
    expect(d.palette?.panel).toBe('#141210e0');
    expect(d.scenePack).toEqual({ preview: 'eerie', include: ['dusk', 'eerie'], start: 'eerie' });
    expect(d.items.map((it) => [it.kind, it.lock, it.role ?? null])).toEqual([
      ['frame', 'decor', 'frame'],
      ['standee', 'moveOnly', 'player'],
      ['memo', 'free', null],
    ]);
    expect(d.items[0].kind === 'frame' && d.items[0].style).toBe('double');
    expect(d.items[1].sceneScope).toBe('cover');
    expect(d.items[2].kind === 'memo' && d.items[2].guide).toBe('備忘');
    expect(r.skipped.join('、')).toContain('type、freezed');
  });
});

describe('對齊與平均分布', () => {
  const box = (id: string, x: number, y: number, width: number, height: number) => ({
    id,
    x,
    y,
    width,
    height,
  });
  it('對齊：靠左、水平置中、靠下', () => {
    const list = [box('a', 0, 0, 4, 2), box('b', 10, 5, 6, 3)];
    expect([...alignedSpots(list, 'left').spots]).toEqual([
      ['a', 0],
      ['b', 0],
    ]);
    expect([...alignedSpots(list, 'centerX').spots]).toEqual([
      ['a', 6],
      ['b', 5],
    ]);
    expect(alignedSpots(list, 'bottom')).toEqual({
      axis: 'y',
      spots: new Map([
        ['a', 6],
        ['b', 5],
      ]),
    });
  });

  it('平均分布：頭尾不動、空隙一樣寬', () => {
    const list = [box('a', 0, 0, 2, 2), box('c', 20, 0, 2, 2), box('b', 3, 0, 4, 2)];
    expect([...spreadSpots(list, 'h').spots]).toEqual([
      ['a', 0],
      ['b', 9],
      ['c', 20],
    ]);
  });

  it('加起來比範圍長：改成中心點等距（不會擠成重疊的一團）', () => {
    /* 高 10、10、10，範圍 0～14：空隙是負的 */
    const list = [box('a', 0, 0, 4, 10), box('b', 0, 2, 4, 10), box('c', 0, 4, 4, 10)];
    expect([...spreadSpots(list, 'v').spots]).toEqual([
      ['a', 0],
      ['b', 2],
      ['c', 4],
    ]);
    const uneven = [box('a', 0, 0, 4, 10), box('b', 0, 1, 4, 10), box('c', 0, 8, 4, 10)];
    const v = spreadSpots(uneven, 'v').spots;
    /* 中心 5、6、13 → 5、9、13 */
    expect([v.get('a'), v.get('b'), v.get('c')]).toEqual([0, 4, 8]);
  });
});
