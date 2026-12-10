/**
 * 角色卡的操作（清單、目前的角色卡、技能列、武器、頭像）。修改都經過 useSheets（自動存檔、復原／重做）；
 * 切換目前的角色卡、分頁只改 useView（不列入復原）。
 * 打字以外的操作（新增、複製、刪除、插入列、排序、勾選、選單、頭像）各算一步復原（step）：
 * 就算緊接在打字之後（400 ms 內）也不會和打字併成一步（規格 F60）。
 */
import type { Draft } from 'immer';
import type { Rect } from '@/core/image';
import { convertEdition } from './edition';
import { applyGrowthEntry, revertGrowthEntry } from './growth';
import {
  currentSheet,
  duplicateSheet,
  emptyStats6,
  type GrowthEntry,
  type GrowthItem,
  newSheet,
  newSkill,
  newWeapon,
  nid,
  type Sheet,
  type SheetEdition,
  type Skill,
  type StatKey,
  sheetEdition,
  type Weapon,
} from './model';
import { assets, useSheets, useView } from './store';

/** 一個獨立的復原步驟（拖曳排序等手勢進行中時照常併進那個手勢） */
export function step<T>(fn: () => T): T {
  if (useSheets.inGesture()) return fn();
  useSheets.beginGesture();
  try {
    return fn();
  } finally {
    useSheets.endGesture();
  }
}

export const currentId = (): string =>
  currentSheet(useSheets.getState().data, useView.getState().data.currentId).id;

/** 目前的角色卡（輸出時等完背景工作再讀） */
export const sheetNow = (): Sheet =>
  currentSheet(useSheets.getState().data, useView.getState().data.currentId);

export function selectSheet(id: string): void {
  useView.getState().patch({ currentId: id });
}

/** 修改目前的角色卡 */
export function updateSheet(recipe: (s: Draft<Sheet>) => void, id: string = currentId()): void {
  useSheets.getState().update((d) => {
    const s = d.sheets.find((x) => x.id === id);
    if (s) recipe(s);
  });
}

export function addSheet(): void {
  step(() => {
    /* 版本、CCFOLIA 輸出的選項（參照式聊天面板、6 版的檢定指令）跟著目前的角色卡 */
    const cur = currentSheet(useSheets.getState().data, useView.getState().data.currentId);
    const s: Sheet = {
      ...newSheet(undefined, sheetEdition(cur)),
      ...(cur.paletteRefs ? { paletteRefs: true as const } : {}),
      ...(cur.paletteRefsPointsOnly ? { paletteRefsPointsOnly: true as const } : {}),
      ...(cur.edition === 6 && cur.rollCommand === 'CCB' ? { rollCommand: 'CCB' as const } : {}),
    };
    useSheets.getState().update((d) => {
      d.sheets.push(s);
    });
    selectSheet(s.id);
  });
}

export function copySheet(id: string): void {
  step(() => {
    const src = useSheets.getState().data.sheets.find((s) => s.id === id);
    if (!src) return;
    const copy = duplicateSheet(src);
    useSheets.getState().update((d) => {
      const i = d.sheets.findIndex((s) => s.id === id);
      d.sheets.splice(i + 1, 0, copy);
    });
    selectSheet(copy.id);
  });
}

/**
 * CCFOLIA 的參照式聊天面板（一步復原）。關掉時拿掉欄位（存檔和以前相同）。
 * key：paletteRefs（技能寫進參數）或 paletteRefsPointsOnly（只放有點數的技能）
 */
export function setPaletteOption(key: 'paletteRefs' | 'paletteRefsPointsOnly', on: boolean): void {
  step(() =>
    updateSheet((s) => {
      if (on) s[key] = true;
      else delete s[key];
    }),
  );
}

/* ---------- 版本（2026-12-05） ---------- */

/** 目前的角色卡換版本（一步復原） */
export function setEdition(edition: SheetEdition): void {
  step(() => {
    const id = currentId();
    useSheets.getState().update((d) => {
      const i = d.sheets.findIndex((x) => x.id === id);
      if (i >= 0) d.sheets[i] = convertEdition(d.sheets[i] as Sheet, edition);
    });
  });
}

