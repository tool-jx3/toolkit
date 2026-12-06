/**
 * 從工具清單產生文件裡的工具表與工具數。
 *
 * 名稱、群組、上線狀態、一句話說明、頁尾的靈感來源讀 `web/src/registry.ts`（網站用的單一來源）；只有文件才要的欄位
 * （README 的長說明、授權、舊版的 commit、作者的顯示名稱與順序…）讀 `docs/tools.mjs`。改寫的只有文件裡
 * `<!-- tools:<名稱>:begin… -->` 與 `<!-- tools:<名稱>:end -->` 之間的內容，標記以外的手寫段落不動：
 *
 * | 檔案 | 標記 | 內容 |
 * |---|---|---|
 * | README.md | `tools:intro` | 開頭的一段：作者清單、工具數、作者不明的工具數與附註 |
 * | README.md | `tools:list` | 上半部的工具表（名稱連到網站、說明） |
 * | README.md | `tools:rewritten` | 「本站重寫的工具」表 |
 * | ATTRIBUTION.md | `tools:intro` | 開頭的一段：作者清單、作者不明的工具數 |
 * | ATTRIBUTION.md | `tools:attribution` | 「本站重寫的工具（靈感來源）」表 |
 * | docs/refactor/PLAN.md | `tools:groups` | 第 3 節的群組表 |
 *
 * 用法（repo 根目錄）：
 * - `npm run sync-docs`：改寫文件。
 * - `node scripts/sync-docs.mjs --check`：只比對，有不同時以 1 結束並印出差在哪裡（根目錄的 `npm test` 會跑）。
 * - `node scripts/sync-docs.mjs --authors`：只印出從 registry 推出來的作者清單與每一位對到的工具（不改檔）。
 *
 * 作者清單：每個已上線工具的靈感來源作者都列出、一位只列一次。`docs/tools.mjs` 的 `AUTHORS` 照順序排在前面，
 * 對不到的照 registry 的順序接在後面（對法見 `AUTHORS` 的說明）；`authorUnknown` 的工具不列，算進作者不明的工具數。
 *
 * 只用 Node 內建的功能，不需要 npm 套件（CI 在 `npm ci` 之前就跑）；registry.ts 靠 Node 22.18 起內建的
 * TypeScript 型別去除載入。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const LIST_AUTHORS = process.argv.includes('--authors');

async function load(rel) {
  try {
    return await import(pathToFileURL(path.join(root, rel)).href);
  } catch (e) {
    if (e?.code === 'ERR_UNKNOWN_FILE_EXTENSION') {
      fail([`讀不了 ${rel}：需要 Node 22.18 以上（內建 TypeScript 型別去除），或加 --experimental-strip-types`]);
    }
    throw e;
  }
}

function fail(errors) {
  console.error(`sync-docs：\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}

const { GROUPS, TOOLS } = await load('web/src/registry.ts');
const data = await load('docs/tools.mjs');
const {
  SITE_URL,
  NO_LEGACY,
  TOOL_DOCS,
  EXTERNAL_DOCS,
  ORDER,
  AUTHORS,
  README_INTRO,
  ATTRIBUTION_INTRO,
  PLAN_GROUPS,
} = data;

const live = TOOLS.filter((t) => t.status === 'live');
const liveById = new Map(live.map((t) => [t.id, t]));
const docs = (t) => TOOL_DOCS[t.id] ?? {};

/* ---- 資料的檢查 ---- */
const errors = [];
for (const t of live) {
  if (!Object.hasOwn(TOOL_DOCS, t.id)) {
    errors.push(`docs/tools.mjs 的 TOOL_DOCS 沒有「${t.id}」：每個已上線的工具都要有一筆（欄位見檔案開頭的說明）`);
  }
  if (!t.inspiration && !TOOL_DOCS[t.id]?.sources) {
    errors.push(`「${t.id}」是原創工具（registry 沒有 inspiration）：TOOL_DOCS 要寫 sources`);
  }
  if (!t.inspiration && !README_INTRO.notes.some((n) => n.includes(t.name))) {
    errors.push(`「${t.name}」是原創工具：README_INTRO.notes 要有一條提到它`);
  }
  if (t.inspiration && !t.inspiration.url && !TOOL_DOCS[t.id]?.authorUnknown) {
    errors.push(`「${t.id}」的靈感來源沒有網址，找不到作者：作者不明的話在 TOOL_DOCS 寫 authorUnknown: true`);
  }
}
for (const a of AUTHORS) {
  if (!a.name || !a.url) errors.push(`AUTHORS 的每一位都要有 name 與 url：${JSON.stringify(a)}`);
}
for (const id of Object.keys(TOOL_DOCS)) {
  if (!liveById.has(id)) errors.push(`TOOL_DOCS 的「${id}」不在 registry 或還沒上線（status 不是 live）`);
}
for (const id of Object.keys(EXTERNAL_DOCS)) {
  if (liveById.has(id)) errors.push(`EXTERNAL_DOCS 的「${id}」和 registry 的工具同 id`);
}
for (const [table, ids] of Object.entries(ORDER)) {
  const known = table === 'readmeList' ? [...liveById.keys(), ...Object.keys(EXTERNAL_DOCS)] : [...liveById.keys()];
  for (const id of ids) if (!known.includes(id)) errors.push(`ORDER.${table} 的「${id}」不是已上線的工具`);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) errors.push(`ORDER.${table} 重複：${dup.join('、')}`);
}
for (const g of Object.keys(PLAN_GROUPS)) {
  if (!Object.hasOwn(GROUPS, g)) errors.push(`PLAN_GROUPS 的「${g}」不是 registry 的群組`);
}
for (const g of new Set(live.map((t) => t.group))) {
  if (!Object.hasOwn(PLAN_GROUPS, g)) errors.push(`PLAN_GROUPS 沒有群組「${g}」（有已上線的工具）`);
}
if (errors.length) fail(errors);

