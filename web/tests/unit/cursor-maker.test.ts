/** 滑鼠游標產生器（docs/refactor/specs/cursor-maker.md）：存檔、每種零件都畫得出來、熱點、縮小、游標檔的格式、打包 */
import { gunzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { bounds } from '@/core/pixel/shrink';
import {
  type Card,
  FRAMES,
  figure,
  poseOf,
  renderFrame,
  type Scene,
} from '@/tools/cursor-maker/compose';
import {
  aniFile,
  cssFile,
  curFile,
  FILE_NAME,
  folderName,
  infFile,
  packFrames,
  schemeName,
  tarFile,
  X_NAMES,
  xcursorFile,
} from '@/tools/cursor-maker/formats';
import { frameSet } from '@/tools/cursor-maker/frames';
import { drawMascot } from '@/tools/cursor-maker/mascots';
import * as m from '@/tools/cursor-maker/model';
import { linuxPack, windowsCursor, windowsPack } from '@/tools/cursor-maker/pack';
import * as P from '@/tools/cursor-maker/parts';
import { N, Pix } from '@/tools/cursor-maker/pix';
import { pixelate } from '@/tools/cursor-maker/pixelate';
import { CHARACTERS, PALETTES, SCRIPTS, type ScriptId, STYLES } from '@/tools/cursor-maker/presets';
import { bitmapOf, resample, SIZES } from '@/tools/cursor-maker/raster';
import { CELLS } from '@/tools/cursor-maker/showcase';
import * as L from '@/tools/cursor-maker/strings';

const doc = m.initialDoc();
const scene: Scene = m.sceneOf(doc);
const print = (p: Pix) => p.data.join();
const filled = (d: Uint32Array) => d.reduce((n, v) => n + (v >>> 24 ? 1 : 0), 0);
/** 一份清單裡的每一種都畫得出來，而且彼此不同 */
function allDiffer(list: readonly string[], draw: (id: string) => Pix) {
  const seen = new Map<string, string>();
  for (const id of list) {
    const p = draw(id);
    expect(filled(p.data), id).toBeGreaterThan(0);
    const key = print(p);
    expect(seen.get(key), `${id} 和別的一樣`).toBeUndefined();
    seen.set(key, id);
  }
}
const NO_IMAGES = new Map();

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(doc));
    expect(m.tool.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    for (const raw of [bad, Object.fromEntries(Object.keys(doc).map((k) => [k, bad]))]) {
      const d = m.tool.normalize(raw);
      expect(m.tool.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(doc).sort());
      expect(filled(renderFrame(m.sceneOf(d), 'arrow', d.cards.arrow, 0).pix.data)).toBeGreaterThan(
        100,
      );
    }
  });
  it('單一游標自己的圖：清單裡有才留著', () => {
    const d = m.initialDoc();
    const image = { id: 'a1', name: '圖.png', width: 10, height: 10 };
    d.cards.busy.image = 'a1';
    expect(m.tool.normalize(d).cards.busy.image).toBeNull();
    d.extra.push(image);
    expect(m.tool.normalize(d).cards.busy.image).toBe('a1');
    expect(m.imageIds(d)).toEqual(['a1']);
  });
});

