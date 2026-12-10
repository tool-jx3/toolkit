/**
 * 按鈕與快捷鍵的動作：改 store（一步復原）、擲骰的演出、通知。
 */
import { COMBAT_SEED_COUNT_MAX, type CombatSeed, sendToCombatTracker } from '@/core/combat';
import { copyText, decodeText, downloadText, readAsBytes, safeFileName } from '@/core/files';
import type { ChoiceOptions, ToastOptions } from '@/ui';
import { SCENES } from './examples';
import {
  type Entry,
  type ExploreData,
  exampleTables,
  LIMITS,
  newId,
  pendingEntry,
  TOOL_ID,
} from './model';
import { data, step, useUi } from './store';
import { clockText, duration, hhmm, S } from './strings';
import { inferDice, parseTableFile, tableToCsv, tableToJson } from './tables';
import { advance, checkNow, reroll, resolve, undoLast } from './turns';

type Toast = (o: ToastOptions) => void;
type Choose = (o: ChoiceOptions) => Promise<string | null>;

/** 擲骰的演出（約 0.6 秒）；關掉演出或「減少動態效果」時不演 */
export const ROLL_MS = 650;

function reducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

let rollTimer: ReturnType<typeof setTimeout> | null = null;
function startRolling(id: string): void {
  if (!data().settings.anim || reducedMotion()) return;
  if (rollTimer) clearTimeout(rollTimer);
  useUi.setState({ rolling: id });
  rollTimer = setTimeout(() => {
    rollTimer = null;
    if (useUi.getState().rolling === id) useUi.setState({ rolling: null });
  }, ROLL_MS);
}

const isRolling = () => useUi.getState().rolling !== null;

function afterStep(r: { id: string; ended: string[] } | null, toast: Toast): void {
  if (!r) {
    const p = pendingEntry(data());
    toast({ title: S.toast.locked(p?.enc?.name ?? ''), tone: 'warning', replace: true });
    return;
  }
  startRolling(r.id);
  if (r.ended.length) toast({ title: S.toast.ended(r.ended), tone: 'warning' });
}

/** 推進一回合（演出中不接受） */
export function doAdvance(toast: Toast): void {
  if (isRolling()) return;
  let r: ReturnType<typeof advance> = null;
  step((d) => {
    r = advance(d);
  });
  afterStep(r, toast);
}

/** 只檢定 */
export function doCheck(toast: Toast): void {
  if (isRolling()) return;
  let r: ReturnType<typeof checkNow> = null;
  step((d) => {
    r = checkNow(d);
  });
  afterStep(r, toast);
}

/** 處理完畢／擊敗並分配 XP */
export function doResolve(how: 'done' | 'defeated', toast: Toast): void {
  let r: ReturnType<typeof resolve> = null;
  step((d) => {
    r = resolve(d, how);
  });
  const res = r as ReturnType<typeof resolve>;
  if (!res?.xp) return;
  if (res.xp.total === null) {
    toast({ title: S.toast.noCr, tone: 'warning' });
    return;
  }
  toast({ title: S.toast.xp(res.xp.each), tone: 'success' });
  for (const u of res.levelUps) toast({ title: S.toast.levelUp(u.name, u.level), tone: 'success' });
}

export function doReroll(): void {
  if (isRolling()) return;
  let id: string | null = null;
  step((d) => {
    if (reroll(d) !== null) id = d.pending;
  });
  if (id) startRolling(id);
}

export function doUndoLast(): void {
  step((d) => void undoLast(d));
  useUi.setState({ rolling: null });
}

/** 送到先攻與戰鬥追蹤：在點擊的當下呼叫（裡面先開新分頁） */
export function sendPending(toast: Toast): void {
  const e = pendingEntry(data());
  const enc = e?.enc;
  if (!enc || enc.noRow) return;
  const count = Math.min(enc.count, COMBAT_SEED_COUNT_MAX);
  const seed: CombatSeed = {
    name: enc.name,
    count,
    side: 'enemy',
    note: [enc.cr ? `CR ${enc.cr}` : '', enc.note].filter(Boolean).join('｜'),
  };
  if (enc.hp !== null) seed.hp = enc.hp;
  if (enc.ac !== null) seed.ac = enc.ac;
  void sendToCombatTracker({ from: TOOL_ID, name: enc.name, seeds: [seed] }).then((r) => {
    if (!r.sent) {
      toast({
        title: S.send.failed,
        description: S.send.failedHint,
        tone: 'danger',
        duration: 10_000,
      });
      return;
    }
    if (!r.opened) {
      toast({
        title: S.send.blocked,
        description: S.send.blockedHint,
        tone: 'warning',
        duration: 10_000,
        action: { label: S.send.open, onClick: () => window.open(r.href, '_blank') },
      });
      return;
    }
    toast({
      title: S.send.ok(count),
      description: enc.count > count ? S.send.capped(enc.count, count) : undefined,
      tone: enc.count > count ? 'warning' : 'success',
    });
  });
}

/* ---------- 紀錄的文字 ---------- */

function entryText(d: ExploreData, e: Entry): string {
  const s = d.settings;
  const head =
    e.kind === 'turn'
      ? `${S.log.turn(e.turn)}（${hhmm(s.startMinute, e.minute)}）`
      : `${S.log.check}（${hhmm(s.startMinute, e.minute)}）`;
  const parts: string[] = [head];
  if (e.check) {
    parts.push(S.play.checkLine(e.check.dice, e.check.value, e.check.op, e.check.target));
    if (!e.check.hit) parts.push(S.log.quiet);
  } else parts.push(S.log.noCheck);
  if (e.enc) {
    if (e.enc.noRow) parts.push(S.log.noRow);
    else {
      const count =
        e.enc.count > 1 || e.enc.countExpr
          ? ` × ${S.enc.countText(e.enc.count, e.enc.countExpr)}`
          : '';
      const roll =
        e.enc.roll !== null
          ? `［${S.enc.roll(e.enc.tableName, e.enc.tableDice, e.enc.roll)}］`
          : `［${S.enc.uniform(e.enc.tableName)}］`;
      parts.push(`${S.log.enc(e.enc.name)}${count}${roll}`);
    }
    parts.push(S.log.state[e.enc.state]);
    if (e.enc.xp) parts.push(S.log.xp(e.enc.xp.each));
  }
  if (e.ended.length) parts.push(S.log.ended(e.ended));
  return parts.join('　');
}

