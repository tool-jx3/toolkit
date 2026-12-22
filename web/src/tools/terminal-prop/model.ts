import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { normalizeInput } from './engine';

export const TOOL_ID = 'terminal-prop';
export const THEMES = ['green', 'amber', 'white', 'blue'] as const;
export const LIMITS = { files: 40, mails: 30, commands: 20, speed: [0, 300] } as const;

interface Entry {
  id: string;
  body: string;
  password: string;
  hint: string;
}
export interface FileDef extends Entry {
  /** 「人事/2024」；空白＝最上層 */
  folder: string;
  name: string;
}
export interface MailDef extends Entry {
  from: string;
  subject: string;
  date: string;
}
export interface CommandDef extends Entry {
  /** 一行一個寫法 */
  names: string;
  listed: boolean;
}
export interface TermDoc {
  title: string;
  user: string;
  boot: string;
  motd: string;
  password: string;
  passwordHint: string;
  files: FileDef[];
  mails: MailDef[];
  commands: CommandDef[];
  theme: (typeof THEMES)[number];
  scan: boolean;
  flicker: boolean;
  beep: boolean;
  speed: number;
}

let count = 0;
const newId = () => `t${Date.now().toString(36)}${(count++).toString(36)}`;
export const newFile = (p: Partial<FileDef> = {}): FileDef => ({
  id: newId(),
  folder: '',
  name: '新檔案.txt',
  body: '',
  password: '',
  hint: '',
  ...p,
});
export const newMail = (p: Partial<MailDef> = {}): MailDef => ({
  id: newId(),
  from: '',
  subject: '（沒有主旨）',
  date: '',
  body: '',
  password: '',
  hint: '',
  ...p,
});
export const newCommand = (p: Partial<CommandDef> = {}): CommandDef => ({
  id: newId(),
  names: '',
  listed: true,
  body: '',
  password: '',
  hint: '',
  ...p,
});

/** 資料夾路徑：去掉頭尾與重複的斜線 */
export const cleanFolder = (s: string): string =>
  s
    .normalize('NFKC')
    .split('/')
    .map((x) => x.trim())
    .filter((x) => x && x !== '.' && x !== '..')
    .join('/');

export const initialDoc = (): TermDoc => ({
  title: '北谷觀測站　三號終端機',
  user: '訪客',
  boot: '北谷觀測站 作業系統 2.4\n記憶體檢查……640K 正常\n磁碟檢查……發現 2 個損壞的磁區\n連線到主機……失敗，改用本機資料',
  motd: '上次登入：11 月 3 日 02:14\n提醒：離開前請確認觀測窗已經關好。',
  password: '',
  passwordHint: '',
  files: [
    {
      ...newFile({
        folder: '觀測日誌',
        name: '1102.txt',
        body: '11 月 2 日　值班：陳\n\n22:40　東側天空出現光點，移動方式不像飛機。\n23:15　光點停在山谷正上方。\n23:16　所有狗開始叫。\n23:17　所有狗同時安靜下來。',
      }),
      id: 'f1',
    },
    {
      ...newFile({
        folder: '觀測日誌',
        name: '1103.txt',
        body: '11 月 3 日　值班：陳\n\n02:10　有人在外面敲觀測窗。\n02:12　這裡是四樓。\n02:14　我要把窗戶關',
        password: '四樓',
        hint: '觀測窗在幾樓？',
      }),
      id: 'f2',
    },
    {
      ...newFile({
        name: '值班表.txt',
        body: '週一　林\n週二　陳\n週三　陳\n週四　陳\n週五　陳\n週六　陳\n週日　陳',
      }),
      id: 'f3',
    },
  ],
  mails: [
    {
      ...newMail({
        from: '總部',
        subject: '關於上個月的報告',
        date: '10 月 30 日',
        body: '我們沒有收到上個月的報告。\n\n另外，人事紀錄上並沒有姓陳的觀測員。請確認現在值班的是誰。',
      }),
      id: 'm1',
    },
  ],
  commands: [
    {
      ...newCommand({
        names: '關閉觀測窗\nclose window',
        body: '正在關閉觀測窗……\n錯誤：有東西卡在窗框上。',
      }),
      id: 'c1',
    },
  ],
  theme: 'green',
  scan: true,
  flicker: false,
  beep: true,
  speed: 40,
});

export function normalize(raw: unknown): TermDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const entry = (r: Record<string, unknown>): Entry => {
    let id = asText(r.id, '', 40);
    if (!id || seen.has(id)) id = newId();
    seen.add(id);
    return {
      id,
      body: asText(r.body, '', 8000),
      password: asText(r.password, '', 60),
      hint: asText(r.hint, '', 200),
    };
  };
  const list = <X>(
    v: unknown,
    fb: X[],
    max: number,
    one: (r: Record<string, unknown>) => X,
  ): X[] =>
    Array.isArray(v)
      ? asArray(v)
          .slice(0, max)
          .map((x) => one(asRecord(x)))
      : fb;
  return {
    title: asText(d.title, f.title, 60),
    user: asText(d.user, f.user, 20),
    boot: asText(d.boot, f.boot, 2000),
    motd: asText(d.motd, f.motd, 2000),
    password: asText(d.password, '', 60),
    passwordHint: asText(d.passwordHint, '', 200),
    files: list(d.files, f.files, LIMITS.files, (r) => ({
      ...entry(r),
      folder: asText(r.folder, '', 120),
      name: asText(r.name, '', 60),
    })),
    mails: list(d.mails, f.mails, LIMITS.mails, (r) => ({
      ...entry(r),
      from: asText(r.from, '', 60),
      subject: asText(r.subject, '', 80),
      date: asText(r.date, '', 40),
    })),
    commands: list(d.commands, f.commands, LIMITS.commands, (r) => ({
      ...entry(r),
      names: asText(r.names, '', 300),
      listed: r.listed !== false,
    })),
    theme: asOneOf(d.theme, THEMES, f.theme),
    scan: asBool(d.scan, f.scan),
    flicker: asBool(d.flicker, f.flicker),
    beep: asBool(d.beep, f.beep),
    speed: asInt(d.speed, f.speed, ...LIMITS.speed),
  };
}

export const tool = createDocTool<TermDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 玩家會遇到的問題（同名的檔案、沒有名字、密碼只有空白） */
export function problems(d: TermDoc): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const f of d.files) {
    const name = f.name.trim();
    if (!name) {
      out.push('有一個檔案沒有名字，玩家打不開。');
      continue;
    }
    if (name.includes('/'))
      out.push(`「${name}」的名字有斜線，玩家打不開；資料夾請寫在「資料夾」欄。`);
    const key = `${normalizeInput(cleanFolder(f.folder))}/${normalizeInput(name)}`;
    if (seen.has(key)) out.push(`有兩個檔案都叫「${name}」，玩家只打得開第一個。`);
    seen.add(key);
  }
  for (const c of d.commands) if (!c.names.trim()) out.push('有一個自訂指令沒有寫法，玩家用不到。');
  return [...new Set(out)];
}