describe('零件', () => {
  const calm = m.makeCard({ pose: 'rest', move: 'still' });
  it.each(P.PART_KEYS)('%s 每一種都不同', (k) => {
    /* 沒有瀏海、短髮時，兩側與後面的頭髮才看得清楚 */
    const base: P.Look = { ...doc.look, hat: 'none', neck: 'none', bangs: 'short', back: 'short' };
    allDiffer(P.LISTS[k], (v) => figure({ ...base, [k]: v } as P.Look, doc.colors, calm, 0));
  });
  it('表情、姿勢、道具、旁邊的小符號每一種都不同', () => {
    allDiffer(P.FACES, (face) => figure(doc.look, doc.colors, { ...calm, face } as Card, 0));
    allDiffer(
      P.POSES.filter((x) => x !== 'auto'),
      (pose) => figure(doc.look, doc.colors, { ...calm, pose } as Card, 0),
    );
    allDiffer(P.PROPS, (prop) =>
      figure(doc.look, doc.colors, { ...calm, prop, pose: 'auto' } as Card, 0),
    );
    allDiffer(
      P.FXS,
      (fx) => renderFrame(scene, 'arrow', { ...calm, fx } as Card, 4, null, 'body').pix,
    );
  });
  it('拿著東西時手會跟著：前面的抱著、旁邊的舉起來', () => {
    expect(poseOf({ pose: 'auto', prop: 'book' })).toBe('hold');
    expect(poseOf({ pose: 'auto', prop: 'sword' })).toBe('raise');
    expect(poseOf({ pose: 'auto', prop: 'none' })).toBe('rest');
    expect(poseOf({ pose: 'wrap', prop: 'book' })).toBe('wrap');
  });
  it('每種動作都會動，不動的就不動；16 格接得起來', () => {
    for (const move of P.MOVES) {
      const all = Array.from({ length: FRAMES }, (_, t) =>
        print(renderFrame(scene, 'up', { ...calm, move } as Card, t, null, 'body').pix),
      );
      /* 眨眼也算會動，所以不動的只比眨眼以外的格子 */
      if (move === 'still') expect(new Set(all).size).toBeLessThanOrEqual(3);
      else expect(new Set(all).size, move).toBeGreaterThan(2);
      expect(
        print(renderFrame(scene, 'up', { ...calm, move } as Card, FRAMES, null, 'body').pix),
      ).toBe(all[0]);
    }
  });
  it('小臉每一種都不同', () => {
    allDiffer(
      P.MASCOTS.filter((x) => x !== 'none'),
      (id) => {
        const p = new Pix();
        drawMascot(p, id as P.MascotId, '#c08040', 31, 31, false);
        return p;
      },
    );
  });
  it('每個 id 都有名字，名字不重複', () => {
    for (const [ids, names] of [
      [P.ROLES, L.ROLE],
      [P.PROPS, L.PROP],
      [P.FACES, L.FACE],
      [P.MASCOTS, L.MASCOT],
      ...P.PART_KEYS.map((k) => [P.LISTS[k], L.PART[k].names] as const),
      ...(Object.keys(P.SYMBOL_LISTS) as P.SymbolKey[]).map(
        (k) => [P.SYMBOL_LISTS[k], L.SYMBOL[k].names] as const,
      ),
    ] as const) {
      const list = ids.map((id) => (names as Record<string, string>)[id]);
      expect(list.every(Boolean)).toBe(true);
      expect(new Set(list).size).toBe(ids.length);
    }
  });
});

describe('符號與熱點', () => {
  it.each(Object.keys(P.SYMBOL_LISTS) as P.SymbolKey[])('%s 每一種都不同', (k) => {
    const role = {
      arrow: 'arrow',
      hand: 'hand',
      busy: 'busy',
      text: 'text',
      sizer: 'ns',
      finish: 'arrow',
    } as const;
    allDiffer(
      P.SYMBOL_LISTS[k],
      (v) =>
        renderFrame(
          { ...scene, symbol: { ...scene.symbol, [k]: v } },
          role[k],
          doc.cards.arrow,
          3,
          null,
          'mark',
        ).pix,
    );
  });
  it('熱點就在符號上：17 個游標 × 每種箭頭與手', () => {
    for (const arrow of P.ARROWS)
      for (const hand of P.HANDS)
        for (const role of P.ROLES) {
          if (P.isSizeRole(role) || role === 'busy') continue;
          const { pix, hot } = renderFrame(
            { ...scene, symbol: { ...scene.symbol, arrow, hand } },
            role,
            doc.cards[role],
            0,
            null,
            'mark',
          );
          let near = false;
          for (let y = Math.max(0, hot[1] - 1); y <= hot[1] + 1; y++)
            for (let x = Math.max(0, hot[0] - 1); x <= hot[0] + 1; x++)
              if (pix.data[y * N + x]! >>> 24) near = true;
          expect(near, `${role} ${arrow} ${hand}`).toBe(true);
        }
  });
  it('箭頭類的熱點在左上角、縮放的在正中間', () => {
    for (const arrow of P.ARROWS) {
      const { hot } = renderFrame(
        { ...scene, symbol: { ...scene.symbol, arrow } },
        'arrow',
        doc.cards.arrow,
        0,
      );
      expect(Math.max(...hot), arrow).toBeLessThanOrEqual(2);
    }
    for (const role of P.SIZE_ROLES) {
      const { hot } = renderFrame(scene, role, doc.cards[role], 0);
      expect(hot).toEqual([31, 31]);
    }
  });
  it('同一個游標每一格的熱點都一樣', () => {
    for (const role of P.ROLES) {
      const hots = Array.from({ length: FRAMES }, (_, t) =>
        renderFrame(scene, role, doc.cards[role], t).hot.join(),
      );
      expect(new Set(hots).size, role).toBe(1);
    }
  });
});