/** 整份紀錄的純文字（複製用） */
export function logText(d: ExploreData): string {
  const s = d.settings;
  const lines = [S.log.textHead(clockText(s.startDay, s.startMinute, 0))];
  for (const e of d.log) lines.push(entryText(d, e));
  lines.push(
    `${S.play.turnN(d.turn)}・${S.play.elapsed(duration(d.minute))}・${clockText(s.startDay, s.startMinute, d.minute)}`,
  );
  return lines.join('\n');
}

export async function copyLog(toast: Toast): Promise<void> {
  const ok = await copyText(logText(data()));
  toast(
    ok
      ? { title: S.toast.copied, tone: 'success', replace: true }
      : { title: S.toast.copyFailed, tone: 'danger' },
  );
}

/* ---------- 範例 ---------- */

/** 套用範例情境：設定換掉、改用對應的範例表（不在時加回來） */
export function applyScene(id: string, toast: Toast): void {
  const scene = SCENES.find((x) => x.id === id);
  if (!scene) return;
  step((d) => {
    Object.assign(d.settings, scene.settings);
    if (!d.tables.some((t) => t.id === scene.table)) {
      const ex = exampleTables().find((t) => t.id === scene.table);
      if (ex && d.tables.length < LIMITS.tables) d.tables.push(ex);
    }
    if (d.tables.some((t) => t.id === scene.table)) d.active = scene.table;
  });
  toast({ title: S.toast.scene(scene.name), tone: 'success', replace: true });
}

/** 加回範例的表（已經有的不重複加）；回傳加了幾張 */
export function addExamples(toast: Toast): void {
  let added = 0;
  step((d) => {
    for (const t of exampleTables()) {
      if (d.tables.length >= LIMITS.tables) break;
      if (d.tables.some((x) => x.id === t.id)) continue;
      d.tables.push(t);
      added += 1;
    }
  });
  toast({ title: S.tables.examplesAdded(added), tone: added ? 'success' : 'info', replace: true });
}

/* ---------- 讀入與匯出 ---------- */

function importError(r: { error: string; row?: number; count?: number }): string {
  const e = S.tables.errors;
  switch (r.error) {
    case 'bad-row':
      return e['bad-row'](r.row ?? 0);
    case 'too-many':
      return e['too-many'](r.count ?? 0, LIMITS.rows);
    case 'empty':
    case 'header-only':
    case 'bad-json':
    case 'json-shape':
    case 'no-name-column':
      return e[r.error];
    default:
      return e.read;
  }
}

/** 讀入遭遇表的檔案：加成新的表，或取代目前這張的內容（先問） */
export async function importTableFile(file: File, choose: Choose, toast: Toast): Promise<void> {
  const fail = (description: string) =>
    toast({ title: S.tables.importFailed, description, tone: 'danger' });
  if (file.size > LIMITS.fileBytes) return fail(S.tables.errors.big);
  let source: string;
  try {
    source = decodeText(await readAsBytes(file)).text;
  } catch {
    return fail(S.tables.errors.read);
  }
  const r = parseTableFile(file.name, source);
  if (!r.ok) return fail(importError(r));
  const base = file.name.replace(/\.[^.]*$/, '');
  const name =
    Array.from(r.name || base)
      .slice(0, LIMITS.tableName)
      .join('') || S.tables.untitled;
  const d = data();
  const full = d.tables.length >= LIMITS.tables;
  const how = await choose({
    title: S.tables.importHow(name, r.rows.length),
    description: full ? S.tables.full(LIMITS.tables) : undefined,
    choices: [
      ...(full ? [] : [{ value: 'new', label: S.tables.importNew }]),
      ...(d.tables.length
        ? [{ value: 'replace', label: S.tables.importReplace, variant: 'danger' as const }]
        : []),
    ],
  });
  if (!how) return;
  let dice = '';
  step((dd) => {
    if (how === 'replace') {
      const t = dd.tables.find((x) => x.id === dd.active) ?? dd.tables[0];
      if (!t) return;
      t.rows = r.rows;
      if (r.dice !== null) t.dice = r.dice;
      dice = t.dice;
    } else {
      dice = r.dice ?? inferDice(r.rows);
      const id = newId('tb');
      dd.tables.push({ id, name, dice, rows: r.rows });
      dd.active = id;
    }
  });
  const notes = [
    r.dice === null ? S.tables.importedDice(dice) : '',
    r.unnamed ? S.tables.unnamed(r.unnamed) : '',
  ].filter(Boolean);
  toast({
    title: S.tables.imported(name, r.rows.length),
    description: notes.join('') || undefined,
    tone: r.unnamed ? 'warning' : 'success',
  });
}

export function exportTable(kind: 'csv' | 'json'): void {
  const d = data();
  const t = d.tables.find((x) => x.id === d.active) ?? d.tables[0];
  if (!t) return;
  const base = safeFileName(S.tables.fileName(t.name || S.tables.untitled));
  if (kind === 'csv') downloadText(tableToCsv(t), `${base}.csv`, 'text/csv;charset=utf-8');
  else downloadText(tableToJson(t), `${base}.json`, 'application/json');
}
