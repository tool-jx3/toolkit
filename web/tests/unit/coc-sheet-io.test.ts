/**
 * coc-sheet 2026-12-05 的輸出與讀入（規格 F78、F84～F88、3.11、3.13～3.15）：
 * 一把武器好幾個有名稱的傷害式、PNG 嵌入角色卡與讀回、讀回 CCFOLIA 的角色資料與聊天面板、分享連結。
 */
import { describe, expect, it } from 'vitest';
import { chunk, encodePng, readPngText, setPngText } from '@/core/encode';
import { encodeShareHash } from '@/core/share';
import { damageFromCommand, sheetFromCcfolia } from '@/tools/coc-sheet/ccfoliaImport';
import {
  EMBED_FORMAT,
  EMBED_KEYWORD,
  embedJson,
  embedSheetInPng,
  inspectEmbeddedSheet,
  isPngBytes,
  readEmbeddedSheet,
} from '@/tools/coc-sheet/embed';
import { IMPORT_LIMITS, newSheet, type Sheet, sanitizeSheet } from '@/tools/coc-sheet/model';
import { ccfoliaJson, chatPalette } from '@/tools/coc-sheet/output';
import { weaponDamageText } from '@/tools/coc-sheet/rules';
import {
  encodeShare,
  readShare,
  SHARE_MAX_LENGTH,
  shareUrlFor,
  toSharePayload,
} from '@/tools/coc-sheet/share';
import upstream from './fixtures/coc-sheet-upstream-ccfolia.json';
import upstreamDb from './fixtures/coc-sheet-upstream-ccfolia-db.json';

const byKey = (s: Sheet, key: string) => {
  const k = s.skills.find((x) => x.key === key);
  if (!k) throw new Error(key);
  return k;
};

/** 7 版的林子安（技能點數、專長、自訂列、三把武器） */
function sample7(): Sheet {
  const s = newSheet('測試');
  s.info.name = '林子安';
  s.info.age = '42 歲';
  s.info.occupation = '私家偵探';
  s.info.player = '小明';
  Object.assign(s.stats, {
    STR: 50,
    DEX: 65,
    INT: 70,
    CON: 55,
    APP: 45,
    POW: 60,
    SIZ: 70,
    EDU: 80,
  });
  s.luck = 55;
  s.hp.current = 10;
  s.san.current = 50;
  s.luckNow = 40;
  byKey(s, 'spotHidden').occupation = 50;
  byKey(s, 'libraryUse').growth = 5;
  byKey(s, 'science').specialty = '化學';
  byKey(s, 'science').value = 31;
  byKey(s, 'cthulhuMythos').value = 3;
  s.skills[9].name = '騎術';
  s.skills[9].base = 5;
  s.weapons.push({
    ...s.weapons[0],
    id: 'w2',
    name: '霰彈槍',
    skillId: byKey(s, 'firearmsRifle').id,
    damage: '4D6',
    range: '10m',
    damageMore: [
      { label: '中距離', value: '2D6' },
      { label: '', value: '1D6' },
      { label: '記號', value: '─' },
    ],
  });
  s.weapons.push({
    ...s.weapons[0],
    id: 'w3',
    name: '',
    skillId: null,
    value: 40,
    damage: '1D6 + DB + STR',
  });
  return s;
}

describe('一把武器的其他傷害式', () => {
  it('聊天面板：主要的傷害之後「名稱（傷害式的名稱）（傷害）」，名稱空白寫第幾個，沒有數字的不輸出', () => {
    const s = sample7();
    const lines = chatPalette(s).split('\n');
    const i = lines.indexOf('4D6 霰彈槍（傷害）');
    expect(i).toBeGreaterThan(0);
    expect(lines.slice(i - 1, i + 3)).toEqual([
      'CC<=25 霰彈槍',
      '4D6 霰彈槍（傷害）',
      '2D6 霰彈槍（中距離）（傷害）',
      '1D6 霰彈槍（3）（傷害）',
    ]);
    expect(lines.join('\n')).not.toContain('記號');
    expect(JSON.parse(ccfoliaJson(s)).data.commands).toContain('2D6 霰彈槍（中距離）（傷害）');
    /* 參照式也一樣（傷害裡的屬性換成參照） */
    s.paletteRefs = true;
    expect(chatPalette(s).split('\n')).toContain('2D6 霰彈槍（中距離）（傷害）');
    expect(chatPalette(s).split('\n')).toContain('1D6+{DB}+{STR} 武器（傷害）');
  });

  it('紙面的傷害欄以「／」接在後面；沒有時和以前相同；存檔只在有的時候有欄位', () => {
    const s = sample7();
    expect(weaponDamageText(s.weapons[1])).toBe('4D6／2D6／1D6／─');
    expect(weaponDamageText(s.weapons[0])).toBe('1D3 + DB');
    expect('damageMore' in sanitizeSheet(newSheet()).weapons[0]).toBe(false);
    const w = sanitizeSheet({ ...s, weapons: [{ ...s.weapons[0], damageMore: [] }] }).weapons[0];
    expect('damageMore' in w).toBe(false);
    expect(sanitizeSheet(JSON.parse(JSON.stringify(s))).weapons[1].damageMore).toHaveLength(3);
  });
});

