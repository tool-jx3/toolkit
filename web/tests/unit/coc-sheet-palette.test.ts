/**
 * coc-sheet 的整形聊天面板（2026-12-10，規格 F89～F96、3.18）：いあきゃら（日文）與本站 6 版角色卡（繁中）的聊天面板 →
 * 分段的聊天面板；開關、段落標題、MA／武道、武器、提醒；邊界（空白、重複的技能、有括號的技能名稱、全形數字、100 以上）。
 * 範例的聊天面板是本站自己寫的（いあきゃら的格式：`CCB<=75 【目星】`、`CCB<=13*5 【DEX × 5】`、`1d3+1d4 【ダメージ判定】`）。
 */
import { describe, expect, it } from 'vitest';
import { serializeCharacterClipboard } from '@/ccfolia';
import { UPSTREAM_NAMES_6 } from '@/tools/coc-sheet/ccfoliaImport';
import { newSheet, type Sheet, SKILL_CATALOG_6 } from '@/tools/coc-sheet/model';
import { ccfoliaData, chatPalette } from '@/tools/coc-sheet/output';
import {
  arrangePalette,
  categoryOf,
  DEFAULT_FORMAT_OPTIONS,
  lookupSkill,
  type MartialSetting,
  type PaletteFormatOptions,
  type PaletteWeapon,
  readPalette,
  sanitizeFormatOptions,
  sourceFromText,
} from '@/tools/coc-sheet/paletteFormat';
import { SKILL_NAMES_6 } from '@/tools/coc-sheet/strings';

/** いあきゃら格式的範例（本站自己寫的調查員：STR 10 CON 12 POW 14 DEX 13 APP 11 SIZ 15 INT 16 EDU 17） */
const IA = `1d100<={SAN} 【正気度ロール】
CCB<=80 【アイデア】
CCB<=70 【幸運】
CCB<=85 【知識】
CCB<=26 【回避】
CCB<=25 【キック】
CCB<=45 【組み付き】
CCB<=50 【こぶし（パンチ）】
CCB<=10 【頭突き】
CCB<=31 【マーシャルアーツ】
CCB<=50 【拳銃】
CCB<=15 【サブマシンガン】
CCB<=30 【応急手当】
CCB<=60 【聞き耳】
CCB<=70 【図書館】
CCB<=75 【目星】
CCB<=20 【運転（自動車）】
CCB<=5 【製作（）】
CCB<=105 【説得】
CCB<=85 【母国語（日本語）】
CCB<=5 【クトゥルフ神話】
CCB<=45 【芸術（絵画）】
CCB<=5 【芸術（写真）】
CCB<=20 【歴史】
CCB<=60 【料理】
1d3+1d4 【ダメージ判定】
1d4+1d4 【ダメージ判定】
1d6+1d4 【ダメージ判定】
CCB<=10*5 【STR × 5】
CCB<=12*5 【CON × 5】
CCB<=14*5 【POW × 5】
CCB<=13*5 【DEX × 5】
CCB<=11*5 【APP × 5】
CCB<=15*5 【SIZ × 5】
CCB<=16*5 【INT × 5】
CCB<=17*5 【EDU × 5】`;

const opts = (o: Partial<PaletteFormatOptions> = {}): PaletteFormatOptions => ({
  ...DEFAULT_FORMAT_OPTIONS,
  ...o,
});
const fmt = (
  text: string,
  o: Partial<PaletteFormatOptions> = {},
  martial?: MartialSetting,
  weapons?: PaletteWeapon[],
) => arrangePalette(readPalette({ commands: text }), opts(o), martial, weapons);

/** 輸出的某一段（標題到下一個標題之間） */
function section(text: string, title: string): string[] {
  const lines = text.split('\n');
  const i = lines.indexOf(`──── ${title} ────`);
  if (i < 0) return [];
  const rest = lines.slice(i + 1);
  const end = rest.findIndex((l) => l.startsWith('──── '));
  return end < 0 ? rest : rest.slice(0, end);
}

