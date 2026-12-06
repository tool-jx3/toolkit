/**
 * 換版本（2026-12-05，規格 F74）：7 版 ↔ 6 版。純函式（actions.ts 包成一步復原）。
 */
import {
  defaultSkills,
  emptyStats6,
  newSheet,
  type Sheet,
  type SheetEdition,
  type StatKey,
  sheetEdition,
  UNARMED_SKILL_KEY,
  type Weapon,
} from './model';
import { weaponValue } from './rules';

const SKILL_FIELDS = [
  'key',
  'kind',
  'name',
  'specialty',
  'base',
  'occupation',
  'interest',
  'growth',
  'value',
  'checked',
  'checkable',
] as const;

/** 技能表還是這個版本的預設內容（換版本時不用確認） */
export function skillsPristine(sheet: Sheet): boolean {
  const def = defaultSkills(sheetEdition(sheet));
  return (
    sheet.skills.length === def.length &&
    sheet.skills.every((k, i) => SKILL_FIELDS.every((f) => k[f] === def[i][f]))
  );
}

/**
 * 換版本（規格 F74）：技能表換成那個版本的預設技能；屬性的值不換算（6 版換 7 版時用能力值表的合計）；
 * 武器的「使用的技能」：連到徒手技能的改連新版本的徒手技能，其他的改成直接填（填入換之前的技能值）。
 * 其餘的欄位（基本資料、目前值、背景、頭像、成長紀錄…）照留。
 */
export function convertEdition(sheet: Sheet, edition: SheetEdition): Sheet {
  if (sheetEdition(sheet) === edition) return sheet;
  const fresh = newSheet(sheet.title, edition);
  const oldUnarmed = sheet.skills.find((k) => k.key === UNARMED_SKILL_KEY[sheetEdition(sheet)]);
  const newUnarmed = fresh.skills.find((k) => k.key === UNARMED_SKILL_KEY[edition]);
  const weapons: Weapon[] = sheet.weapons.map((w) => {
    if (!w.skillId) return w;
    if (oldUnarmed && w.skillId === oldUnarmed.id) return { ...w, skillId: newUnarmed?.id ?? null };
    return { ...w, skillId: null, value: weaponValue(w, sheet) };
  });
  const { edition: _e, stats6, rollCommand: _r, ...rest } = sheet;
  let stats = sheet.stats;
  if (edition === 7 && stats6) {
    stats = { ...sheet.stats };
    for (const k of Object.keys(stats) as StatKey[]) {
      const b = sheet.stats[k];
      if (b !== null) stats[k] = Math.max(0, b + (stats6.add[k] ?? 0) + (stats6.other[k] ?? 0));
    }
  }
  return {
    ...rest,
    stats,
    skills: fresh.skills,
    weapons,
    ...(edition === 6 ? { edition: 6 as const, stats6: emptyStats6() } : {}),
  };
}