describe('PNG 嵌入角色卡', () => {
  async function png(): Promise<Uint8Array> {
    return encodePng(new Uint8Array(4 * 2 * 2).fill(200), 2, 2);
  }

  it('嵌進 iTXt（關鍵字 trpg-toolkit），讀回來是同一張角色卡（頭像另外放）', async () => {
    const s = sample7();
    s.portrait = { assetId: 'aabc', crop: { x: 0, y: 0, width: 10, height: 12 } };
    const portrait = { type: 'image/webp', bytes: new Uint8Array([1, 2, 3, 4]) };
    const out = embedSheetInPng(await png(), s, portrait);
    expect(isPngBytes(out)).toBe(true);
    const json = JSON.parse(readPngText(out, EMBED_KEYWORD) as string);
    expect(json).toMatchObject({ format: EMBED_FORMAT, version: 3 });
    expect(json.sheet.portrait).toBeNull();
    const back = readEmbeddedSheet(out);
    expect(back?.sheet).toEqual({ ...s, portrait: null });
    expect(back?.portrait?.type).toBe('image/webp');
    expect([...(back?.portrait?.bytes ?? [])]).toEqual([1, 2, 3, 4]);
    /* 影像資料不變：拿掉文字就和原本相同 */
    expect(setPngText(out, EMBED_KEYWORD, null)).toEqual(await png());
  });

  it('6 版的角色卡也讀得回來；沒有資料、別的工具、壞掉的頭像', async () => {
    const s = newSheet('六', 6);
    s.stats.STR = 12;
    const back = readEmbeddedSheet(embedSheetInPng(await png(), s, null));
    expect(back?.sheet.edition).toBe(6);
    expect(back?.sheet.stats.STR).toBe(12);
    expect(back?.portrait).toBeNull();
    expect(readEmbeddedSheet(await png())).toBeNull();
    const other = setPngText(
      await png(),
      EMBED_KEYWORD,
      JSON.stringify({ format: 'trpg-toolkit-token' }),
    );
    expect(readEmbeddedSheet(other)).toBeNull();
    const bad = setPngText(
      await png(),
      EMBED_KEYWORD,
      embedJson(s, { type: 'text/html', bytes: new Uint8Array([1]) }),
    );
    expect(readEmbeddedSheet(bad)?.portrait).toBeNull();
    expect(isPngBytes(new TextEncoder().encode('{"kind"'))).toBe(false);
  });

  it('分成：沒有資料、資料壞掉、結構不對、原作的格式、較新的版本；超出範圍的值夾回', async () => {
    expect(inspectEmbeddedSheet(await png()).kind).toBe('none');
    /* 壞掉的 iTXt：壓縮旗標開著但內容不是 zlib */
    const enc = new TextEncoder();
    const bad = new Uint8Array([...enc.encode(EMBED_KEYWORD), 0, 1, 0, 0, 0, 1, 2, 3, 4]);
    const base = await png();
    const iend = base.length - 12;
    const corrupt = new Uint8Array([
      ...base.subarray(0, iend),
      ...chunk('iTXt', bad),
      ...base.subarray(iend),
    ]);
    expect(inspectEmbeddedSheet(corrupt).kind).toBe('broken');
    expect(inspectEmbeddedSheet(setPngText(base, EMBED_KEYWORD, '{壞掉')).kind).toBe('broken');
    const shapeless = JSON.stringify({ format: EMBED_FORMAT, version: 3, sheet: { title: 'x' } });
    expect(inspectEmbeddedSheet(setPngText(base, EMBED_KEYWORD, shapeless)).kind).toBe('broken');
    /* 原作的 tEXt（TRPGChar） */
    const foreign = new Uint8Array([
      ...base.subarray(0, iend),
      ...chunk('tEXt', new Uint8Array([...enc.encode('TRPGChar'), 0, ...enc.encode('abc')])),
      ...base.subarray(iend),
    ]);
    expect(inspectEmbeddedSheet(foreign).kind).toBe('foreign');
    /* 較新的版本：照讀、提醒；值夾回 */
    const s = newSheet('新');
    s.stats.STR = 5000;
    const newer = JSON.stringify({ format: EMBED_FORMAT, version: 99, sheet: s, portrait: null });
    const r = inspectEmbeddedSheet(setPngText(base, EMBED_KEYWORD, newer));
    expect(r.kind === 'ok' && r.newer).toBe(true);
    expect(r.kind === 'ok' && r.sheet.stats.STR).toBe(999);
  });
});

