/**
 * 輸出（規格 3.5～3.7）：列印（看不見的 iframe，可另存 PDF）、匯出 PNG（SVG foreignObject）、CCFOLIA 角色剪貼簿 JSON。
 * 列印與 PNG 直接用預覽排好的頁面（SheetView），所以三種輸出的版面相同。
 */
import { type CcfoliaCharacterData, serializeCharacterClipboard } from '@/ccfolia';
import {
  assignParamLabels,
  CHARACTERISTICS,
  type ParamAssignment,
  referenceNames,
} from '@/core/coc';
import { canvasToBlob } from '@/core/image';
import {
  PAPER_SIZES,
  paperFileName,
  printPages,
  rasterizeElement,
  stackCanvases,
} from '@/core/paged';
import type { PngPages, Sheet, Skill, Weapon } from './model';
import {
  derived,
  effectiveStats,
  luckValue,
  skillDisplayName,
  skillValue,
  weaponValue,
} from './rules';
import { SHEET_ROOT_CLASS, sheetCss } from './sheetCss';
import { S, SHEET } from './strings';

/** 檔名與列印標題：調查員姓名 → 角色卡名稱 →「調查員角色卡」 */
export function outputTitle(sheet: Sheet): string {
  return sheet.info.name.trim() || sheet.title.trim() || SHEET.title;
}

/** 列印：只印角色卡兩頁（A4、無邊界） */
export function printSheet(
  sheet: Sheet,
  pages: readonly HTMLElement[],
  dryRun = false,
): Promise<HTMLIFrameElement> {
  return printPages({
    title: outputTitle(sheet),
    css: sheetCss(sheet),
    pages: pages.map((p) => p.outerHTML),
    size: PAPER_SIZES.A4,
    bodyClass: SHEET_ROOT_CLASS,
    dryRun,
  });
}

/** PNG 檔名：「姓名_角色卡_第1頁.png」「姓名_角色卡.png」（兩頁接成一張） */
export function pngFileName(sheet: Sheet, pages: PngPages): string {
  const base = `${outputTitle(sheet)}_${S.png.fileSuffix}`;
  return paperFileName(pages === 'both' ? base : `${base}_${S.png.page(pages)}`, 'png', 'sheet');
}

/** 匯出 PNG：一頁＝A4 × scale（scale 1 是 794×1123 px）；兩頁時上下接成一張（中間 gap） */
export async function sheetPng(
  pages: readonly HTMLElement[],
  which: PngPages,
  scale: number,
  css: string = sheetCss({}),
): Promise<{ blob: Blob; width: number; height: number }> {
  const chosen = which === 'both' ? pages : [pages[Number(which) - 1]].filter(Boolean);
  const canvases = [];
  for (const p of chosen)
    canvases.push(await rasterizeElement(p, { css, rootClass: SHEET_ROOT_CLASS, scale }));
  const canvas =
    canvases.length === 1
      ? canvases[0]
      : stackCanvases(canvases, { gap: Math.round(PNG_PAGE_GAP * scale), background: '#ffffff' });
  const blob = await canvasToBlob(canvas, 'image/png');
  return { blob, width: canvas.width, height: canvas.height };
}

/** 兩頁接成一張時中間的間隔（倍率 1 時的 px） */
export const PNG_PAGE_GAP = 16;

/* ---------- CCFOLIA ---------- */

const n = (v: number | null): number => (v === null ? 0 : v);
const s = (v: number | null): string => (v === null ? '' : String(v));

/** 指令裡的 DB 換成 {DB}；拿掉空白（BCDice 的指令不能有空白） */
export function damageCommand(text: string): string {
  return text
    .replace(/\s+/g, '')
    .replace(/(^|[^A-Za-z0-9_{}])DB(?![A-Za-z0-9_{}])/gi, '$1{DB}')
    .replace(/\{db\}/g, '{DB}');
}

/** 傷害欄可以當指令嗎（有骰子或數字，不是「─」這類記號） */
const isDamage = (t: string) => /\d/.test(t);

/**
 * 武器的傷害行（規格 3.7、3.11）：主要的傷害「<名稱>（傷害）」，其他的傷害式「<名稱>（<傷害式的名稱>）（傷害）」
 * （傷害式的名稱空白時寫第幾個：2、3…）；算式沒有數字的不輸出。expr 把算式換成聊天面板的寫法。
 */
function damageLines(w: Weapon, name: string, expr: (t: string) => string): string[] {
  const C = S.ccfolia;
  const base = name || C.weapon;
  const out: string[] = [];
  if (isDamage(w.damage)) out.push(`${expr(w.damage)} ${C.damage(base)}`);
  (w.damageMore ?? []).forEach((x, i) => {
    if (isDamage(x.value))
      out.push(`${expr(x.value)} ${C.damage(`${base}（${x.label.trim() || String(i + 2)}）`)}`);
  });
  return out;
}

