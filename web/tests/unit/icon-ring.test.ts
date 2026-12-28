/** 頭像外框合成（docs/refactor/specs/icon-ring.md）：存檔、站內外框、量洞與挖空、擺放、裁切 */
import { describe, expect, it } from 'vitest';
import { type Picture, pictureSvg, type Shape } from '@/core/vector';
import { madeOpening, radii, ringShapes, slotsOf } from '@/tools/icon-ring/art';
import { BAND_IDS, bandName } from '@/tools/icon-ring/bands';
import { aimFace, iconPicture, maskOf, type OwnRing, ringPicture } from '@/tools/icon-ring/compose';
import * as looks from '@/tools/icon-ring/looks';
import * as m from '@/tools/icon-ring/model';
import {
  clearBackground,
  covered,
  measureOpening,
  type Pixels,
  usable,
} from '@/tools/icon-ring/opening';
import { EDGE } from '@/tools/icon-ring/polar';

const doc = (o: Partial<m.IconRingDoc> = {}): m.IconRingDoc => ({ ...m.initialDoc(), ...o });
const svg = (o: Partial<m.IconRingDoc> = {}) => pictureSvg(ringPicture(doc(o), null));
const BROKEN = /NaN|undefined|Infinity/;
const ref = (id: string) => ({ id, name: `${id}.png`, width: 600, height: 900 });
const saved = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = saved(m.initialDoc());
    expect(m.normalize(d)).toEqual(d);
    m.addFaces(d, [ref('a'), ref('b')]);
    m.moveTo(d.faces[1]!.place, 12.34, -5);
    d.own = ref('ring');
    d.source = 'own';
    expect(m.normalize(saved(d))).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    const first = m.initialDoc();
    for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
      const d = m.normalize(raw);
      expect(m.normalize(saved(d))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      expect(pictureSvg(ringPicture(d, null))).not.toMatch(BROKEN);
    }
  });
  it('重複的頭像、指到不存在的頭像都會整理掉', () => {
    const face = (id: string) => ({ id, image: ref(id), place: m.home() });
    const d = m.normalize({ faces: [face('f1'), face('f1'), face('f2'), { id: 'f3' }], face: 'x' });
    expect(d.faces.map((f) => f.id)).toEqual(['f1', 'f2']);
    expect(d.face).toBe('f1');
  });
});

describe('頭像清單', () => {
  it('加頭像選到新的第一張，最多 12 張；移除後選旁邊的', () => {
    const d = doc();
    m.addFaces(d, [ref('a'), ref('b')]);
    expect([d.face, d.faces.length]).toEqual(['f1', 2]);
    m.addFaces(d, [ref('c')]);
    expect(d.face).toBe('f3');
    m.removeFace(d, 'f3');
    expect(d.face).toBe('f2');
    m.removeFace(d, 'f1');
    expect(d.face).toBe('f2');
    m.addFaces(
      d,
      Array.from({ length: 20 }, (_, i) => ref(`n${i}`)),
    );
    expect(d.faces).toHaveLength(m.MAX_FACES);
    expect(new Set(d.faces.map((f) => f.id)).size).toBe(m.MAX_FACES);
    for (const f of [...d.faces]) m.removeFace(d, f.id);
    expect([d.face, d.faces]).toEqual(['', []]);
  });
  it('每張各自記住位置', () => {
    const d = doc();
    m.addFaces(d, [ref('a'), ref('b')]);
    m.moveTo(m.placeOf(d, 'face')!, 20, 0);
    d.face = 'f2';
    expect(m.placeOf(d, 'face')).toEqual(m.home());
    expect(m.placeOf(d, 'ring')).toBe(d.ring);
  });
});

describe('擺放', () => {
  it('縮放時游標底下的東西不動', () => {
    const p = { ...m.home(), x: 5, y: -3 };
    const old = { ...p };
    m.zoomAround(p, old, 200, 20, 10);
    /* 原本在 (20, 10) 的那一點，換算到新的位置還是 (20, 10) */
    expect(p.x + (20 - old.x) * 2).toBeCloseTo(20);
    expect(p.y + (10 - old.y) * 2).toBeCloseTo(10);
  });
  it('大小與位置都有上下限', () => {
    const p = m.home();
    m.zoomAround(p, { ...p }, 99999, 40, 40);
    expect(p.zoom).toBe(800);
    m.zoomAround(p, { ...p }, 0, 0, 0);
    expect(p.zoom).toBe(10);
    m.moveTo(p, 999, -999);
    expect([p.x, p.y]).toEqual([100, -100]);
  });
  it('對準臉：頭在洞的中間、大約是洞的六成高', () => {
    const d = doc();
    const img = { width: 1000, height: 2000 };
    const face = { eyeX: 50, eyeY: 12, headLen: 0.3 };
    const p = aimFace(d, null, face, img);
    expect(p.x).toBe(0);
    expect(p.y).toBeGreaterThan(0);
    expect(p.zoom).toBeGreaterThan(100);
    d.ring.x = 10;
    expect(aimFace(d, null, face, img).x).toBe(10);
  });
});

