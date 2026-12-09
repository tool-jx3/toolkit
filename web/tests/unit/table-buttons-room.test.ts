/**
 * 隨機表按鈕產生器：CCFOLIA 房間 ZIP（規格 F62～F66、3.8、3.9）。
 * - 只有面板的 ZIP：結構、欄位、點擊動作；用本站 room-zip 的讀入讀回來，面板與指令逐欄相同；
 * - 加進既有的房間 ZIP：原本的每個檔逐位元組相同、`__data.json` 拿掉插入的部分就是原文、新的面板與圖；
 *   沒有 items／resources、BOM、排版過的 JSON、同名不同內容的圖、壞檔與版本；
 * - 盤面的計算（對齊、等間隔、自動排列、放新面板）。
 */
import { describe, expect, it } from 'vitest';
import { checkRoomZip, packRoomImage } from '@/ccfolia';
import { unzipFiles, zipFiles } from '@/core/files';
import { exportRect } from '@/tools/room-zip/rect';
import { importRoomZip } from '@/tools/room-zip/roomImport';
import {
  alignBoxes,
  arrangeBoxes,
  distributeBoxes,
  hitPanel,
  placeNewBoxes,
  snapTo,
  viewWorld,
} from '@/tools/table-buttons/board';
import { exampleDoc } from '@/tools/table-buttons/examples';
import { ICON_IDS, iconNode } from '@/tools/table-buttons/icons';
import { defaultStyle, newTable, normalizeDoc, type RollTable } from '@/tools/table-buttons/model';
import {
  AppendError,
  appendPanelsToRoomZip,
  buildPanelRoomZip,
  type PanelExport,
  spliceRoomJson,
} from '@/tools/table-buttons/room';
import { checkTable, commandText } from '@/tools/table-buttons/table';
import { solidPng } from '../helpers/psdStudio';
import { realLikeRoom } from '../helpers/realLikeRoom';

// biome-ignore lint/suspicious/noExplicitAny: 測試直接讀 JSON 的欄位
type Json = Record<string, any>;
const MTIME = new Date(2026, 11, 9);

function tableOf(id: string, name: string, w = 12, h = 4): RollTable {
  const t = newTable(id, name);
  t.rows.forEach((r, i) => {
    r.text = `${name}的結果${i + 1}`;
  });
  t.style = { ...defaultStyle(), w, h };
  return t;
}

async function exportsOf(): Promise<PanelExport[]> {
  const a = tableOf('ta', '天氣');
  const b = tableOf('tb', '遭遇', 10, 3);
  b.dice = '2D6';
  b.rows = [
    { id: 'r1', range: '2-6', text: '商人\n（便宜）' },
    { id: 'r2', range: '7', text: '沒事' },
    { id: 'r3', range: '8-12', text: '野獸' },
  ];
  const imgA = await packRoomImage(
    await solidPng(48 * 12, 48 * 4, [200, 220, 240, 255]),
    'image/png',
  );
  const imgB = await packRoomImage(await solidPng(48 * 10, 48 * 3, [40, 30, 20, 255]), 'image/png');
  return [
    {
      panel: { id: 'p1', tableId: 'ta', x: -6, y: -5 },
      table: a,
      command: commandText(a) as string,
      image: imgA,
    },
    {
      panel: { id: 'p2', tableId: 'tb', x: 7, y: 1 },
      table: b,
      command: commandText(b) as string,
      image: imgB,
    },
    {
      panel: { id: 'p3', tableId: 'ta', x: -6, y: 0 },
      table: a,
      command: commandText(a) as string,
      image: imgA,
    },
  ];
}

const dataOf = (zip: Uint8Array): Json =>
  JSON.parse(new TextDecoder().decode(unzipFiles(zip).find((e) => e.name === '__data.json')!.data));

