/** 布料皺褶參考（cloth-folds）：衣服、整套、練習、設定、提示詞。規格 docs/refactor/specs/cloth-folds.md 第 6 節。 */
import { describe, expect, it } from 'vitest';
import { type Cloth, FABRICS, type FabricId, Sewing } from '@/core/cloth';
import { castEntry, poseOf, thingsOf } from '@/core/doll/library';
import { FOV } from '@/core/doll/stage';
import { MAX_SIDE, movieSize, sheetSize } from '@/tools/cloth-folds/exporting';
import {
  type ClothDoc,
  dressKey,
  initialDoc,
  jobOf,
  moveKey,
  normalize,
  windOf,
  wornOf,
} from '@/tools/cloth-folds/model';
import { OUTFITS, outfitOf, wearing, wearOutfit } from '@/tools/cloth-folds/outfits';
import { MOTIONS, Play } from '@/tools/cloth-folds/play';
import { promptOf } from '@/tools/cloth-folds/prompt';
import { SCENES } from '@/tools/cloth-folds/scenes';
import { CLOTH_KINDS } from '@/tools/cloth-folds/stage';
import { FABRIC_HINT, FABRIC_LABEL, MOTION_LABEL, VIEW_LABEL } from '@/tools/cloth-folds/strings';
import { thumbUrl } from '@/tools/cloth-folds/thumbs';
import { GARMENTS, garmentOf, SLOT_IDS } from '@/tools/cloth-folds/wardrobe';

const bare = (): ClothDoc => {
  const d = initialDoc();
  for (const s of SLOT_IDS) d.wear[s] = wornOf(s);
  return d;
};
const dressed = (id: string, pose?: string): ClothDoc => {
  const d = initialDoc();
  const o = outfitOf(id)!;
  wearOutfit(d, o);
  const e = poseOf(pose ?? o.pose)!;
  d.figures = castEntry(e, d.figures);
  d.things = thingsOf(e);
  return d;
};
/** 布紋被拉到原來的幾倍：第 98 百分位（幾個夾在手和椅子中間的點不算） */
function pulled(p: Play): number {
  const { x, edges, length } = p.solver;
  const all: number[] = [];
  for (let e = 0; e < edges.length; e += 2) {
    const [a, b] = [edges[e]! * 3, edges[e + 1]! * 3];
    all.push(
      Math.hypot(x[a]! - x[b]!, x[a + 1]! - x[b + 1]!, x[a + 2]! - x[b + 2]!) / length[e / 2]!,
    );
  }
  return all.sort((a, b) => a - b)[Math.floor(all.length * 0.98)]!;
}
const run = (p: Play, frames: number) => {
  for (let i = 0; i < frames; i++) p.frame();
  expect(p.solver.x.every(Number.isFinite)).toBe(true);
};

describe('衣服', () => {
  it('30 件都縫得起來：布邊只出現在該有的地方', () => {
    const made: Cloth[] = [];
    const finish = Sewing.prototype.finish;
    Sewing.prototype.finish = function () {
      const c = finish.call(this);
      made.push(c);
      return c;
    };
    try {
      expect(GARMENTS).toHaveLength(30);
      for (const g of GARMENTS)
        for (const quality of ['rough', 'normal'] as const) {
          const d = bare();
          d.quality = quality;
          d.wear[g.slot] = wornOf(g.slot, g.id);
          made.length = 0;
          const p = new Play(jobOf(d));
          expect(p.solver.n, g.id).toBeGreaterThan(quality === 'rough' ? 40 : 80);
          for (const c of made) {
            const side = new Set(c.sides.flatMap((v) => Object.values(v).flat()));
            expect(
              [...c.rim].filter((i) => !side.has(i)),
              `${g.id} ${quality}`,
            ).toEqual([]);
          }
        }
    } finally {
      Sewing.prototype.finish = finish;
    }
  });
  it('編號不重複，每一件、每一套、每一種練習都有縮圖', () => {
    expect(new Set(GARMENTS.map((g) => g.id)).size).toBe(30);
    for (const g of GARMENTS) expect(thumbUrl('wear', g.id), g.id).toBeTruthy();
    for (const o of OUTFITS) expect(thumbUrl('outfit', o.id), o.id).toBeTruthy();
    for (const s of SCENES) expect(thumbUrl('scene', s.id), s.id).toBeTruthy();
  });
  it('穿鬆一點、長一點，布就比較多；格子細的點比較多', () => {
    const n = (fn: (d: ClothDoc) => void) => {
      const d = bare();
      d.wear.bottom = wornOf('bottom', 'skirt');
      fn(d);
      return new Play(jobOf(d)).solver.n;
    };
    const base = n(() => {});
    expect(
      n((d) => {
        d.wear.bottom.long = 150;
      }),
    ).toBeGreaterThan(base * 1.2);
    expect(
      n((d) => {
        d.quality = 'fine';
      }),
    ).toBeGreaterThan(base * 1.4);
  });
});