describe('站內的外框', () => {
  it('28 個範本：名字不重複、圖都不一樣、認得回來，其他設定不動', () => {
    expect(looks.PRESETS).toHaveLength(28);
    expect(new Set(looks.PRESETS.map((p) => p.name)).size).toBe(28);
    expect(new Set(looks.PRESETS.map((p) => svg(p.look))).size).toBe(28);
    for (const p of looks.PRESETS) {
      const d = doc({ name: '別動我', size: 512, labelText: '團名', label: 'top' });
      looks.applyPreset(d, p.id);
      expect(looks.presetOf(d)).toBe(p.id);
      expect([d.name, d.size, d.labelText]).toEqual(['別動我', 512, '團名']);
      expect(m.normalize(saved(d))).toEqual(d);
      expect(looks.presetOf({ ...d, inset: d.inset + 1 })).not.toBe(p.id);
      expect(svg(d)).not.toMatch(BROKEN);
    }
  });
  it('配色認得出來，改一個顏色就是自訂', () => {
    expect(looks.PALETTES).toHaveLength(18);
    for (const [name] of looks.PALETTES) {
      const d = doc();
      looks.applyPalette(d, name);
      expect(looks.paletteOf(d)).toBe(name);
      expect(looks.paletteOf({ ...d, leaf: '#010203' })).toBe('custom');
    }
  });
  it('21 種環、61 種圖案都畫得出來，彼此不同', () => {
    const bands = BAND_IDS.filter((v) => v !== 'none');
    expect(bands).toHaveLength(21);
    expect(new Set(bands.map(bandName)).size).toBe(21);
    const plain = { ground: 'none', spread: 'none', drift: 'none', glitter: 0 } as const;
    const ringsDrawn = bands.map((band) => svg({ ...plain, band }));
    expect(new Set([...ringsDrawn, svg({ ...plain, band: 'none' })]).size).toBe(22);
    expect(looks.ORNAMENTS).toHaveLength(61);
    expect(new Set(looks.ORNAMENTS.map(looks.ornamentName)).size).toBe(61);
    const drawn = looks.ORNAMENTS.map((one) => svg({ ...plain, spread: 'compass', one }));
    expect(new Set(drawn).size).toBe(61);
    for (const s of [...ringsDrawn, ...drawn]) expect(s).not.toMatch(BROKEN);
  });
  it('排法：8 種都有圖案，而且整個圖案都在圖裡', () => {
    const ids = looks.keysOf(looks.SPREADS);
    expect(ids).toHaveLength(9);
    for (const spread of ids)
      for (const ornSize of [50, 150, 260]) {
        const d = doc({ spread, ornSize, inset: 0 });
        const slots = slotsOf(d, radii(d).mid);
        expect(slots.length > 0).toBe(spread !== 'none');
        expect(svg(d)).not.toMatch(BROKEN);
      }
  });
  it('環越寬、離邊越遠，洞越小；後面有底時鋪滿', () => {
    const open = (o: Partial<m.IconRingDoc>) => madeOpening(doc(o));
    const base = { band: BAND_IDS[1]!, ground: 'none', width: 60, inset: 10 } as const;
    expect(open({ ...base, width: 120 })).toBeLessThan(open(base));
    expect(open({ ...base, inset: 80 })).toBeLessThan(open(base));
    expect(open({ ...base, ground: 'solid' })).toBe(100);
    for (const p of looks.PRESETS) {
      expect(madeOpening(p.look)).toBeGreaterThan(50);
      expect(madeOpening(p.look)).toBeLessThanOrEqual(100);
    }
  });
  it('字：有寫才畫、太長會縮小，字牌下面的圖案讓開', () => {
    /* 圖案都是 group，字牌不是 */
    const ornaments = (labelText: string) => {
      const d = doc({ spread: 'wreath', leaves: false, drift: 'none', label: 'top', labelText });
      return ringShapes(d, d).filter((v) => v.type === 'group').length;
    };
    expect(ornaments('夜巡隊')).toBeLessThan(ornaments(''));
    expect(ornaments('')).toBeGreaterThan(8);
    expect(svg({ label: 'top', labelText: '  ' })).toBe(svg());
    expect(svg({ label: 'top', labelText: '夜巡隊' })).toContain('夜');
    expect(svg({ label: 'top', labelText: '夜巡隊' })).not.toBe(
      svg({ label: 'bottom', labelText: '夜巡隊' }),
    );
    const size = (labelText: string) =>
      Math.min(
        ...[...svg({ label: 'bottom', labelText }).matchAll(/font-size="([\d.]+)"/g)].map((v) =>
          Number(v[1]),
        ),
      );
    expect(size('調'.repeat(24))).toBeLessThan(size('調查員'));
  });
  it('隨機：同一個編號一樣，存得起來', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const look = looks.shuffled(seed);
      expect(looks.shuffled(seed)).toEqual(look);
      const d = doc({ ...look, seed });
      expect(m.normalize(saved(d))).toEqual(d);
      const s = svg(d);
      expect(s).not.toMatch(BROKEN);
      seen.add(s);
    }
    expect(seen.size).toBe(60);
  });
});