describe('技能的對照（6 版的技能表）', () => {
  it('6 版的每個技能都有規則書的分類；日文、繁中的名稱都查得到同一個技能', () => {
    for (const r of SKILL_CATALOG_6) if (r.key) expect(categoryOf(r.key), r.key).not.toBeNull();
    for (const [name, key] of Object.entries(UPSTREAM_NAMES_6))
      expect(lookupSkill(name)?.key, name).toBe(key);
    for (const [key, name] of Object.entries(SKILL_NAMES_6))
      expect(lookupSkill(name)?.key, name).toBe(key);
  });
  it('名稱有專長（括號）時拿掉最後的括號再查；全形、半形括號都可以；空的括號也行', () => {
    expect(lookupSkill('こぶし（パンチ）')?.key).toBe('fist');
    expect(lookupSkill('芸術（絵画）')?.key).toBe('art');
    expect(lookupSkill('芸術(絵画)')?.key).toBe('art');
    expect(lookupSkill('製作（）')?.key).toBe('craft');
    expect(lookupSkill('母国語（日本語）')?.base).toBe('EDU*5');
    expect(lookupSkill('ほかの言語（英語）')?.key).toBe('otherLanguage');
    expect(lookupSkill('駕駛（飛機）')?.key).toBe('pilot');
    /* いあきゃら會有、本站技能表沒有的 */
    expect(lookupSkill('武道（剣道）')).toMatchObject({ key: 'budo', base: 1, category: 'combat' });
    expect(lookupSkill('日本刀')).toMatchObject({ key: 'katana', base: 15 });
    expect(lookupSkill('料理')).toBeNull();
  });
});