describe('讀回 CCFOLIA 的角色資料', () => {
  it('7 版：本站輸出的 JSON 讀回來，再輸出一次逐字相同', () => {
    const s = sample7();
    const json = ccfoliaJson(s);
    const r = sheetFromCcfolia(json);
    expect(r?.edition).toBe(7);
    expect(r?.unparsed).toEqual([]);
    expect(ccfoliaJson(r?.sheet as Sheet)).toBe(json);
    const t = r?.sheet as Sheet;
    expect(t.info).toMatchObject({
      name: '林子安',
      occupation: '私家偵探',
      age: '42 歲',
      player: '小明',
    });
    expect(t.stats.EDU).toBe(80);
    expect(byKey(t, 'science').specialty).toBe('化學');
    expect(byKey(t, 'spotHidden').value).toBe(75);
    expect(byKey(t, 'intimidate').value).toBeNull();
    expect(t.weapons.map((w) => w.name)).toEqual(['徒手', '霰彈槍', '武器']);
    expect(t.weapons[0]).toMatchObject({
      damage: '1D3 + DB',
      skillId: byKey(t, 'fightingBrawl').id,
    });
    expect(t.weapons[1].damageMore).toEqual([
      { label: '中距離', value: '2D6' },
      { label: '', value: '1D6' },
    ]);
    expect(t.weapons[2].damage).toBe('1D6+DB+STR');
    expect(t).toMatchObject({ luck: 55, luckNow: 40, hp: { max: null, current: 10 } });
    expect(t.san).toEqual({ start: null, max: null, current: 50 });
  });

  it('7 版的參照式也讀得回來（武器連到技能）', () => {
    const s = sample7();
    s.paletteRefs = true;
    const json = ccfoliaJson(s);
    const r = sheetFromCcfolia(json);
    expect(r?.edition).toBe(7);
    const t = { ...(r?.sheet as Sheet), paletteRefs: true as const };
    expect(ccfoliaJson(t)).toBe(json);
    expect(t.weapons[1].skillId).toBe(byKey(t, 'firearmsRifle').id);
  });

  it('6 版（CC、CCB、參照式）', () => {
    const s = newSheet('六', 6);
    s.info.name = '佐藤';
    Object.assign(s.stats, {
      STR: 12,
      CON: 13,
      POW: 14,
      DEX: 11,
      APP: 10,
      SIZ: 15,
      INT: 16,
      EDU: 15,
    });
    byKey(s, 'spotHidden').occupation = 40;
    s.mov = 8;
    s.luck = 60;
    for (const variant of ['plain', 'ccb', 'refs'] as const) {
      const x: Sheet = JSON.parse(JSON.stringify(s));
      if (variant === 'ccb') x.rollCommand = 'CCB';
      if (variant === 'refs') x.paletteRefs = true;
      const json = ccfoliaJson(x);
      const r = sheetFromCcfolia(json);
      expect(r?.edition, variant).toBe(6);
      const t = {
        ...(r?.sheet as Sheet),
        ...(variant === 'refs' ? { paletteRefs: true as const } : {}),
      };
      expect(ccfoliaJson(t), variant).toBe(json);
      expect(t.rollCommand === 'CCB', variant).toBe(variant === 'ccb');
    }
  });

  it('只有 data 的 JSON、聊天面板的文字、其他工具的寫法（【】、S、1d100）；看不懂的行列出來', () => {
    const data = JSON.parse(ccfoliaJson(sample7())).data;
    expect(sheetFromCcfolia(JSON.stringify(data))?.sheet.info.name).toBe('林子安');
    const palette = sheetFromCcfolia(chatPalette(sample7()));
    expect(palette?.edition).toBe(7);
    expect(palette?.sheet.stats.STR).toBe(50);
    expect(palette?.sheet.weapons[1].name).toBe('霰彈槍');
    const other = sheetFromCcfolia(
      [
        'CCB<=70 【目星】',
        'SCCB<={聞き耳} 【聞き耳】',
        '1d100<=50 【こぶし】',
        '1d3+{DB個数}D{DB面} 【こぶし】',
        'CBR({目星},{聞き耳})',
        '//STR=12',
        '//聞き耳=45',
      ].join('\n'),
    );
    expect(other?.edition).toBe(6);
    expect(other?.sheet.rollCommand).toBe('CCB');
    const t = other?.sheet as Sheet;
    /* 原作的日文名稱填進 6 版的預設技能（偵查、聆聽） */
    expect(byKey(t, 'spotHidden').value).toBe(70);
    expect(byKey(t, 'listen').value).toBe(45);
    expect(t.weapons).toHaveLength(1);
    /* 數字寫的檢定：直接填技能值（參照 {こぶし} 時才連到拳擊，見下面原作的資料） */
    expect(t.weapons[0]).toMatchObject({
      name: 'こぶし',
      damage: '1d3+DB',
      skillId: null,
      value: 50,
    });
    expect(other?.unparsed).toEqual(['CBR({目星},{聞き耳})']);
  });

  it('讀不懂的內容是 null', () => {
    expect(sheetFromCcfolia('')).toBeNull();
    expect(sheetFromCcfolia('{"kind":"other","data":{}}')).toBeNull();
    expect(sheetFromCcfolia('{"a":1}')).toBeNull();
    expect(sheetFromCcfolia('{壞掉')).toBeNull();
    expect(sheetFromCcfolia('隨便寫的文字')).toBeNull();
  });
});

