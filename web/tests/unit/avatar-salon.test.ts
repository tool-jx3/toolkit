/** 立體捏角色的美容院：綁、整頭染、髮飾、剪齊、日本髮。規格 docs/refactor/specs/avatar-studio.md 第 6 節 F43～F45。 */
import { describe, expect, it } from 'vitest';
import { type Avatar, plainAvatar } from '@/tools/avatar-studio/avatar';
import { pluck } from '@/tools/avatar-studio/barber';
import { sampleAvatar } from '@/tools/avatar-studio/characters';
import { TRINKETS } from '@/tools/avatar-studio/gear';
import {
  applyEdit,
  type HairMesh,
  hairMeshes,
  type Lock,
  pathLength,
  ROOT_PART,
  type V3,
} from '@/tools/avatar-studio/hair';
import { headModel } from '@/tools/avatar-studio/head';
import { hairParts, locksOf, trinketSpot } from '@/tools/avatar-studio/look';
import { initialDoc, normalize } from '@/tools/avatar-studio/model';
import { rigOf } from '@/tools/avatar-studio/rig';
import {
  colored,
  freshId,
  GRABS,
  grabbed,
  knotted,
  LONG_BACKS,
  LOOKS,
  MAX_TIES,
  MAX_TRINKETS,
  plainTie,
  TIE_KINDS,
  type Tie,
} from '@/tools/avatar-studio/salon';
import { TAILS } from '@/tools/avatar-studio/strands';
import * as L from '@/tools/avatar-studio/strings';
import { thumbUrl } from '@/tools/avatar-studio/thumbs';

const finite = (list: readonly Lock[]) => list.every((l) => l.path.flat().every(Number.isFinite));
const scene = (change?: (a: Avatar) => void) => {
  const a = plainAvatar();
  a.hair.back = LONG_BACKS[0] as Avatar['hair']['back'];
  a.hair.tail = 'none';
  change?.(a);
  const rig = rigOf(a.body);
  return { a, rig, head: headModel(a.head), locks: locksOf(a, rig) };
};
const tie = (over: Partial<Tie>): Tie => ({
  ...plainTie(),
  id: 't0',
  at: [0, 0, -1],
  locks: [],
  ...over,
});

describe('綁頭髮', () => {
  it('每一種綁法、每一種抓法：抓走的不見了，換成綁好的，沒有壞掉的數字', () => {
    const { a, rig, head, locks } = scene();
    for (const grab of GRABS) {
      const ids = grabbed(locks, grab, head);
      expect(ids.length, grab).toBeGreaterThan(2);
      for (const kind of TIE_KINDS) {
        a.ties = [tie({ kind, locks: ids })];
        const now = locksOf(a, rig);
        const left = new Set(now.map((l) => l.id));
        expect(
          ids.some((v) => left.has(v)),
          `${grab} ${kind}`,
        ).toBe(false);
        expect(now.filter((l) => l.id.startsWith('tie:t0')).length).toBeGreaterThan(3);
        expect(left.size, `${grab} ${kind}`).toBe(now.length);
        expect(finite(now), `${grab} ${kind}`).toBe(true);
      }
    }
  });
  it('瀏海以外、左半邊、右半邊抓得對', () => {
    const { head, locks } = scene();
    expect(grabbed(locks, 'rear', head).some((v) => v.startsWith('front'))).toBe(false);
    const [l, r] = [grabbed(locks, 'left', head), grabbed(locks, 'right', head)];
    expect(l.some((v) => r.includes(v))).toBe(false);
    expect(Math.abs(l.length - r.length)).toBeLessThan(3);
  });
  it('越緊越細，越長越長', () => {
    const { a, rig, head, locks } = scene();
    const ids = grabbed(locks, 'rear', head);
    const rope = (over: Partial<Tie>) => {
      a.ties = [tie({ kind: 'braid', locks: ids, ...over })];
      return locksOf(a, rig).filter((l) => l.rope);
    };
    const width = (list: Lock[]) => Math.max(...list.map((l) => l.width));
    const long = (list: Lock[]) => pathLength(list[0]?.rope?.path as V3[]);
    expect(width(rope({ tight: 100 }))).toBeLessThan(width(rope({ tight: 0 })) * 0.9);
    expect(long(rope({ length: 60 }))).toBeLessThan(long(rope({ length: 120 })) * 0.7);
  });
  it('換一種髮型：抓過的還在就照樣綁，都不在了就當作沒綁', () => {
    const { a, rig } = scene();
    const plain = locksOf(a, rig).length;
    a.ties = [tie({ locks: ['nothing'] })];
    expect(locksOf(a, rig)).toHaveLength(plain);
  });
  it('現成的綁法都做得出來，每一種至少有一條髮圈或盤起來', () => {
    for (const look of LOOKS) {
      const { a, rig, head, locks } = scene();
      a.ties = knotted(look.id, locks, head);
      expect(a.ties.length, look.name).toBeGreaterThan(0);
      const now = locksOf(a, rig);
      expect(finite(now), look.name).toBe(true);
      expect(now.some((l) => l.id.startsWith('tie:'))).toBe(true);
    }
  });
});