/* ---------- 參照式聊天面板（2026-11-20，規格 1.12、3.9） ---------- */

const C0 = S.ccfolia;
/** 角色本來就有的狀態與參數的名稱（技能不能用這些名稱寫進參數） */
export const SHEET_RESERVED_LABELS: readonly string[] = [
  ...CHARACTERISTICS,
  'DB',
  C0.build,
  C0.mov,
  'HP',
  'MP',
  'SAN',
  C0.luck,
];

/** 6 版：參數是 STR…EDU、DB、移動力，狀態是 HP、MP、SAN（沒有幸運的狀態） */
export const SHEET_RESERVED_LABELS_6: readonly string[] = [
  ...CHARACTERISTICS,
  'DB',
  C0.mov6,
  'HP',
  'MP',
  'SAN',
];

/** 有點數的技能：職業、興趣、成長有一個大於 0，或技能值是直接填的 */
export const skillHasPoints = (skill: Skill): boolean =>
  [skill.occupation, skill.interest, skill.growth].some((v) => v !== null && v > 0) ||
  skill.value !== null;

/**
 * 哪些技能寫進參數：名稱不是空的、技能值不是空白（聊天面板有那一行）；只放有點數的技能時其他的不列入
 * （照舊寫數字，不算「寫不進參數」）。
 */
export function sheetSkillParams(sheet: Sheet): ParamAssignment {
  const st = effectiveStats(sheet);
  return assignParamLabels(
    sheet.skills
      .filter((sk) => skillDisplayName(sk) && skillValue(sk, st) !== null)
      .filter((sk) => !sheet.paletteRefsPointsOnly || skillHasPoints(sk))
      .map((sk) => ({ id: sk.id, name: skillDisplayName(sk) })),
    sheet.edition === 6 ? SHEET_RESERVED_LABELS_6 : SHEET_RESERVED_LABELS,
  );
}

/** 聊天面板（每行一個） */
export function chatPalette(sheet: Sheet): string {
  if (sheet.edition === 6) return sheet.paletteRefs ? refPalette6(sheet) : plainPalette6(sheet);
  return sheet.paletteRefs ? refPalette(sheet) : plainPalette(sheet);
}

/** 傷害裡換成參照的屬性與狀態的名稱 */
const DAMAGE_REFS = [...CHARACTERISTICS, 'HP', 'MP', 'SAN'];

/** 技能與武器的行（7 版、6 版共用；ct＝檢定指令，params＝寫進參數的技能） */
function skillAndWeaponLines(
  sheet: Sheet,
  ct: string,
  params: ReadonlyMap<string, string> | null,
): string[] {
  const st = effectiveStats(sheet);
  const lines: string[] = [];
  for (const skill of sheet.skills) {
    const name = skillDisplayName(skill);
    const v = skillValue(skill, st);
    if (!name || v === null) continue;
    const label = params?.get(skill.id);
    lines.push(label ? `${ct}<={${label}} ${name}` : `${ct}<=${v} ${name}`);
  }
  for (const w of sheet.weapons) {
    const name = w.name.trim();
    const v = weaponValue(w, sheet);
    const label = w.skillId ? params?.get(w.skillId) : undefined;
    if (name && v !== null) lines.push(label ? `${ct}<={${label}} ${name}` : `${ct}<=${v} ${name}`);
    lines.push(
      ...damageLines(w, name, (t) =>
        params ? referenceNames(damageCommand(t), DAMAGE_REFS) : damageCommand(t),
      ),
    );
  }
  return lines;
}

/** 6 版的檢定指令（CC／CCB） */
export const rollCommandOf = (sheet: Sheet): string =>
  sheet.edition === 6 && sheet.rollCommand === 'CCB' ? 'CCB' : 'CC';

/**
 * 6 版（規格 3.11）：屬性是原始值，檢定寫 ×5（`CC<=60 STR`）；靈感＝INT×5、幸運（POW×5 或直接填的值）、知識＝EDU×5；
 * 理智參照狀態 {SAN}；最後寫「//DB=」「//移動力=」「//STR=<原始值>」…。
 */