describe('分享連結', () => {
  it('放進 #c=…，讀回來是同一張角色卡（頭像拿掉、id 換新）', () => {
    const s = sample7();
    s.portrait = { assetId: 'aabc', crop: { x: 0, y: 0, width: 10, height: 12 } };
    s.growthLog = [
      {
        id: 'g1',
        scenario: '幽靈船',
        date: '2026-12-05',
        memo: '',
        applied: false,
        items: [{ id: 'i1', target: byKey(s, 'spotHidden').id, delta: 5 }],
      },
    ];
    const hash = encodeShare(s);
    expect(hash.startsWith('#c=')).toBe(true);
    expect(hash.length).toBeLessThan(SHARE_MAX_LENGTH);
    const read = readShare(hash);
    if (typeof read !== 'object') throw new Error(String(read));
    expect(read.newer).toBe(false);
    const back = read.sheet;
    expect(back.id).not.toBe(s.id);
    expect(back.portrait).toBeNull();
    expect(ccfoliaJson(back)).toBe(ccfoliaJson(s));
    expect(back.weapons[1].skillId).toBe(byKey(back, 'firearmsRifle').id);
    expect(back.growthLog?.[0].items[0].target).toBe(byKey(back, 'spotHidden').id);
    expect(toSharePayload(s).skills[0].id).toBe('s0');
    expect(shareUrlFor(s, 'https://example.com/tools/coc-sheet/#x')).toBe(
      `https://example.com/tools/coc-sheet/${hash}`,
    );
  });

  it('沒有、壞掉、太長、結構不對、較新的資料版本、超出範圍的值', () => {
    expect(readShare('')).toBe('none');
    expect(readShare('#x=1')).toBe('none');
    expect(readShare('#c=abc')).toBe('broken');
    expect(readShare(`#c=${'A'.repeat(9000)}`)).toBe('broken');
    const s6 = newSheet('六', 6);
    const back = readShare(encodeShare(s6));
    expect(typeof back === 'object' && back.sheet.edition).toBe(6);
    const enc = (d: unknown) => encodeShareHash(d, { version: 1, key: 'c' });
    /* 結構不對（技能不是陣列、沒有屬性）：不讀成空白的角色卡 */
    expect(readShare(enc({ version: 3, sheet: { ...newSheet(), skills: 'x' } }))).toBe('broken');
    expect(readShare(enc({ version: 3, sheet: { title: '只有名稱' } }))).toBe('broken');
    expect(readShare(enc({ title: 'x' }))).toBe('broken');
    /* 較新的資料版本：照讀、提醒 */
    const newer = readShare(enc({ version: 99, sheet: newSheet('新') }));
    expect(typeof newer === 'object' && newer.newer).toBe(true);
    /* 超出範圍的值夾回、太長的名稱截掉 */
    const big = newSheet('x');
    big.stats.STR = 99999;
    big.info.name = '長'.repeat(5000);
    big.skills[0].value = -5;
    const r = readShare(enc({ version: 3, sheet: big }));
    if (typeof r !== 'object') throw new Error(String(r));
    expect(r.sheet.stats.STR).toBe(999);
    expect(r.sheet.info.name).toHaveLength(IMPORT_LIMITS.line);
    expect(r.sheet.skills[0].value).toBe(0);
  });
});

