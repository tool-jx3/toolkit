/**
 * coc-sheet 的 6 版模式（2026-12-05，規格 F74～F83、3.10～3.12）：6 版的角色卡、能力值表、6 版的計算、
 * 換版本、CCFOLIA 輸出（6 版）、成長紀錄的套用與取消套用；7 版的角色卡、存檔與輸出不變。
 */
import { describe, expect, it } from 'vitest';
import { parseCharacterClipboard } from '@/ccfolia';
import { damageBonus6, skillPointBudgets6 } from '@/core/coc';
import { convertEdition, skillsPristine } from '@/tools/coc-sheet/edition';
import { applyGrowthEntry, revertGrowthEntry } from '@/tools/coc-sheet/growth';
import {
  DATA_VERSION,
  defaultSkills,
  newSheet,
  readProject,
  type Sheet,
  SKILL_CATALOG_6,
  SKILL_SLOTS_6,
  sanitizeData,
  sanitizeSheet,
} from '@/tools/coc-sheet/model';
import { ccfoliaData, ccfoliaJson, chatPalette } from '@/tools/coc-sheet/output';
import {
  autoDerived,
  autoLuck,
  baseLabel,
  derived,
  effectiveStats,
  luckValue,
  skillValue,
  weaponValue,
} from '@/tools/coc-sheet/rules';
import { SKILL_NAMES_6 } from '@/tools/coc-sheet/strings';

const byKey = (s: Sheet, key: string) => {
  const k = s.skills.find((x) => x.key === key);
  if (!k) throw new Error(key);
  return k;
};

/** 6 版的林子安：STR 12 CON 13 POW 14 DEX 11 APP 10 SIZ 15 INT 16 EDU 15（＋增加分 2） */
function sample6(): Sheet {
  const s = newSheet('六版', 6);
  s.info.name = '林子安';
  s.info.occupation = '私家偵探';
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
  (s.stats6 as NonNullable<Sheet['stats6']>).add.EDU = 2;
  return s;
}