describe('只有面板的房間 ZIP（3.8）', () => {
  it('room 是 {}、items 是面板、圖一張一檔、自我檢查沒有問題', async () => {
    const list = await exportsOf();
    const out = await buildPanelRoomZip(list, { locked: true, memo: true }, MTIME);
    expect(out.problems).toEqual([]);
    const data = dataOf(out.bytes);
    expect(data.meta).toEqual({ version: '1.1.0' });
    expect(data.entities.room).toEqual({});
    expect(Object.keys(data.entities)).toEqual([
      'room',
      'items',
      'decks',
      'notes',
      'characters',
      'effects',
      'scenes',
      'savedatas',
      'snapshots',
    ]);
    const items = Object.values(data.entities.items) as Json[];
    expect(items).toHaveLength(3);
    expect(items[0]).toEqual({
      x: -6,
      y: -5,
      z: 2,
      angle: 0,
      width: 12,
      height: 4,
      deckId: null,
      locked: true,
      visible: true,
      closed: false,
      withoutOwner: false,
      freezed: false,
      type: 'object',
      active: true,
      memo: '天氣',
      imageUrl: list[0].image.name,
      coverImageUrl: null,
      clickAction: { type: 'message', text: list[0].command },
      order: 1,
    });
    expect(items.map((i) => i.order)).toEqual([1, 2, 3]);
    expect(items[1].clickAction.text).toContain('2:商人\\n（便宜）');
    expect(Object.keys(data.resources).sort()).toEqual(
      [list[0].image.name, list[1].image.name].sort(),
    );
    const names = unzipFiles(out.bytes).map((e) => e.name);
    expect(names.filter((n) => n.endsWith('.png'))).toHaveLength(2);
    expect(names).toContain('.token');
  });

  it('不鎖定、備註不寫表名', async () => {
    const out = await buildPanelRoomZip(await exportsOf(), { locked: false, memo: false }, MTIME);
    const items = Object.values(dataOf(out.bytes).entities.items) as Json[];
    expect(items.every((i) => i.locked === false && i.memo === '')).toBe(true);
  });

  it('用 room-zip 的讀入讀回來：面板、位置、大小、備註與點擊動作逐欄相同', async () => {
    const list = await exportsOf();
    const out = await buildPanelRoomZip(list, { locked: true, memo: true }, MTIME);
    const r = await importRoomZip(out.bytes, { fileName: 'x.zip' });
    const panels = r.project.parts.filter((p) => p.kind === 'panel');
    expect(panels).toHaveLength(3);
    const data = dataOf(out.bytes);
    for (const [id, item] of Object.entries(data.entities.items) as [string, Json][]) {
      const p = panels.find((q) => (q.key ?? q.id) === id);
      expect(p, id).toBeDefined();
      expect(p?.text).toBe(item.memo);
      expect(p?.extra?.clickAction).toEqual(item.clickAction);
      expect(p?.extra?.locked).toBe(true);
      expect(p?.extra?.order).toBe(item.order);
      expect(p && exportRect(p, p.origin)).toEqual({
        x: item.x,
        y: item.y,
        width: item.width,
        height: item.height,
      });
    }
    expect(r.images.map((i) => i.name).sort()).toEqual(Object.keys(data.resources).sort());
  });
});

