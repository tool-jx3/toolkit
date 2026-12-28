/** 立體捏角色（avatar-studio）：角色資料、臉、頭髮、衣服、會搖的、寫檔。規格 docs/refactor/specs/avatar-studio.md 第 6 節。 */
import { describe, expect, it } from 'vitest';
import { poseOf } from '@/core/doll/library';
import { fingerBones } from '@/core/doll/skeleton';
import {
  type Avatar,
  CLOTH_SLOTS,
  GEAR_KINDS,
  plainAvatar,
  SHINES,
} from '@/tools/avatar-studio/avatar';
import {
  BUILDS,
  PALETTES,
  roll,
  SAMPLES,
  sampleAvatar,
  wearPalette,
} from '@/tools/avatar-studio/characters';
import { dressUp } from '@/tools/avatar-studio/dress';
import { faceLayers, NEUTRAL } from '@/tools/avatar-studio/face';
import { GltfWriter } from '@/tools/avatar-studio/gltf';
import { applyEdit, hairMeshes, pathLength } from '@/tools/avatar-studio/hair';
import { headModel } from '@/tools/avatar-studio/head';
import { KITS, type Kit } from '@/tools/avatar-studio/kit';
import { locksOf } from '@/tools/avatar-studio/look';
import { initialDoc, normalize, stanceOf } from '@/tools/avatar-studio/model';
import { MOODS } from '@/tools/avatar-studio/moods';
import { matricesOf, standFor } from '@/tools/avatar-studio/posing';
import { BONES, binder, boneOf, FLAT, rigOf } from '@/tools/avatar-studio/rig';
import { CHAIN, onChain, skirtSprings } from '@/tools/avatar-studio/springs';
import {
  AHOGES,
  BACKS_HAIR,
  BEARDS,
  FRONTS,
  SIDES_HAIR,
  TAILS,
} from '@/tools/avatar-studio/strands';
import * as L from '@/tools/avatar-studio/strings';
import { blinkAt, talkAt } from '@/tools/avatar-studio/studio';
import { IRISES, PATTERNS } from '@/tools/avatar-studio/textures';
import { thumbUrl } from '@/tools/avatar-studio/thumbs';
import { GLEAMS } from '@/tools/avatar-studio/toon';
import {
  BOTTOMS,
  COLLARS,
  GLOVES,
  OUTERS,
  SHOES,
  SLEEVES,
  SOCKS,
  TIES,
  WAISTS,
} from '@/tools/avatar-studio/wear';

const finite = (a: ArrayLike<number>) => {
  for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
  return true;
};
/** 每一塊都有形狀、沒有壞掉的數字、權重加起來是 1 */
function sound(a: Avatar, name: string): number {
  const w = dressUp({ body: a.body, outfit: a.outfit }, true);
  let faces = 0;
  for (const p of [...w.skin, ...w.clothes.flatMap((c) => c.parts)]) {
    expect(finite(p.geo.position), `${name} ${p.id}`).toBe(true);
    expect(finite(p.geo.normal), `${name} ${p.id}`).toBe(true);
    const n = p.geo.position.length / 3;
    expect(
      p.geo.index.reduce((x, y) => Math.max(x, y), 0),
      `${name} ${p.id}`,
    ).toBeLessThan(n);
    for (let i = 0; i < n; i += 17) {
      const s = p.skin.weights.slice(i * 4, i * 4 + 4).reduce((x, y) => x + y, 0);
      expect(s, `${name} ${p.id}`).toBeCloseTo(1, 3);
    }
    faces += p.geo.index.length / 3;
  }
  return faces;
}