describe('整頭染與剪齊', () => {
  it('挑染的成數越高染越多，自己染過的不動，左右各半只染一邊', () => {
    const { head, locks } = scene();
    const count = (amount: number) =>
      colored(locks, { kind: 'streak', color: '#112233', amount }, head).filter(
        (l) => l.color === '#112233',
      ).length;
    expect(count(10)).toBeLessThan(count(70));
    const mine = locks.map((l, i) => (i ? l : { ...l, color: '#ff0000' }));
    const half = colored(mine, { kind: 'half', color: '#112233', amount: 30 }, head);
    expect(half[0]?.color).toBe('#ff0000');
    for (const l of half.filter((v) => v.color === '#112233'))
      expect(Math.max(...l.path.map((p) => p[0]))).toBeGreaterThan(0);
  });
  it('內層染：朝裡面那一面分開上色，兩面合起來和原本一樣多', () => {
    const { head, locks } = scene();
    const faces = (list: readonly Lock[]) =>
      hairMeshes(list, head).reduce((n, m) => n + m.geo.index.length / 3, 0);
    const both = colored(locks, { kind: 'inner', color: '#112233', amount: 30 }, head);
    expect(hairMeshes(both, head).some((m) => m.color === '#112233')).toBe(true);
    expect(faces(both)).toBe(faces(locks));
  });
  it('髮根：長的短的都染一樣長，編起來的那一段不染', () => {
    const { head } = scene();
    const down = (to: number, more: Partial<Lock> = {}): Lock => ({
      id: 'x',
      path: [0, 0.5, 1].map((t) => [0, 20 - t * to, 0.1] as V3),
      width: 2,
      thick: 1,
      tip: 0.5,
      root: 0.5,
      belly: 0.5,
      ...more,
    });
    const vs = (l: Lock) => {
      const [mesh] = hairMeshes([l], head, 6) as [HairMesh];
      const { uv, position } = mesh.geo;
      return Array.from({ length: uv.length / 2 }, (_, i) => ({
        far: 20 - (position[i * 3 + 1] as number),
        v: uv[i * 2 + 1] as number,
      }));
    };
    for (const to of [16, 48]) {
      const dark = vs(down(to)).filter((p) => p.v < ROOT_PART);
      expect(Math.max(...dark.map((p) => p.far))).toBeLessThan(7);
      expect(Math.max(...dark.map((p) => p.far))).toBeGreaterThan(3);
    }
    const plait = vs(down(16, { rope: { name: 'r', path: down(16).path, a: 0, b: 1 } }));
    expect(Math.min(...plait.map((p) => p.v))).toBeGreaterThanOrEqual(ROOT_PART);
  });
  it('剪齊的尾端是平的：最後一圈還有寬度', () => {
    const { head, locks } = scene();
    const l = locks.find((v) => v.id.startsWith('back')) as Lock;
    const wide = (v: Lock) => {
      const p = hairMeshes([v], head)[0]?.geo.position as Float32Array;
      const end = Array.from(p.slice(-27));
      return Math.hypot(...[0, 1, 2].map((k) => (end[k] as number) - (end[12 + k] as number)));
    };
    const cut = applyEdit(l, { cut: 0.6, blunt: true }) as Lock;
    expect(wide(cut)).toBeGreaterThan(l.width * 0.6);
    expect(wide(applyEdit(l, { cut: 0.6 }) as Lock)).toBeLessThan(l.width * 0.2);
  });
});

