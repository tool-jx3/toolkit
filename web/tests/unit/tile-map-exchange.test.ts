/** 圖塊地圖編輯器：讀 Tiled（.tmj、.tmx、.tsx）與 LDtk、存成 Tiled 再讀回來、照範例長滿 */
import { zlibSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { grow, learn } from '@/core/wfc';
import {
  atlasCols,
  atlasParts,
  buildMap,
  ExchangeError,
  imagesOf,
  MissingFiles,
  mapKind,
  readMap,
  tiledJson,
  turnOf,
} from '@/tools/tile-map/model/exchange';
import { applyGrow, boxOf, planGrow } from '@/tools/tile-map/model/growFrom';
import { placed, placeParts } from '@/tools/tile-map/model/large';
import { createMap } from '@/tools/tile-map/model/map';
import type { Cell, TileDef, TileMap } from '@/tools/tile-map/model/types';
import { readXml } from '@/tools/tile-map/model/xml';

const enc = (s: string) => new TextEncoder().encode(s);
const none = () => undefined;
const FALLBACK = { name: '地圖', background: '#000000' };
const def = (s: number, n: number, span?: [number, number]): TileDef => ({
  id: `c${s}-${n}`,
  name: `${n}`,
  src: 'x',
  rect: [n * 16, 0, 16, 16],
  pixel: true,
  set: 'custom-x',
  ...(span ? { span } : {}),
});
const H = 0x80000000;
const V = 0x40000000;
const D = 0x20000000;
const tmj = (more: object, layer: object) =>
  enc(
    JSON.stringify({
      type: 'map',
      orientation: 'orthogonal',
      width: 4,
      height: 4,
      tilewidth: 16,
      tileheight: 16,
      tilesets: [
        {
          firstgid: 1,
          name: '地',
          image: '../art/ground.png',
          tilewidth: 16,
          tileheight: 16,
          columns: 4,
        },
        { firstgid: 17, name: '大', image: 'big.png', tilewidth: 32, tileheight: 32, columns: 2 },
      ],
      layers: [{ type: 'tilelayer', name: '地面', width: 4, height: 4, opacity: 0.7, ...layer }],
      ...more,
    }),
  );
const DATA = [1, 2 + H, 3 + V, 4 + D, 1 + H + D, 0, 0, 0, 0, 0, 17, 0, 0, 0, 0, 5];

describe('Tiled', () => {
  it('翻轉的三個旗標換成先左右翻、再順時針轉', () => {
    expect(turnOf(false, false, false)).toEqual({ r: 0, f: false });
    expect(turnOf(true, false, false)).toEqual({ r: 0, f: true });
    expect(turnOf(false, true, false)).toEqual({ r: 2, f: true });
    expect(turnOf(true, true, false)).toEqual({ r: 2, f: false });
    /* Tiled 的順時針 90°＝沿對角線翻再左右翻 */
    expect(turnOf(true, false, true)).toEqual({ r: 1, f: false });
    expect(turnOf(false, true, true)).toEqual({ r: 3, f: false });
  });
  it('.tmj：圖塊組、編號、不透明度', () => {
    const m = readMap(tmj({ backgroundcolor: '#80112233' }, { data: DATA }), '洞窟.tmj', none);
    expect(m).toMatchObject({ name: '洞窟', width: 4, height: 4, background: '#112233' });
    expect(m.tilesets.map((t) => t.span)).toEqual([
      [1, 1],
      [2, 2],
    ]);
    expect(m.layers[0]!.cells[4]).toEqual({ s: 0, n: 0, r: 1, f: false });
    expect(m.layers[0]!.cells[10]).toEqual({ s: 1, n: 0, r: 0, f: false });
    expect(imagesOf(m)).toEqual(['ground.png', 'big.png']);
    const map = buildMap(m, (s, n) => def(s, n, s ? [2, 2] : undefined), FALLBACK);
    expect(map.layers[0]!.opacity).toBe(0.75);
    /* 大圖塊從左下角往右上長 */
    expect([6, 7, 10, 11].map((i) => map.layers[0]!.cells[i]?.p)).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]);
  });
  it('base64＋zlib、分塊的無邊界地圖', () => {
    const bytes = new Uint8Array(new Uint32Array(DATA).buffer);
    const data = btoa(String.fromCharCode(...zlibSync(bytes)));
    const packed = readMap(
      tmj({}, { data, encoding: 'base64', compression: 'zlib' }),
      'a.tmj',
      none,
    );
    const plain = readMap(tmj({}, { data: DATA }), 'a.tmj', none);
    expect(packed.layers).toEqual(plain.layers);
    const chunked = readMap(
      tmj(
        { infinite: true },
        { data: undefined, chunks: [{ x: -8, y: 3, width: 4, height: 4, data: DATA }] },
      ),
      'a.tmj',
      none,
    );
    expect([chunked.width, chunked.height]).toEqual([4, 4]);
    expect(chunked.layers[0]!.cells).toEqual(plain.layers[0]!.cells);
    expect(() =>
      readMap(tmj({}, { data, encoding: 'base64', compression: 'zstd' }), 'a.tmj', none),
    ).toThrowError(new ExchangeError('zstd'));
  });
  it('.tmx 加外面的 .tsx：缺檔案時說缺哪個', () => {
    const tmx = enc(`<?xml version="1.0"?><!-- 註解 -->
<map orientation="orthogonal" width="5" height="4" tilewidth="16" tileheight="16" infinite="0">
 <tileset firstgid="1" source="sets/a&amp;b.tsx"/>
 <group name="底"><layer id="1" name="路" width="5" height="4" visible="0"><data encoding="csv">
0,0,0,0,0,
0,2147483650,1,0,0,
0,0,0,0,0,
0,0,0,0,3
</data></layer></group>
 <objectgroup name="人"/>
</map>`);
    expect(mapKind(tmx)).toBe('tiled');
    let need: string[] = [];
    try {
      readMap(tmx, 'x.tmx', none);
    } catch (e) {
      need = (e as MissingFiles).names;
    }
    expect(need).toEqual(['a&b.tsx']);
    const tsx = enc(
      '<tileset name="石頭" tilewidth="16" tileheight="16" spacing="1" margin="2" columns="3"><image source="stone.png" width="60" height="60"/></tileset>',
    );
    const m = readMap(tmx, 'x.tmx', (n) => (n === 'a&b.tsx' ? tsx : undefined));
    expect(m.tilesets[0]).toMatchObject({ name: '石頭', image: 'stone.png', gap: 1, margin: 2 });
    expect(m.layers[0]).toMatchObject({ name: '路', visible: false });
    expect(m.layers[0]!.cells[6]).toEqual({ s: 0, n: 1, r: 0, f: true });
    expect(m.notes).toEqual(['objects']);
  });
  it('不是方格、沒有圖塊、不是地圖', () => {
    expect(() =>
      readMap(tmj({ orientation: 'isometric' }, { data: DATA }), 'a', none),
    ).toThrowError(new ExchangeError('shape'));
    expect(() => readMap(tmj({}, { data: [0, 0] }), 'a', none)).toThrowError(
      new ExchangeError('empty'),
    );
    expect(() => readMap(enc('{"a":1}'), 'a', none)).toThrowError(new ExchangeError('format'));
    expect(readXml('<a><b></a>')).toBeNull();
  });
});