describe('6 版的角色卡', () => {
  it('新角色卡：edition、能力值表、72 格技能（65 個預設＋7 列空白）、徒手連到拳擊', () => {
    const s = newSheet('甲', 6);
    expect(s.edition).toBe(6);
    expect(s.stats6?.add.STR).toBeNull();
    expect(s.stats6?.other.EDU).toBeNull();
    expect(s.skills).toHaveLength(SKILL_SLOTS_6);
    expect(SKILL_CATALOG_6.filter((r) => r.key)).toHaveLength(65);
    expect(s.skills.slice(-7).every((k) => k.kind === 'custom' && !k.name)).toBe(true);
    expect(s.skills.slice(0, 6).map((k) => `${k.name}${baseLabel(k.base)}`)).toEqual([
      '拳擊50%',
      '踢擊25%',
      '頭槌10%',
      '擒抱25%',
      '武術1%',
      '閃避DEX×2',
    ]);
    expect(byKey(s, 'ownLanguage')).toMatchObject({ kind: 'specialty', base: 'EDU*5' });
    expect(byKey(s, 'creditRating')).toMatchObject({ base: 15, checkable: true });
    expect(byKey(s, 'cthulhuMythos')).toMatchObject({ base: 0, checkable: false });
    expect(s.weapons).toHaveLength(1);
    expect(s.weapons[0]).toMatchObject({ name: '徒手', skillId: byKey(s, 'fist').id });
    /* 每個預設技能都有名稱 */
    for (const r of SKILL_CATALOG_6) if (r.key) expect(SKILL_NAMES_6[r.key]).toBeTruthy();
  });

  it('7 版的新角色卡沒有 6 版的欄位（和以前相同）', () => {
    const s = newSheet();
    expect('edition' in s).toBe(false);
    expect('stats6' in s).toBe(false);
    expect(Object.keys(s).at(-1)).toBe('memo');
    expect(JSON.stringify(sanitizeSheet(JSON.parse(JSON.stringify(s))))).toBe(JSON.stringify(s));
  });

  it('能力值表：合計＝基本＋增加分＋其他（基本空白時空白、最少 0）', () => {
    const s = sample6();
    (s.stats6 as NonNullable<Sheet['stats6']>).other.STR = -20;
    s.stats.APP = null;
    (s.stats6 as NonNullable<Sheet['stats6']>).add.APP = 3;
    const t = effectiveStats(s);
    expect(t).toMatchObject({ EDU: 17, STR: 0, APP: null, CON: 13 });
    /* 7 版：就是 stats（同一個物件） */
    const s7 = newSheet();
    expect(effectiveStats(s7)).toBe(s7.stats);
  });

  it('6 版的計算：HP⌈(CON＋SIZ)÷2⌉、MP＝POW、初始理智 POW×5、DB、沒有體格、移動力不自動、點數 EDU×20／INT×10', () => {
    const s = sample6();
    byKey(s, 'cthulhuMythos').value = 4;
    expect(autoDerived(s)).toEqual({
      hpMax: 14,
      mpMax: 14,
      sanStart: 70,
      sanMax: 95,
      mov: null,
      db: '+1D4',
      build: null,
      dodge: 22,
      budget: { occupation: 340, interest: 160 },
    });
    s.build = 3;
    expect(derived(s).build).toBeNull();
    s.stats.CON = 12;
    expect(autoDerived(s).hpMax).toBe(14);
    s.stats.CON = null;
    expect(autoDerived(s).hpMax).toBeNull();
  });

  it('6 版的 DB 表（共用的 damageBonus6）與技能點數', () => {
    expect([12, 13, 16, 17, 24, 25, 32, 33, 40, 41, 56, 57, 72].map(damageBonus6)).toEqual([
      '-1D6',
      '-1D4',
      '-1D4',
      '0',
      '0',
      '+1D4',
      '+1D4',
      '+1D6',
      '+1D6',
      '+2D6',
      '+2D6',
      '+3D6',
      '+3D6',
    ]);
    expect(skillPointBudgets6({ EDU: 15, INT: 16 })).toEqual({ occupation: 300, interest: 160 });
    expect(skillPointBudgets6({ EDU: null })).toEqual({ occupation: null, interest: null });
  });

  it('閃避 DEX×2、母語 EDU×5（用合計）；幸運空白＝POW×5', () => {
    const s = sample6();
    const st = effectiveStats(s);
    expect(skillValue(byKey(s, 'dodge'), st)).toBe(22);
    expect(skillValue(byKey(s, 'ownLanguage'), st)).toBe(85);
    expect(autoLuck(s)).toBe(70);
    expect(luckValue(s)).toBe(70);
    s.luck = 65;
    expect(luckValue(s)).toBe(65);
    expect(autoLuck(newSheet())).toBeNull();
    /* 徒手連到拳擊 */
    expect(weaponValue(s.weapons[0], s)).toBe(50);
  });

  it('存檔：6 版的欄位讀得回來；壞掉的能力值表用空白；rollCommand 只有 CCB', () => {
    const s = sample6();
    s.rollCommand = 'CCB';
    const back = sanitizeSheet(JSON.parse(JSON.stringify(s)));
    expect(back).toEqual(s);
    const broken = sanitizeSheet({
      ...JSON.parse(JSON.stringify(s)),
      stats6: 'x',
      rollCommand: 'CC',
    });
    expect(broken.stats6?.add.EDU).toBeNull();
    expect('rollCommand' in broken).toBe(false);
    /* 技能壞掉時用 6 版的預設技能 */
    expect(sanitizeSheet({ edition: 6, skills: 'x' }).skills).toHaveLength(SKILL_SLOTS_6);
    expect(DATA_VERSION).toBe(3);
    const p = readProject({ sheets: [s, newSheet()], currentId: s.id });
    expect(p?.sheets[0].edition).toBe(6);
    expect(p?.sheets[1].edition).toBeUndefined();
  });
});