describe('いあきゃら的聊天面板', () => {
  it('預設：固定項目、變更過的技能、戰鬥（MA 的組合）、能力值、初始值的技能（依分類）、共通傷害；日文的標題', () => {
    const r = fmt(IA);
    expect(r.lang).toBe('ja');
    expect(r.martial).toBe('ma');
    /* 説得 105 → 99 */
    expect(r.warnings).toEqual([{ kind: 'capped', count: 1 }]);
    expect(section(r.text, '固定')).toEqual([
      '1d100<={SAN} 【正気度ロール】',
      ':SAN-',
      ':SAN.max={SAN} 【不定の基準を更新】',
      'CCB<=80 【アイデア】',
      'CCB<=70 【幸運】',
      'CCB<=85 【知識】',
      'CCB<=75 【目星】',
      'CCB<=60 【聞き耳】',
      'CCB<=70 【図書館】',
    ]);
    /* 技能值和初始值不同的；100 以上寫成 99；自己加的技能（料理）看不出初始值也算 */
    expect(section(r.text, '変更した技能')).toEqual([
      'CCB<=99 【説得】',
      'CCB<=5 【クトゥルフ神話】',
      'CCB<=45 【芸術（絵画）】',
      'CCB<=60 【料理】',
    ]);
    /* 閃避、拳最前面；MA（31）和拳、踢、頭槌、擒抱組合，骰子加倍、DB 不加倍 */
    expect(section(r.text, '戦闘')).toEqual([
      'CCB<=26 【回避】',
      'CCB<=50 【こぶし（パンチ）】',
      'CBRB(50,31) 【こぶし（パンチ）＋MA】',
      '2d3+1d4 【こぶし（パンチ）＋MAダメージ】',
      'CCB<=25 【キック】',
      'CBRB(25,31) 【キック＋MA】',
      '2d6+1d4 【キック＋MAダメージ】',
      'CCB<=45 【組み付き】',
      'CBRB(45,31) 【組み付き＋MA】',
      'CCB<=10 【頭突き】',
      'CBRB(10,31) 【頭突き＋MA】',
      '2d4+1d4 【頭突き＋MAダメージ】',
      'CCB<=31 【マーシャルアーツ】',
      'CCB<=50 【拳銃】',
    ]);
    expect(section(r.text, '能力値')).toHaveLength(8);
    expect(section(r.text, '能力値')[0]).toBe('CCB<=10*5 【STR × 5】');
    expect(section(r.text, '初期値の技能')).toEqual([
      '── 戦闘技能',
      'CCB<=15 【サブマシンガン】',
      '── 探索技能',
      'CCB<=30 【応急手当】',
      '── 行動技能',
      'CCB<=20 【運転（自動車）】',
      'CCB<=5 【製作（）】',
      '── 交渉技能',
      'CCB<=85 【母国語（日本語）】',
      '── 知識技能',
      'CCB<=5 【芸術（写真）】',
      'CCB<=20 【歴史】',
    ]);
    expect(section(r.text, '共通ダメージ')).toEqual([
      '1d3+1d4 【ダメージ判定】',
      '1d4+1d4 【ダメージ判定】',
      '1d6+1d4 【ダメージ判定】',
    ]);
    /* 段落的順序 */
    const heads = r.text.split('\n').filter((l) => l.startsWith('──── '));
    expect(heads).toEqual([
      '──── 固定 ────',
      '──── 変更した技能 ────',
      '──── 戦闘 ────',
      '──── 能力値 ────',
      '──── 初期値の技能 ────',
      '──── 共通ダメージ ────',
    ]);
    /* 輸入的每個檢定都還在（沒有丟掉的行） */
    for (const line of IA.split('\n').filter((l) => !l.includes('説得')))
      expect(r.text.split('\n'), line).toContain(line);
  });

  it('能力值：回避＝DEX×2、母国語＝EDU×5 用輸入裡的能力值算；沒有能力值時放在變更過的技能並提醒', () => {
    const p = readPalette({ commands: IA });
    expect(p.stats).toMatchObject({ DEX: 13, EDU: 17 });
    expect(p.skills.find((s) => s.name === '回避')).toMatchObject({ initial: 26, changed: false });
    const noStats = IA.split('\n')
      .filter((l) => !l.includes(' × 5'))
      .join('\n');
    const r = fmt(noStats);
    expect(section(r.text, '変更した技能')).toContain('CCB<=85 【母国語（日本語）】');
    expect(section(r.text, '戦闘')[0]).toBe('CCB<=26 【回避】');
    expect(r.warnings).toContainEqual({ kind: 'noBase', names: ['回避', '母国語（日本語）'] });
  });

  it('全形數字與符號、指令裡的空白、標籤前沒有空白都讀得懂；整形後是半形', () => {
    const r = fmt(
      'ＣＣＢ＜＝７５　【目星】\nCCB <= 60 【聞き耳】\nCCB<=70【図書館】\nCCB<=１２*5 【DEX × 5】',
    );
    expect(section(r.text, '固定')).toEqual([
      ':SAN-',
      ':SAN.max={SAN} 【不定の基準を更新】',
      'CCB<=75 【目星】',
      'CCB<=60 【聞き耳】',
      'CCB<=70 【図書館】',
    ]);
    expect(section(r.text, '能力値')).toEqual(['CCB<=12*5 【DEX × 5】']);
  });

  it('100 以上：開著時寫成 99，關掉時照原本的值（都算變更過的技能）', () => {
    expect(fmt('CCB<=100 【目星】\nCCB<=150 【料理】').text).toContain('CCB<=99 【料理】');
    const off = fmt('CCB<=100 【目星】\nCCB<=150 【料理】', { cap99: false }).text;
    expect(off).toContain('CCB<=100 【目星】');
    expect(off).toContain('CCB<=150 【料理】');
  });

  it('重複的技能都留著（各自判斷）並提醒；看不懂的行照原樣放在「その他」', () => {
    const r = fmt(
      'CCB<=25 【目星】\nCCB<=80 【目星】\nCBR(75,60) 【目星&聞き耳】\nメモ：PC1 と知り合い',
    );
    expect(section(r.text, '固定')).toContain('CCB<=25 【目星】');
    expect(section(r.text, '固定')).toContain('CCB<=80 【目星】');
    expect(r.warnings).toContainEqual({ kind: 'duplicate', names: ['目星'] });
    expect(section(r.text, 'その他')).toEqual([
      'CBR(75,60) 【目星&聞き耳】',
      'メモ：PC1 と知り合い',
    ]);
    expect(r.warnings).toContainEqual({ kind: 'other', count: 2 });
  });

  it('空白、只有空行、沒有檢定的文字：沒有輸出（開關產生的行也不加）、提醒讀不到檢定', () => {
    for (const t of ['', '   \n\n  ', 'こんにちは']) {
      const r = fmt(t);
      expect(r.text).toBe('');
      expect(r.warnings[0]).toEqual({ kind: 'noChecks' });
    }
  });

  it('整形後的結果再整形一次，結果相同（標題、開關產生的行、MA 的組合不會重複）', () => {
    const once = fmt(IA).text;
    expect(fmt(once).text).toBe(once);
    const all = opts({ read: true, sanGain: true, hpLoss: true, hpGain: true, opposed: true });
    const twice = arrangePalette(readPalette({ commands: once }), all);
    expect(arrangePalette(readPalette({ commands: twice.text }), all).text).toBe(twice.text);
  });
});

