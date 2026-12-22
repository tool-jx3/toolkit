/**
 * 角色資料的壞 JSON（@/ccfolia 的 jsonRepair.ts；2026-12-22）：試算表公式拼出來的 JSON 先照原樣讀，讀不了才修補——
 * 文字裡直接換行、Tab、空的數值、多的結尾逗號、試算表複製時多的引號、前後多的文字；修不好的照舊回格式錯誤。
 */
import { describe, expect, it } from 'vitest';
import {
  type CcfoliaCharacterData,
  jsonObjectsIn,
  jsonRepairNote,
  parseCharacterClipboard,
  parseJsonRepaired,
  serializeCharacterClipboard,
} from '@/ccfolia';
import { readSheetExport } from '@/tools/ccfolia-batch/pieces';
import { readCharacterJson } from '@/tools/character-editor/logic';
import { readCcfolia } from '@/tools/coc-chase/files';
import { parseInput, sheetFromCcfolia } from '@/tools/coc-sheet/ccfoliaImport';
import { sourceFromText } from '@/tools/coc-sheet/paletteFormat';
import { ccfParse, ccfRead } from '@/tools/scenario-editor/model/npc/ccfolia';

/** 讀成功的結果（不成功就丟錯） */
function ok(text: string) {
  const r = parseCharacterClipboard(text);
  if (!r.ok) throw new Error(`${r.error}：${text.slice(0, 60)}`);
  return r;
}
/** 試算表的一格：整格包一層引號、裡面的引號變兩個 */
const cell = (s: string) => `"${s.replaceAll('"', '""')}"`;

describe('正常的 JSON 走原本的路', () => {
  it('結果沒有多的欄位；數字、跳脫字元、空白照原樣', () => {
    const data: CcfoliaCharacterData = {
      name: '林晴',
      memo: '第一行\n第二行\t"引號"\\反斜線',
      status: [{ label: 'HP', value: 10, max: 12 }],
      commands: 'CC<=50 【聆聽】\n1D3+{DB}',
    };
    const text = serializeCharacterClipboard(data);
    const r = ok(text);
    expect(Object.keys(r).sort()).toEqual(['character', 'ok', 'raw']);
    expect(r.character.memo).toBe(data.memo);
    expect(parseJsonRepaired(text)).toEqual({ value: JSON.parse(text), fixes: [] });
    /* 不是物件的合法 JSON 也照原樣（錯誤種類由上層判斷） */
    expect(parseJsonRepaired('[1,2]')).toEqual({ value: [1, 2], fixes: [] });
    expect(parseCharacterClipboard('[]')).toEqual({ ok: false, error: 'root' });
  });
});