/** 畫一張外框圖：dist、x、y → 顏色 */
function paint(
  width: number,
  height: number,
  color: (dist: number, x: number, y: number) => readonly number[],
): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [u, v] = [x + 0.5 - width / 2, y + 0.5 - height / 2];
      data.set(color(Math.hypot(u, v), u, v), (y * width + x) * 4);
    }
  return { width, height, data };
}
const CLEAR = [0, 0, 0, 0];
const RED = [160, 30, 50, 255];
const WHITE = [255, 255, 255, 255];
const alphaAt = (p: Pixels, x: number, y: number) => p.data[(y * p.width + x) * 4 + 3]!;

describe('自己放的外框：量洞', () => {
  const ring = (d: number) => (d > 70 && d < 95 ? RED : CLEAR);
  it('圓環：裁在環裡面一點，不露縫也不跑出去', () => {
    const img = paint(200, 200, ring);
    expect(covered(img)).toBe(false);
    const open = measureOpening(img)!;
    expect(open).toBeGreaterThanOrEqual(70);
    expect(open).toBeLessThanOrEqual(74);
  });
  it('往裡面飄的圖案不會讓洞變小', () => {
    const img = paint(200, 200, (d, x, y) =>
      x > 20 && Math.abs(y) < 14 && d < 70 ? RED : ring(d),
    );
    expect(measureOpening(img)).toBeGreaterThanOrEqual(70);
  });
  it('細線、長方形的圖也量得到', () => {
    expect(measureOpening(paint(200, 200, (d) => (d > 90 && d < 94 ? RED : CLEAR)))).toBeCloseTo(
      91,
      -1,
    );
    const wide = measureOpening(paint(300, 200, (d) => (d > 70 && d < 95 ? RED : CLEAR)))!;
    expect(wide).toBeGreaterThan(45);
    expect(wide).toBeLessThan(52);
  });
  it('不圓的外框、只有角落的圖、空的圖：不裁', () => {
    const bar = paint(200, 200, (_, x) => (Math.abs(x) > 80 ? RED : CLEAR));
    expect(measureOpening(bar)).toBeNull();
    expect(
      measureOpening(paint(200, 200, (_, x, y) => (x > 50 && y > 50 ? RED : CLEAR))),
    ).toBeNull();
    expect(measureOpening(paint(50, 50, () => CLEAR))).toBeNull();
  });
});