describe('換版本', () => {
  it('7 → 6：技能表換成 6 版的預設、徒手改連拳擊、其他武器改成直接填、其餘照留', () => {
    const s = newSheet('甲');
    s.info.name = '林子安';
    Object.assign(s.stats, { STR: 50, DEX: 60 });
    byKey(s, 'firearmsHandgun').occupation = 30;
    s.weapons.push({
      ...s.weapons[0],
      id: 'w2',
      name: '手槍',
      skillId: byKey(s, 'firearmsHandgun').id,
    });
    expect(skillsPristine(s)).toBe(false);
    const six = convertEdition(s, 6);
    expect(six.edition).toBe(6);
    expect(six.id).toBe(s.id);
    expect(six.info.name).toBe('林子安');
    expect(six.stats.STR).toBe(50);
    expect(six.skills.map((k) => k.name)).toEqual(defaultSkills(6).map((k) => k.name));
    expect(six.weapons[0].skillId).toBe(byKey(six, 'fist').id);
    expect(six.weapons[1]).toMatchObject({ skillId: null, value: 50 });
    expect(skillsPristine(six)).toBe(true);
  });

  it('6 → 7：能力值表的合計變成屬性，拿掉 6 版的欄位', () => {
    const s = sample6();
    s.rollCommand = 'CCB';
    const seven = convertEdition(s, 7);
    expect(seven.stats.EDU).toBe(17);
    expect('edition' in seven || 'stats6' in seven || 'rollCommand' in seven).toBe(false);
    expect(seven.skills).toHaveLength(60);
    expect(seven.weapons[0].skillId).toBe(byKey(seven, 'fightingBrawl').id);
    expect(convertEdition(seven, 7)).toBe(seven);
  });
});

describe('6 版的 CCFOLIA 輸出', () => {
  it('狀態 HP／MP／SAN（沒有幸運）、參數是合計、DB、移動力', () => {
    const s = sample6();
    s.mov = 8;
    s.hp.current = 10;
    const d = ccfoliaData(s);
    expect(d.status).toEqual([
      { label: 'HP', value: 10, max: 14 },
      { label: 'MP', value: 14, max: 14 },
      { label: 'SAN', value: 70, max: 99 },
    ]);
    expect(d.params?.map((p) => `${p.label}=${p.value}`)).toEqual([
      'STR=12',
      'CON=13',
      'POW=14',
      'DEX=11',
      'APP=10',
      'SIZ=15',
      'INT=16',
      'EDU=17',
      'DB=+1D4',
      '移動力=8',
    ]);
    expect(d.initiative).toBe(11);
    expect(d.memo).toBe('職業：私家偵探');
    expect(parseCharacterClipboard(ccfoliaJson(s)).ok).toBe(true);
  });

  it('聊天面板：屬性 ×5、靈感／幸運／知識、技能、武器、//DB= 等；CCB', () => {
    const s = sample6();
    const lines = chatPalette(s).split('\n');
    expect(lines.slice(0, 12)).toEqual([
      'CC<={SAN} 理智檢定',
      'CC<=80 靈感',
      'CC<=70 幸運',
      'CC<=85 知識',
      'CC<=60 STR',
      'CC<=65 CON',
      'CC<=70 POW',
      'CC<=55 DEX',
      'CC<=50 APP',
      'CC<=75 SIZ',
      'CC<=80 INT',
      'CC<=85 EDU',
    ]);
    expect(lines).toContain('CC<=50 拳擊');
    expect(lines).toContain('CC<=22 閃避');
    expect(lines).toContain('CC<=85 母語');
    expect(lines).toContain('CC<=50 徒手');
    expect(lines).toContain('1D3+{DB} 徒手（傷害）');
    expect(lines.slice(-9)).toEqual([
      '//DB=+1D4',
      '//STR=12',
      '//CON=13',
      '//POW=14',
      '//DEX=11',
      '//APP=10',
      '//SIZ=15',
      '//INT=16',
      '//EDU=17',
    ]);
    s.rollCommand = 'CCB';
    expect(chatPalette(s).split('\n')[0]).toBe('CCB<={SAN} 理智檢定');
    expect(chatPalette(s)).toContain('CCB<=50 拳擊');
  });

  it('參照式：{STR}*5、{INT}*5 靈感、自動的幸運 {POW}*5、技能寫進參數；不寫 //', () => {
    const s = sample6();
    s.paletteRefs = true;
    const text = chatPalette(s);
    const lines = text.split('\n');
    expect(lines.slice(0, 5)).toEqual([
      'CC<={SAN} 理智檢定',
      'CC<={INT}*5 靈感',
      'CC<={POW}*5 幸運',
      'CC<={EDU}*5 知識',
      'CC<={STR}*5 STR',
    ]);
    expect(lines).toContain('CC<={拳擊} 拳擊');
    expect(lines).toContain('CC<={拳擊} 徒手');
    expect(text).not.toContain('//');
    s.luck = 65;
    expect(chatPalette(s).split('\n')[2]).toBe('CC<=65 幸運');
    const params = ccfoliaData(s).params ?? [];
    expect(params.find((p) => p.label === '拳擊')?.value).toBe('50');
  });
});