describe('開關與段落標題', () => {
  it('每個開關（預設：常用三技能放固定、SAN 減少、不定的狂氣、100 以上寫成 99）', () => {
    const all = fmt(IA, {
      read: true,
      sanGain: true,
      hpLoss: true,
      hpGain: true,
      opposed: true,
    }).text;
    expect(section(all, '固定').slice(0, 5)).toEqual([
      '【既読】',
      '1d100<={SAN} 【正気度ロール】',
      ':SAN-',
      ':SAN+',
      ':SAN.max={SAN} 【不定の基準を更新】',
    ]);
    expect(section(all, '固定').at(-1)).toBe('RESB(自分-相手) 【対抗ロール】');
    expect(section(all, '戦闘').slice(0, 3)).toEqual([':HP-', ':HP+', 'CCB<=26 【回避】']);
    const none = fmt(IA, { sanLoss: false, indefinite: false, pinCommon: false }).text;
    expect(section(none, '固定')).toEqual([
      '1d100<={SAN} 【正気度ロール】',
      'CCB<=80 【アイデア】',
      'CCB<=70 【幸運】',
      'CCB<=85 【知識】',
    ]);
    /* 常用三技能不放固定時照技能值分（目星、聞き耳、図書館都變更過） */
    expect(section(none, '変更した技能').slice(0, 3)).toEqual([
      'CCB<=60 【聞き耳】',
      'CCB<=70 【図書館】',
      'CCB<=75 【目星】',
    ]);
  });

  it('只列變更過的技能：沒有初始值的技能那一段（回避、こぶし照樣在戰鬥）', () => {
    const r = fmt(IA, { changedOnly: true }).text;
    expect(r).not.toContain('初期値の技能');
    expect(r).not.toContain('【サブマシンガン】');
    expect(section(r, '戦闘').slice(0, 2)).toEqual([
      'CCB<=26 【回避】',
      'CCB<=50 【こぶし（パンチ）】',
    ]);
  });

  it('語言：跟著輸入、指定繁中（標題、分類、工具加的行換成繁中；技能名稱照原文）', () => {
    const r = fmt(IA, { lang: 'zh', opposed: true });
    expect(r.lang).toBe('zh');
    expect(section(r.text, '固定項目')).toContain(':SAN.max={SAN} 重設不定的狂氣的起點');
    expect(section(r.text, '固定項目')).toContain('RESB(自己-對方) 對抗擲骰');
    expect(section(r.text, '戰鬥')).toContain('CBRB(50,31) こぶし（パンチ）＋武術');
    expect(section(r.text, '戰鬥')).toContain('2d3+1d4 こぶし（パンチ）＋武術（傷害）');
    expect(section(r.text, '初始值的技能')[0]).toBe('── 戰鬥技能');
  });

  it('段落標題可以改；清空時不輸出那一段的標題', () => {
    const r = fmt(IA, { titles: { fixed: '★ よく使う', initial: '' } }).text;
    expect(r.split('\n')[0]).toBe('──── ★ よく使う ────');
    expect(r).not.toContain('──── 初期値の技能 ────');
    expect(r).toContain('── 戦闘技能');
  });

  it('存在瀏覽器裡的選項讀回來時整理：型別不對的用預設、標題最多 100 字', () => {
    expect(sanitizeFormatOptions(null)).toEqual({ ...DEFAULT_FORMAT_OPTIONS, titles: {} });
    expect(
      sanitizeFormatOptions({
        lang: 'en',
        cap99: 'no',
        read: true,
        titles: { fixed: 'x'.repeat(200), y: 'z', damage: 3 },
      }),
    ).toEqual({ ...DEFAULT_FORMAT_OPTIONS, read: true, titles: { fixed: 'x'.repeat(100) } });
  });
});

