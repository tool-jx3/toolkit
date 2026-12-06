/**
 * 角色卡的自動計算（規格 3.2、3.10）：技能值、困難／極限、HP／MP／SAN、移動力、DB／體格、技能點數。
 * 規則在共用的 `@/core/coc`；這裡把角色卡的欄位接上去，並決定「空白＝自動」的值。
 * 6 版（2026-12-05）：屬性是能力值表的合計（基本＋增加分＋其他），HP、MP、SAN、DB、技能點數用 6 版的算法，沒有體格。
 */
import {
  damageBonus6,
  damageBonus7,
  derivedStats,
  movementRate7,
  parseAge,
  sanityMax,
  skillPointBudgets,
  skillPointBudgets6,
  skillThresholds,
} from '@/core/coc';
import {
  type Sheet,
  type Skill,
  type SkillBase,
  STAT_KEYS,
  type StatKey,
  type Weapon,
} from './model';
import { SHEET } from './strings';

const has = (v: number | null | undefined): v is number =>
  typeof v === 'number' && Number.isFinite(v);

/** 一般值的困難／極限（舊版的規則：值是 0 或空白時困難、極限留白） */
export function thresholds(value: number | null): { hard: number | null; extreme: number | null } {
  if (!has(value) || value <= 0) return { hard: null, extreme: null };
  const t = skillThresholds(value);
  return { hard: t.hard, extreme: t.extreme };
}

/**
 * 計算用的屬性：7 版就是 stats（同一個物件）；6 版是能力值表的合計（基本＋增加分＋其他，基本空白時空白、最少 0）。
 */
export function effectiveStats(sheet: Pick<Sheet, 'edition' | 'stats' | 'stats6'>): Sheet['stats'] {
  if (sheet.edition !== 6 || !sheet.stats6) return sheet.stats;
  const { add, other } = sheet.stats6;
  return Object.fromEntries(
    STAT_KEYS.map((k) => {
      const b = sheet.stats[k];
      if (!has(b)) return [k, null];
      return [k, Math.max(0, b + (has(add[k]) ? add[k] : 0) + (has(other[k]) ? other[k] : 0))];
    }),
  ) as Sheet['stats'];
}

/** 初始值（DEX÷2、EDU、DEX×2、EDU×5 依屬性算；屬性空白時 null） */
export function baseValue(base: SkillBase, stats: Sheet['stats']): number | null {
  if (base === 'DEX/2') return has(stats.DEX) ? Math.floor(stats.DEX / 2) : null;
  if (base === 'EDU') return has(stats.EDU) ? stats.EDU : null;
  if (base === 'DEX*2') return has(stats.DEX) ? stats.DEX * 2 : null;
  if (base === 'EDU*5') return has(stats.EDU) ? stats.EDU * 5 : null;
  return has(base) ? base : null;
}

/** 依屬性算的初始值（閃避、母語） */
export const isFormulaBase = (base: SkillBase): boolean =>
  base === 'DEX/2' || base === 'EDU' || base === 'DEX*2' || base === 'EDU*5';

/** 初始值在角色卡上的寫法（15 →「15%」、DEX÷2 →「DEX×½」、EDU →「EDU%」、DEX×2、EDU×5、沒有 → 空字串） */
export function baseLabel(base: SkillBase): string {
  if (base === 'DEX/2') return SHEET.baseDexHalf;
  if (base === 'EDU') return SHEET.baseEdu;
  if (base === 'DEX*2') return SHEET.baseDexTwice;
  if (base === 'EDU*5') return SHEET.baseEduFive;
  return has(base) ? `${base}%` : '';
}

/** 自動的技能值：初始＋職業＋興趣＋成長（都空白、初始也沒有時 null） */
export function autoSkillValue(skill: Skill, stats: Sheet['stats']): number | null {
  const b = baseValue(skill.base, stats);
  const parts = [skill.occupation, skill.interest, skill.growth];
  if (b === null && !parts.some(has)) return null;
  return (b ?? 0) + parts.reduce<number>((sum, v) => sum + (has(v) ? v : 0), 0);
}

/** 技能值（直接填的優先） */
export function skillValue(skill: Skill, stats: Sheet['stats']): number | null {
  return has(skill.value) ? skill.value : autoSkillValue(skill, stats);
}

/** 依鍵找預設技能（例如閃避、克蘇魯神話） */
export function skillByKey(sheet: Sheet, key: string): Skill | undefined {
  return sheet.skills.find((s) => s.key === key);
}

/** 技能在清單、CCFOLIA 指令裡的名稱：有專長的寫成「科學（化學）」 */
export function skillDisplayName(skill: Skill): string {
  const name = skill.name.trim();
  const sp = skill.specialty.trim();
  if (skill.kind === 'specialty' && sp) return name ? `${name}（${sp}）` : sp;
  return name;
}

export interface Derived {
  hpMax: number | null;
  mpMax: number | null;
  sanStart: number | null;
  sanMax: number | null;
  mov: number | null;
  db: string | null;
  build: number | null;
  dodge: number | null;
  budget: { occupation: number | null; interest: number | null };
}

