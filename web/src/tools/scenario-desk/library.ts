/** 劇本庫：複製、丟進垃圾桶、還原、過去的版本、整庫備份 */
import { importAssetFiles } from '@/core/assets';
import { parseProjectBytes, serializeProjectZip } from '@/core/storage';
import { FORMAT_VERSION, newId, normalizeScenario, type Scenario, TOOL_ID } from './model';
import {
  assets,
  imagesOf,
  listAll,
  type Meta,
  patchMeta,
  readScenario,
  readVersion,
  writeScenario,
} from './storage';
import {
  addScenario,
  createScenario,
  flush,
  openScenario,
  scenarioNow,
  show,
  useDesk,
} from './store';

/** 清單要是最新的：先把打字中的存進去 */
export async function freshList(): Promise<Meta[]> {
  await flush();
  return listAll();
}

/** 換一個 id 變成另一份；送過的記號不帶過去 */
export const asNew = (s: Scenario, title = s.work.title): Scenario => ({
  ...structuredClone(s),
  id: newId('s'),
  sent: {},
  work: { ...structuredClone(s.work), title },
});

export async function duplicate(m: Meta): Promise<boolean> {
  await flush();
  const s = await readScenario(m.id);
  if (!s) return false;
  await writeScenario(asNew(s, `${m.title}（複本）`), []);
  return true;
}

export async function discard(m: Meta): Promise<void> {
  await flush();
  await patchMeta(m.id, { deleted: Date.now() });
  if (useDesk.getState().id !== m.id) return;
  /* 開著的那一份丟掉了：換成最近的另一份，沒有就開一份新的 */
  const next = (await listAll()).find((x) => !x.deleted);
  if (!next || !(await openScenario(next))) await createScenario();
}

export const restore = (m: Meta): Promise<void> => patchMeta(m.id, { deleted: undefined });

/** 打開過去的版本：另外存成一份，現在的不動 */
export async function openVersion(m: Meta, t: number, label: string): Promise<boolean> {
  const s = await readVersion(m.id, t);
  if (!s) return false;
  await addScenario(asNew(s, `${s.work.title}（${label}）`));
  return true;
}

/* ---------- 備份 ---------- */

interface Backup {
  scenarios: Scenario[];
}

export async function backupBytes(list: readonly Scenario[]): Promise<Uint8Array<ArrayBuffer>> {
  const files = await assets.exportFiles(new Set(list.flatMap((s) => imagesOf(s))));
  const data: Backup = { scenarios: [...list] };
  return serializeProjectZip(TOOL_ID, FORMAT_VERSION, data, files);
}

/** 備份全部（垃圾桶裡的不算） */
export async function allScenarios(): Promise<Scenario[]> {
  const now = scenarioNow();
  const out: Scenario[] = [];
  for (const m of await freshList()) {
    if (m.deleted) continue;
    const s = m.id === now.id ? now : await readScenario(m.id);
    if (s) out.push(s);
  }
  return out;
}

export interface Restored {
  scenarios: Scenario[];
  /** 存不進瀏覽器的圖 */
  lost: number;
}

/**
 * 讀備份檔：同一份已經在劇本庫時另外存成一份，不會蓋掉現在的。
 * 丟出 ProjectFileError（訊息可以直接顯示）。
 */
export async function readBackup(bytes: Uint8Array): Promise<Restored> {
  const p = parseProjectBytes<Partial<Backup>>(bytes, TOOL_ID, { maxVersion: FORMAT_VERSION });
  const { notPersisted } = await importAssetFiles(assets, p.files);
  const raw = Array.isArray(p.data?.scenarios) ? p.data.scenarios : [];
  const have = new Set((await freshList()).map((m) => m.id));
  const scenarios = raw.map(normalizeScenario).map((s) => {
    if (!have.has(s.id)) return s;
    return { ...asNew(s, `${s.work.title}（備份）`), sent: s.sent };
  });
  return { scenarios, lost: notPersisted };
}

/** 收進劇本庫，打開第一份 */
export async function keepAll(list: readonly Scenario[]): Promise<void> {
  const [first, ...rest] = list;
  if (!first) return;
  for (const s of rest) await writeScenario(s, []);
  await show(first);
  await flush(true);
}