describe('自己放的外框：挖空', () => {
  /* 邊緣有一圈混色 */
  const soft = (back: readonly number[]) => (d: number) => {
    const k = Math.min(1, Math.max(0, Math.min(d - 69, 95 - d)));
    return [0, 1, 2].map((i) => back[i]! + (RED[i]! - back[i]!) * k).concat(255);
  };
  it.each([
    ['白', WHITE],
    ['黑', [0, 0, 0, 255]],
    ['綠', [0, 255, 0, 255]],
  ])('%s底：中間與四角變透明，環留著', (_, back) => {
    const img = paint(200, 200, soft(back));
    expect(covered(img)).toBe(true);
    clearBackground(img, 'normal');
    expect(usable(img)).toBe(true);
    expect([alphaAt(img, 100, 100), alphaAt(img, 1, 1)]).toEqual([0, 0]);
    expect(alphaAt(img, 182, 100)).toBe(255);
    const open = measureOpening(img)!;
    expect(open).toBeGreaterThanOrEqual(69);
    expect(open).toBeLessThanOrEqual(74);
  });
  it('邊緣不留底色', () => {
    const img = paint(200, 200, soft(WHITE));
    clearBackground(img, 'normal');
    for (let i = 0; i < img.data.length; i += 4)
      if (img.data[i + 3]! > 200) expect(img.data[i + 1]).toBeLessThan(90);
  });
  it('環裡面和底色一樣的花紋不會被挖掉', () => {
    const img = paint(200, 200, (d) => (d > 80 && d < 85 ? WHITE : d > 70 && d < 95 ? RED : WHITE));
    clearBackground(img, 'strong');
    expect(alphaAt(img, 182, 100)).toBe(255);
  });
  it('強度：有雜訊的底，弱挖不乾淨、強挖得掉', () => {
    const noisy = (d: number, x: number, y: number) => {
      const k = 255 - (Math.abs(Math.floor(x) * 7 + Math.floor(y) * 13) % 5) * 9;
      return d > 70 && d < 95 ? RED : [k, k, k, 255];
    };
    const left = (matte: 'soft' | 'strong') => {
      const img = paint(200, 200, noisy);
      clearBackground(img, matte);
      let n = 0;
      for (let y = 60; y < 140; y++) for (let x = 60; x < 140; x++) if (alphaAt(img, x, y)) n++;
      return n;
    };
    expect(left('strong')).toBe(0);
    expect(left('soft')).toBeGreaterThan(left('strong'));
  });
  it('滿版的花圖：只挖得掉中間一小塊，不能用', () => {
    const img = paint(200, 200, (_, x, y) => {
      const k = Math.floor(x / 12 + 50) * 7 + Math.floor(y / 12 + 50) * 3;
      return [(k * 83) % 256, (k * 47) % 256, (k * 131) % 256, 255];
    });
    clearBackground(img, 'normal');
    expect(usable(img)).toBe(false);
  });
  it('整張同色：挖完什麼都不剩，不能用', () => {
    const img = paint(100, 100, () => WHITE);
    clearBackground(img, 'normal');
    expect(usable(img)).toBe(false);
  });
});

describe('合成', () => {
  const own = (opening: number | null): OwnRing => ({
    source: {} as CanvasImageSource,
    width: 800,
    height: 800,
    opening,
  });
  const clips = (p: Picture) => {
    const all: string[] = [];
    const walk = (list: readonly Shape[]) => {
      for (const s of list)
        if (s.type === 'group') {
          if (s.clip) all.push(s.clip);
          walk(s.items);
        }
    };
    walk(p.items);
    return all;
  };
  it('頭像裁多大：自動照外框，也可以自己調', () => {
    expect(maskOf(doc({ source: 'own' }), own(80))).toBe(80);
    expect(maskOf(doc({ source: 'own' }), own(null))).toBe(100);
    expect(maskOf(doc({ source: 'own' }), null)).toBe(100);
    expect(maskOf(doc({ source: 'own', autoMask: false, mask: 55 }), own(80))).toBe(55);
    expect(maskOf(doc(), null)).toBe(madeOpening(doc()));
  });
  it('圓形裁掉四個角，正方形不裁；尺寸照選的', () => {
    const d = doc({ source: 'own', autoMask: false, mask: 100 });
    expect(clips(iconPicture(d, own(null), null))).toHaveLength(1);
    expect(clips(iconPicture({ ...d, shape: 'square' }, own(null), null))).toHaveLength(0);
    for (const size of m.SIZES) {
      const p = iconPicture({ ...d, size }, null, null);
      expect([p.width, p.height]).toEqual([size, size]);
    }
  });
  it('洞跟著外框移動、縮放', () => {
    const d = doc({ source: 'own' });
    const still = clips(iconPicture(d, own(80), null));
    d.ring = { ...m.home(), x: 10, zoom: 50 };
    const moved = clips(iconPicture(d, own(80), null));
    expect(still).toHaveLength(2);
    expect(moved[0]).toBe(still[0]);
    expect(moved[1]).not.toBe(still[1]);
    expect(moved[1]).toContain(String(EDGE * 0.4));
  });
});