/** 自動算出的值（不看手動填的欄位） */
export function autoDerived(sheet: Sheet): Derived {
  if (sheet.edition === 6) return autoDerived6(sheet);
  const s = sheet.stats;
  const mythos = skillByKey(sheet, 'cthulhuMythos');
  const dodge = skillByKey(sheet, 'dodge');
  const dbBuild = has(s.STR) && has(s.SIZ) ? damageBonus7(s.STR + s.SIZ) : null;
  return {
    hpMax: has(s.CON) && has(s.SIZ) ? Math.floor((s.CON + s.SIZ) / 10) : null,
    mpMax: has(s.POW) ? Math.floor(s.POW / 5) : null,
    sanStart: has(s.POW) ? s.POW : null,
    sanMax: sanityMax(mythos ? skillValue(mythos, s) : 0),
    mov: movementRate7({ STR: s.STR, DEX: s.DEX, SIZ: s.SIZ, age: parseAge(sheet.info.age) }),
    db: dbBuild ? dbBuild.db : null,
    build: dbBuild ? dbBuild.build : null,
    dodge: dodge ? skillValue(dodge, s) : null,
    budget: skillPointBudgets({ EDU: s.EDU, INT: s.INT }),
  };
}

/**
 * 6 版（規格 3.10）：HP＝⌈(CON＋SIZ)÷2⌉、MP＝POW、初始理智＝POW×5、理智上限＝99－克蘇魯神話、DB 依 STR＋SIZ 查 6 版的表、
 * 沒有體格、移動力不自動算、職業技能點數 EDU×20、興趣技能點數 INT×10；屬性是能力值表的合計。
 */
function autoDerived6(sheet: Sheet): Derived {
  const s = effectiveStats(sheet);
  const mythos = skillByKey(sheet, 'cthulhuMythos');
  const dodge = skillByKey(sheet, 'dodge');
  const d = derivedStats(6, s as Record<StatKey, number>);
  return {
    hpMax: has(s.CON) && has(s.SIZ) ? d.hp : null,
    mpMax: has(s.POW) ? d.mp : null,
    sanStart: has(s.POW) ? d.san : null,
    sanMax: sanityMax(mythos ? skillValue(mythos, s) : 0),
    mov: null,
    db: has(s.STR) && has(s.SIZ) ? damageBonus6(s.STR + s.SIZ) : null,
    build: null,
    dodge: dodge ? skillValue(dodge, s) : null,
    budget: skillPointBudgets6({ EDU: s.EDU, INT: s.INT }),
  };
}

/** 幸運：7 版是直接填的值；6 版空白時自動＝POW×5 */
export function autoLuck(sheet: Sheet): number | null {
  if (sheet.edition !== 6) return null;
  const pow = effectiveStats(sheet).POW;
  return has(pow) ? pow * 5 : null;
}

export const luckValue = (sheet: Sheet): number | null => sheet.luck ?? autoLuck(sheet);

/** 實際使用的值（手動填的優先；6 版沒有體格） */
export function derived(sheet: Sheet): Derived {
  const a = autoDerived(sheet);
  return {
    hpMax: sheet.hp.max ?? a.hpMax,
    mpMax: sheet.mp.max ?? a.mpMax,
    sanStart: sheet.san.start ?? a.sanStart,
    sanMax: sheet.san.max ?? a.sanMax,
    mov: sheet.mov ?? a.mov,
    db: sheet.db.trim() ? sheet.db.trim() : a.db,
    build: sheet.edition === 6 ? null : (sheet.build ?? a.build),
    dodge: a.dodge,
    budget: {
      occupation: sheet.budget.occupation ?? a.budget.occupation,
      interest: sheet.budget.interest ?? a.budget.interest,
    },
  };
}

/** 已分配的技能點數 */
export function usedPoints(sheet: Sheet): { occupation: number; interest: number } {
  let occupation = 0;
  let interest = 0;
  for (const s of sheet.skills) {
    if (has(s.occupation)) occupation += s.occupation;
    if (has(s.interest)) interest += s.interest;
  }
  return { occupation, interest };
}

/** 武器的技能值：使用的技能（找得到時）→ 直接填的值 */
export function weaponValue(weapon: Weapon, sheet: Sheet): number | null {
  if (weapon.skillId) {
    const skill = sheet.skills.find((s) => s.id === weapon.skillId);
    if (skill) return skillValue(skill, effectiveStats(sheet));
  }
  return has(weapon.value) ? weapon.value : null;
}

/** 紙面上武器的傷害欄：主要的傷害，有其他傷害式時以「／」接在後面（2026-12-05） */
export function weaponDamageText(weapon: Weapon): string {
  const more = weapon.damageMore ?? [];
  if (!more.length) return weapon.damage;
  return [weapon.damage, ...more.map((x) => x.value)]
    .map((t) => t.trim())
    .filter(Boolean)
    .join('／');
}

/** 屬性的值 */
export const statValue = (sheet: Sheet, key: StatKey): number | null => sheet.stats[key];

/**
 * 數字框的字級（F14）：位數的 class 一級一級累加（3 位＝n3、4 位＝n3 n4、5 位以上＝n3 n4 n5），
 * 紙面的樣式只寫到某一級的框（例如能力值只到 n4）就停在最小的那一級，不會回到最大字。
 */
export function digitClass(v: number | string | null): string {
  const n = v === null ? 0 : String(v).length;
  return ['n3', 'n4', 'n5'].slice(0, Math.max(0, Math.min(3, n - 2))).join(' ');
}

/** 多行欄位實際用到幾行（最後一個非空白行為止；後面的空行不算，F52） */
export function usedLines(text: string): number {
  const lines = text.split('\n');
  let n = lines.length;
  while (n > 0 && lines[n - 1].trim() === '') n--;
  return n;
}