describe('修正輪（2026-12-10）：提醒、對抗擲骰、開關控制的行', () => {
  it('「100 以上寫成 99」改到時提醒改了幾個（每一行算一次；關掉時不提醒）', () => {
    const t =
      'CCB<=105 【説得】\nCCB<=100 【目星】\nCCB<=99 【聞き耳】\nCCB<=150 【こぶし（パンチ）】\nCCB<=31 【マーシャルアーツ】';
    expect(fmt(t).warnings).toContainEqual({ kind: 'capped', count: 3 });
    expect(fmt(t, { cap99: false }).warnings.find((w) => w.kind === 'capped')).toBeUndefined();
  });

  it('對抗擲骰：只拿掉本站寫法的（兩種語言、RES／RESB），使用者自己寫數字的照原樣放在「其他」', () => {
    const t = [
      'CCB<=75 【目星】',
      'RESB(自分-相手) 【対抗ロール】',
      'RES(自己-對方) 對抗擲骰',
      'RESB(15-50) 【対抗ロール】',
      'resb(x-y) 【対抗ロール】',
    ].join('\n');
    const r = fmt(t);
    expect(section(r.text, 'その他')).toEqual([
      'RESB(15-50) 【対抗ロール】',
      'resb(x-y) 【対抗ロール】',
    ]);
    expect(r.text).not.toContain('自分-相手');
    expect(r.warnings).toContainEqual({ kind: 'toggled', count: 2 });
  });

  it('開關控制的行：開關關著而輸入裡有時提醒（開著時重新產生、不提醒）；寫了數字的指令照留', () => {
    const t = [
      'CCB<=75 【目星】',
      ':SAN-',
      ':HP-',
      ':HP+',
      '【既読】',
      ':SAN.max={SAN} 【不定リセット】',
      ':SAN-1 【減少】',
    ].join('\n');
    const r = fmt(t);
    /* 預設：SAN 減少、不定的狂氣開著（重新產生），HP 的兩行與已讀關著 */
    expect(r.warnings).toContainEqual({ kind: 'toggled', count: 3 });
    expect(section(r.text, 'その他')).toEqual([':SAN-1 【減少】']);
    const on = fmt(t, { read: true, hpLoss: true, hpGain: true });
    expect(on.warnings.find((w) => w.kind === 'toggled')).toBeUndefined();
    /* MA 的組合：MA 不用時也算 */
    const once = fmt(IA).text;
    expect(fmt(once, {}, { mode: 'none', value: null }).warnings).toContainEqual({
      kind: 'toggled',
      count: 7,
    });
  });

  it('武器的傷害先轉半形（１ｄ４＋１、1D4＋2）', () => {
    const p = readPalette({ commands: IA });
    const knife = p.skills.find((s) => s.name === 'キック') ?? null;
    const r = arrangePalette(p, opts(), undefined, [
      {
        id: 'a',
        name: 'ナイフ',
        skillId: knife?.id ?? null,
        damage: '１ｄ４＋１',
        db: true,
        malfunction: null,
      },
      { id: 'b', name: '鉈', skillId: null, damage: '1D4＋2', db: false, malfunction: null },
    ]);
    expect(section(r.text, '戦闘').slice(-2)).toEqual([
      '1d4+1+1d4 【ナイフダメージ】',
      '1D4+2 【鉈ダメージ】',
    ]);
  });
});