describe('原作（TRPG_Char_Maker）輸出的 CCFOLIA 角色資料', () => {
  it('6 版、CCB；原作的日文技能名稱填進同一列；武器與另一個傷害式；看不懂的行列出來', () => {
    const r = sheetFromCcfolia(JSON.stringify(upstream.clipboard));
    expect(r?.edition).toBe(6);
    const t = r?.sheet as Sheet;
    expect(t.rollCommand).toBe('CCB');
    expect(t.stats).toMatchObject({ STR: 12, CON: 13, POW: 14, EDU: 15 });
    expect(byKey(t, 'spotHidden').value).toBe(70);
    expect(byKey(t, 'listen').value).toBe(45);
    expect(byKey(t, 'dodge').value).toBeNull();
    expect(t.weapons.map((w) => [w.name, w.damage])).toEqual([
      ['こぶし', '1D3+DB'],
      ['ショットガン', '4D6'],
    ]);
    expect(t.weapons[0].skillId).toBe(byKey(t, 'fist').id);
    expect(t.weapons[1]).toMatchObject({
      skillId: byKey(t, 'shotgun').id,
      damageMore: [{ label: '中距離', value: '2D6' }],
    });
    /* SAN 的上限寫成初始理智：不當成理智上限；幸運＝POW×5 是自動 */
    expect(t.san).toEqual({ start: null, max: null, current: null });
    expect(t.luck).toBeNull();
    expect(r?.unparsed).toEqual(['C({SAN}*0.8) 【一日の終わり】']);
  });
});