describe('別在頭髮上的髮飾', () => {
  it('每一種都有形狀、名字、縮圖，跟著那一縷走', () => {
    for (const kind of TRINKETS) {
      expect(L.TRINKET_LABEL[kind]).toBeTruthy();
      expect(thumbUrl('trinket', kind), kind).toBeTruthy();
      const { a, rig, head, locks } = scene();
      const lock = locks.find((l) => l.id.startsWith('back')) as Lock;
      a.trinkets = [
        {
          id: 'p0',
          kind,
          lock: lock.id,
          t: 0.5,
          at: [0, 0, 0],
          out: [0, 0, 1],
          turn: 20,
          size: 100,
          a: '#ff0000',
          b: '#ffffff',
          pair: '',
        },
      ];
      const built = hairParts(a, rig);
      expect(built.pinned.length, kind).toBeGreaterThan(0);
      for (const { part } of built.pinned)
        expect(Array.from(part.geo.position).every(Number.isFinite), kind).toBe(true);
      const spot = trinketSpot(a.trinkets[0] as Avatar['trinkets'][number], built.locks, head);
      expect(spot.lock?.id).toBe(lock.id);
    }
  });
  it('那一縷不見了：留在原本的位置', () => {
    const { head, locks } = scene();
    const spot = trinketSpot({ lock: 'gone', t: 0.5, at: [3, 4, 5], out: [0, 0, 1] }, locks, head);
    expect(spot.p).toEqual([3, 4, 5]);
    expect(spot.lock).toBeNull();
  });
  it('拿掉自己加的一縷：後面的重新編號，綁過的、別在上面的跟著改', () => {
    const { a } = scene();
    const one = (id: string): Lock => ({
      id,
      path: [
        [0, 12, 0],
        [0, 6, -9],
        [0, 0, -10],
      ],
      width: 2,
      thick: 1,
      tip: 0.5,
      root: 0.5,
      belly: 0.5,
    });
    a.extra = [one('my0'), one('my1')];
    a.ties = [tie({ locks: ['my0', 'my1'] })];
    a.trinkets = [
      {
        id: 'p0',
        kind: 'star',
        lock: 'my1',
        t: 0.5,
        at: [0, 0, 0],
        out: [0, 0, 1],
        turn: 0,
        size: 100,
        a: '#ff0000',
        b: '#ffffff',
        pair: '',
      },
    ];
    pluck(a, 'my0');
    expect(a.ties[0]?.locks).toEqual(['my0']);
    expect(a.trinkets[0]?.lock).toBe('my0');
  });
});

describe('日本髮與存檔', () => {
  it('桃割、勝山髻：有盤起來的頭髮，也有布，沒有壞掉的數字', () => {
    for (const tail of ['momoware', 'katsuyama'] as const) {
      expect(TAILS).toContain(tail);
      expect(thumbUrl('tail', tail)).toBeTruthy();
      const { locks } = scene((a) => {
        Object.assign(a.hair, { tail, front: 'none', side: 'none', back: 'none', wave: 0 });
      });
      expect(finite(locks)).toBe(true);
      expect(locks.some((l) => l.color?.startsWith('band'))).toBe(true);
    }
  });
  it('存起來再打開一樣；壞掉的、太多的、舊的檔案都打得開', () => {
    const doc = initialDoc();
    const { locks, head } = scene();
    doc.now = sampleAvatar('student');
    doc.now.ties = knotted('loose', locks, head);
    doc.now.dye = { kind: 'inner', color: '#4fa8e8', amount: 40 };
    const back = normalize(JSON.parse(JSON.stringify(doc)));
    expect(back.now.ties).toEqual(doc.now.ties);
    expect(back.now.dye).toEqual(doc.now.dye);
    const bad = JSON.parse(JSON.stringify(doc));
    bad.now.ties = Array.from({ length: 50 }, () => ({ id: 3, at: 'x', locks: [1, 'back:a1'] }));
    bad.now.trinkets = Array.from({ length: 90 }, () => ({ kind: 'nope', at: [Number.NaN] }));
    bad.now.dye = 'red';
    const safe = normalize(bad);
    expect(safe.now.ties.length).toBeLessThanOrEqual(MAX_TIES);
    expect(safe.now.trinkets.length).toBeLessThanOrEqual(MAX_TRINKETS);
    expect(safe.now.dye.kind).toBe('none');
    expect(finite(locksOf(safe.now, rigOf(safe.now.body)))).toBe(true);
    const old = JSON.parse(JSON.stringify(doc));
    for (const k of ['ties', 'dye', 'trinkets']) delete old.now[k];
    expect(normalize(old).now.ties).toEqual([]);
  });
  it('編號不會重複', () => {
    expect(freshId('t', [{ id: 't0' }, { id: 't2' }])).toBe('t1');
  });
});