/* ---- 作者清單 ---- */

/** 網址 → 作者的鍵：GitHub（github.com/<帳號>、gist、<帳號>.github.io）是帳號，其他是主機名稱；都小寫 */
function urlKey(url) {
  const u = new URL(url);
  const host = u.hostname.toLowerCase();
  if (host === 'github.com' || host === 'gist.github.com') {
    return `github:${u.pathname.split('/')[1].toLowerCase()}`;
  }
  const io = host.match(/^([^.]+)\.github\.io$/);
  return io ? `github:${io[1]}` : host;
}
/** 靈感來源的名稱「作者／作品」的「作者」（沒有「／」時 null） */
const namePrefix = (name) => (name.includes('／') ? name.split('／')[0].trim() : null);

/**
 * 作者清單：AUTHORS 照順序，接著是對不到的作者（registry 的順序）。每一位附上對到的工具 id。
 * 沒有工具對到的 AUTHORS 也照列（只在說明段落提到的原作者）。
 */
function deriveAuthors() {
  const list = AUTHORS.map((a) => ({ ...a, key: urlKey(a.url), tools: [] }));
  for (const t of live) {
    const insp = t.inspiration;
    if (!insp || docs(t).authorUnknown) continue;
    const key = urlKey(insp.url);
    const prefix = namePrefix(insp.name);
    let a = list.find(
      (x) => x.key === key || (prefix && x.name.toLowerCase() === prefix.toLowerCase()),
    );
    if (!a) {
      const gh = key.startsWith('github:');
      const u = new URL(insp.url);
      const owner = gh
        ? u.hostname.endsWith('.github.io')
          ? u.hostname.split('.')[0]
          : u.pathname.split('/')[1]
        : null;
      a = {
        name: prefix ?? owner ?? insp.name,
        url: gh ? `https://github.com/${owner}` : insp.url,
        key,
        tools: [],
        auto: true,
      };
      list.push(a);
    }
    a.tools.push(t.id);
  }
  return list;
}

/* ---- 產生 ---- */

/** 表格的一格：不能換行；`|` 跳脫 */
function cell(text, where) {
  if (/\n/.test(text)) fail([`${where} 有換行，放不進表格`]);
  return text.replace(/(?<!\\)\|/g, '\\|');
}
const row = (cells) => `| ${cells.join(' | ')} |`;
const toolUrl = (id) => `${SITE_URL}tools/${id}/`;
/** registry 的靈感來源寫成 Markdown（沒有網址時只有名稱） */
const inspirationMd = (t) =>
  t.inspiration ? (t.inspiration.url ? `[${t.inspiration.name}](${t.inspiration.url})` : t.inspiration.name) : '';