describe('成長紀錄', () => {
  function withLog(s: Sheet): Sheet {
    s.growthLog = [
      {
        id: 'g1',
        scenario: '幽靈船',
        date: '2026-12-05',
        memo: '',
        applied: false,
        items: [
          { id: 'i1', target: byKey(s, 'spotHidden').id, delta: 5 },
          { id: 'i2', target: 'stat:EDU', delta: 1 },
          { id: 'i3', target: 'san', delta: -3 },
          { id: 'i4', target: 'gone', delta: 2 },
          { id: 'i5', target: '', delta: 9 },
        ],
      },
    ];
    return s;
  }

  it('6 版：技能加在成長、屬性加在增加分、理智從初始理智扣；找不到的不算；取消套用回到原本', () => {
    const s = withLog(sample6());
    const before = JSON.parse(JSON.stringify(s));
    expect(applyGrowthEntry(s, 'g1')).toEqual({ missing: 1 });
    expect(byKey(s, 'spotHidden').growth).toBe(5);
    expect(s.stats6?.add.EDU).toBe(3);
    expect(s.san.current).toBe(67);
    expect(s.growthLog?.[0].applied).toBe(true);
    /* 再套用一次不動 */
    applyGrowthEntry(s, 'g1');
    expect(byKey(s, 'spotHidden').growth).toBe(5);
    /* 存檔讀回來仍可以取消套用 */
    const saved = sanitizeSheet(JSON.parse(JSON.stringify(s)));
    expect(revertGrowthEntry(saved, 'g1')).toEqual({ kept: 0 });
    expect(saved).toEqual(sanitizeSheet(before));
  });

  it('7 版：屬性加在屬性；直接填了技能值的技能加在技能值；之後手動改過的照留', () => {
    const s = newSheet('甲');
    s.stats.EDU = 60;
    byKey(s, 'spotHidden').value = 40;
    withLog(s);
    applyGrowthEntry(s, 'g1');
    expect(s.stats.EDU).toBe(61);
    expect(byKey(s, 'spotHidden')).toMatchObject({ value: 45, growth: null });
    expect(s.san.current).toBe(0);
    s.stats.EDU = 70;
    expect(revertGrowthEntry(s, 'g1')).toEqual({ kept: 1 });
    expect(s.stats.EDU).toBe(70);
    expect(byKey(s, 'spotHidden').value).toBe(40);
    expect(s.san.current).toBeNull();
  });

  it('存檔：只有有紀錄時才有 growthLog', () => {
    const s = newSheet();
    expect('growthLog' in sanitizeSheet({ ...s, growthLog: [] })).toBe(false);
    const d = sanitizeData({ sheets: [withLog(newSheet())] });
    expect(d?.sheets[0].growthLog?.[0].items).toHaveLength(5);
  });
});