/** 6 版的檢定指令（CC 時拿掉欄位） */
export function setRollCommand(cmd: 'CC' | 'CCB'): void {
  step(() =>
    updateSheet((s) => {
      if (cmd === 'CCB') s.rollCommand = 'CCB';
      else delete s.rollCommand;
    }),
  );
}

/** 6 版的增加分、其他 */
export function setStat6(part: 'add' | 'other', key: StatKey, v: number | null): void {
  updateSheet((s) => {
    if (!s.stats6) s.stats6 = emptyStats6();
    s.stats6[part][key] = v;
  });
}

export function renameSheet(id: string, title: string): void {
  updateSheet((s) => {
    s.title = title;
  }, id);
}

/** 刪除一張（至少留一張）；刪掉目前的角色卡時切到前一張（沒有前一張時下一張） */
export function removeSheet(id: string): void {
  step(() => {
    const list = useSheets.getState().data.sheets;
    if (list.length <= 1) return;
    const i = list.findIndex((s) => s.id === id);
    if (i < 0) return;
    const wasCurrent = currentId() === id;
    useSheets.getState().update((d) => {
      d.sheets.splice(i, 1);
    });
    if (wasCurrent) {
      const next = useSheets.getState().data.sheets[Math.max(0, i - 1)];
      selectSheet(next.id);
    }
  });
}

/* ---------- 技能列 ---------- */

/** 目前角色卡的技能列 */
export const currentSkills = (): readonly Skill[] =>
  currentSheet(useSheets.getState().data, useView.getState().data.currentId).skills;

export function updateSkill(skillId: string, recipe: (s: Draft<Skill>) => void): void {
  updateSheet((s) => {
    const k = s.skills.find((x) => x.id === skillId);
    if (k) recipe(k);
  });
}

/** 在某一列下面插入空白列（沒有指定時加在最後）；回傳新列的 id */
export function insertSkill(afterId?: string): string {
  return step(() => {
    const row = newSkill();
    updateSheet((s) => {
      const i = afterId ? s.skills.findIndex((x) => x.id === afterId) : -1;
      if (i < 0) s.skills.push(row);
      else s.skills.splice(i + 1, 0, row);
    });
    return row.id;
  });
}

export function removeSkill(skillId: string): void {
  step(() => {
    updateSheet((s) => {
      s.skills = s.skills.filter((x) => x.id !== skillId);
      for (const w of s.weapons) if (w.skillId === skillId) w.skillId = null;
    });
  });
}

export function moveSkill(from: number, to: number): void {
  step(() => {
    updateSheet((s) => {
      if (from === to || from < 0 || to < 0 || from >= s.skills.length || to >= s.skills.length)
        return;
      const [row] = s.skills.splice(from, 1);
      s.skills.splice(to, 0, row);
    });
  });
}

/* ---------- 武器 ---------- */

export function addWeapon(): string {
  return step(() => {
    const w = newWeapon();
    updateSheet((s) => {
      s.weapons.push(w);
    });
    return w.id;
  });
}

export function removeWeapon(id: string): void {
  step(() => {
    updateSheet((s) => {
      s.weapons = s.weapons.filter((w) => w.id !== id);
    });
  });
}

/* ---------- 武器的其他傷害式（2026-12-05） ---------- */

function withWeapon(id: string, recipe: (w: Draft<Weapon>) => void): void {
  updateSheet((s) => {
    const w = s.weapons.find((x) => x.id === id);
    if (w) recipe(w);
  });
}

export function addExtraDamage(weaponId: string): void {
  step(() =>
    withWeapon(weaponId, (w) => {
      w.damageMore = [...(w.damageMore ?? []), { label: '', value: '' }];
    }),
  );
}

export function updateExtraDamage(
  weaponId: string,
  index: number,
  patch: Partial<{ label: string; value: string }>,
): void {
  withWeapon(weaponId, (w) => {
    const x = w.damageMore?.[index];
    if (x) Object.assign(x, patch);
  });
}