describe('讀回 CCFOLIA（修正輪）', () => {
  it('原作的負 DB（DB符号 −1）：傷害式寫回「＋DB」，輸出 `1D3+{DB}`；正 DB 的對照', () => {
    const neg = sheetFromCcfolia(JSON.stringify(upstreamDb.negDb)) as { sheet: Sheet };
    const dmg = (t: Sheet) => Object.fromEntries(t.weapons.map((w) => [w.name, w.damage]));
    expect(dmg(neg.sheet)).toEqual({
      こぶし: '1D3+DB',
      キック: '1D6+DB',
      頭突き: '1D4+DB',
      日本刀: '1D10+DB',
    });
    const json = JSON.parse(ccfoliaJson(neg.sheet)).data;
    expect(json.params.find((p: { label: string }) => p.label === 'DB').value).toBe('-1D4');
    expect(json.commands).toContain('1D3+{DB} こぶし（傷害）');
    expect(json.commands).toContain('1D10+{DB} 日本刀（傷害）');
    const pos = sheetFromCcfolia(JSON.stringify(upstreamDb.posDb)) as { sheet: Sheet };
    expect(dmg(pos.sheet)).toMatchObject({ こぶし: '1D3+DB', ナイフ: '1D4+2+DB' });
    /* 名稱空白的傷害式（原作「ダメージ4」）當成沒有名稱 */
    expect(pos.sheet.weapons.find((w) => w.name === 'ショットガン')?.damageMore).toEqual([
      { label: '近距離', value: '4D6' },
      { label: '中距離', value: '2D6' },
      { label: '', value: '1D6+DB' },
    ]);
    expect(JSON.stringify(pos.sheet)).not.toContain('ダメージ');
  });

  it('寫回 DB 的規則：開頭的 -{DB個数}D{DB面}、減號的 DB', () => {
    expect(damageFromCommand('-{DB個数}D{DB面}', true)).toBe('DB');
    expect(damageFromCommand('1D6+{DB個数}D{DB面}', true)).toBe('1D6-DB');
    expect(damageFromCommand('1D6-{DB個数}D{DB面}', false)).toBe('1D6-DB');
    expect(damageFromCommand('{DB個数}D{DB面}+1', false)).toBe('DB+1');
  });

  it('參照式的 JSON 讀回時自動打開「技能寫進參數」（只放有點數的也照原本）；7 版、6 版都逐字相同', () => {
    const s7 = sample7();
    const s6 = newSheet('六', 6);
    Object.assign(s6.stats, {
      STR: 12,
      CON: 13,
      POW: 14,
      DEX: 11,
      APP: 10,
      SIZ: 15,
      INT: 16,
      EDU: 15,
    });
    byKey(s6, 'spotHidden').occupation = 40;
    for (const base of [s7, s6])
      for (const pointsOnly of [false, true]) {
        const x: Sheet = {
          ...JSON.parse(JSON.stringify(base)),
          paletteRefs: true,
          ...(pointsOnly ? { paletteRefsPointsOnly: true } : {}),
        };
        const json = ccfoliaJson(x);
        const r = sheetFromCcfolia(json) as { sheet: Sheet };
        expect(r.sheet.paletteRefs).toBe(true);
        expect(!!r.sheet.paletteRefsPointsOnly).toBe(pointsOnly);
        expect(ccfoliaJson(r.sheet)).toBe(json);
      }
    /* 沒開的不會打開 */
    expect(sheetFromCcfolia(ccfoliaJson(s7))?.sheet.paletteRefs).toBeUndefined();
  });

  it('只有傷害行的武器（和技能同名）：不連到技能、不填技能值，往返逐字相同', () => {
    const s = newSheet('六', 6);
    Object.assign(s.stats, {
      STR: 12,
      CON: 13,
      POW: 14,
      DEX: 11,
      APP: 10,
      SIZ: 15,
      INT: 16,
      EDU: 15,
    });
    s.weapons.push({
      ...s.weapons[0],
      id: 'w2',
      name: '霰彈槍',
      skillId: null,
      value: null,
      damage: '4D6',
      damageMore: [{ label: '中距離', value: '2D6' }],
    });
    for (const refs of [false, true]) {
      const x: Sheet = { ...JSON.parse(JSON.stringify(s)), ...(refs ? { paletteRefs: true } : {}) };
      const json = ccfoliaJson(x);
      const t = (sheetFromCcfolia(json) as { sheet: Sheet }).sheet;
      expect(t.weapons[1]).toMatchObject({ name: '霰彈槍', skillId: null, value: null });
      expect(ccfoliaJson(t)).toBe(json);
    }
  });

  it('型別不對、什麼都沒有的不讀；超出範圍的值夾回', () => {
    expect(
      sheetFromCcfolia('{"kind":"character","data":{"params":"x","commands":5,"status":{}}}'),
    ).toBeNull();
    expect(sheetFromCcfolia('{"kind":"character","data":{"name":"只有名字"}}')).toBeNull();
    expect(sheetFromCcfolia('{"kind":"character"}')).toBeNull();
    expect(sheetFromCcfolia('[]')).toBeNull();
    const huge = sheetFromCcfolia(
      JSON.stringify({
        kind: 'character',
        data: {
          name: '長'.repeat(5000),
          params: [
            { label: 'STR', value: '99999999999999999999' },
            { label: 'CON', value: '-5' },
            { label: 'DEX', value: 'abc' },
          ],
          commands: 'CC<=99999 偵查\nCC<=-3 聆聽\n',
        },
      }),
    ) as { sheet: Sheet; unparsed: string[] };
    expect(huge.sheet.info.name).toHaveLength(IMPORT_LIMITS.line);
    expect(huge.sheet.stats).toMatchObject({ STR: 999, CON: 0, DEX: null });
    expect(byKey(huge.sheet, 'spotHidden').value).toBe(999);
    expect(huge.unparsed).toEqual(['CC<=-3 聆聽']);
  });
});