describe('縮小與放大', () => {
  it('原來的大小一點不動，兩倍是一點變四點', () => {
    const { pix } = renderFrame(scene, 'arrow', doc.cards.arrow, 0);
    expect(resample(pix.data, 64).join()).toBe(pix.data.join());
    const big = resample(pix.data, 128);
    for (let y = 0; y < 128; y += 5)
      for (let x = 0; x < 128; x += 5)
        expect(big[y * 128 + x]).toBe(pix.data[(y >> 1) * N + (x >> 1)]);
  });
  it('小於 64 時符號照原來的大小，只有小人縮小', () => {
    const mark = renderFrame(scene, 'arrow', doc.cards.arrow, 0, null, 'mark');
    for (const size of [32, 48]) {
      const b = bitmapOf(scene, 'arrow', doc.cards.arrow, 0, size);
      expect(b.hot).toEqual(mark.hot);
      for (let y = 0; y < 20; y++)
        for (let x = 0; x < 20; x++) {
          const v = mark.pix.data[y * N + x]!;
          if (v >>> 24) expect(b.data[y * size + x]).toBe(v);
        }
    }
  });
  it('每種大小的熱點都在圖裡', () => {
    for (const role of P.ROLES)
      for (const size of SIZES) {
        const { hot } = bitmapOf(scene, role, doc.cards[role], 0, size);
        expect(Math.max(...hot)).toBeLessThan(size);
      }
  });
});