const sourcesMd = (t) => docs(t).sources ?? inspirationMd(t);

/** 依 ORDER 的清單排列；不在清單裡的照 registry 的順序排在後面 */
function ordered(table, ids) {
  const list = ORDER[table] ?? [];
  const rank = (id) => {
    const i = list.indexOf(id);
    return i === -1 ? list.length + ids.indexOf(id) : i;
  };
  return [...ids].sort((a, b) => rank(a) - rank(b));
}

/** 個數的中文數字（「兩個」「三個」「十二個」；0～99） */
function zhCount(n) {
  const D = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n === 2) return '兩';
  if (n < 10) return D[n];
  const tens = Math.floor(n / 10);
  return `${tens === 1 ? '' : D[tens]}十${n % 10 ? D[n % 10] : ''}`;
}
const unknownCount = live.filter((t) => t.inspiration && docs(t).authorUnknown).length;

/** 開頭的一段：template 的 {authors}、{count}、{unknown}、{notes} 換成算出來的值 */
function introText({ separators, template, notes = [] }) {
  const authors = deriveAuthors()
    .map((a, i) => `${i ? separators[Math.min(i - 1, separators.length - 1)] : ''}[${a.name}](${a.url})`)
    .join('');
  const fill = (text) =>
    text.replaceAll('{count}', String(live.length)).replaceAll('{unknown}', zhCount(unknownCount));
  const text = fill(template).replace('{authors}', authors).replace('{notes}', notes.map(fill).join('；'));
  return [...text.split('\n'), ''];
}
const readmeIntro = () => introText(README_INTRO);
const attributionIntro = () => introText(ATTRIBUTION_INTRO);

function readmeList() {
  const ids = ordered('readmeList', [...live.map((t) => t.id), ...Object.keys(EXTERNAL_DOCS)]);
  const rows = ids.map((id) => {
    const t = liveById.get(id);
    if (t) {
      return row([`[${cell(t.name, id)}](${toolUrl(id)})`, cell(docs(t).readme ?? t.summary, `${id} 的說明`)]);
    }
    const e = EXTERNAL_DOCS[id];
    return row([`[${cell(e.name, id)}](${e.url})`, cell(e.readme, `${id} 的說明`)]);
  });
  return [row(['工具', '說明']), '|---|---|', ...rows, ''];
}

function readmeRewritten() {
  const ids = ordered('readmeRewritten', live.map((t) => t.id));
  const rows = ids.map((id) => {
    const t = liveById.get(id);
    return row([`\`${id}\``, `[${cell(t.name, id)}](${toolUrl(id)})`, cell(sourcesMd(t), `${id} 的 sources`)]);
  });
  return [row(['工具', '名稱', '靈感來源']), '|---|---|---|', ...rows, ''];
}

function attribution() {
  const ids = ordered('attribution', live.map((t) => t.id));
  const rows = ids.map((id) => {
    const t = liveById.get(id);
    const d = docs(t);
    return row([
      `\`${id}\``,
      cell(t.name, id),
      cell(d.attribution ?? sourcesMd(t), `${id} 的 attribution`),
      cell(d.legacy ?? NO_LEGACY, `${id} 的 legacy`),
    ]);
  });
  return [row(['工具', '名稱', '靈感來源', '舊版所在的 commit']), '|---|---|---|---|', ...rows, ''];
}

/** PLAN 第 3 節：群組（registry 的群組名稱）、共用引擎（PLAN_GROUPS）、已上線的工具（registry 的順序） */
function planGroups() {
  const rows = Object.entries(PLAN_GROUPS).map(([g, { engine }]) => {
    const ids = live.filter((t) => t.group === g).map((t) => t.id);
    return row([cell(`${g} ${GROUPS[g].name}`, g), cell(engine, `${g} 的 engine`), ids.join('、') || '—']);
  });
  return [row(['群組', '共用引擎', '工具']), '|---|---|---|', ...rows, ''];
}

const FILES = {
  'README.md': { intro: readmeIntro, list: readmeList, rewritten: readmeRewritten },
  'ATTRIBUTION.md': { intro: attributionIntro, attribution },
  'docs/refactor/PLAN.md': { groups: planGroups },
};