function plainPalette6(sheet: Sheet): string {
  const d = derived(sheet);
  const C = S.ccfolia;
  const ct = rollCommandOf(sheet);
  const st = effectiveStats(sheet);
  const luck = luckValue(sheet);
  const lines: string[] = [`${ct}<={SAN} ${C.sanRoll}`];
  if (st.INT !== null) lines.push(`${ct}<=${st.INT * 5} ${C.idea}`);
  if (luck !== null) lines.push(`${ct}<=${luck} ${C.luckRoll}`);
  if (st.EDU !== null) lines.push(`${ct}<=${st.EDU * 5} ${C.know}`);
  for (const k of CHARACTERISTICS)
    if (st[k] !== null) lines.push(`${ct}<=${(st[k] as number) * 5} ${k}`);
  lines.push(...skillAndWeaponLines(sheet, ct, null));
  lines.push(`//DB=${d.db ?? '0'}`);
  if (d.mov !== null) lines.push(`//${C.mov6}=${d.mov}`);
  for (const k of CHARACTERISTICS) if (st[k] !== null) lines.push(`//${k}=${st[k]}`);
  return lines.join('\n');
}

/** 6 版的參照式：屬性 `CC<={STR}*5`、靈感 `{INT}*5`、知識 `{EDU}*5`、自動的幸運 `{POW}*5`；不寫「//名稱=值」 */
function refPalette6(sheet: Sheet): string {
  const C = S.ccfolia;
  const ct = rollCommandOf(sheet);
  const st = effectiveStats(sheet);
  const params = sheetSkillParams(sheet).labels;
  const lines: string[] = [`${ct}<={SAN} ${C.sanRoll}`];
  if (st.INT !== null) lines.push(`${ct}<={INT}*5 ${C.idea}`);
  if (sheet.luck !== null) lines.push(`${ct}<=${sheet.luck} ${C.luckRoll}`);
  else if (st.POW !== null) lines.push(`${ct}<={POW}*5 ${C.luckRoll}`);
  if (st.EDU !== null) lines.push(`${ct}<={EDU}*5 ${C.know}`);
  for (const k of CHARACTERISTICS) if (st[k] !== null) lines.push(`${ct}<={${k}}*5 ${k}`);
  lines.push(...skillAndWeaponLines(sheet, ct, params));
  return lines.join('\n');
}

/**
 * 參照式：檢定寫成 `CC<={名稱}`；武器用的技能有寫進參數時也參照；傷害裡的屬性與狀態名稱（STR、HP…）參照；
 * 不寫「//名稱=值」（參數已經有同名的值，規格 D21）。
 */
function refPalette(sheet: Sheet): string {
  const C = S.ccfolia;
  const st = sheet.stats;
  const params = sheetSkillParams(sheet).labels;
  const lines: string[] = [`CC<={SAN} ${C.sanRoll}`, `CC<={${C.luck}} ${C.luckRoll}`];
  if (st.INT !== null) lines.push(`CC<={INT} ${C.idea}`);
  if (st.EDU !== null) lines.push(`CC<={EDU} ${C.know}`);
  for (const k of CHARACTERISTICS) if (st[k] !== null) lines.push(`CC<={${k}} ${k}`);
  for (const skill of sheet.skills) {
    const name = skillDisplayName(skill);
    const v = skillValue(skill, st);
    if (!name || v === null) continue;
    const label = params.get(skill.id);
    lines.push(label ? `CC<={${label}} ${name}` : `CC<=${v} ${name}`);
  }
  for (const w of sheet.weapons) {
    const name = w.name.trim();
    const v = weaponValue(w, sheet);
    const label = w.skillId ? params.get(w.skillId) : undefined;
    if (name && v !== null) lines.push(label ? `CC<={${label}} ${name}` : `CC<=${v} ${name}`);
    lines.push(...damageLines(w, name, (t) => referenceNames(damageCommand(t), DAMAGE_REFS)));
  }
  return lines.join('\n');
}

function plainPalette(sheet: Sheet): string {
  const d = derived(sheet);
  const C = S.ccfolia;
  const lines: string[] = [`CC<={SAN} ${C.sanRoll}`, `CC<={${C.luck}} ${C.luckRoll}`];
  const st = sheet.stats;
  if (st.INT !== null) lines.push(`CC<=${st.INT} ${C.idea}`);
  if (st.EDU !== null) lines.push(`CC<=${st.EDU} ${C.know}`);
  for (const k of CHARACTERISTICS) if (st[k] !== null) lines.push(`CC<=${st[k]} ${k}`);
  for (const skill of sheet.skills) {
    const name = skillDisplayName(skill);
    const v = skillValue(skill, st);
    if (name && v !== null) lines.push(`CC<=${v} ${name}`);
  }
  for (const w of sheet.weapons) {
    const name = w.name.trim();
    const v = weaponValue(w, sheet);
    if (name && v !== null) lines.push(`CC<=${v} ${name}`);
    /* 沒有名稱的武器：傷害的標籤用「武器」（不會變成「2D6 （傷害）」，7.1） */
    lines.push(...damageLines(w, name, damageCommand));
  }
  lines.push(`//DB=${d.db ?? '0'}`);
  if (d.build !== null) lines.push(`//${C.build}=${d.build}`);
  if (d.mov !== null) lines.push(`//${C.mov}=${d.mov}`);
  for (const k of CHARACTERISTICS) if (st[k] !== null) lines.push(`//${k}=${st[k]}`);
  return lines.join('\n');
}