describe('整套', () => {
  it('16 組：衣服放對位置，姿勢都在庫裡，認得出現在穿的是哪一組', () => {
    expect(OUTFITS).toHaveLength(16);
    for (const o of OUTFITS) {
      expect(poseOf(o.pose), o.id).toBeTruthy();
      for (const [slot, w] of Object.entries(o.wear)) expect(garmentOf(w.id)?.slot).toBe(slot);
      const d = initialDoc();
      wearOutfit(d, o);
      expect(wearing(d)).toBe(o.id);
    }
  });
  it('三件疊在一起、手叉著腰：布不會越擠越緊', () => {
    const p = new Play(jobOf(dressed('detective')));
    run(p, 150);
    expect(pulled(p)).toBeLessThan(1.6);
    expect(p.solver.speed).toBeLessThan(40);
  }, 30_000);
  it('長禮服坐王座：裙子沒有被掀起來，也沒有掉下去', () => {
    const p = new Play(jobOf(dressed('gown', 'throne')));
    run(p, 170);
    expect(pulled(p)).toBeLessThan(1.6);
    const { x, n } = p.solver;
    let [low, high] = [Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      low = Math.min(low, x[i * 3 + 1]!);
      high = Math.max(high, x[i * 3 + 1]!);
    }
    expect(low).toBeLessThan(25);
    expect(high).toBeGreaterThan(75);
    /* 肩膀以上沒有布 */
    expect(high).toBeLessThan(125);
  }, 30_000);
});

describe('練習', () => {
  it('15 種：都算得動，布沒有壞掉', () => {
    expect(SCENES).toHaveLength(15);
    expect(SCENES.filter((s) => s.group === 'fold')).toHaveLength(7);
    for (const s of SCENES) {
      const d = initialDoc();
      d.mode = 'scene';
      d.scene = { id: s.id, fabric: s.fabric, color: '#ffffff', size: 100 };
      d.quality = 'rough';
      const p = new Play(jobOf(d));
      run(p, 90);
      expect(pulled(p), s.id).toBeLessThan(1.5);
    }
  }, 60_000);
});

describe('設定', () => {
  it('壞掉的檔案補回預設；存了再讀一樣', () => {
    const d = dressed('kimono');
    d.wind = { power: 40, from: 90, up: 10, gust: 20 };
    d.motion = 'walk';
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    const n = normalize({
      wear: { top: { garment: '沒有這件', loose: 9999 }, outer: { garment: 'skirt' } },
      scene: { id: '沒有', fabric: '沒有' },
      motion: '飛',
      wind: { power: 500 },
      quality: 3,
    });
    expect(garmentOf(n.wear.top.garment)?.slot ?? 'top').toBe('top');
    expect(garmentOf(n.wear.outer.garment)?.slot ?? 'outer').toBe('outer');
    expect(n.wear.top.loose).toBeLessThanOrEqual(150);
    expect(SCENES.some((s) => s.id === n.scene.id)).toBe(true);
    expect(n.scene.fabric in FABRICS).toBe(true);
    expect([n.motion, n.wind.power, n.quality]).toEqual(['none', 100, 'normal']);
  });
  it('換顏色不用重算；換布料要重新穿；換姿勢接著算', () => {
    const a = initialDoc();
    const b = initialDoc();
    b.wear.top.color = '#123456';
    b.sun = 10;
    expect(dressKey(b)).toBe(dressKey(a));
    expect(moveKey(b)).toBe(moveKey(a));
    b.wear.top.fabric = 'wool';
    expect(dressKey(b)).not.toBe(dressKey(a));
    const c = initialDoc();
    c.figures = castEntry(poseOf('sit-tea') ?? poseOf('chair')!, c.figures);
    expect(dressKey(c)).toBe(dressKey(a));
    expect(moveKey(c)).not.toBe(moveKey(a));
  });
  it('風：0 度從正面吹來，往後飄', () => {
    const d = initialDoc();
    d.wind = { power: 50, from: 0, up: 0, gust: 0 };
    const w = windOf(d);
    expect(w.z).toBeLessThan(-10);
    expect(Math.abs(w.x)).toBeLessThan(1e-6);
    d.wind.up = 60;
    expect(windOf(d).y).toBeGreaterThan(0);
    d.wind.power = 0;
    expect(Math.hypot(windOf(d).x, windOf(d).y, windOf(d).z)).toBe(0);
  });
  it('名稱都有寫', () => {
    for (const f of Object.keys(FABRICS) as FabricId[]) {
      expect(FABRIC_LABEL[f]).toBeTruthy();
      expect(FABRIC_HINT[f]).toBeTruthy();
    }
    for (const m of MOTIONS) expect(MOTION_LABEL[m]).toBeTruthy();
    for (const k of CLOTH_KINDS) expect(VIEW_LABEL[k]).toBeTruthy();
    expect(FOV).toBeTruthy();
  });
});

describe('提示詞與尺寸', () => {
  it('寫出穿了什麼、哪一種圖、從哪裡看', () => {
    const d = dressed('kimono');
    const zh = promptOf(d, 'line', { yaw: 0, pitch: 0 }, false, '巫女');
    for (const w of ['和服', '線稿', '巫女']) expect(zh).toContain(w);
    const en = promptOf(d, 'normal', { yaw: 0, pitch: 0 }, true, '');
    for (const w of ['kimono', 'normal map']) expect(en).toContain(w);
    expect(en).not.toMatch(/[一-鿿]/u);
    d.mode = 'scene';
    d.scene.id = 'pipe';
    expect(promptOf(d, 'doll', { yaw: 0, pitch: 0 }, false, '')).toContain('棉布');
  });
  it('排成一張不會超過上限；動圖的邊是偶數', () => {
    const s = sheetSize({ width: 1536, height: 2048 }, 4, 3, true);
    expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(MAX_SIDE);
    for (const aspect of ['3:4', '1:1', '16:9'] as const) {
      const m = movieSize({ aspect } as ClothDoc);
      expect([m.width % 2, m.height % 2]).toEqual([0, 0]);
    }
  });
});