/* ---- 改寫標記之間的內容 ---- */

const BEGIN = /^<!-- tools:([\w-]+):begin\b.*-->$/;
const END = /^<!-- tools:([\w-]+):end -->$/;

/** 回傳改寫後的全文與每個區塊的新舊內容；標記有問題時記進 errors */
function rewrite(file, regions) {
  const lines = readFileSync(path.join(root, file), 'utf8').split('\n');
  const out = [];
  const changes = [];
  const seen = new Set();
  for (let i = 0; i < lines.length; i++) {
    out.push(lines[i]);
    const m = lines[i].match(BEGIN);
    if (!m) continue;
    const name = m[1];
    if (seen.has(name)) errors.push(`${file}：tools:${name} 出現兩次`);
    seen.add(name);
    const end = lines.findIndex((l, j) => j > i && END.test(l));
    if (end === -1 || lines[end].match(END)[1] !== name) {
      errors.push(`${file}：<!-- tools:${name}:begin --> 之後的第一個結束標記不是 <!-- tools:${name}:end -->`);
      continue;
    }
    if (!regions[name]) {
      errors.push(`${file}：不認得的標記 tools:${name}`);
      continue;
    }
    const before = lines.slice(i + 1, end);
    const after = regions[name]();
    out.push(...after);
    out.push(lines[end]);
    if (before.join('\n') !== after.join('\n')) changes.push({ name, before, after, line: i + 2 });
    i = end;
  }
  for (const name of Object.keys(regions)) {
    if (!seen.has(name)) errors.push(`${file}：找不到 <!-- tools:${name}:begin --> 與 <!-- tools:${name}:end -->`);
  }
  return { text: out.join('\n'), changes };
}

/** 逐行比對（最長共同子序列），印出不同的行：- 是檔案裡現在的、+ 是產生的 */
function diffLines(a, b, firstLine) {
  const n = a.length;
  const m = b.length;
  const lcs = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      i++;
      j++;
    } else if (i < n && (j === m || lcs[i + 1][j] >= lcs[i][j + 1])) {
      out.push(`    - ${String(firstLine + i).padStart(5)} ${a[i++]}`);
    } else {
      out.push(`    +       ${b[j++]}`);
    }
  }
  const MAX = 60;
  return out.length > MAX ? [...out.slice(0, MAX), `    …（還有 ${out.length - MAX} 行）`] : out;
}

if (LIST_AUTHORS) {
  const list = deriveAuthors();
  for (const [i, a] of list.entries()) {
    const how = a.auto ? '（自動接在後面）' : '';
    console.log(`${String(i + 1).padStart(3)} ${a.name}　${a.url}${how}　${a.tools.join('、') || '—（registry 沒有對到的工具）'}`);
  }
  const unknown = live.filter((t) => t.inspiration && docs(t).authorUnknown).map((t) => t.id);
  console.log(`\n${list.length} 位；作者不明的工具 ${unknown.length} 個：${unknown.join('、')}`);
  process.exit(0);
}

const results = Object.entries(FILES).map(([file, regions]) => ({ file, ...rewrite(file, regions) }));
if (errors.length) fail(errors);

const changed = results.filter((r) => r.changes.length);
if (CHECK) {
  if (!changed.length) {
    console.log('sync-docs --check：文件的工具表和 registry、docs/tools.mjs 一致');
    process.exit(0);
  }
  console.log('sync-docs --check：下面的文件和產生的內容不同（- 是檔案裡的，+ 是產生的；行號是檔案的）。');
  console.log('改了 web/src/registry.ts 或 docs/tools.mjs 之後在 repo 根目錄跑 npm run sync-docs。\n');
  for (const r of changed) {
    for (const c of r.changes) {
      console.log(`${r.file}（tools:${c.name}，從第 ${c.line} 行）`);
      console.log(diffLines(c.before, c.after, c.line).join('\n'));
      console.log('');
    }
  }
  process.exit(1);
}
for (const r of changed) {
  writeFileSync(path.join(root, r.file), r.text);
  console.log(`已更新 ${r.file}（${r.changes.map((c) => `tools:${c.name}`).join('、')}）`);
}
if (!changed.length) console.log('文件的工具表已經是最新的，沒有改');