describe('角色', () => {
  it('現成的角色：姿勢、表情都存在，名字和縮圖都有', () => {
    expect(SAMPLES).toHaveLength(26);
    for (const s of SAMPLES) {
      expect(poseOf(s.pose)?.actors, s.id).toHaveLength(1);
      expect(
        MOODS.some((m) => m.id === s.mood),
        s.id,
      ).toBe(true);
      expect(thumbUrl('sample', s.id), s.id).toBeTruthy();
    }
    expect(new Set(SAMPLES.map((s) => JSON.stringify(sampleAvatar(s.id)))).size).toBe(26);
  });
  it('每一個選項都有名稱和縮圖', () => {
    const kinds: [string, readonly string[], Record<string, string>][] = [
      ['front', FRONTS, L.FRONT_LABEL],
      ['side', SIDES_HAIR, L.SIDE_LABEL],
      ['back', BACKS_HAIR, L.BACK_LABEL],
      ['tail', TAILS, L.TAIL_LABEL],
      ['ahoge', AHOGES, L.AHOGE_LABEL],
      ['beard', BEARDS, L.BEARD_LABEL],
      ['sleeve', SLEEVES, L.SLEEVE_LABEL],
      ['collar', COLLARS, L.COLLAR_LABEL],
      ['bottom', BOTTOMS, L.BOTTOM_LABEL],
      ['outer', OUTERS, L.OUTER_LABEL],
      ['socks', SOCKS, L.SOCK_LABEL],
      ['shoes', SHOES, L.SHOE_LABEL],
      ['gloves', GLOVES, L.GLOVE_LABEL],
      ['tie', TIES, L.TIE_LABEL],
      ['waist', WAISTS, L.WAIST_LABEL],
      ['pattern', PATTERNS, L.PATTERN_LABEL],
      ['iris', IRISES, L.IRIS_LABEL],
      ...Object.entries(GEAR_KINDS).map(
        ([k, v]) =>
          [`gear-${k}`, v, L.GEAR_NAMES[k as keyof typeof GEAR_KINDS]] as [
            string,
            readonly string[],
            Record<string, string>,
          ],
      ),
    ];
    for (const [kind, list, names] of kinds)
      for (const id of list) {
        expect(names[id], `${kind} ${id}`).toBeTruthy();
        if (id !== 'none') expect(thumbUrl(kind, id), `${kind} ${id}`).toBeTruthy();
      }
  });
  it('隨機：同一個種子一樣；只換指定的部分', () => {
    const a = sampleAvatar('school');
    expect(roll(7, a, 'all')).toEqual(roll(7, a, 'all'));
    const hair = roll(7, a, 'hair');
    expect(hair.hair).not.toEqual(a.hair);
    expect(hair.outfit).toEqual(a.outfit);
    expect(hair.face).toEqual(a.face);
    const color = roll(9, a, 'color');
    expect(color.outfit).toEqual(a.outfit);
    expect(color.cloth).not.toEqual(a.cloth);
    expect(color.hue.skin).toBe(a.hue.skin);
  });
  it('整身配色只改衣服', () => {
    for (const p of PALETTES) {
      const a = sampleAvatar('maid');
      wearPalette(a, p);
      expect(a.outfit).toEqual(sampleAvatar('maid').outfit);
      expect(a.cloth).not.toEqual(sampleAvatar('maid').cloth);
      for (const s of CLOTH_SLOTS) expect(a.cloth[s].main).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
  it('壞掉的資料換回預設，數字夾在範圍裡', () => {
    const d = normalize({
      now: { body: { height: 9999, head: 'x' }, hair: { front: '不存在' }, name: 'あ'.repeat(99) },
      mood: '不存在',
      set: ['happy', '不存在', 'happy'],
      scene: { fov: -5, aspect: '7:1' },
    });
    expect(d.now.body.height).toBeLessThan(260);
    expect(FRONTS).toContain(d.now.hair.front);
    expect(d.now.name.length).toBeLessThanOrEqual(24);
    expect(d.set).toEqual(['happy']);
    expect(d.scene.fov).toBe(8);
    expect(d.scene.aspect).toBe('3:4');
    expect(normalize(null)).toEqual(normalize(initialDoc()));
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
});

it('眼神光、光圈、機能配件、步伐：每一種都有名稱，存檔後還在；舊的存檔照原來的樣子', () => {
  for (const v of GLEAMS) expect(L.GLEAM_LABEL[v], v).toBeTruthy();
  for (const v of SHINES) expect(L.SHINE_LABEL[v], v).toBeTruthy();
  for (const v of KITS) expect(L.KIT_LABEL[v], v).toBeTruthy();
  const d = initialDoc();
  d.now = sampleAvatar('courier');
  d.motion = 'gait';
  d.pace = 5.7;
  const back = normalize(JSON.parse(JSON.stringify(d)));
  expect(back).toEqual(d);
  expect(back.now).toMatchObject({ gleam: 'star', shine: { kind: 'cut' } });
  expect(back.now.outfit.kit).toEqual([...KITS]);
  const old = JSON.parse(JSON.stringify(initialDoc())) as Record<string, unknown>;
  const now = old.now as Record<string, unknown>;
  delete old.pace;
  delete now.gleam;
  delete now.shine;
  delete (now.outfit as Record<string, unknown>).kit;
  delete (now.cloth as Record<string, unknown>).kit;
  expect(normalize(old)).toEqual(normalize(initialDoc()));
  const bad = normalize({ pace: 99, now: { outfit: { kit: ['knees', '不存在', 'knees'] } } });
  expect(bad.now.outfit.kit).toEqual(['knees']);
  expect(bad.pace).toBeLessThanOrEqual(7.5);
});

describe('臉', () => {
  it('側臉修正：移動前後的點數一樣，正面不動，左右對稱', () => {
    const a = sampleAvatar('school');
    const h = headModel(a.head);
    const front = faceLayers(a.face, h, NEUTRAL);
    expect(faceLayers(a.face, h, NEUTRAL, 0)).toEqual(front);
    const shift = (aside: number) =>
      faceLayers(a.face, h, NEUTRAL, aside).map((l, i) => {
        const was = front[i]?.geo.position as Float32Array;
        expect(l.geo.position.length, l.id).toBe(was.length);
        return Math.max(...l.geo.position.map((v, k) => Math.abs(v - (was[k] as number))));
      });
    const [l, r] = [Math.max(...shift(1)), Math.max(...shift(-1))];
    expect(l).toBeGreaterThan(0.2);
    expect(l).toBeLessThan(3);
    expect(l).toBeCloseTo(r, 1);
  });
  it('換表情時每一片的點數都一樣，三角形也一樣', () => {
    for (const s of ['school', 'demon', 'fox']) {
      const a = sampleAvatar(s);
      const h = headModel(a.head);
      const rest = faceLayers(a.face, h, NEUTRAL);
      for (const m of MOODS) {
        const now = faceLayers(a.face, h, { ...NEUTRAL, ...m.x });
        expect(
          now.map((l) => l.id),
          m.id,
        ).toEqual(rest.map((l) => l.id));
        now.forEach((l, i) => {
          expect(l.geo.position.length, `${m.id} ${l.id}`).toBe(rest[i]?.geo.position.length);
          expect(l.geo.index.length, `${m.id} ${l.id}`).toBe(rest[i]?.geo.index.length);
          expect(finite(l.geo.position), `${m.id} ${l.id}`).toBe(true);
        });
      }
    }
  });
  it('眨眼會閉上、再張開；說話頭尾接得起來', () => {
    expect(blinkAt(0, 3)).toBe(1);
    expect(blinkAt(0.62, 3)).toBe(0);
    expect(talkAt(0, 3)).toBeCloseTo(talkAt(1, 3), 5);
  });
});

describe('頭髮', () => {
  it('鬍子：每一種都長得出來、在臉的下半部；戴帽子也還在', () => {
    for (const beard of BEARDS) {
      const a = sampleAvatar('sage');
      a.hair.beard = beard;
      a.gear.hat.kind = 'witch';
      const tufts = locksOf(a, rigOf(a.body)).filter((l) => l.id.startsWith('beard:'));
      if (beard === 'none') {
        expect(tufts).toHaveLength(0);
        continue;
      }
      expect(tufts.length, beard).toBeGreaterThan(1);
      expect(new Set(tufts.map((l) => l.id)).size, beard).toBe(tufts.length);
      for (const l of tufts) {
        expect(finite(l.path.flat()), beard).toBe(true);
        /* 最上面到耳朵旁邊 */
        expect(l.path[0]?.[1], beard).toBeLessThan(9);
        /* 左右對稱：另一邊也有 */
        const [x = 0, y = 0] = l.path[0] ?? [];
        const other = tufts.some(({ path: [p] }) => p && Math.hypot(p[0] + x, p[1] - y) < 0.05);
        expect(other, `${beard} ${l.id}`).toBe(true);
      }
    }
  });
  it('改過的頭髮存檔再打開還在', () => {
    const d = initialDoc();
    const ids = locksOf(d.now, rigOf(d.now.body)).map((l) => l.id);
    for (const id of ids) d.now.edits[id] = { cut: 0.5 };
    const back = normalize(JSON.parse(JSON.stringify(d)));
    expect(Object.keys(back.now.edits)).toEqual(ids);
  });
  it('每一種都做得出來，編號不重複', () => {
    const try1 = (more: Partial<Avatar['hair']>, name: string) => {
      const a = plainAvatar();
      Object.assign(a.hair, more);
      const locks = locksOf(a, rigOf(a.body));
      expect(new Set(locks.map((l) => l.id)).size, name).toBe(locks.length);
      for (const m of hairMeshes(locks, headModel(a.head)))
        expect(finite(m.geo.position), name).toBe(true);
      return locks.length;
    };
    for (const front of FRONTS) try1({ front }, `front ${front}`);
    for (const side of SIDES_HAIR) try1({ side }, `side ${side}`);
    for (const back of BACKS_HAIR) try1({ back }, `back ${back}`);
    for (const tail of TAILS) try1({ tail }, `tail ${tail}`);
    for (const ahoge of AHOGES) try1({ ahoge }, `ahoge ${ahoge}`);
    expect(try1({ front: 'soft', back: 'long' }, 'all')).toBeGreaterThan(20);
  });
  it('剪短、變長、搬動、拿掉；換長短之後改過的還在', () => {
    const a = plainAvatar();
    const rig = rigOf(a.body);
    const [l] = locksOf(a, rig);
    if (!l) throw new Error('沒有頭髮');
    const long = pathLength(l.path);
    expect(pathLength(applyEdit(l, { cut: 0.5 })?.path ?? [])).toBeCloseTo(long / 2, 0);
    expect(pathLength(applyEdit(l, { cut: 1.5 })?.path ?? [])).toBeGreaterThan(long * 1.3);
    expect(applyEdit(l, { gone: true })).toBeNull();
    const move = Array.from({ length: 5 }, (_, i): [number, number, number] => [i, 0, 0]);
    const moved = applyEdit(l, { move })?.path.at(-1);
    expect((moved?.[0] ?? 0) - (l.path.at(-1)?.[0] ?? 0)).toBeCloseTo(4, 1);
    a.edits[l.id] = { color: '#ff0000' };
    a.hair.frontLength = 130;
    expect(locksOf(a, rig).find((v) => v.id === l.id)?.color).toBe('#ff0000');
  });
});

describe('衣服', () => {
  const bare = (): Avatar => {
    const a = plainAvatar();
    a.outfit.outer.kind = 'none';
    Object.assign(a.outfit, {
      socks: 'none',
      shoes: 'none',
      gloves: 'none',
      tie: 'none',
      waist: 'none',
    });
    return a;
  };
  const each = <V extends string>(
    name: string,
    list: readonly V[],
    set: (a: Avatar, v: V) => void,
  ) =>
    it(`${name}：每一種都做得出來`, () => {
      for (const v of list) {
        const a = bare();
        set(a, v);
        expect(sound(a, `${name} ${v}`)).toBeGreaterThan(300);
      }
    }, 90_000);
  each('袖子', SLEEVES, (a, v) => void Object.assign(a.outfit.top, { on: true, sleeve: v }));
  each('領子', COLLARS, (a, v) => void Object.assign(a.outfit.top, { on: true, collar: v }));
  each('下身', BOTTOMS, (a, v) => void Object.assign(a.outfit.bottom, { kind: v }));
  each('外套', OUTERS, (a, v) => void Object.assign(a.outfit.outer, { kind: v }));
  each('鞋子', SHOES, (a, v) => void Object.assign(a.outfit, { shoes: v }));
  each('襪子', SOCKS, (a, v) => void Object.assign(a.outfit, { socks: v }));
  each('手套', GLOVES, (a, v) => void Object.assign(a.outfit, { gloves: v }));
  each('領口', TIES, (a, v) => void Object.assign(a.outfit, { tie: v }));
  each('腰間', WAISTS, (a, v) => void Object.assign(a.outfit, { waist: v }));
  it('機能配件：配長褲、裙子、大衣、羽織、落肩外套都貼在手腳上', () => {
    for (const [bottom, outer] of [
      ['slim', 'none'],
      ['pleated', 'coat'],
      ['wide', 'haori'],
      ['shorts', 'drop'],
    ] as const) {
      const a = bare();
      a.outfit.bottom.kind = bottom;
      a.outfit.outer.kind = outer;
      a.outfit.kit = [...KITS];
      sound(a, `${bottom} ${outer}`);
      const parts = dressUp({ body: a.body, outfit: a.outfit }, true).clothes.filter(
        (c) => c.slot === 'kit',
      );
      const ids = parts.flatMap((c) => c.parts.map((p) => p.id.split(':')[1]));
      /* 腿上的可能整個被長大衣蓋住 */
      for (const id of ['badge', 'cord', 'strap', 'knee'])
        if (outer !== 'coat' || id === 'badge' || id === 'cord') expect(ids, outer).toContain(id);
      for (const p of parts.flatMap((c) => c.parts))
        for (const v of p.geo.position) expect(Math.abs(v), p.id).toBeLessThan(200);
    }
    const only = bare();
    only.outfit.kit = ['knees'] satisfies Kit[];
    const w = dressUp({ body: only.body, outfit: only.outfit }, true);
    expect(w.clothes.filter((c) => c.slot === 'kit')).toHaveLength(1);
  }, 60_000);
  it('每一種體型都穿得上去', () => {
    for (const b of BUILDS) {
      const a = sampleAvatar('school');
      a.body = { ...b.body };
      expect(sound(a, b.id)).toBeGreaterThan(1000);
    }
  }, 60_000);
});

describe('姿勢與骨架', () => {
  it('每一根手指的指尖都跟著自己的最後一節，張開的大拇指也是', () => {
    const rig = rigOf(plainAvatar().body);
    const bind = binder(rig);
    for (const side of ['L', 'R'] as const) {
      const { p, q } = rig.place[`hand${side}`];
      for (const [digit, chain] of Object.entries(fingerBones(FLAT, side))) {
        const tip = (chain[2]?.b.clone() ?? p.clone())
          .multiplyScalar(rig.body.hand / 100)
          .applyQuaternion(q)
          .add(p);
        const on = bind.hand(side, tip.x, tip.y, tip.z);
        const own = on.find(([b]) => b === boneOf(`${digit}2${side}`))?.[1] ?? 0;
        expect(own, `${digit}${side}`).toBeGreaterThan(0.95);
      }
    }
  });
  it('站著時腳在地上，身高和設定差不多', () => {
    for (const b of BUILDS) {
      const st = stanceOf('natural');
      const m = matricesOf(standFor(st, b.body, 'none'), st, b.body);
      expect(m).toHaveLength(BONES.length);
      const y = (name: string) => m[BONES.findIndex((v) => v.name === name)]?.elements[13] ?? 0;
      expect(y('footL'), b.id).toBeGreaterThan(0);
      expect(y('footL'), b.id).toBeLessThan(b.body.height * 0.12);
      expect(y('head'), b.id).toBeLessThan(b.body.height);
      expect(y('head'), b.id).toBeGreaterThan(b.body.height * 0.5);
    }
  });
});

describe('3D 檔', () => {
  it('會搖的一串：權重加起來是 1，尾端跟著最後一節', () => {
    for (let s = 0; s <= 1; s += 0.05) {
      const w = onChain(2, 6, s);
      expect(w.reduce((a, b) => a + b[1], 0)).toBeCloseTo(1, 6);
      for (const [k] of w) expect(k - CHAIN - 32).toBeLessThan(5);
    }
    expect(onChain(0, 6, 1)).toEqual([[CHAIN + 4, 1]]);
  });
  it('裙子一圈八串：前面跟著大腿，左右對稱', () => {
    const ring: number[] = [];
    for (let j = 0; j <= 10; j++)
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const r = 14 + j * 1.5;
        ring.push(Math.sin(a) * r, 90 - j * 4, Math.cos(a) * r);
      }
    const s = skirtSprings(Float32Array.from(ring), 90, 0);
    if (!s) throw new Error('沒有裙子');
    expect(s.chains).toHaveLength(8);
    const [left, right] = [s.chains[0], s.chains[7]];
    expect(BONES[left?.bone ?? 0]?.name).toBe('thighL');
    expect(BONES[right?.bone ?? 0]?.name).toBe('thighR');
    expect(BONES[s.chains[3]?.bone ?? 0]?.name).toBe('hips');
    expect(left?.joints.at(-1)?.[0]).toBeCloseTo(-(right?.joints.at(-1)?.[0] ?? 0), 3);
    const w = s.bind(0, 60, 25, [[0, 1]]);
    expect(w.reduce((a, b) => a + b[1], 0)).toBeCloseTo(1, 6);
    expect(skirtSprings(new Float32Array(0), 90, 0)).toBeNull();
  });
  it('GLB：檔頭、長度、對齊；沒有動的位移共用一份', () => {
    const g = new GltfWriter();
    g.floats(Float32Array.from([0, 0, 0, 1, 2, 3]), 'VEC3', true);
    g.indices(Uint32Array.from([0, 1, 0]), 2);
    const [a, b] = [g.shift(new Float32Array(6)), g.shift(new Float32Array(6))];
    expect(a).toBe(b);
    const bytes = g.finish({ asset: { version: '2.0' } });
    const v = new DataView(bytes.buffer);
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('glTF');
    expect(v.getUint32(8, true)).toBe(bytes.length);
    const size = v.getUint32(12, true);
    expect(size % 4).toBe(0);
    const json = JSON.parse(new TextDecoder().decode(bytes.slice(20, 20 + size)));
    expect(json.accessors[0]).toMatchObject({ count: 2, min: [0, 0, 0], max: [1, 2, 3] });
    expect(json.bufferViews.every((w: { byteOffset: number }) => w.byteOffset % 4 === 0)).toBe(
      true,
    );
    expect(v.getUint32(20 + size, true)).toBe(json.buffers[0].byteLength);
  });
});