describe('LDtk', () => {
  const file = (levels: object[]) =>
    enc(
      JSON.stringify({
        __header__: { app: 'LDtk' },
        defs: {
          tilesets: [{ uid: 3, identifier: 'Cave', relPath: 'x/cave.png', tileGridSize: 16 }],
        },
        levels,
      }),
    );
  const layer = (more: object) => ({
    __identifier: 'Tiles',
    __type: 'Tiles',
    __gridSize: 16,
    __tilesetDefUid: 3,
    __opacity: 1,
    visible: true,
    gridTiles: [],
    autoLayerTiles: [],
    ...more,
  });
  it('圖層順序反過來、同一格疊兩張拆成兩層、翻轉', () => {
    const m = readMap(
      file([
        {
          identifier: 'L1',
          pxWid: 80,
          pxHei: 64,
          __bgColor: '#223344',
          layerInstances: [
            layer({ __identifier: '上', gridTiles: [{ px: [16, 0], t: 7, f: 2 }] }),
            layer({
              __identifier: '下',
              autoLayerTiles: [
                { px: [0, 0], t: 1, f: 0 },
                { px: [0, 0], t: 2, f: 1 },
              ],
            }),
          ],
        },
      ]),
      'w.ldtk',
      none,
    );
    expect(m).toMatchObject({ name: 'L1', width: 5, height: 4, background: '#223344' });
    expect(m.layers.map((l) => l.name)).toEqual(['下', '下 2', '上']);
    expect(m.layers[1]!.cells[0]).toEqual({ s: 0, n: 2, r: 0, f: true });
    expect(m.layers[2]!.cells[1]).toEqual({ s: 0, n: 7, r: 2, f: true });
  });
  it('關卡存在別的檔案', () => {
    const w = file([{ identifier: 'A', externalRelPath: 'w/A.ldtkl', layerInstances: null }]);
    expect(() => readMap(w, 'w.ldtk', none)).toThrowError(MissingFiles);
    const level = enc(
      JSON.stringify({
        identifier: 'A',
        pxWid: 64,
        pxHei: 64,
        layerInstances: [layer({ gridTiles: [{ px: [48, 48], t: 0, f: 0 }] })],
      }),
    );
    expect(readMap(w, 'w.ldtk', () => level).layers[0]!.cells[15]).toMatchObject({ n: 0 });
  });
});