describe('修補', () => {
  it('文字裡直接換行（LF、CRLF、CR）、Tab 與其他控制字元', () => {
    const r = ok(
      '{"kind":"character","data":{"name":"林晴","memo":"PL：小明\n職業：記者\r\n年齡：\t24\r結尾\u0001","commands":"CC<=50 【聆聽】\n1D100"}}',
    );
    expect(r.character.memo).toBe('PL：小明\n職業：記者\n年齡：\t24\n結尾\u0001');
    expect(r.character.commands).toBe('CC<=50 【聆聽】\n1D100');
    expect(r.repairs).toEqual(['control']);
  });

  it('空的值：value、max 補 0，其他補 null（角色資料再補成預設值）', () => {
    const text =
      '{"kind":"character","data":{"name":"林晴","initiative":,"memo": ,"status":[{"label":"HP","value":,"max":},{"label":"MP","value":3,"max": }],"iconUrl":}}';
    const r = ok(text);
    expect(r.raw).toMatchObject({
      initiative: null,
      memo: null,
      status: [
        { label: 'HP', value: 0, max: 0 },
        { label: 'MP', value: 3, max: 0 },
      ],
      iconUrl: null,
    });
    expect(r.character).toMatchObject({ initiative: 0, memo: '', iconUrl: null });
    expect(r.repairs).toEqual(['empty']);
  });

  it('多的結尾逗號（物件與陣列；空的值後面也算）', () => {
    const r = ok(
      '{"kind":"character","data":{"name":"A","status":[{"label":"HP","value":1,"max":2,},],"params":[],},}',
    );
    expect(r.character.status).toEqual([{ label: 'HP', value: 1, max: 2 }]);
    expect(r.repairs).toEqual(['comma']);
    expect(ok('{"kind":"character","data":{"name":"A","initiative":,}}').repairs).toEqual([
      'empty',
      'comma',
    ]);
  });

  it('BOM、看不見的字元、前後多的文字', () => {
    const json = '{"kind":"character","data":{"name":"A"}}';
    expect(ok(`\uFEFF${json}`).repairs).toEqual(['around']);
    expect(ok(`角色資料：\n${json}\n（貼到 CCFOLIA）`).repairs).toEqual(['around']);
    /* 外面只多一層引號、裡面沒有變兩個 */
    expect(ok(`"${json}"`).character.name).toBe('A');
    /* 字串裡的大括號不算 */
    expect(ok(`x ${json.replace('"A"', '"}{ A"')}`).character.name).toBe('}{ A');
  });

  it('試算表的一格：外面多一層引號、裡面的引號變兩個（連同換行、空的值、引號裡的引號）', () => {
    const data = {
      name: '林晴',
      memo: '她說「"好"」\n第二行',
      commands: 'CC<=50 【聆聽】\nCC<=25',
    };
    const good = JSON.stringify({ kind: 'character', data });
    expect(ok(cell(good)).character).toMatchObject(data);
    expect(ok(cell(good)).repairs).toEqual(['quotes']);
    const raw = `{"kind":"character","data":{"name":"林晴","memo":"第一行\n第二行","status":[{"label":"HP","value":,"max":12}]}}`;
    const r = ok(`${cell(raw)}\t旁邊的格子\r\n`);
    expect(r.character.memo).toBe('第一行\n第二行');
    expect(r.character.status).toEqual([{ label: 'HP', value: 0, max: 12 }]);
    expect(r.repairs).toEqual(['quotes', 'around', 'control', 'empty']);
  });

  it('修不好的照舊回格式錯誤', () => {
    for (const bad of [
      '',
      'abc',
      '{"kind":"character"',
      '{"kind":"character","data":{"name":"他說"好"了"}}',
      '{"kind":"character","data":{"name":#N/A}}',
      '{"kind":"character","data":{"name":"A"}}{"kind":"character","data":{"name":"B"}}',
      '{"kind" "character"}',
      '{"kind":"character",,"data":{}}',
      cell('{"kind":"character"'),
      `{"a":${'['.repeat(20000)}`,
    ])
      expect(parseCharacterClipboard(bad), bad.slice(0, 40)).toEqual({
        ok: false,
        error: 'syntax',
      });
    /* 修好了但不是角色資料：和以前一樣是格式錯誤 */
    expect(parseCharacterClipboard('{"kind":"item","data":{},}')).toEqual({
      ok: false,
      error: 'syntax',
    });
  });

  it('很長的文字也很快（一次掃過）', () => {
    const memo = `${'很長的備註'.repeat(20)}\n`.repeat(3000);
    const t0 = performance.now();
    const r = ok(`{"kind":"character","data":{"name":"A","initiative":,"memo":"${memo}"}}`);
    expect(r.character.memo).toBe(memo);
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});

describe('一段文字裡的好幾個物件', () => {
  it('每個各自讀；正常的沒有修補紀錄，修不好的略過', () => {
    const got = jsonObjectsIn('{"a":1}\n說明{"b":"x\ny"} {"c" 3} {"d":4}');
    expect(got).toEqual([
      { value: { a: 1 }, fixes: [] },
      { value: { b: 'x\ny' }, fixes: ['control'] },
      { value: { d: 4 }, fixes: [] },
    ]);
  });

  it('試算表的一欄：每格一個', () => {
    const text = [cell('{"a":"1\n2"}'), cell('{"a":,}')].join('\r\n');
    expect(jsonObjectsIn(text)).toEqual([
      { value: { a: '1\n2' }, fixes: ['quotes', 'control'] },
      { value: { a: null }, fixes: ['quotes', 'empty', 'comma'] },
    ]);
  });
});

it('說明修了什麼（照固定的順序、不重複）', () => {
  expect(jsonRepairNote(['empty', 'control', 'empty'])).toBe(
    '原本的 JSON 有錯，修補後讀入：文字裡直接的換行或 Tab、空的值（數值與上限補 0，其他留空）。請核對內容。',
  );
  expect(jsonRepairNote(['around', 'quotes', 'comma'])).toContain(
    '：試算表多加的引號、前後多的文字、多的逗號。',
  );
});

describe('讀角色 JSON 的工具都用同一套修補', () => {
  /** 試算表公式拼出來的：備註、聊天面板直接換行，HP 的目前值與先攻是空的，最後多一個逗號 */
  const sheet = `{"kind":"character","data":{"name":"林晴","initiative":,"memo":"PL：小明
職業：記者","status":[{"label":"HP","value":,"max":12}],"params":[{"label":"STR","value":"50"},{"label":"DEX","value":"60"}],"commands":"CC<=65 【偵查】
CC<=40 【閃避】",}}`;
  const good = JSON.stringify({
    kind: 'character',
    data: {
      name: '林晴',
      initiative: 0,
      memo: 'PL：小明\n職業：記者',
      status: [{ label: 'HP', value: 0, max: 12 }],
      params: [
        { label: 'STR', value: '50' },
        { label: 'DEX', value: '60' },
      ],
      commands: 'CC<=65 【偵查】\nCC<=40 【閃避】',
    },
  });
  const fixes = ['control', 'empty', 'comma'];

  it('角色資料編輯器', () => {
    const r = readCharacterJson(sheet);
    expect(r).toEqual({ ...readCharacterJson(good), repairs: fixes });
    expect(readCharacterJson(good)).not.toHaveProperty('repairs');
  });

  it('CCFOLIA 角色批次產生器：一份、試算表的一欄（一格一個）', () => {
    const want = readSheetExport(good);
    expect(want.repairs).toEqual([]);
    expect(readSheetExport(sheet)).toEqual({ ...want, repairs: fixes });
    const column = readSheetExport([sheet, sheet].map(cell).join('\n'));
    expect(column.pieces).toEqual([...want.pieces, ...want.pieces]);
    expect([...column.repairs].sort()).toEqual([...fixes, 'quotes'].sort());
    /* 正常的接著貼：沒有修補紀錄 */
    expect(readSheetExport(`${good}\n${good}`)).toEqual({ ...column, repairs: [] });
  });

  it('CoC 角色卡：讀入、整形聊天面板；前面有別的文字、只有 data 的也讀', () => {
    const strip = (x: ReturnType<typeof sheetFromCcfolia>) => ({
      name: x?.sheet.info.name,
      stats: x?.sheet.stats,
      hp: x?.sheet.hp,
      unparsed: x?.unparsed,
    });
    const r = sheetFromCcfolia(sheet);
    expect(r?.repairs).toEqual(fixes);
    expect(strip(r)).toEqual(strip(sheetFromCcfolia(good)));
    expect(sheetFromCcfolia(good)).not.toHaveProperty('repairs');
    expect(sheetFromCcfolia(cell(sheet))?.sheet.info.name).toBe('林晴');
    const dataOnly = JSON.stringify(JSON.parse(good).data).replace(
      '"initiative":0',
      '"initiative":',
    );
    expect(parseInput(dataOnly)).toMatchObject({ name: '林晴', repairs: ['empty'] });
    const src = sourceFromText(sheet);
    expect(src).toEqual({ ...sourceFromText(good), json: expect.anything(), repairs: fixes });
    expect(src?.json).toMatchObject({ kind: 'character', data: { name: '林晴' } });
    /* 聊天面板的文字照舊當文字 */
    expect(sourceFromText('CC<=50 【偵查】')).toEqual({ commands: 'CC<=50 【偵查】', json: null });
  });

  it('CoC 追逐輔助、劇本編輯器的 NPC', () => {
    expect(readCcfolia(sheet)).toEqual({ ...readCcfolia(good), repairs: fixes });
    expect(ccfRead(sheet)?.repairs).toEqual(fixes);
    expect(ccfRead(good)).toEqual({ data: JSON.parse(good).data });
    expect(ccfParse(sheet)).toMatchObject({
      name: '林晴',
      commands: 'CC<=65 【偵查】\nCC<=40 【閃避】',
    });
    expect(ccfParse('{"name" 壞')).toBeNull();
  });
});
