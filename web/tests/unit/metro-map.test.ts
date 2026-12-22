/** 路線圖：走線的角度、並排、站名避讓、玩家版不洩漏、站號、搭車、一次加站、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import { pictureSvg } from '@/core/vector';
import { bendPoints, findRoute, layoutMap, numberStations, type P } from '@/tools/metro-map/layout';
import {
  addLine,
  appendNames,
  BENDS,
  CELL,
  initialDoc,
  linkStation,
  type MetroDoc,
  removeStation,
  segKey,
  tool,
} from '@/tools/metro-map/model';
import { mapPicture, signPicture, stripPicture } from '@/tools/metro-map/picture';

const octilinear = (a: P, b: P) => {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return dx < 0.01 || dy < 0.01 || Math.abs(dx - dy) < 0.01;
};

describe('走線', () => {
  it('每一種轉彎都從頭接到尾，而且只有水平、垂直與 45 度', () => {
    for (const [x, y] of [
      [5, 2],
      [-3, 7],
      [4, -4],
      [-6, -1],
      [0, 3],
    ] as const)
      for (const k of BENDS) {
        const pts = bendPoints({ x: 0, y: 0 }, { x, y }, k);
        expect(pts[0]).toEqual({ x: 0, y: 0 });
        expect(pts[pts.length - 1]).toEqual({ x, y });
        if (k !== 'direct')
          for (let i = 0; i + 1 < pts.length; i++)
            expect(octilinear(pts[i]!, pts[i + 1]!)).toBe(true);
      }
  });
  it('範例的每一段都是 8 個方向，手動指定的轉彎會照用', () => {
    const d = initialDoc();
    for (const s of layoutMap(d, 'gm').segments)
      for (let i = 0; i + 1 < s.pts.length; i++)
        expect(octilinear(s.pts[i]!, s.pts[i + 1]!)).toBe(true);
    const k = segKey('s7', 's6');
    d.bends[k] = 'direct';
    expect(layoutMap(d, 'gm').segments.find((s) => s.key === k)?.pts).toHaveLength(2);
  });
  it('共用一段的兩條線並排，距離一致、不重疊', () => {
    const d = initialDoc();
    const m = layoutMap(d, 'gm');
    const shared = m.segments.find((s) => s.key === segKey('s7', 's8'))!;
    expect(shared.lines).toEqual(['l1', 'l4']);
    const at = (id: string) => m.lines.find((l) => l.line.id === id)!.pts;
    const ys = ['l1', 'l4'].map((id) => at(id).find((p) => Math.abs(p.x - 29 * CELL) < 1)!.y);
    expect(Math.abs(ys[0]! - ys[1]!)).toBeGreaterThan(d.lineWidth);
  });
  it('兩條線反方向經過同一段，也不會畫在一起', () => {
    const d = initialDoc();
    d.lines[3]!.stops.reverse();
    const m = layoutMap(d, 'gm');
    const dots = m.stations.find((s) => s.station.id === 's8')!.dots;
    expect(dots).toHaveLength(2);
    expect(Math.hypot(dots[0]!.p.x - dots[1]!.p.x, dots[0]!.p.y - dots[1]!.p.y)).toBeGreaterThan(5);
  });
});

describe('玩家版', () => {
  const svg = (d: MetroDoc, v: 'pl' | 'gm') => pictureSvg(mapPicture(d, v).picture);
  it('不存在的站、線與筆記只在主持人版', () => {
    const d = initialDoc();
    for (const t of ['零號月台', '水底', '末班線', '織布機', '主持人']) {
      expect(svg(d, 'gm')).toContain(t);
      expect(svg(d, 'pl')).not.toContain(t);
    }
    d.lines[4]!.state = 'open';
    d.phantom = 'smudge';
    expect(svg(d, 'pl')).toContain('■■■■');
    expect(svg(d, 'pl')).not.toContain('零號月台');
    d.phantom = 'show';
    expect(svg(d, 'pl')).toContain('零號月台');
  });
  it('站號不因為藏起來的站而跳號；快車不停的站不編號', () => {
    const d = initialDoc();
    d.lines[0]!.stops.splice(2, 0, 's18');
    const n = numberStations(d);
    expect(n.get('l1')?.get('s18')).toBe('R??');
    expect(n.get('l1')?.get('s3')).toBe('R03');
    expect(n.get('l4')?.has('s6')).toBe(false);
    expect(n.get('l4')?.get('s9')).toBe('A03');
  });
  it('頭尾是不存在的站時，玩家版的線不會伸出去', () => {
    const d = initialDoc();
    d.lines[0]!.stops.push('s18');
    const l = layoutMap(d, 'pl').lines.find((x) => x.line.id === 'l1')!;
    const end = l.pts[l.pts.length - 1]!;
    expect(end.x).toBeCloseTo(33 * CELL, 0);
  });
  it('車廂路線條與站名牌也照同樣的規則，沒有線時不會壞', () => {
    const d = initialDoc();
    d.lines[0]!.stops.splice(5, 0, 's18');
    const strip = (v: 'pl' | 'gm') => pictureSvg(stripPicture(d, v)).replace(/<[^>]+>/g, '');
    expect(strip('gm')).toContain('零號月台');
    expect(strip('pl')).not.toContain('零號月台');
    expect(pictureSvg(signPicture(d, 'pl'))).toContain('電影街');
    expect(pictureSvg(signPicture(d, 'gm'))).toContain('零號月台');
    const none = { ...d, lines: [], stations: [] };
    for (const p of [
      stripPicture(none, 'gm'),
      signPicture(none, 'gm'),
      mapPicture(none, 'gm').picture,
    ])
      expect(p.width).toBeGreaterThan(0);
  });
});

it('站名：範例裡彼此不重疊', () => {
  const texts = mapPicture({ ...initialDoc(), numbers: false }, 'gm').picture.items.find(
    (x) => x.type === 'group',
  );
  const names = (texts?.type === 'group' ? texts.items : []).flatMap((x) =>
    x.type === 'text' && x.size === 18 ? [x] : [],
  );
  expect(names.length).toBe(19);
  const box = names.map((t) => {
    const w = [...t.text].length * 18;
    return {
      x: t.anchor === 'end' ? t.x - w : t.anchor === 'middle' ? t.x - w / 2 : t.x,
      y: t.y - 9,
      w,
      h: 18,
    };
  });
  for (let i = 0; i < box.length; i++)
    for (let j = i + 1; j < box.length; j++) {
      const [a, b] = [box[i]!, box[j]!];
      const hit = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      expect(hit, `${names[i]!.text} × ${names[j]!.text}`).toBe(false);
    }
});

describe('搭車', () => {
  const show = (d: MetroDoc, a: string, b: string, all = false) =>
    findRoute(d, a, b, all)?.map((l) => `${l.line.id}:${l.stops.join('>')}`);
  it('少轉乘優先、快車不停的站不能上車、環狀線走近的那邊', () => {
    const d = initialDoc();
    expect(show(d, 's1', 's7')).toEqual(['l1:s1>s2>s3>s4>s5>s6>s7']);
    expect(show(d, 's5', 's9')).toEqual(['l4:s5>s8>s9']);
    expect(show(d, 's12', 's3')).toEqual(['l3:s12>s3']);
    expect(show(d, 's7', 's16')?.length).toBe(2);
  });
  it('停用的站到不了；不存在的站要「算進去」才到得了', () => {
    const d = initialDoc();
    expect(show(d, 's10', 's11')).toBeUndefined();
    expect(show(d, 's10', 's12')).toEqual(['l2:s10>s12']);
    expect(show(d, 's5', 's19')).toBeUndefined();
    expect(show(d, 's5', 's19', true)).toEqual(['l5:s5>s18>s19']);
  });
});

describe('編輯', () => {
  it('一次加站：同名的接上變轉乘，其他不重疊、不出界', () => {
    const d = initialDoc();
    const l = addLine(d)!;
    const names = ['中央車站', ...Array.from({ length: 14 }, (_, i) => `第${i + 1}站`)];
    expect(appendNames(d, l, names, 'e', 4)).toBe(15);
    expect(l.stops[0]).toBe('s5');
    for (const s of d.stations) {
      expect(s.x).toBeLessThanOrEqual(d.cols);
      expect(s.y).toBeLessThanOrEqual(d.rows);
      for (const o of d.stations)
        if (o !== s)
          expect(Math.hypot(o.x - s.x, o.y - s.y), `${o.name} ${s.name}`).toBeGreaterThan(0.9);
    }
  });
  it('接線：接上、拿掉最後一站、點第一站變環狀；刪站時路線與轉彎一起清', () => {
    const d = initialDoc();
    const l = addLine(d)!;
    for (const s of ['s1', 's2', 's3', 's4', 's4', 's1']) linkStation(l, s);
    expect(l.stops).toEqual(['s1', 's2', 's3']);
    expect(l.loop).toBe(true);
    d.bends[segKey('s2', 's3')] = 'direct';
    removeStation(d, 's2');
    expect(l.stops).toEqual(['s1', 's3']);
    expect(d.bends).toEqual({});
  });
  it('讀回：壞掉的欄位補上、指到不存在的站拿掉', () => {
    const raw = JSON.parse(JSON.stringify(initialDoc()));
    raw.lines[0].stops.push('s999', 5);
    raw.stations[0].x = 9999;
    raw.lines[1].color = 'red';
    raw.bends = { 's1|s2': 'nope', 's2|s3': 'diag' };
    const d = tool.normalize(raw);
    expect(d.lines[0]!.stops).toHaveLength(8);
    expect(d.stations[0]!.x).toBe(d.cols);
    expect(d.lines[1]!.color).toMatch(/^#/);
    expect(d.bends).toEqual({ 's2|s3': 'diag' });
    expect(tool.normalize(null)).toEqual(initialDoc());
  });
});