describe('一整組', () => {
  it('28 個範例角色都不同，名字不重複，套用後讀回來一樣', () => {
    expect(CHARACTERS).toHaveLength(28);
    expect(new Set(CHARACTERS.map((c) => c.name)).size).toBe(28);
    const seen = new Set<string>();
    CHARACTERS.forEach((_, i) => {
      const d = m.initialDoc();
      m.applyCharacter(d, i);
      seen.add(print(renderFrame(m.sceneOf(d), 'arrow', d.cards.arrow, 0).pix));
      expect(m.tool.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    });
    expect(seen.size).toBe(28);
  });
  it('安排：17 個都有、彼此不同；換安排時留著自己的圖與「不放小人」', () => {
    const ids = Object.keys(SCRIPTS) as ScriptId[];
    expect(ids).toHaveLength(10);
    expect(new Set(ids.map((id) => JSON.stringify(m.applyScript(null, id)))).size).toBe(10);
    const cards = m.applyScript(null, 'magic');
    cards.busy.image = 'x';
    cards.no.show = false;
    const next = m.applyScript(cards, 'party');
    expect(Object.keys(next)).toEqual([...P.ROLES]);
    expect(next.busy.image).toBe('x');
    expect(next.no.show).toBe(false);
  });
  it('抽一次：同一個種子一樣，只換要換的部分', () => {
    const [a, b] = [m.initialDoc(), m.initialDoc()];
    m.roll(a, 5, 'all');
    m.roll(b, 5, 'all');
    expect(a).toEqual(b);
    expect(m.tool.normalize(JSON.parse(JSON.stringify(a)))).toEqual(a);
    const h = m.initialDoc();
    m.roll(h, 9, 'hair');
    expect(h.colors).toEqual(doc.colors);
    expect(h.cards).toEqual(doc.cards);
    expect(h.look.clothes).toBe(doc.look.clothes);
    expect(PALETTES).toHaveLength(16);
    expect(Object.keys(STYLES)).toHaveLength(14);
  });
  it('只有忙碌會動、都不動', () => {
    const d = { ...m.initialDoc(), anim: 'busy' as const };
    const set = frameSet(d, NO_IMAGES);
    expect(P.ROLES.filter((r) => set.moving(r))).toEqual(['working', 'busy']);
    expect(set.frame('arrow', 9).pix.data.join()).toBe(set.frame('arrow', 0).pix.data.join());
    const still = frameSet({ ...d, anim: 'none' }, NO_IMAGES);
    expect(P.ROLES.some((r) => still.moving(r))).toBe(false);
  });
  it('展示圖：17 格各一個，都在圖裡', () => {
    expect(new Set(CELLS.map((c) => c.role))).toEqual(new Set(P.ROLES));
    for (const c of CELLS) {
      expect(c.x + c.width).toBeLessThan(1);
      expect(c.y + c.height).toBeLessThan(1);
    }
  });
});

describe('自己的圖', () => {
  const src = (width: number, height: number, at: (x: number, y: number) => number[]) => {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) data.set(at(x, y), (y * width + x) * 4);
    return { width, height, data };
  };
  const o = { size: 40, colors: 0, shape: 'auto', outline: false } as const;
  const box = (p: Pix) => {
    const xs: number[] = [];
    const ys: number[] = [];
    p.data.forEach((v, i) => {
      if (v >>> 24) {
        xs.push(i % N);
        ys.push(Math.floor(i / N));
      }
    });
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
  };
  it('去掉透明的邊再縮，不變形；全透明時是空的', () => {
    const s = src(300, 200, (x, y) =>
      x >= 100 && x < 200 && y >= 0 && y < 200 ? [200, 40, 40, 255] : [0, 0, 0, 0],
    );
    expect(bounds(s)).toEqual({ x: 100, y: 0, width: 100, height: 200 });
    const [x0, y0, x1, y1] = box(pixelate(s, o, 'figure'));
    expect([x1 - x0 + 1, y1 - y0 + 1]).toEqual([20, 40]);
    expect(
      filled(
        pixelate(
          src(9, 9, () => [0, 0, 0, 0]),
          o,
          'figure',
        ).data,
      ),
    ).toBe(0);
  });
  it('小張的像素畫一點不動；放在正中間；描邊多一圈；圓形切掉角', () => {
    const s = src(12, 12, (x, y) => ((x + y) % 2 ? [255, 0, 0, 255] : [0, 0, 255, 255]));
    const p = pixelate(s, o, 'center');
    expect(filled(p.data)).toBe(144);
    const [x0, y0, x1, y1] = box(p);
    expect(Math.abs((x0 + x1) / 2 - 31)).toBeLessThanOrEqual(1);
    expect(Math.abs((y0 + y1) / 2 - 31)).toBeLessThanOrEqual(1);
    expect(filled(pixelate(s, { ...o, outline: true }, 'center').data)).toBeGreaterThan(144);
    expect(filled(pixelate(s, { ...o, shape: 'circle' }, 'center').data)).toBeLessThan(144);
  });
  it('主角換成圖：放小人的游標換掉，縮放的還是小臉；單一游標自己的圖優先', () => {
    const red = pixelate(
      src(20, 20, () => [255, 0, 0, 255]),
      o,
      'figure',
    );
    const blue = pixelate(
      src(20, 20, () => [0, 0, 255, 255]),
      o,
      'figure',
    );
    const images = new Map([
      ['r', { figure: red, center: red }],
      ['b', { figure: blue, center: blue }],
    ]);
    const d = m.initialDoc();
    d.source = 'image';
    d.edge = 0;
    d.image = { id: 'r', name: '', width: 20, height: 20 };
    d.cards.busy.image = 'b';
    const set = frameSet(d, images);
    const has = (role: P.Role, c: number) => set.frame(role, 0).pix.data.includes(c >>> 0);
    expect(has('arrow', red.data.find(Boolean)!)).toBe(true);
    expect(has('ns', red.data.find(Boolean)!)).toBe(false);
    expect(has('busy', blue.data.find(Boolean)!)).toBe(true);
  });
});