/** 刪掉一個傷害式（最後一個刪掉時拿掉欄位） */
export function removeExtraDamage(weaponId: string, index: number): void {
  step(() =>
    withWeapon(weaponId, (w) => {
      const list = (w.damageMore ?? []).filter((_, i) => i !== index);
      if (list.length) w.damageMore = list;
      else delete w.damageMore;
    }),
  );
}

export function moveWeapon(id: string, dir: -1 | 1): void {
  step(() => {
    updateSheet((s) => {
      const i = s.weapons.findIndex((w) => w.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= s.weapons.length) return;
      const [w] = s.weapons.splice(i, 1);
      s.weapons.splice(j, 0, w);
    });
  });
}

/* ---------- 頭像 ---------- */

/** 放進資產庫並設成目前角色卡的頭像；回傳是否存進了瀏覽器 */
export async function setPortrait(
  blob: Blob,
  crop: Rect,
  id: string = currentId(),
): Promise<{ persisted: boolean; reason?: string }> {
  const r = await assets.add(blob);
  step(() =>
    updateSheet((s) => {
      s.portrait = { assetId: r.id, crop };
    }, id),
  );
  return { persisted: r.persisted, reason: r.reason };
}

export function setPortraitCrop(crop: Rect): void {
  step(() => {
    updateSheet((s) => {
      if (s.portrait) s.portrait.crop = crop;
    });
  });
}

export function removePortrait(): void {
  step(() => {
    updateSheet((s) => {
      s.portrait = null;
    });
  });
}

/* ---------- 成長紀錄（2026-12-05，規格 F81～F83） ---------- */

/** 今天（本機時間）的 YYYY-MM-DD */
export function today(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function newGrowthItem(target = ''): GrowthItem {
  return { id: nid('i'), target, delta: null };
}

export function addGrowthEntry(): string {
  return step(() => {
    const e: GrowthEntry = {
      id: nid('g'),
      scenario: '',
      date: today(),
      items: [newGrowthItem()],
      memo: '',
      applied: false,
    };
    updateSheet((s) => {
      s.growthLog = [...(s.growthLog ?? []), e];
    });
    return e.id;
  });
}

export function updateGrowthEntry(id: string, recipe: (e: Draft<GrowthEntry>) => void): void {
  updateSheet((s) => {
    const e = s.growthLog?.find((x) => x.id === id);
    if (e) recipe(e);
  });
}

/** 刪掉一筆（套用過的變更留在角色卡上）；最後一筆刪掉時拿掉欄位 */
export function removeGrowthEntry(id: string): void {
  step(() =>
    updateSheet((s) => {
      const list = (s.growthLog ?? []).filter((e) => e.id !== id);
      if (list.length) s.growthLog = list;
      else delete s.growthLog;
    }),
  );
}

/** 套用到角色卡（一步復原）：每一項加上增減，記下套用前後的值 */
export function applyGrowth(id: string): { missing: number } {
  let missing = 0;
  step(() =>
    updateSheet((s) => {
      missing = applyGrowthEntry(s as Sheet, id).missing;
    }),
  );
  return { missing };
}

/** 取消套用（一步復原）：之後手動改過的照留（回傳照留的項數） */
export function revertGrowth(id: string): { kept: number } {
  let kept = 0;
  step(() =>
    updateSheet((s) => {
      kept = revertGrowthEntry(s as Sheet, id).kept;
    }),
  );
  return { kept };
}

/* ---------- 讀入（PNG 嵌入的角色卡、CCFOLIA 的角色 JSON；2026-12-05） ---------- */

/** 讀進來的角色卡加在目前的角色卡下面並切過去（一步復原）；回傳新的 id */
export function insertSheet(sheet: Sheet): string {
  return step(() => {
    const s: Sheet = { ...sheet, id: nid('c') };
    const cur = currentId();
    useSheets.getState().update((d) => {
      const i = d.sheets.findIndex((x) => x.id === cur);
      d.sheets.splice(i < 0 ? d.sheets.length : i + 1, 0, s);
    });
    selectSheet(s.id);
    return s.id;
  });
}
