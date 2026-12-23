/** 文件：一批角色與輸出的設定。規格：docs/refactor/specs/roll20-import.md */
import { asArray, asBool, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { FIELDS, WEAPON_PARTS, type WeaponPart } from './fields';

export const TOOL_ID = 'roll20-import';
export const MAX_CHARACTERS = 60;
export const MAX_WEAPONS = 12;
export const LEN = { short: 200, long: 4000, skills: 4000, extra: 8000 };

export type Weapon = { id: string } & Record<WeaponPart, string>;
export interface Character {
  id: string;
  /** FIELDS 的 key → 填的字；沒填的不記 */
  fields: Record<string, string>;
  /** 一行一個「名稱 數值」 */
  skills: string;
  weapons: Weapon[];
  /** 一行一個「屬性名稱=值」，照原樣寫進去 */
  extra: string;
}

export const SHEETS = ['english', 'chinese', 'other'] as const;
export type SheetKind = (typeof SHEETS)[number];
export const METHODS = ['json', 'mod', 'setattr'] as const;
export type Method = (typeof METHODS)[number];
export const TARGETS = ['name', 'token'] as const;
export type Target = (typeof TARGETS)[number];
export const ERAS = ['classic', 'modern'] as const;
export type Era = (typeof ERAS)[number];

export interface RollDoc {
  characters: Character[];
  sheet: SheetKind;
  era: Era;
  /** 低俗克蘇魯：HP 兩倍 */
  pulp: boolean;
  method: Method;
  target: Target;
}

export const newId = (): string => Math.random().toString(36).slice(2, 10);
export const newWeapon = (over: Partial<Weapon> = {}): Weapon => ({
  id: newId(),
  name: '',
  skill: '',
  damage: '',
  range: '',
  attacks: '',
  ammo: '',
  malf: '',
  ...over,
});
export const newCharacter = (over: Partial<Character> = {}): Character => ({
  id: newId(),
  fields: {},
  skills: '',
  weapons: [],
  extra: '',
  ...over,
});

export const initialDoc = (): RollDoc => ({
  characters: [],
  sheet: 'chinese',
  era: 'classic',
  pulp: false,
  method: 'json',
  target: 'name',
});

/** 這種角色卡能用的方法：只有繁中卡有 JSON 匯入 */
export const methodsOf = (sheet: SheetKind): readonly Method[] =>
  sheet === 'chinese' ? METHODS : METHODS.filter((m) => m !== 'json');
export const methodOf = (d: Pick<RollDoc, 'sheet' | 'method'>): Method =>
  methodsOf(d.sheet).includes(d.method) ? d.method : 'mod';

export function normalize(raw: unknown): RollDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const ids = new Set<string>();
  const idOf = (v: unknown): string => {
    let id = asText(v, '', 16);
    while (!id || ids.has(id)) id = newId();
    ids.add(id);
    return id;
  };
  return {
    characters: asArray(d.characters)
      .slice(0, MAX_CHARACTERS)
      .map((v): Character => {
        const c = asRecord(v);
        const given = asRecord(c.fields);
        const fields: Record<string, string> = {};
        for (const def of FIELDS) {
          const text = asText(given[def.key], '', def.rows ? LEN.long : LEN.short);
          if (text) fields[def.key] = text;
        }
        return {
          id: idOf(c.id),
          fields,
          skills: asText(c.skills, '', LEN.skills),
          weapons: asArray(c.weapons)
            .slice(0, MAX_WEAPONS)
            .map((x) => {
              const w = asRecord(x);
              const out = newWeapon({ id: idOf(w.id) });
              for (const p of WEAPON_PARTS) out[p.key] = asText(w[p.key], '', LEN.short);
              return out;
            }),
          extra: asText(c.extra, '', LEN.extra),
        };
      }),
    sheet: asOneOf(d.sheet, SHEETS, f.sheet),
    era: asOneOf(d.era, ERAS, f.era),
    pulp: asBool(d.pulp, f.pulp),
    method: asOneOf(d.method, METHODS, f.method),
    target: asOneOf(d.target, TARGETS, f.target),
  };
}

export const tool = createDocTool<RollDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