describe('MA／武道與武器', () => {
  it('武道（組技）只和擒抱組合；技能值空白時用聊天面板裡的武道', () => {
    const text = `${IA}\nCCB<=41 【武道（柔道）】`;
    const r = fmt(text, {}, { mode: 'budoGrapple', value: null });
    expect(r.martial).toBe('budoGrapple');
    const c = section(r.text, '戦闘');
    expect(c).toContain('CBRB(45,41) 【組み付き＋武道】');
    expect(c.join('\n')).not.toContain('こぶし（パンチ）＋');
    /* 武道（立技）：拳、踢、頭槌；技能值直接填 */
    const s = fmt(text, {}, { mode: 'budoStand', value: 60 });
    expect(section(s.text, '戦闘')).toContain('CBRB(25,60) 【キック＋武道】');
    expect(section(s.text, '戦闘')).not.toContain('CBRB(45,60) 【組み付き＋武道】');
  });

  it('不用、MA 是初始值（1）時沒有組合；指定 MA 但技能值 1 以下時提醒', () => {
    expect(fmt(IA, {}, { mode: 'none', value: null }).text).not.toContain('CBRB');
    const low = IA.replace('CCB<=31 【マーシャルアーツ】', 'CCB<=1 【マーシャルアーツ】');
    expect(fmt(low).martial).toBe('none');
    const r = fmt(low, {}, { mode: 'ma', value: null });
    expect(r.text).not.toContain('CBRB');
    expect(r.warnings).toContainEqual({ kind: 'martialLow' });
  });

  it('看不出 DB 時傷害不加 DB 並提醒；沒有 DB（1d3 【ダメージ判定】）時不加', () => {
    const noDmg = IA.split('\n')
      .filter((l) => !l.includes('ダメージ判定'))
      .join('\n');
    const r = fmt(noDmg);
    expect(section(r.text, '戦闘')).toContain('2D3 【こぶし（パンチ）＋MAダメージ】');
    expect(r.warnings).toContainEqual({ kind: 'dbUnknown' });
    const zero = fmt(`${noDmg}\n1d3 【ダメージ判定】`);
    expect(section(zero.text, '戦闘')).toContain('2d3 【こぶし（パンチ）＋MAダメージ】');
    expect(zero.warnings).not.toContainEqual({ kind: 'dbUnknown' });
  });

  it('加的武器：檢定（故障）＋傷害（加 DB）放在戰鬥，用到的技能不再另外列出', () => {
    const p = readPalette({ commands: IA });
    const gun = p.skills.find((s) => s.name === '拳銃');
    const smg = p.skills.find((s) => s.name === 'サブマシンガン');
    const weapons: PaletteWeapon[] = [
      {
        id: 'a',
        name: 'ベレッタ',
        skillId: gun?.id ?? null,
        damage: '1D10',
        db: false,
        malfunction: 98,
      },
      { id: 'b', name: '', skillId: smg?.id ?? null, damage: '1d10', db: false, malfunction: null },
      { id: 'c', name: 'ナイフ', skillId: null, damage: '1d4 + 2', db: true, malfunction: null },
    ];
    const r = arrangePalette(p, opts(), undefined, weapons);
    const c = section(r.text, '戦闘');
    expect(c.slice(-5)).toEqual([
      'CCB(98)<=50 【ベレッタ】',
      '1D10 【ベレッタダメージ】',
      'CCB<=15 【サブマシンガン】',
      '1d10 【サブマシンガンダメージ】',
      '1d4+2+1d4 【ナイフダメージ】',
    ]);
    expect(r.text.split('\n')).not.toContain('CCB<=50 【拳銃】');
    expect(section(r.text, '初期値の技能')).not.toContain('CCB<=15 【サブマシンガン】');
  });
});

/* ---------- 本站 6 版角色卡的聊天面板 ---------- */

function sample6(): Sheet {
  const s = newSheet('六版', 6);
  s.info.name = '林子安';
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
  const k = (key: string) => {
    const x = s.skills.find((y) => y.key === key);
    if (!x) throw new Error(key);
    return x;
  };
  k('spotHidden').occupation = 50;
  k('psychology').interest = 20;
  k('handgun').occupation = 30;
  k('art').specialty = '繪畫';
  k('art').interest = 10;
  s.weapons.push({
    ...s.weapons[0],
    id: 'w2',
    name: '手槍',
    skillId: k('handgun').id,
    damage: '1D10',
    damageMore: [{ label: '近距離', value: '1D10+2' }],
  });
  return s;
}