describe('加進既有的房間 ZIP（3.9）', () => {
  it('原本的每個檔逐位元組相同；__data.json 拿掉插入的部分就是原文；新面板接在 order 後面', async () => {
    const room = await realLikeRoom();
    const list = await exportsOf();
    const r = await appendPanelsToRoomZip(room.zip, list, { locked: true, memo: true }, MTIME);
    const before = unzipFiles(room.zip);
    const after = unzipFiles(r.bytes);
    expect(after.slice(0, before.length).map((e) => e.name)).toEqual(before.map((e) => e.name));
    for (const e of before) {
      const a = after.find((x) => x.name === e.name)!;
      if (e.name === '__data.json') continue;
      expect(Buffer.from(a.data).equals(Buffer.from(e.data)), e.name).toBe(true);
    }
    /* 原文＝新文字拿掉插入的部分 */
    const oldText = new TextDecoder().decode(before.find((e) => e.name === '__data.json')!.data);
    const newText = new TextDecoder().decode(after.find((e) => e.name === '__data.json')!.data);
    let rebuilt = newText;
    const shift = 0;
    for (const ins of [...r.insertions].sort((a, b) => a.at - b.at)) {
      const at = ins.at + shift;
      expect(rebuilt.slice(at, at + ins.text.length)).toBe(ins.text);
      rebuilt = rebuilt.slice(0, at) + rebuilt.slice(at + ins.text.length);
    }
    expect(rebuilt).toBe(oldText);
    /* 新的面板與圖 */
    const data = JSON.parse(newText) as Json;
    const added = Object.keys(r.items);
    expect(added).toHaveLength(3);
    for (const id of added) expect(data.entities.items[id]).toEqual(r.items[id]);
    expect(added.map((id) => data.entities.items[id].order)).toEqual([22, 23, 24]);
    expect(r.originalItems).toBe(12);
    expect(r.addedImages).toHaveLength(2);
    for (const n of r.addedImages) expect(data.resources[n]).toEqual({ type: 'image/png' });
    expect(r.addedToken).toBe(false);
    expect(r.problems).toEqual([]);
    const check = await checkRoomZip(r.bytes);
    expect(check.ok).toBe(true);
    /* id 不和任何一類重複 */
    const allKeys = Object.values(room.json.entities).flatMap((v) =>
      v && typeof v === 'object' ? Object.keys(v as Json) : [],
    );
    for (const id of added) expect(allKeys).not.toContain(id);
  });

  it('用 room-zip 讀回來：原本的 12 個面板還在、加上 3 個有點擊動作的面板', async () => {
    const room = await realLikeRoom();
    const r = await appendPanelsToRoomZip(
      room.zip,
      await exportsOf(),
      { locked: true, memo: true },
      MTIME,
    );
    const read = await importRoomZip(r.bytes, { fileName: 'room.zip' });
    const panels = read.project.parts.filter((p) => p.kind === 'panel');
    expect(panels).toHaveLength(15);
    const withAction = panels.filter(
      (p) => (p.extra?.clickAction as Json | null)?.type === 'message',
    );
    expect(withAction.map((p) => p.text).sort()).toEqual(['天氣', '天氣', '遭遇']);
    expect(read.project.pieces).toHaveLength(1);
  });

  it('排版過的 JSON、BOM、沒有 items 與 resources 鍵、空的 items：只插入', async () => {
    const png = await solidPng(24, 24, [1, 2, 3, 255]);
    const cases: { text: string; bom: boolean }[] = [
      {
        text: '{\n  "meta" : { "version": "1.1.0" },\n  "entities": {\n    "room": {"name":"測試 \\u6e2c"},\n    "items": { }\n  },\n  "resources": {}\n}\n',
        bom: true,
      },
      { text: '{"meta":{"version":"1.0"},"entities":{"room":{}}}', bom: false },
      { text: '{"entities":{}}', bom: false },
    ];
    for (const c of cases) {
      const raw = new TextEncoder().encode(c.text);
      const data = c.bom ? new Uint8Array([0xef, 0xbb, 0xbf, ...raw]) : raw;
      const zip = zipFiles([
        { name: '__data.json', data },
        { name: 'note.txt', data: 'x' },
      ]);
      const r = await appendPanelsToRoomZip(zip, (await exportsOf()).slice(0, 1), {
        locked: true,
        memo: true,
      });
      const out = unzipFiles(r.bytes);
      const json = out.find((e) => e.name === '__data.json')!.data;
      if (c.bom) expect([...json.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
      const parsed = JSON.parse(new TextDecoder().decode(json)) as Json;
      expect(Object.keys(parsed.entities.items)).toHaveLength(1);
      expect(Object.keys(parsed.resources)).toHaveLength(1);
      expect(r.addedToken).toBe(true);
      expect(out.find((e) => e.name === 'note.txt')!.data).toEqual(new TextEncoder().encode('x'));
      expect(png.length).toBeGreaterThan(0);
    }
  });

  it('同一張圖原本就在 ZIP 裡：不重複加；同名不同內容：停止', async () => {
    const list = (await exportsOf()).slice(0, 1);
    const img = list[0].image;
    const json = {
      meta: { version: '1.1.0' },
      entities: { items: {} },
      resources: { [img.name]: { type: 'image/png' } },
    };
    const zip = zipFiles([
      { name: '__data.json', data: JSON.stringify(json) },
      { name: img.name, data: img.data },
    ]);
    const r = await appendPanelsToRoomZip(zip, list, { locked: true, memo: true });
    expect(r.addedImages).toEqual([]);
    expect(unzipFiles(r.bytes).filter((e) => e.name === img.name)).toHaveLength(1);
    const bad = zipFiles([
      { name: '__data.json', data: JSON.stringify(json) },
      { name: img.name, data: new Uint8Array([1, 2, 3]) },
    ]);
    await expect(
      appendPanelsToRoomZip(bad, list, { locked: true, memo: true }),
    ).rejects.toMatchObject({
      code: 'image-conflict',
    });
  });

  it('錯誤：不是 ZIP、沒有房間資料、壞掉的 JSON、看不出是房間、版本', async () => {
    const list = (await exportsOf()).slice(0, 1);
    const opts = { locked: true, memo: true };
    const code = async (zip: Uint8Array) => {
      try {
        await appendPanelsToRoomZip(zip, list, opts);
        return 'ok';
      } catch (e) {
        expect(e).toBeInstanceOf(AppendError);
        return (e as AppendError).code;
      }
    };
    expect(await code(new Uint8Array([1, 2, 3, 4]))).toBe('not-zip');
    expect(await code(zipFiles([{ name: 'data.txt', data: '{}' }]))).toBe('no-data');
    expect(await code(zipFiles([{ name: '__data.json', data: '{"entities":' }]))).toBe('bad-json');
    expect(await code(zipFiles([{ name: '__data.json', data: '[1]' }]))).toBe('not-room');
    expect(await code(zipFiles([{ name: '__data.json', data: '{"entities":{"items":[]}}' }]))).toBe(
      'not-room',
    );
    expect(
      await code(
        zipFiles([{ name: '__data.json', data: '{"meta":{"version":"2.0.0"},"entities":{}}' }]),
      ),
    ).toBe('version');
  });

  it('spliceRoomJson：同名鍵取最後一個、字串裡的括號不影響', () => {
    const text = '{"entities":{"items":{"a":{"memo":"}{\\"x"}},"items":{}},"resources":{}}';
    const r = spliceRoomJson(
      text,
      { n: { memo: 'z' } as never },
      { 'f.png': { type: 'image/png' } },
    );
    const parsed = JSON.parse(r.text);
    expect(parsed.entities.items).toEqual({ n: { memo: 'z' } });
    expect(parsed.resources).toEqual({ 'f.png': { type: 'image/png' } });
  });
});

describe('盤面的計算（3.7）', () => {
  const boxes = [
    { id: 'a', x: 0, y: 0, w: 4, h: 2 },
    { id: 'b', x: 6, y: 3, w: 2, h: 2 },
    { id: 'c', x: 11, y: -1, w: 3, h: 4 },
  ];
  it('吸附格線', () => {
    expect(snapTo(3.4, 1)).toBe(3);
    expect(snapTo(5, 4)).toBe(4);
    expect(snapTo(6, 4)).toBe(8);
  });
  it('對齊', () => {
    expect(Object.fromEntries(alignBoxes(boxes, 'left'))).toEqual({
      a: { x: 0, y: 0 },
      b: { x: 0, y: 3 },
      c: { x: 0, y: -1 },
    });
    expect(alignBoxes(boxes, 'right').get('b')).toEqual({ x: 12, y: 3 });
    expect(alignBoxes(boxes, 'center').get('a')).toEqual({ x: 5, y: 0 });
    expect(alignBoxes(boxes, 'top').get('b')).toEqual({ x: 6, y: -1 });
    expect(alignBoxes(boxes, 'bottom').get('a')).toEqual({ x: 0, y: 3 });
    expect(alignBoxes(boxes, 'middle').get('c')).toEqual({ x: 11, y: 0 });
    expect(alignBoxes(boxes.slice(0, 1), 'left').size).toBe(0);
  });
  it('等間隔：頭尾不動、中間的空隙相等', () => {
    const m = distributeBoxes(boxes, 'x');
    expect(m.get('a')?.x).toBe(0);
    expect(m.get('c')?.x).toBe(11);
    /* 總長 14、面板寬 4+2+3＝9、空隙 2.5 → b 在 6.5 → 7（取整） */
    expect(m.get('b')?.x).toBe(7);
    expect(distributeBoxes(boxes.slice(0, 2), 'x').size).toBe(0);
  });
  it('自動排列：欄寬取最寬、列高取最高、整組置中', () => {
    const m = arrangeBoxes(boxes, 2, 1);
    /* 欄寬 4、2 → 總寬 7；列高 2、4 → 總高 7 */
    expect(m.get('a')).toEqual({ x: -4, y: -4 });
    expect(m.get('b')).toEqual({ x: 1, y: -4 });
    expect(m.get('c')).toEqual({ x: -4, y: -1 });
  });
  it('放新面板、預覽範圍、點選', () => {
    expect(placeNewBoxes([], [{ w: 4, h: 2 }], 1, 2)).toEqual([{ x: -2, y: -1 }]);
    expect(
      placeNewBoxes(
        boxes,
        [
          { w: 4, h: 2 },
          { w: 2, h: 2 },
        ],
        1,
        2,
      ),
    ).toEqual([
      { x: 0, y: 6 },
      { x: 5, y: 6 },
    ]);
    expect(viewWorld({ width: 40, height: 30 }, [{ id: 'z', x: 25, y: 0, w: 4, h: 4 }])).toEqual({
      x: -22,
      y: -17,
      width: 53,
      height: 34,
    });
    expect(hitPanel(boxes, 7, 4)?.id).toBe('b');
    expect(hitPanel(boxes, 30, 30)).toBeNull();
  });
});

describe('資料與範例', () => {
  it('每個圖示都拿得到向量資料（lucide 改版時這裡先失敗）', () => {
    for (const id of ICON_IDS) {
      if (id === 'none') continue;
      const node = iconNode(id);
      expect(node, id).not.toBeNull();
      expect(node?.length, id).toBeGreaterThan(0);
    }
  });

  it('範例：每張表都可以匯出、面板都在盤面裡', () => {
    const d = exampleDoc();
    expect(d.tables).toHaveLength(4);
    for (const t of d.tables) expect(checkTable(t).ok, t.name).toBe(true);
    expect(d.panels).toHaveLength(4);
    for (const p of d.panels) {
      const t = d.tables.find((x) => x.id === p.tableId)!;
      expect(p.x).toBeGreaterThanOrEqual(-20);
      expect(p.x + t.style.w).toBeLessThanOrEqual(20);
      expect(p.y).toBeGreaterThanOrEqual(-15);
      expect(p.y + t.style.h).toBeLessThanOrEqual(15);
    }
    expect(normalizeDoc(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });

  it('整理：夾範圍、壞的欄位用預設、指到不存在的表的面板拿掉、id 重複換掉', () => {
    const d = normalizeDoc({
      tables: [
        {
          id: 'aa',
          name: 'x'.repeat(100),
          dice: '1D6',
          rows: [{ id: 'r', range: '1-6', text: 'a' }],
          style: { w: 999, fontSize: -3, textColor: 'red', bg: 'weird' },
        },
        { id: 'aa', name: 'dup', rows: 'nope' },
      ],
      panels: [
        { id: 'p', tableId: 'aa', x: 5000, y: '3' },
        { id: 'q', tableId: 'zz', x: 0, y: 0 },
      ],
      board: { width: -1, grid: 99 },
      output: { quality: 33 },
    });
    expect(d.tables[0].name).toHaveLength(60);
    expect(d.tables[0].style.w).toBe(40);
    expect(d.tables[0].style.fontSize).toBe(6);
    expect(d.tables[0].style.textColor).toBe(defaultStyle().textColor);
    expect(d.tables[0].style.bg).toBe('solid');
    expect(d.tables[1].id).not.toBe('aa');
    expect(d.tables[1].rows).toEqual([]);
    expect(d.panels).toEqual([{ id: 'p', tableId: 'aa', x: 1000, y: 3 }]);
    expect(d.board.width).toBe(1);
    expect(d.board.grid).toBe(20);
    expect(d.output.quality).toBe(48);
  });
});
