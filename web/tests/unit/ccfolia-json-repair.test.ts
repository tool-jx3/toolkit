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

  it('空的格子：value、max 補 0，其他補 null（角色資料再補成預設值）', () => {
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

  it('參數的空格留空：值是文字，不補 0（每個工具讀到的都一樣）', () => {
    const text =
      '{"kind":"character","data":{"name":"A","params":[{"label":"STR","value":},{"label":"value","value":,"max":}],"status":[{"label":"params","value":}]}}';
    const r = ok(text);
    expect(r.raw.params).toEqual([
      { label: 'STR', value: '' },
      { label: 'value', value: '', max: 0 },
    ]);
    expect(r.raw.status).toEqual([{ label: 'params', value: 0 }]);
    expect(readSheetExport(text).pieces[0].params.map((p) => p.value)).toEqual(['', '']);
    /* 只有 data 的也一樣 */
    expect(parseJsonRepaired('{"params":[{"label":"STR","value":}]}')?.value).toEqual({
      params: [{ label: 'STR', value: '' }],
    });
  });

  it('多的結尾逗號（物件與陣列；空的格子後面也算）', () => {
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

  it('試算表的一格：外面多一層引號、裡面的引號變兩個（連同換行、空的格子、引號裡的引號）', () => {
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

  it('外面剩下的文字裡還有角色資料時不讀：多一個 } 時後面的欄位不會默默不見', () => {
    const head = '{"kind":"character","data":{"name":"林晴","initiative":65}}';
    for (const bad of [
      `${head},"commands":"CC<=60 【目星】","memo":"重要備註"}}`,
      `${head} } , "commands":"CC<=60 【目星】"}}`,
      `${head}}\n"memo":"重要備註"`,
      `${head},"commands":"CC<=60 【目星】"`,
      /* 只多一個 }：data 提早收尾，後面的欄位跑到 data 外面 */
      '{"kind":"character","data":{"name":"林晴"},"commands":"CC<=60 【目星】","memo":"重要備註"}}',
      '{"kind":"character","data":{"name":"林晴"},"status":[{"label":"HP","value":,"max":12}]}',
      /* 值被擠到外面 */
      '{"kind":"character","data":{"name":"林晴","memo":}}"重要備註"}}',
      '{"kind":"character","data":{"name":"林晴","initiative":}}65}}',
      '{"kind":"character","data":{"name":"他說"}}","memo":"重要備註"}}',
      /* 清單裡多一個 } */
      '{"kind":"character","data":{"name":"A","params":[{"label":"STR","value":"50"}}],"commands":"CC<=60"}}',
      '{"kind":"character","data":{"name":"A","params":[{"label":"STR","value":"50"}]}},"commands":"CC<=60"}}',
      '{"kind":"character","data":{"name":"A","status":[{"label":"HP","value":1,"max":2}]}},"params":[{"label":"STR","value":"50"}]}}',
      '{"kind":"character","data":{"name":"A","status":[{"label":"HP","value":}10,"max":12}],"memo":"x"}}',
      /* 兩項之間少了 },{：同一個物件裡的鍵重複，前一項會被蓋掉 */
      '{"kind":"character","data":{"name":"A\n","status":[{"label":"HP","value":1,"max":2,"label":"MP","value":3,"max":4}]}}',
      /* 前面有鍵值；外面包的名字前後還有別的欄位；陣列裡有兩個角色（後一個壞掉、沒有收尾也算） */
      `"memo":"重要備註",${head}`,
      `"memo":"重要備註","林晴": ${head}`,
      `"林晴": ${head},"memo":"重要備註"`,
      `[${head},${head},]`,
      `[${head},${head.slice(0, -1)}`,
      `"甲": ${head},\n"乙": ${head}`,
      /* 試算表的一格 */
      cell(`${head},"commands":"CC<=60 【目星】"}}`),
    ])
      expect(parseCharacterClipboard(bad), bad).toEqual({ ok: false, error: 'syntax' });
  });

  it('外面只剩逗號、括號、說明文字，或只有一個角色的陣列、名字包起來的：照讀', () => {
    const head = '{"kind":"character","data":{"name":"林晴","initiative":65}}';
    for (const good of [
      `${head}}}`,
      `${head} ]`,
      `角色「林晴」：${head}（貼到 CCFOLIA）`,
      /* 試算表公式結尾的逗號；從陣列裡切出來的一段 */
      `${head},`,
      `${head} ,\n`,
      `${head}},}`,
      `},\n${head},`,
      `${cell(head)},`,
      cell(`${head},`),
      `[${head},]`,
      `[${head}`,
      `[ ${head}`,
      `[\n  ${head},\n]`,
      `[${head.slice(0, -2)},}}]`,
      `[${head},"說明",]`,
      `${head} , 說明文字`,
      /* 外面包一層名字 */
      `"林晴": ${head}`,
      `"林晴" : ${head},`,
      `, "林晴": ${head}}`,
    ]) {
      const r = ok(good);
      expect(r.raw, good).toEqual({ name: '林晴', initiative: 65 });
      expect(r.repairs, good).toContain('around');
    }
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
    const got = jsonObjectsIn('{"a":1}\n說明{"b":"x\ny"} {"c" 3} {"d":4}, {"e":5}, {"f"');
    expect(got.objects).toEqual([
      { value: { a: 1 }, fixes: [] },
      { value: { b: 'x\ny' }, fixes: ['control'] },
      { value: { d: 4 }, fixes: [] },
      { value: { e: 5 }, fixes: [] },
    ]);
    /* 讀不了的原文留給工具提醒 */
    expect(got.broken).toEqual(['{"c" 3} ', '{"f"']);
  });

  it('多一個 } 的那一個不讀（後面的欄位會不見），其他的照讀', () => {
    const got = jsonObjectsIn('{"a":{"b":1}},"c":2}\n{"d":3}');
    expect(got.objects).toEqual([{ value: { d: 3 }, fixes: [] }]);
    expect(got.broken).toEqual(['{"a":{"b":1}},"c":2}\n']);
  });

  it('值被多的 } 擠到外面的也不讀；陣列裡一個接一個的照讀', () => {
    for (const bad of ['{"a":}}[{"b":1}]', '{"a":}} [\n{"b":1}]', '{"a":}}"文字{b}"}'])
      expect(jsonObjectsIn(`${bad}\n{"d":3}`).broken.length, bad).toBeGreaterThan(0);
    expect(jsonObjectsIn('[{"a":1},{"b":2}],\n[ {"c":3} ,{"d":4,}, 說明').objects).toHaveLength(4);
  });

  it('data 提早收尾的那一個也不讀；本來就合法、data 外面有別的欄位的照舊', () => {
    const spilled = '{"kind":"character","data":{"name":"A"},"commands":"CC<=60"}';
    expect(jsonObjectsIn(`${spilled}}\n{"d":3}`)).toEqual({
      objects: [{ value: { d: 3 }, fixes: [] }],
      broken: [`${spilled}}\n`],
    });
    expect(jsonObjectsIn(`${spilled}\n{"d":3}`).objects).toHaveLength(2);
    expect(ok(`角色：${spilled}`).character.name).toBe('A');
  });

  it('外面包著名字的角色一個接一個：每個都讀；名字後面不是角色的算漏出來的欄位', () => {
    const one = (name: string) => `{"kind":"character","data":{"name":"${name}"}}`;
    const names = (text: string) => readSheetExport(text).pieces.map((p) => p.name);
    for (const [text, broken] of [
      [`"甲": ${one('甲')},\n"乙": ${one('乙')}`, false],
      [`"甲": ${one('甲')}, "乙": ${one('乙').replace('"乙"', '"乙",')},`, false],
      [`[${one('甲')},${one('乙')},]`, false],
      [`${one('甲')},\n${one('乙')},`, false],
      [`"甲": ${one('甲')},\n"乙": ${one('乙')},\n"丙": ${one('丙').slice(0, -1)}`, true],
    ] as const) {
      expect(names(text), text).toEqual(['甲', '乙']);
      expect(readSheetExport(text).broken, text).toBe(broken);
    }
    /* 多一個 }：後面的欄位剛好是物件，也不能當成名字 */
    const spilled = `${one('甲')},"custom":{"a":1},"memo":"重要備註"}}\n${one('乙')}`;
    expect(names(spilled)).toEqual(['乙']);
    expect(readSheetExport(spilled).broken).toBe(true);
    /* 清單、物件被擠到外面，中間有逗號也一樣 */
    for (const pushed of [
      '{"kind":"character","data":{"name":"甲","params":}},[{"label":"STR"}]}}',
      '{"kind":"character","data":{"name":"甲","custom":}}{"a":1},"memo":"重要備註"}}',
      '{"kind":"character","data":{"name":"甲","custom":}}, {"a":1},"memo":"重要備註"}}',
    ])
      expect(readSheetExport(pushed), pushed).toMatchObject({ pieces: [], broken: true });
    /* 有空格子的角色後面緊接著下一個角色：照讀 */
    const blank = one('甲').replace('}}', ',"initiative":}}');
    expect(names(`${blank},${one('乙')}`)).toEqual(['甲', '乙']);
    expect(names(`${blank}${one('乙')}`)).toEqual(['甲', '乙']);
  });

  it('試算表的一欄：每格一個', () => {
    const text = [cell('{"a":"1\n2"}'), cell('{"a":,}')].join('\r\n');
    expect(jsonObjectsIn(text).objects).toEqual([
      { value: { a: '1\n2' }, fixes: ['quotes', 'control'] },
      { value: { a: null }, fixes: ['quotes', 'empty', 'comma'] },
    ]);
  });
});

it('說明修了什麼（照固定的順序、不重複）', () => {
  expect(jsonRepairNote(['empty', 'control', 'empty'])).toBe(
    '原本的 JSON 有錯，修補後讀入：文字裡直接的換行或 Tab、空的格子（狀態與先攻補 0，文字留空）。請核對內容。',
  );
  expect(jsonRepairNote(['around', 'quotes', 'comma'])).toContain(
    '：試算表多加的引號、前後多的文字、多的逗號。',
  );
});

describe('多打或少打括號、逗號：不可以默默少掉資料', () => {
  /** 每一段文字都不一樣，少了哪一段一看就知道 */
  const T = Array.from({ length: 10 }, (_, i) => `〈${i}〉`);
  const data = {
    name: T[0],
    memo: `${T[1]}\n${T[2]}`,
    status: [
      { label: T[3], value: 11, max: 12 },
      { label: T[4], value: 3, max: 4 },
    ],
    params: [
      { label: T[5], value: T[6] },
      { label: T[7], value: '50' },
    ],
    commands: `${T[8]}\n${T[9]}`,
  };
  const one = JSON.stringify({ kind: 'character', data });
  /** 一行、縮排、文字裡直接換行 */
  const bases = [one, JSON.stringify(JSON.parse(one), null, 2), one.replaceAll('\\n', '\n')];
  const isJson = (t: string) => {
    try {
      JSON.parse(t);
      return true;
    } catch {
      return false;
    }
  };
  /** 貼上的內容裡有、讀到的（而且沒有提醒）卻沒有的；回傳有沒有讀成功 */
  const check = (t: string): boolean => {
    const have = T.filter((x) => t.includes(x));
    const lost = (v: unknown) => have.filter((x) => !JSON.stringify(v).includes(x));
    const clip = parseCharacterClipboard(t);
    expect(clip.ok ? lost(clip.raw) : [], t).toEqual([]);
    const batch = readSheetExport(t);
    expect(batch.pieces.length && !batch.broken ? lost(batch.pieces) : [], t).toEqual([]);
    const npc = ccfRead(t);
    expect(npc ? lost(npc.data) : [], t).toEqual([]);
    return clip.ok;
  };

  it('單一處：每個位置插入、刪掉一個括號或逗號，讀得成的都沒有少資料', () => {
    let read = 0;
    for (const base of bases)
      for (let at = 0, inText = false; at <= base.length; at++) {
        if (!inText)
          for (const add of ['}', ']', '{', '[', ',', '}}', ']}', '},', '}},', ''])
            for (const wrap of [(x: string) => x, cell]) {
              const t = base.slice(0, at) + add + base.slice(add ? at : at + 1);
              if (add || '{}[],'.includes(base[at] ?? ' ')) read += Number(check(wrap(t)));
            }
        if (base[at] === '"') inText = !inText;
      }
    expect(read).toBeGreaterThan(100);
  });

  it('隨便改一兩處，連引號也改（固定的亂數；改完還是合法 JSON 的照原樣讀，不看）', () => {
    let seed = 11;
    const rnd = (n: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % n;
    };
    const keys = [...new Set(one.match(/"[a-z]+"(?=:)/g))];
    const count = (t: string, k: string) => t.split(k).length;
    let read = 0;
    for (const base of bases)
      for (let i = 0; i < 3000; i++) {
        let t = base;
        for (let j = 0; j <= rnd(2); j++) {
          const at = rnd(t.length + 1);
          const add = ['}', ']', '{', '[', ',', '"', '}}', ']}', ':', '},', ''][rnd(11)];
          t = t.slice(0, at) + add + t.slice(add ? at : at + 1);
        }
        /* 鍵被改到的也不看 */
        if (!isJson(t) && keys.every((k) => count(t, k) === count(base, k))) read += +check(t);
      }
    expect(read).toBeGreaterThan(300);
  });

  it('兩處一起錯、剛好變成合法的 JSON 時照原樣讀（少掉的欄位看不出來；已知的限制）', () => {
    /* 名字後面多一個 }、最後少一個 } */
    const text = '{"kind":"character","data":{"name":"林晴"},"memo":"重要備註"}';
    expect(parseCharacterClipboard(text)).toMatchObject({ ok: true, raw: { name: '林晴' } });
  });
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
    expect(want).toMatchObject({ repairs: [], broken: false });
    expect(readSheetExport(sheet)).toEqual({ ...want, repairs: fixes });
    const column = readSheetExport([sheet, sheet].map(cell).join('\n'));
    expect(column.pieces).toEqual([...want.pieces, ...want.pieces]);
    expect([...column.repairs].sort()).toEqual([...fixes, 'quotes'].sort());
    /* 其中一個讀不懂（多一個 }，後面的欄位會不見）：其他的照加，提醒有沒加入的 */
    const lost = sheet.replace('"memo"', '}},"memo"').replace('"initiative":,', '"initiative":1');
    expect(readSheetExport(`${lost}\n${good}`)).toEqual({ ...want, broken: true });
    expect(readSheetExport(lost)).toEqual({ pieces: [], withIcon: 0, repairs: [], broken: true });
    /* 不是角色資料的大括號不算 */
    expect(readSheetExport(`{STR} 說明 ${good}`)).toEqual(want);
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
    /* 前後多的文字照舊能讀、不另外說明；後面還有欄位時不讀 */
    expect(ccfRead(`棋子：${good}。`)).toEqual({ data: JSON.parse(good).data });
    expect(ccfRead(`${good},"memo":"重要備註"`)).toBeNull();
  });

  it('劇本編輯器：2026-12-22 改用共用的修補之前讀得到的常見寫法都還讀得到、結果相同', () => {
    const { data } = JSON.parse(good);
    const only = JSON.stringify(data);
    /* 固定的表：改之前是「照原樣讀，不行就讀第一個 { 到最後一個 }」，下面每一種都讀得到 */
    for (const [before, after] of [
      ['', ''],
      ['\uFEFF', '\n'],
      ['', ','],
      ['', ' ,\n'],
      ['', '，'],
      ['', ';'],
      ['', '。'],
      ['', ' 以上'],
      ['', ' , 說明文字'],
      ['', ']'],
      ['', '],'],
      ['', '"'],
      ['角色：', ''],
      ['角色「林晴」：\n', '\n（貼到 CCFOLIA）'],
      ['[角色] ', ''],
      ['[1] ', ' , 下一個'],
      ['(', ')'],
      ['"', '"'],
      ['```json\n', '\n```'],
      ['const npc = ', ';'],
      ['} ', ''],
      ['},\n', ','],
      ['[', ''],
      ['[ ', ''],
      ['[', ',]'],
      ['[\n  ', ',\n]\n'],
      ['["說明", ', ',]'],
      ['"林晴": ', ''],
      ['"林晴" : ', ','],
      ['data: ', ''],
    ])
      for (const json of [good, only, JSON.stringify(JSON.parse(good), null, 2)]) {
        const text = before + json + after;
        expect(ccfRead(text), text).toEqual({ data });
      }
  });
});