describe('本站 6 版角色卡的聊天面板', () => {
  it('一般（CC）：繁中的標題；武器的檢定與傷害放在戰鬥；「//名稱=值」照留在最後', () => {
    const s = sample6();
    const r = fmt(chatPalette(s));
    expect(r.lang).toBe('zh');
    expect(r.martial).toBe('none');
    expect(r.warnings).toEqual([]);
    expect(section(r.text, '固定項目')).toEqual([
      'CC<={SAN} 理智檢定',
      ':SAN-',
      ':SAN.max={SAN} 重設不定的狂氣的起點',
      'CC<=80 靈感',
      'CC<=70 幸運',
      'CC<=75 知識',
      'CC<=75 偵查',
      'CC<=25 聆聽',
      'CC<=25 圖書館使用',
    ]);
    expect(section(r.text, '變更過的技能')).toEqual(['CC<=25 心理學', 'CC<=15 藝術（繪畫）']);
    expect(section(r.text, '戰鬥')).toEqual([
      'CC<=22 閃避',
      'CC<=50 拳擊',
      'CC<=50 手槍',
      'CC<=50 徒手',
      '1D3+{DB} 徒手（傷害）',
      'CC<=50 手槍',
      '1D10 手槍（傷害）',
      '1D10+2 手槍（近距離）（傷害）',
    ]);
    expect(section(r.text, '能力值')[0]).toBe('CC<=60 STR');
    expect(section(r.text, '初始值的技能')).toContain('CC<=75 母語');
    const lines = r.text.split('\n');
    expect(lines.slice(-9)).toEqual([
      '//DB=+1D4',
      '//STR=12',
      '//CON=13',
      '//POW=14',
      '//DEX=11',
      '//APP=10',
      '//SIZ=15',
      '//INT=16',
      '//EDU=15',
    ]);
    /* 輸入的每一行都還在 */
    for (const line of chatPalette(s).split('\n')) expect(lines, line).toContain(line);
  });

  it('CCB：組合與對抗也用 B 的指令；MA 的傷害用 {DB}', () => {
    const s = sample6();
    s.rollCommand = 'CCB';
    const k = s.skills.find((x) => x.key === 'martialArts');
    if (k) k.occupation = 40;
    const r = fmt(chatPalette(s), { opposed: true });
    expect(section(r.text, '固定項目').at(-1)).toBe('RESB(自己-對方) 對抗擲骰');
    expect(section(r.text, '戰鬥')).toContain('CBRB(50,41) 拳擊＋武術');
    expect(section(r.text, '戰鬥')).toContain('2D3+{DB} 拳擊＋武術（傷害）');
    s.rollCommand = undefined;
    expect(fmt(chatPalette(s), { opposed: true }).text).toContain('RES(自己-對方) 對抗擲骰');
    expect(fmt(chatPalette(s)).text).toContain('CBR(50,41) 拳擊＋武術');
  });

  it('參照式：只有聊天面板時讀不到參照的值（放在變更過的技能並提醒）；有參數（角色卡、CCFOLIA 的 JSON）時照值分', () => {
    const s = sample6();
    s.paletteRefs = true;
    const text = chatPalette(s);
    const only = fmt(text);
    expect(only.warnings.find((w) => w.kind === 'unresolved')).toBeTruthy();
    const d = ccfoliaData(s);
    const r = arrangePalette(
      readPalette({ commands: d.commands ?? '', params: d.params, status: d.status }),
      opts(),
    );
    expect(r.warnings).toEqual([]);
    expect(section(r.text, '變更過的技能')).toEqual([
      'CC<={心理學} 心理學',
      'CC<={藝術（繪畫）} 藝術（繪畫）',
    ]);
    expect(section(r.text, '固定項目')).toContain('CC<={偵查} 偵查');
    expect(section(r.text, '初始值的技能')).toContain('CC<={母語} 母語');
    /* 貼上 CCFOLIA 的角色資料（剪貼簿 JSON）也一樣 */
    const json = serializeCharacterClipboard(d);
    const src = sourceFromText(json);
    expect(src?.json).toBeTruthy();
    expect(arrangePalette(readPalette(src as NonNullable<typeof src>), opts()).text).toBe(r.text);
    /* 只放有點數的技能：沒點數的寫數字，照樣分得出來 */
    /* 參照的都是有點數的（當作變更過的技能），沒點數的寫數字：只有聊天面板也分得出來 */
    s.paletteRefsPointsOnly = true;
    const pts = fmt(chatPalette(s));
    expect(pts.warnings).toContainEqual({
      kind: 'unresolved',
      names: ['手槍', '偵查', '心理學', '藝術（繪畫）'],
    });
    expect(section(pts.text, '變更過的技能')).toEqual([
      'CC<=75 母語',
      'CC<={心理學} 心理學',
      'CC<={藝術（繪畫）} 藝術（繪畫）',
    ]);
    expect(section(pts.text, '初始值的技能')).toContain('CC<=25 踢擊');
    /* 參照式的屬性也是參照：閃避（DEX×2）、母語（EDU×5）看不出初始值 */
    expect(pts.warnings).toContainEqual({ kind: 'noBase', names: ['閃避', '母語'] });
  });

  it('壞掉的 JSON 讀不懂（null）；7 版的聊天面板提醒', () => {
    expect(sourceFromText('{"kind":"character"')).toBeNull();
    expect(sourceFromText('{"a":1}')).toBeNull();
    const s7 = newSheet('七版');
    Object.assign(s7.stats, { STR: 50, DEX: 60, SIZ: 50 });
    expect(fmt(chatPalette(s7)).warnings[0]).toEqual({ kind: 'edition7' });
  });
});