/* ---------- 檔案格式：照規格讀回來 ---------- */
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const tag = (b: Uint8Array, at: number) => String.fromCharCode(...b.subarray(at, at + 4));
function readCur(b: Uint8Array) {
  const v = view(b);
  expect([v.getUint16(0, true), v.getUint16(2, true)]).toEqual([0, 2]);
  return Array.from({ length: v.getUint16(4, true) }, (_, i) => {
    const e = 6 + i * 16;
    const [length, at] = [v.getUint32(e + 8, true), v.getUint32(e + 12, true)];
    const n = v.getInt32(at + 4, true);
    expect(v.getUint32(at, true)).toBe(40);
    expect(v.getInt32(at + 8, true)).toBe(n * 2);
    expect(v.getUint16(at + 14, true)).toBe(32);
    const mask = Math.ceil(n / 32) * 4;
    expect(length).toBe(40 + n * n * 4 + mask * n);
    expect(b[e]).toBe(n);
    const px = new Uint32Array(n * n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const q = at + 40 + ((n - 1 - y) * n + x) * 4;
        const [bl, g, r, a] = [b[q]!, b[q + 1]!, b[q + 2]!, b[q + 3]!];
        px[y * n + x] = a ? ((a << 24) | (bl << 16) | (g << 8) | r) >>> 0 : 0;
        const bit = (b[at + 40 + n * n * 4 + (n - 1 - y) * mask + (x >> 3)]! >> (7 - (x & 7))) & 1;
        expect(bit).toBe(a ? 0 : 1);
      }
    return { size: n, hot: [v.getUint16(e + 4, true), v.getUint16(e + 6, true)], px };
  });
}
function readAni(b: Uint8Array) {
  const v = view(b);
  expect(tag(b, 0)).toBe('RIFF');
  expect(v.getUint32(4, true)).toBe(b.length - 8);
  expect(tag(b, 8)).toBe('ACON');
  const out = {
    frames: [] as Uint8Array[],
    rate: [] as number[],
    seq: [] as number[],
    head: [] as number[],
  };
  for (let at = 12; at < b.length; ) {
    const [id, size] = [tag(b, at), v.getUint32(at + 4, true)];
    const ints = () =>
      Array.from({ length: size / 4 }, (_, i) => v.getUint32(at + 8 + i * 4, true));
    if (id === 'anih') out.head = ints();
    if (id === 'rate') out.rate = ints();
    if (id === 'seq ') out.seq = ints();
    if (id === 'LIST')
      for (let q = at + 12; q < at + 8 + size; ) {
        expect(tag(b, q)).toBe('icon');
        const n = v.getUint32(q + 4, true);
        out.frames.push(b.slice(q + 8, q + 8 + n));
        q += 8 + n + (n & 1);
      }
    at += 8 + size + (size & 1);
  }
  return out;
}
describe('游標檔', () => {
  it('.cur 讀回來和畫的一樣：每種大小、熱點、遮罩', () => {
    const images = SIZES.map((s) => bitmapOf(scene, 'hand', doc.cards.hand, 0, s));
    const back = readCur(curFile(images));
    expect(back.map((x) => x.size)).toEqual([...SIZES]);
    back.forEach((x, i) => {
      expect(x.hot).toEqual([...images[i]!.hot]);
      expect(
        x.px.every((v, n) => v === (images[i]!.data[n]! >>> 24 ? images[i]!.data[n] : 0)),
      ).toBe(true);
    });
  });
  it('一樣的格子只存一份，加起來還是 16 格', () => {
    const f = (n: number) => Uint8Array.of(n);
    expect(packFrames([f(1), f(1), f(2), f(1)])).toEqual({
      frames: [f(1), f(2)],
      steps: [
        { frame: 0, ticks: 2 },
        { frame: 1, ticks: 1 },
        { frame: 0, ticks: 1 },
      ],
    });
  });
  it('.ani：格數、順序、時間對得起來，每一格都是 .cur', () => {
    const set = frameSet(doc, NO_IMAGES);
    for (const role of ['busy', 'help', 'ns'] as const) {
      const files = Array.from({ length: FRAMES }, (_, t) => curFile([set.bitmap(role, t, 32)]));
      const a = readAni(aniFile(files, 6));
      expect(a.head.slice(0, 3)).toEqual([36, a.frames.length, a.seq.length]);
      expect(a.head[8]).toBe(3);
      expect(a.rate.reduce((x, y) => x + y, 0)).toBe(FRAMES * 6);
      expect(Math.max(...a.seq)).toBe(a.frames.length - 1);
      for (const f of a.frames) expect(readCur(f)[0]!.size).toBe(32);
      /* 照順序播出來和一格一格畫的一樣 */
      const played = a.seq.flatMap((s, i) => Array(a.rate[i]! / 6).fill(a.frames[s]!.join()));
      expect(played).toEqual(files.map((x) => x.join()));
    }
  });
  it('會動的是 .ani，不動的是 .cur', () => {
    expect(windowsCursor(frameSet(doc, NO_IMAGES), 'arrow', [32], 6).name).toBe('01-arrow.ani');
    const still = frameSet({ ...doc, anim: 'none' }, NO_IMAGES);
    expect(windowsCursor(still, 'arrow', [32], 6).name).toBe('01-arrow.cur');
  });
  it('Xcursor：目錄、大小、熱點、時間', () => {
    const images = [32, 64].map((s) => bitmapOf(scene, 'text', doc.cards.text, 0, s));
    const b = xcursorFile([
      { images, ms: 100 },
      { images, ms: 300 },
    ]);
    const v = view(b);
    expect(tag(b, 0)).toBe('Xcur');
    expect(v.getUint32(12, true)).toBe(4);
    const chunks = Array.from({ length: 4 }, (_, i) => {
      const e = 16 + i * 12;
      const at = v.getUint32(e + 8, true);
      expect(v.getUint32(e, true)).toBe(0xfffd0002);
      expect(v.getUint32(at + 4, true)).toBe(0xfffd0002);
      return Array.from({ length: 7 }, (_, k) => v.getUint32(at + 8 + k * 4, true));
    });
    expect(chunks.map((c) => [c[0], c[2], c[4], c[5], c[6]])).toEqual(
      expect.arrayContaining([
        [32, 32, 6, 9, 100],
        [64, 64, 6, 9, 300],
      ]),
    );
  });
  it('安裝檔：17 個照 Windows 的順序，資料夾只有英數字，名字裡的引號與逗號拿掉', () => {
    const files = Object.fromEntries(P.ROLES.map((r) => [r, `${FILE_NAME[r]}.ani`])) as Record<
      P.Role,
      string
    >;
    const b = infFile('我的 "游標", 50%', files);
    expect([b[0], b[1]]).toEqual([0xff, 0xfe]);
    const text = new TextDecoder('utf-16le').decode(b);
    const scheme = text.match(/Schemes",.*?"([^"]*)"$/m)![1]!.split(',');
    expect(scheme).toHaveLength(17);
    expect(scheme.map((x) => x.split('\\').at(-1))).toEqual(P.ROLES.map((r) => files[r]));
    const name = text.match(/SCHEME_NAME = "(.*)"/)![1]!;
    expect(name).not.toMatch(/[",%]/);
    expect(name).toContain('我的');
    expect(folderName('我的游標')).toMatch(/^[a-z0-9-]+$/);
    expect(folderName('甲')).not.toBe(folderName('乙'));
    expect(schemeName('  ')).not.toBe('');
  });
  it('網頁的 CSS：17 個都有、有備用的游標、要不要蓋過去', () => {
    const images = Object.fromEntries(
      P.ROLES.map((r) => [r, { url: `${r}.png`, hot: [1, 2] as const }]),
    ) as unknown as Parameters<typeof cssFile>[0];
    const css = cssFile(images, true);
    for (const r of P.ROLES) expect(css).toContain(`url("${r}.png") 1 2,`);
    expect(css.match(/!important/g)).toHaveLength(css.match(/cursor:/g)!.length);
    expect(cssFile(images, false)).not.toContain('!important');
  });
});

describe('打包', () => {
  const small = { ...m.initialDoc(), anim: 'busy' as const, name: '測試組', author: '我' };
  it('Windows：安裝檔、說明、17 個游標；安裝檔裡的檔名都真的有', async () => {
    const seen: number[] = [];
    const entries = await windowsPack(small, frameSet(small, NO_IMAGES), [32], (n) => seen.push(n));
    const names = entries.map((e) => e.name);
    expect(names).toHaveLength(19);
    expect(seen.at(-1)).toBe(17);
    const text = new TextDecoder('utf-16le').decode(entries[0]!.data as Uint8Array);
    const listed = text.slice(text.indexOf('[Scheme.Cur]')).match(/^\d\d-.*$/gm)!;
    expect(listed.map((x) => x.trim())).toEqual(names.slice(2));
    expect(names.filter((n) => n.endsWith('.ani'))).toEqual(['03-working.ani', '04-busy.ani']);
    expect(String(entries[1]!.data)).toContain('製作：我');
  });
  it('Linux：tar 的檢查碼、捷徑指得到、每個名字只出現一次', async () => {
    const tar = gunzipSync(await linuxPack(small, frameSet(small, NO_IMAGES), [32]));
    const text = (at: number, n: number) =>
      new TextDecoder().decode(tar.subarray(at, at + n)).replace(/\0.*$/s, '');
    const names: string[] = [];
    const links: string[] = [];
    for (let at = 0; tar[at]; ) {
      const head = tar.slice(at, at + 512);
      const sum = Number.parseInt(text(at + 148, 8), 8);
      head.fill(32, 148, 156);
      expect(head.reduce((a, b) => a + b, 0)).toBe(sum);
      names.push(text(at, 100).split('/').at(-1)!);
      if (text(at + 156, 1) === '2') links.push(text(at + 157, 100));
      at += 512 + Math.ceil(Number.parseInt(text(at + 124, 12), 8) / 512) * 512;
    }
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(
      expect.arrayContaining(['index.theme', ...Object.values(X_NAMES).flat()]),
    );
    for (const l of links) expect(names).toContain(l);
    expect(tarFile([]).length % 512).toBe(0);
  });
});
