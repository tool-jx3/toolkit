/**
 * sync-docs 的資料檢查：registry（`web/src/registry.ts`）與 `docs/tools.mjs` 對不對得起來。
 * 回傳錯誤訊息的陣列（空的就是沒問題）。`scripts/sync-docs.mjs` 在產生之前呼叫（`--check` 也是）；
 * `tests/smoke.mjs` 拿改過的 registry 呼叫，確認該抓的都抓得到。只用 Node 內建的功能。
 */

/**
 * 靈感來源的網址在 Markdown 連結裡可以寫成的樣子：原樣、結尾的 `/` 有沒有都可以；
 * GitHub Pages 的 `https://<帳號>.github.io/<repo>/` 也可以寫成那個 repo 的 `https://github.com/<帳號>/<repo>`。
 */
function urlForms(url) {
  const bare = url.replace(/\/$/, '');
  const forms = [bare, `${bare}/`];
  const pages = bare.match(/^https:\/\/([^./]+)\.github\.io\/([^/]+)$/i);
  if (pages) forms.push(`https://github.com/${pages[1]}/${pages[2]}`, `https://github.com/${pages[1]}/${pages[2]}/`);
  return forms;
}
const linksTo = (md, url) => urlForms(url).some((u) => md.includes(`](${u})`));
/** 比名稱用：去掉最後的（…）、全形斜線換半形、不分大小寫 */
const foldName = (s) => s.replace(/（[^（）]*）$/, '').replaceAll('／', '/').trim().toLowerCase();

/**
 * @param {{ TOOLS: readonly any[], GROUPS: Record<string, unknown> }} registry
 * @param {any} data `docs/tools.mjs` 的匯出
 * @returns {string[]}
 */
export function checkData({ TOOLS, GROUPS }, data) {
  const { TOOL_DOCS, EXTERNAL_DOCS, ORDER, AUTHORS, README_INTRO, PLAN_GROUPS } = data;
  const live = TOOLS.filter((t) => t.status === 'live');
  const liveById = new Map(live.map((t) => [t.id, t]));
  const errors = [];

  for (const t of live) {
    const d = TOOL_DOCS[t.id];
    if (!d) {
      errors.push(`docs/tools.mjs 的 TOOL_DOCS 沒有「${t.id}」：每個已上線的工具都要有一筆（欄位見檔案開頭的說明）`);
    }
    const insp = t.inspiration;
    if (!insp) {
      if (!d?.sources) errors.push(`「${t.id}」是原創工具（registry 沒有 inspiration）：TOOL_DOCS 要寫 sources`);
      if (!README_INTRO.notes.some((n) => n.includes(t.name))) {
        errors.push(`「${t.name}」是原創工具：README_INTRO.notes 要有一條提到它`);
      }
      continue;
    }
    if (!insp.url && !d?.authorUnknown) {
      errors.push(`「${t.id}」的靈感來源沒有網址，找不到作者：作者不明的話在 TOOL_DOCS 寫 authorUnknown: true`);
    }
    /* 自己寫了 sources／attribution 的工具：registry 的靈感來源改了，文件不會自動跟著變，所以要對得上 */
    if (d?.inspirationName !== undefined && d.inspirationName !== insp.name) {
      errors.push(
        `「${t.id}」：registry 的靈感來源名稱是「${insp.name}」，TOOL_DOCS 的 inspirationName 記的是「${d.inspirationName}」——` +
          '確認 sources／attribution 之後把 inspirationName 改成 registry 的名稱',
      );
    }
    for (const field of ['sources', 'attribution']) {
      const md = d?.[field];
      /* 頁尾多列的靈感來源（registry 的 extraInspirations，2026-12-07）：文件也要寫到 */
      for (const extra of t.extraInspirations ?? []) {
        if (extra.url && !(md !== undefined && linksTo(md, extra.url))) {
          errors.push(
            `「${t.id}」的頁尾多列了 ${extra.name}（registry 的 extraInspirations）：docs/tools.mjs 的 ${field} 要連到 ${extra.url}`,
          );
        }
      }
      if (md === undefined) continue;
      if (insp.url && !linksTo(md, insp.url)) {
        errors.push(
          `「${t.id}」的 ${field} 沒有連到 registry 的靈感來源網址 ${insp.url}：registry 改了網址的話，docs/tools.mjs 的 ${field} 也要改`,
        );
      }
      if (d.inspirationName === undefined && !foldName(md).includes(foldName(insp.name))) {
        errors.push(
          `「${t.id}」的 ${field} 沒有寫 registry 的靈感來源名稱「${insp.name}」：registry 改了名稱的話，docs/tools.mjs 的 ${field} 也要改；` +
            `文件刻意用別的名稱時，在 TOOL_DOCS 寫 inspirationName: '${insp.name}'`,
        );
      }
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
    const known = new Set([...liveById.keys(), ...(table === 'readmeList' ? Object.keys(EXTERNAL_DOCS) : [])]);
    for (const id of ids) if (!known.has(id)) errors.push(`ORDER.${table} 的「${id}」不是已上線的工具`);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dup.length) errors.push(`ORDER.${table} 重複：${dup.join('、')}`);
  }
  for (const g of Object.keys(PLAN_GROUPS)) {
    if (!Object.hasOwn(GROUPS, g)) errors.push(`PLAN_GROUPS 的「${g}」不是 registry 的群組`);
  }
  for (const g of new Set(live.map((t) => t.group))) {
    if (!Object.hasOwn(PLAN_GROUPS, g)) errors.push(`PLAN_GROUPS 沒有群組「${g}」（有已上線的工具）`);
  }
  return errors;
}