/** 一張有轉向、翻轉、大圖塊的地圖 */
function mixed(): TileMap {
  const m = createMap(6, 5, '試', ['地', '牆', '物']);
  const cells: Cell[] = [...m.layers[0]!.cells];
  let i = 0;
  for (const r of [0, 1, 2, 3]) for (const f of [false, true]) cells[i++] = placed('kb:a', r, f);
  for (const [sx, sy, x, y] of placeParts([2, 1], 1, true))
    cells[(2 + y) * 6 + 3 + x] = { t: 'cbig', r: 1, f: true, i: 'q', p: [sx, sy] };
  return { ...m, layers: m.layers.map((l, k) => (k ? l : { ...l, cells })) };
}
describe('存成 Tiled', () => {
  it('讀回來每一格的圖塊、轉向、翻轉都一樣', () => {
    const map = mixed();
    const parts = atlasParts(map);
    expect(parts).toHaveLength(3);
    expect(atlasCols(parts.length)).toBe(2);
    const back = readMap(enc(tiledJson(map, '試-圖塊.png', 32)), '試.tmj', none);
    expect(imagesOf(back)).toEqual(['試-圖塊.png']);
    back.layers[0]!.cells.forEach((c, i) => {
      const o = map.layers[0]!.cells[i];
      expect(c && { t: parts[c.n]!.t, p: parts[c.n]!.p, r: c.r, f: c.f }).toEqual(
        o ? { t: o.t, p: o.p, r: o.r, f: o.f } : null,
      );
    });
  });
});

describe('照範例長滿', () => {
  const start = (): TileMap => {
    const m = createMap(24, 18, '試', ['地', '牆', '物']);
    const ground: Cell[] = [...m.layers[0]!.cells];
    const wall: Cell[] = [...m.layers[1]!.cells];
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 6; x++) {
        const at = (y + 4) * 24 + x + 5;
        ground[at] = placed(x % 3 === 0 ? 'kb:path' : 'kb:grass');
        if (y % 3 === 1 && x % 3) wall[at] = placed('kb:wall');
      }
    return {
      ...m,
      layers: [{ ...m.layers[0]!, cells: ground }, { ...m.layers[1]!, cells: wall }, m.layers[2]!],
    };
  };
  const box = (m: TileMap) =>
    boxOf(
      m.layers[0]!.cells.flatMap((c, i) => (c ? [i] : [])),
      m.width,
    )!;
  const run = (m: TileMap, empty: boolean) => {
    const plan = planGrow(m, [0, 1], box(m), empty);
    const k = learn(plan.sample, { size: 3, symmetry: 1, wrap: false });
    if (typeof k === 'string') throw new Error(k);
    return applyGrow(
      m,
      [0, 1],
      plan,
      grow(k, { width: m.width, height: m.height, seed: 3, fixed: plan.fixed }).cells,
    );
  };
  it('兩層一起長，範例留在原地，牆只會在草地上', () => {
    const m = start();
    expect(box(m)).toEqual({ x: 5, y: 4, w: 6, h: 6 });
    const r = run(m, false);
    expect(r.holes).toBe(0);
    const [g, w] = [r.map.layers[0]!.cells, r.map.layers[1]!.cells];
    expect(g.every(Boolean)).toBe(true);
    for (const [i, c] of w.entries()) if (c) expect(g[i]!.t).toBe('kb:grass');
    for (const [i, c] of m.layers[0]!.cells.entries()) if (c) expect(g[i]).toBe(c);
  });
  it('只長在空的格子：原本的東西不動', () => {
    const m = start();
    const cells = [...m.layers[0]!.cells];
    cells[0] = placed('kb:lava');
    const r = run({ ...m, layers: m.layers.map((l, i) => (i ? l : { ...l, cells })) }, true);
    expect(r.map.layers[0]!.cells[0]?.t).toBe('kb:lava');
  });
  it('大圖塊：湊得齊的給編號，湊不齊的拿掉', () => {
    const m = createMap(6, 4, '試', ['地', '牆', '物']);
    const kinds: Cell[][] = [
      [null],
      [{ t: 'big', r: 0, f: false, i: 'a', p: [0, 0] }],
      [{ t: 'big', r: 0, f: false, i: 'a', p: [1, 0] }],
    ];
    const n = 24;
    const cells = new Array<number>(n).fill(0);
    cells[1] = 1;
    cells[2] = 2;
    cells[9] = 1;
    cells[23] = 2;
    const plan = {
      sample: { width: 1, height: 1, cells: [0] },
      kinds,
      fixed: new Array<number>(n).fill(-1),
      keep: new Array<boolean>(n).fill(false),
    };
    const out = applyGrow(m, [0], plan, cells).map.layers[0]!.cells;
    expect(out[1]!.i).toBeTruthy();
    expect(out[1]!.i).toBe(out[2]!.i);
    expect([out[9], out[23]]).toEqual([null, null]);
  });
});
