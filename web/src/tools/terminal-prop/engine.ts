/**
 * 玩家的終端機（工具的試用與匯出的 HTML 是同一份）。
 * 用 `toString()` 原樣放進 HTML：mountTerminal 不可以用到函式外面的東西；要用的函式從 libs 進來。
 */
import type { SealedText } from '@/core/interactive/seal';

export interface TermFile {
  folder: string;
  name: string;
  /** 沒上鎖的內容；上鎖時是空字串 */
  body: string;
  lock: SealedText | null;
  hint: string;
}
export interface TermMail {
  from: string;
  subject: string;
  date: string;
  body: string;
  lock: SealedText | null;
  hint: string;
}
export interface TermCommand {
  /** 整理過的指令（normalizeInput） */
  names: string[];
  /** 列在說明裡的寫法；空字串＝不列 */
  shown: string;
  body: string;
  lock: SealedText | null;
  hint: string;
}
export interface TermData {
  motd: string;
  files: TermFile[];
  mails: TermMail[];
  commands: TermCommand[];
}
export interface TermConfig {
  title: string;
  user: string;
  boot: string[];
  /** 需要登入時 data 是 null、整份內容鎖在 login 裡 */
  login: { lock: SealedText; hint: string } | null;
  data: TermData | null;
  theme: string;
  scan: boolean;
  flicker: boolean;
  beep: boolean;
  /** 一行隔幾毫秒出現；0＝馬上 */
  speed: number;
  labels: Record<string, string>;
}
export interface TermLibs {
  openSealed: (code: string, sealed: SealedText) => Promise<string | null>;
  normalizeInput: (raw: string) => string;
}

/** 指令、檔名、密碼比對用的寫法：全形半形、大小寫、多餘的空白都不分。自給自足（會放進玩家的 HTML） */
export function normalizeInput(raw: string): string {
  return String(raw).normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}