/** 備註：職業、年齡、性別、玩家（有填的才寫） */
function ccfoliaMemo(sheet: Sheet): string {
  const info = sheet.info;
  return [
    info.occupation && `${SHEET.info.occupation}：${info.occupation}`,
    info.age && `${SHEET.info.age}：${info.age}`,
    info.sex && `${SHEET.info.sex}：${info.sex}`,
    info.player && `${SHEET.info.player}：${info.player}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * 6 版的 CCFOLIA 角色資料（規格 3.11）：狀態 HP、MP、SAN（沒有幸運）；參數 STR…EDU（能力值表的合計）、DB、移動力，
 * 參照式時接寫進參數的技能。
 */
function ccfoliaData6(sheet: Sheet): CcfoliaCharacterData {
  const d = derived(sheet);
  const C = S.ccfolia;
  const st = effectiveStats(sheet);
  const params: { label: string; value: string }[] = CHARACTERISTICS.map((k) => ({
    label: k,
    value: s(st[k]),
  }));
  params.push({ label: 'DB', value: d.db ?? '0' });
  params.push({ label: C.mov6, value: s(d.mov) });
  if (sheet.paletteRefs) {
    const labels = sheetSkillParams(sheet).labels;
    for (const sk of sheet.skills) {
      const label = labels.get(sk.id);
      const v = skillValue(sk, st);
      if (label && v !== null) params.push({ label, value: String(v) });
    }
  }
  return {
    name: sheet.info.name.trim() || sheet.title.trim() || C.unnamed,
    initiative: n(st.DEX),
    externalUrl: '',
    status: [
      { label: 'HP', value: n(sheet.hp.current ?? d.hpMax), max: n(d.hpMax) },
      { label: 'MP', value: n(sheet.mp.current ?? d.mpMax), max: n(d.mpMax) },
      { label: 'SAN', value: n(sheet.san.current ?? d.sanStart), max: n(d.sanMax) },
    ],
    params,
    commands: chatPalette(sheet),
    memo: ccfoliaMemo(sheet),
  };
}

/** CCFOLIA 角色資料（剪貼簿 JSON 的 data） */
export function ccfoliaData(sheet: Sheet): CcfoliaCharacterData {
  if (sheet.edition === 6) return ccfoliaData6(sheet);
  const d = derived(sheet);
  const C = S.ccfolia;
  const st = sheet.stats;
  const params: { label: string; value: string }[] = CHARACTERISTICS.map((k) => ({
    label: k,
    value: s(st[k]),
  }));
  params.push({ label: 'DB', value: d.db ?? '0' });
  params.push({ label: C.build, value: s(d.build) });
  params.push({ label: C.mov, value: s(d.mov) });
  /* 參照式：技能值接在後面 */
  if (sheet.paletteRefs) {
    const labels = sheetSkillParams(sheet).labels;
    for (const sk of sheet.skills) {
      const label = labels.get(sk.id);
      const v = skillValue(sk, st);
      if (label && v !== null) params.push({ label, value: String(v) });
    }
  }
  const info = sheet.info;
  const memo = ccfoliaMemo(sheet);
  return {
    name: info.name.trim() || sheet.title.trim() || C.unnamed,
    initiative: n(st.DEX),
    externalUrl: '',
    status: [
      { label: 'HP', value: n(sheet.hp.current ?? d.hpMax), max: n(d.hpMax) },
      { label: 'MP', value: n(sheet.mp.current ?? d.mpMax), max: n(d.mpMax) },
      { label: 'SAN', value: n(sheet.san.current ?? d.sanStart), max: n(d.sanMax) },
      { label: C.luck, value: n(sheet.luckNow ?? sheet.luck), max: n(sheet.luck) },
    ],
    params,
    commands: chatPalette(sheet),
    memo,
  };
}

export const SHEET_JSON_FIELDS = Object.freeze([
  'name',
  'initiative',
  'externalUrl',
  'status',
  'params',
  'commands',
  'memo',
] as const);

export function ccfoliaJson(sheet: Sheet): string {
  return serializeCharacterClipboard(ccfoliaData(sheet), { fields: SHEET_JSON_FIELDS });
}