export function mountTerminal(
  root: HTMLElement,
  cfg: TermConfig,
  libs: TermLibs,
): { destroy(): void } {
  const T = cfg.labels as Record<string, string>;
  const norm = libs.normalizeInput;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const fill = (s: string | undefined, v: Record<string, string | number>) =>
    (s ?? '').replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

  root.textContent = '';
  root.classList.add('tm');
  root.setAttribute('data-theme', cfg.theme);
  root.toggleAttribute('data-scan', cfg.scan);
  root.toggleAttribute('data-flicker', cfg.flicker);
  const bar = make('div', 'tm-bar', cfg.title);
  const screen = make('div', 'tm-screen');
  const log = make('div', 'tm-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', T.log as string);
  const form = make('form', 'tm-form');
  const prompt = make('label', 'tm-prompt');
  const input = make('input', 'tm-input');
  const send = make('button', 'tm-send', T.send);
  send.type = 'submit';
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocapitalize', 'off');
  input.id = `${root.id || 'tm'}-input`;
  prompt.htmlFor = input.id;
  form.append(prompt, input, send);
  screen.append(log);
  const keys = make('div', 'tm-keys');
  root.append(bar, screen, form, keys);

  let alive = true;
  let data = cfg.data;
  let cwd = '';
  let ask: { lock: SealedText; hint: string; tries: number; done: (text: string) => void } | null =
    null;
  let busy = false;
  const unlocked = new Map<SealedText, string>();
  const past: string[] = [];
  let at = 0;

  /* ---------- 聲音 ---------- */
  let audio: AudioContext | null = null;
  const beep = (hz: number, ms: number) => {
    if (!cfg.beep) return;
    try {
      audio ??= new AudioContext();
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = 'square';
      o.frequency.value = hz;
      g.gain.value = 0.03;
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + ms / 1000);
    } catch {
      /* 沒有聲音就算了 */
    }
  };

  /* ---------- 一行一行印出來 ---------- */
  type Row = { text: string; cls?: string; run?: string; after?: string };
  const queue: (Row | (() => void))[] = [];
  let timer = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bottom = () => {
    screen.scrollTop = screen.scrollHeight;
  };
  const put = (r: Row) => {
    const p = make('div', `tm-line ${r.cls ?? ''}`);
    if (r.run) {
      const b = make('button', 'tm-link', r.text);
      const run = r.run;
      b.type = 'button';
      b.addEventListener('click', () => void submit(run));
      p.append(b);
      if (r.after) p.append(make('span', 'tm-dim', `  ${r.after}`));
    } else p.textContent = r.text || '\u00a0';
    log.append(p);
    while (log.childElementCount > 600) log.firstElementChild?.remove();
  };
  const step = () => {
    timer = 0;
    const next = queue.shift();
    if (next === undefined) return;
    if (typeof next === 'function') next();
    else {
      put(next);
      bottom();
    }
    /* 上面可能又接著印（timer 已經排好） */
    if (queue.length && !timer) {
      if (cfg.speed > 0 && !calm) timer = window.setTimeout(step, cfg.speed);
      else step();
    }
  };
  const say = (...rows: (Row | string | (() => void))[]) => {
    for (const r of rows) queue.push(typeof r === 'string' ? { text: r } : r);
    if (!timer) step();
  };
  /** 還在印的時候按畫面或 Enter：一次印完 */
  const flush = () => {
    if (!timer) return false;
    clearTimeout(timer);
    timer = 0;
    while (queue.length) {
      const n = queue.shift();
      if (typeof n === 'function') n();
      else if (n) put(n);
    }
    bottom();
    return true;
  };
  const text = (s: string, cls = '') => s.split('\n').map((t): Row => ({ text: t, cls }));

  /* ---------- 輸入列 ---------- */
  const line = () => {
    const secret = !!ask;
    prompt.textContent = secret ? (T.password as string) : `${cfg.user}@/${cwd}>`;
    input.classList.toggle('tm-secret', secret);
    keys.textContent = '';
    const quick: [string | undefined, string][] = secret
      ? data
        ? [[T.cancel, '\u0000']]
        : []
      : [
          [T.kHelp, 'help'],
          [T.kFiles, 'ls'],
          ...((data?.mails.length ? [[T.kMail, 'mail']] : []) as [string, string][]),
          ...((cwd ? [[T.kUp, 'cd ..']] : []) as [string, string][]),
          [T.kClear, 'clear'],
        ];
    for (const [label, run] of quick) {
      const b = make('button', 'tm-key', label);
      b.type = 'button';
      b.addEventListener('click', () => void submit(run));
      keys.append(b);
    }
  };

  const askFor = (lock: SealedText, hint: string, done: (text: string) => void) => {
    const known = unlocked.get(lock);
    if (known !== undefined) {
      done(known);
      return;
    }
    ask = { lock, hint, tries: 0, done };
    line();
  };

  /* ---------- 檔案 ---------- */
  const join = (a: string, b: string) => (a ? `${a}/${b}` : b);
  const folders = () => {
    const out = new Set<string>(['']);
    for (const f of data?.files ?? []) {
      let p = '';
      for (const part of f.folder.split('/').filter(Boolean)) {
        p = join(p, part);
        out.add(p);
      }
    }
    return out;
  };
  const inside = (dir: string) => ({
    dirs: [...folders()].filter((f) => f && f.split('/').slice(0, -1).join('/') === dir),
    files: (data?.files ?? []).filter((f) => f.folder === dir),
  });
  const resolve = (raw: string): string | null => {
    const parts = raw.startsWith('/') ? [] : cwd.split('/').filter(Boolean);
    for (const p of raw.split('/').filter(Boolean)) {
      if (p === '.') continue;
      if (p === '..') {
        parts.pop();
        continue;
      }
      const here = parts.join('/');
      const hit = [...folders()].find((f) => f && norm(f) === norm(join(here, p)));
      if (!hit) return null;
      parts.splice(0, parts.length, ...hit.split('/'));
    }
    return parts.join('/');
  };
  const list = () => {
    const { dirs, files } = inside(cwd);
    say({ text: fill(T.where, { path: `/${cwd}` }), cls: 'tm-head' });
    if (!dirs.length && !files.length) say({ text: T.emptyFolder as string, cls: 'tm-dim' });
    for (const d of dirs) {
      const n = d.split('/').pop() as string;
      say({ text: `[${n}]`, run: `cd /${d}`, after: T.folder });
    }
    for (const f of files)
      say({
        text: f.name,
        run: `open ${f.name}`,
        after: f.lock && !unlocked.has(f.lock) ? T.locked : '',
      });
  };
  const show = (title: string, body: string) => {
    say({ text: `── ${title} ──`, cls: 'tm-head' }, ...text(body), {
      text: T.end as string,
      cls: 'tm-dim',
    });
  };
  const open = (raw: string) => {
    const cut = raw.lastIndexOf('/');
    const dir = cut >= 0 ? resolve(raw.slice(0, cut) || '/') : cwd;
    const name = norm(raw.slice(cut + 1));
    const files = (data?.files ?? []).filter((f) => f.folder === dir);
    const f =
      files.find((x) => norm(x.name) === name) ??
      files.find((x) => norm(x.name).replace(/\.[^.]*$/, '') === name);
    if (!f) {
      if (resolve(raw) !== null) {
        cwd = resolve(raw) as string;
        list();
        line();
      } else {
        beep(180, 120);
        say({ text: fill(T.noFile, { name: raw }), cls: 'tm-bad' });
      }
      return;
    }
    if (!f.lock) {
      show(f.name, f.body);
      return;
    }
    if (!unlocked.has(f.lock)) say({ text: fill(T.needPassword, { name: f.name }) });
    askFor(f.lock, f.hint, (body) => show(f.name, body));
  };

  /* ---------- 信件 ---------- */
  const mail = (raw: string) => {
    const mails = data?.mails ?? [];
    if (!raw) {
      say({ text: fill(T.inbox, { n: mails.length }), cls: 'tm-head' });
      mails.forEach((m, i) => {
        say({
          text: `${i + 1}. ${m.subject}`,
          run: `mail ${i + 1}`,
          after: `${m.from}${m.date ? `　${m.date}` : ''}${m.lock && !unlocked.has(m.lock) ? `　${T.locked}` : ''}`,
        });
      });
      return;
    }
    const m = mails[Number(raw) - 1];
    if (!m) {
      beep(180, 120);
      say({ text: fill(T.noMail, { n: raw }), cls: 'tm-bad' });
      return;
    }
    const read = (body: string) =>
      show(m.subject, `${T.from}${m.from}\n${m.date ? `${T.date}${m.date}\n` : ''}\n${body}`);
    if (!m.lock) read(m.body);
    else {
      if (!unlocked.has(m.lock)) say({ text: fill(T.needPassword, { name: m.subject }) });
      askFor(m.lock, m.hint, read);
    }
  };

  const help = () => {
    say(
      { text: T.helpTitle as string, cls: 'tm-head' },
      ...text(T.helpText as string),
      ...(data?.commands ?? [])
        .filter((c) => c.shown)
        .map((c): Row => ({ text: c.shown, run: c.shown })),
    );
  };

  const welcome = () => {
    if (data?.motd) say(...text(data.motd), '');
    say({ text: T.start as string, cls: 'tm-dim' });
    line();
  };

  /* ---------- 送出 ---------- */
  const submit = async (raw: string) => {
    flush();
    if (busy) return;
    const cmd = raw.trim();
    if (raw === '\u0000') {
      ask = null;
      say({ text: T.cancelled as string, cls: 'tm-dim' });
      line();
      return;
    }
    if (ask) {
      if (!cmd) return;
      const now = ask;
      put({ text: `${T.password} ${'*'.repeat(Math.min(12, cmd.length))}`, cls: 'tm-echo' });
      busy = true;
      root.setAttribute('data-busy', '');
      const got = await libs.openSealed(norm(cmd), now.lock);
      if (!alive) return;
      busy = false;
      root.removeAttribute('data-busy');
      if (got === null) {
        now.tries++;
        beep(160, 220);
        say({ text: fill(T.denied, { n: now.tries }), cls: 'tm-bad' });
        if (now.hint && now.tries >= 2) say({ text: `${T.hint}${now.hint}` });
        return;
      }
      beep(880, 90);
      ask = null;
      unlocked.set(now.lock, got);
      say({ text: T.granted as string, cls: 'tm-good' });
      now.done(got);
      line();
      return;
    }
    if (!cmd || !data) return;
    beep(660, 30);
    put({ text: `${cfg.user}@/${cwd}> ${cmd}`, cls: 'tm-echo' });
    if (past[past.length - 1] !== cmd) past.push(cmd);
    at = past.length;
    const full = norm(cmd);
    const own = data.commands.find((c) => c.names.includes(full));
    if (own) {
      if (own.lock) {
        if (!unlocked.has(own.lock)) say({ text: fill(T.needPassword, { name: cmd }) });
        askFor(own.lock, own.hint, (body) => say(...text(body)));
      } else say(...text(own.body));
      bottom();
      return;
    }
    const cutAt = cmd.search(/\s/);
    const verb = norm(cutAt < 0 ? cmd : cmd.slice(0, cutAt));
    const rest = cutAt < 0 ? '' : cmd.slice(cutAt).normalize('NFKC').trim();
    const is = (...names: string[]) => names.includes(verb);
    if (is('help', '?', '說明', '幫助')) help();
    else if (is('ls', 'dir', 'list', '列表', '檔案')) list();
    else if (is('cd', '進入')) {
      const to = resolve(rest || '/');
      if (to === null) {
        beep(180, 120);
        say({ text: fill(T.noFolder, { name: rest }), cls: 'tm-bad' });
      } else {
        cwd = to;
        list();
        line();
      }
    } else if (is('open', 'cat', 'type', 'read', '打開', '開啟', '讀')) {
      if (rest) open(rest);
      else say(T.openWhat as string);
    } else if (is('mail', '信件', '信')) mail(rest);
    else if (is('clear', 'cls', '清除')) log.textContent = '';
    else if (data.files.some((f) => f.folder === cwd && norm(f.name) === full)) open(cmd);
    else {
      beep(180, 120);
      say({ text: fill(T.unknown, { name: cmd }), cls: 'tm-bad' });
    }
    bottom();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = '';
    void submit(v);
  });
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (ask || !past.length) return;
      at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = past[at] ?? '';
      e.preventDefault();
    } else if (e.key === 'Tab' && !e.shiftKey && !ask) {
      /* 補完這個資料夾裡的名稱；沒有可以補的就照常移到下一個 */
      const m = input.value.match(/^(.*\s)?(\S+)$/);
      const part = norm(m?.[2] ?? '');
      if (!part) return;
      const { dirs, files } = inside(cwd);
      const hit = [
        ...dirs.map((d) => d.split('/').pop() as string),
        ...files.map((f) => f.name),
      ].find((n) => norm(n).startsWith(part) && norm(n) !== part);
      if (!hit) return;
      input.value = `${m?.[1] ?? ''}${hit}`;
      e.preventDefault();
    }
  });
  screen.addEventListener('click', (e) => {
    if (flush()) return;
    if ((e.target as Element).closest('button') || String(getSelection() ?? '')) return;
    input.focus({ preventScroll: true });
  });

  /* ---------- 開機 ---------- */
  line();
  for (const b of cfg.boot) say(b);
  const lock = cfg.login?.lock;
  if (lock && !globalThis.crypto?.subtle) say({ text: T.noCrypto as string, cls: 'tm-bad' });
  else if (lock)
    say({ text: T.loginNeeded as string }, () =>
      askFor(lock, cfg.login?.hint ?? '', (json) => {
        data = JSON.parse(json) as TermData;
        welcome();
      }),
    );
  else say(welcome);
  root.setAttribute('data-ready', 'yes');
  return {
    destroy() {
      alive = false;
      clearTimeout(timer);
      void audio?.close().catch(() => undefined);
    },
  };
}
