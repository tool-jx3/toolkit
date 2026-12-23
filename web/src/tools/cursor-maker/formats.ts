/**
 * 游標檔：Windows 的 .cur（一個檔裡放好幾種大小）與 .ani（會動）、安裝檔 .inf、Linux 的 Xcursor、網頁的 CSS。
 * 格式都是公開的規格，照規格自己寫。只處理位元組，不碰畫面。
 */
import { ROLES, type Role } from './parts';
import type { Bitmap } from './raster';

class Writer {
  bytes: Uint8Array<ArrayBuffer>;
  private view: DataView;
  at = 0;
  constructor(size: number) {
    this.bytes = new Uint8Array(size);
    this.view = new DataView(this.bytes.buffer);
  }
  u8(v: number) {
    this.view.setUint8(this.at++, v);
  }
  u16(v: number) {
    this.view.setUint16(this.at, v, true);
    this.at += 2;
  }
  u32(v: number) {
    this.view.setUint32(this.at, v >>> 0, true);
    this.at += 4;
  }
  tag(s: string) {
    for (let i = 0; i < 4; i++) this.u8(s.charCodeAt(i));
  }
  raw(b: Uint8Array) {
    this.bytes.set(b, this.at);
    this.at += b.length;
  }
}
const maskStride = (n: number) => Math.ceil(n / 32) * 4;

/** .cur：每種大小一張 32 位元的點陣圖（由下往上）＋1 位元的遮罩 */
export function curFile(images: readonly Bitmap[]): Uint8Array<ArrayBuffer> {
  const sizes = images.map(({ size: n }) => 40 + n * n * 4 + maskStride(n) * n);
  const w = new Writer(6 + images.length * 16 + sizes.reduce((a, b) => a + b, 0));
  w.u16(0);
  w.u16(2);
  w.u16(images.length);
  let offset = 6 + images.length * 16;
  images.forEach((m, i) => {
    w.u8(m.size >= 256 ? 0 : m.size);
    w.u8(m.size >= 256 ? 0 : m.size);
    w.u8(0);
    w.u8(0);
    w.u16(m.hot[0]);
    w.u16(m.hot[1]);
    w.u32(sizes[i]!);
    w.u32(offset);
    offset += sizes[i]!;
  });
  for (const { size: n, data } of images) {
    w.u32(40);
    w.u32(n);
    w.u32(n * 2);
    w.u16(1);
    w.u16(32);
    w.u32(0);
    w.u32(n * n * 4 + maskStride(n) * n);
    for (let i = 0; i < 4; i++) w.u32(0);
    for (let y = n - 1; y >= 0; y--)
      for (let x = 0; x < n; x++) {
        const v = data[y * n + x]!;
        w.u8((v >>> 16) & 255);
        w.u8((v >>> 8) & 255);
        w.u8(v & 255);
        w.u8(v >>> 24);
      }
    for (let y = n - 1; y >= 0; y--) {
      const row = new Uint8Array(maskStride(n));
      for (let x = 0; x < n; x++) if (!(data[y * n + x]! >>> 24)) row[x >> 3]! |= 128 >> (x & 7);
      w.raw(row);
    }
  }
  return w.bytes;
}

const sameBytes = (a: Uint8Array, b: Uint8Array): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i]);
export interface Step {
  /** 第幾張 */
  frame: number;
  /** 停幾格 */
  ticks: number;
}
/** 一樣的格子只存一份，連續一樣的併成一格 */
export function packFrames(files: readonly Uint8Array[]): { frames: Uint8Array[]; steps: Step[] } {
  const frames: Uint8Array[] = [];
  const steps: Step[] = [];
  for (const f of files) {
    let i = frames.findIndex((g) => sameBytes(f, g));
    if (i < 0) i = frames.push(f) - 1;
    const last = steps.at(-1);
    if (last?.frame === i) last.ticks++;
    else steps.push({ frame: i, ticks: 1 });
  }
  return { frames, steps };
}

/** .ani：RIFF 容器，裡面每一格都是一個 .cur；rate 的單位是 1/60 秒 */
export function aniFile(files: readonly Uint8Array[], jiffies: number): Uint8Array<ArrayBuffer> {
  const { frames, steps } = packFrames(files);
  const pad = (n: number) => n + (n & 1);
  const fram = 4 + frames.reduce((n, f) => n + 8 + pad(f.length), 0);
  const body = 4 + (8 + 36) + (8 + steps.length * 4) * 2 + (8 + fram);
  const w = new Writer(8 + body);
  w.tag('RIFF');
  w.u32(body);
  w.tag('ACON');
  w.tag('anih');
  w.u32(36);
  w.u32(36);
  w.u32(frames.length);
  w.u32(steps.length);
  for (let i = 0; i < 4; i++) w.u32(0);
  w.u32(jiffies);
  /* 1＝格子是 .cur、2＝有 seq */
  w.u32(3);
  w.tag('rate');
  w.u32(steps.length * 4);
  for (const s of steps) w.u32(s.ticks * jiffies);
  w.tag('seq ');
  w.u32(steps.length * 4);
  for (const s of steps) w.u32(s.frame);
  w.tag('LIST');
  w.u32(fram);
  w.tag('fram');
  for (const f of frames) {
    w.tag('icon');
    w.u32(f.length);
    w.raw(f);
    if (f.length & 1) w.u8(0);
  }
  return w.bytes;
}

/* ---------- Windows 的安裝檔 ---------- */
/** 檔名只用英文，任何語言的 Windows 都不會亂碼 */
export const FILE_NAME: Record<Role, string> = {
  arrow: '01-arrow',
  help: '02-help',
  working: '03-working',
  busy: '04-busy',
  cross: '05-precision',
  text: '06-text',
  pen: '07-pen',
  no: '08-unavailable',
  ns: '09-size-ns',
  we: '10-size-we',
  nwse: '11-size-nwse',
  nesw: '12-size-nesw',
  move: '13-move',
  up: '14-alternate',
  hand: '15-link',
  pin: '16-pin',
  person: '17-person',
};
const utf16 = (text: string): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(2 + text.length * 2);
  out.set([0xff, 0xfe]);
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    out[2 + i * 2] = c & 255;
    out[3 + i * 2] = c >> 8;
  }
  return out;
};
/** 游標組的名字：逗號、引號、百分號在安裝檔裡有別的意思 */
export const schemeName = (name: string): string =>
  name
    .replace(/[",%\\\r\n\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'TRPG Toolkit';
/** 放在 C:\Windows\Cursors 底下的資料夾：同名的組換掉、不同名的分開放 */
export function folderName(name: string): string {
  let h = 2166136261;
  for (const c of schemeName(name)) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return `trpg-toolkit-${(h >>> 0).toString(16).padStart(8, '0')}`;
}
/** .inf：按右鍵「安裝」就把檔案複製到 Cursors，再加一組「配置」。UTF-16 才放得下中文名字 */
export function infFile(name: string, files: Record<Role, string>): Uint8Array<ArrayBuffer> {
  const dir = `Cursors\\${folderName(name)}`;
  const list = ROLES.map((r) => files[r]);
  return utf16(
    [
      '[Version]',
      'signature="$CHICAGO$"',
      '',
      '[DefaultInstall]',
      'CopyFiles = Scheme.Cur',
      'AddReg = Scheme.Reg',
      '',
      '[DestinationDirs]',
      `Scheme.Cur = 10,"${dir}"`,
      '',
      '[Scheme.Reg]',
      `HKCU,"Control Panel\\Cursors\\Schemes","%SCHEME_NAME%",0x00020000,"${list.map((f) => `%10%\\${dir}\\${f}`).join(',')}"`,
      '',
      '[Scheme.Cur]',
      ...list,
      '',
      '[Strings]',
      `SCHEME_NAME = "${schemeName(name)}"`,
      '',
    ].join('\r\n'),
  );
}

/* ---------- Linux（Xcursor） ---------- */
/** 第一個是檔名，其他的是別名 */
export const X_NAMES: Record<Role, readonly string[]> = {
  arrow: ['default', 'left_ptr', 'arrow', 'top_left_arrow'],
  help: ['help', 'question_arrow', 'whats_this', 'left_ptr_help'],
  working: ['progress', 'left_ptr_watch', 'half-busy'],
  busy: ['wait', 'watch'],
  cross: ['crosshair', 'cross', 'tcross', 'cell', 'plus'],
  text: ['text', 'xterm', 'ibeam', 'vertical-text'],
  pen: ['pencil', 'draft'],
  no: ['not-allowed', 'crossed_circle', 'forbidden', 'no-drop', 'circle'],
  ns: [
    'ns-resize',
    'size_ver',
    'sb_v_double_arrow',
    'v_double_arrow',
    'n-resize',
    's-resize',
    'row-resize',
    'split_v',
    'top_side',
    'bottom_side',
  ],
  we: [
    'ew-resize',
    'size_hor',
    'sb_h_double_arrow',
    'h_double_arrow',
    'e-resize',
    'w-resize',
    'col-resize',
    'split_h',
    'left_side',
    'right_side',
  ],
  nwse: [
    'nwse-resize',
    'size_fdiag',
    'bd_double_arrow',
    'nw-resize',
    'se-resize',
    'top_left_corner',
    'bottom_right_corner',
  ],
  nesw: [
    'nesw-resize',
    'size_bdiag',
    'fd_double_arrow',
    'ne-resize',
    'sw-resize',
    'top_right_corner',
    'bottom_left_corner',
  ],
  move: ['all-scroll', 'fleur', 'move', 'size_all', 'grabbing', 'closedhand', 'dnd-move'],
  up: ['up-arrow', 'up_arrow', 'center_ptr', 'sb_up_arrow'],
  hand: ['pointer', 'hand1', 'hand2', 'hand', 'pointing_hand', 'grab', 'openhand'],
  pin: ['pin'],
  person: ['person'],
};
/** 一格＝同一個時間的各種大小 */
export function xcursorFile(
  frames: readonly { images: readonly Bitmap[]; ms: number }[],
): Uint8Array<ArrayBuffer> {
  const all = frames.flatMap((f) => f.images.map((m) => ({ m, ms: f.ms })));
  all.sort((a, b) => a.m.size - b.m.size);
  const w = new Writer(
    16 + all.length * 12 + all.reduce((n, { m }) => n + 36 + m.size * m.size * 4, 0),
  );
  w.tag('Xcur');
  w.u32(16);
  w.u32(0x10000);
  w.u32(all.length);
  let at = 16 + all.length * 12;
  for (const { m } of all) {
    w.u32(0xfffd0002);
    w.u32(m.size);
    w.u32(at);
    at += 36 + m.size * m.size * 4;
  }
  for (const { m, ms } of all) {
    w.u32(36);
    w.u32(0xfffd0002);
    w.u32(m.size);
    w.u32(1);
    w.u32(m.size);
    w.u32(m.size);
    w.u32(m.hot[0]);
    w.u32(m.hot[1]);
    w.u32(ms);
    for (const v of m.data) {
      /* 顏色要先乘上透明度 */
      const a = v >>> 24;
      const q = (s: number) => Math.round((((v >>> s) & 255) * a) / 255);
      w.u32((a << 24) | (q(0) << 16) | (q(8) << 8) | q(16));
    }
  }
  return w.bytes;
}
export interface TarEntry {
  name: string;
  data?: Uint8Array;
  /** 捷徑指到同一個資料夾的哪個檔 */
  link?: string;
}
/** 最簡單的 tar（ustar）：別名要用捷徑，ZIP 放不了 */
export function tarFile(entries: readonly TarEntry[]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const block = (n: number) => Math.ceil(n / 512) * 512;
  const out = new Uint8Array(
    entries.reduce((n, e) => n + 512 + block(e.data?.length ?? 0), 0) + 1024,
  );
  let at = 0;
  for (const e of entries) {
    const h = out.subarray(at, at + 512);
    const put = (o: number, s: string) => h.set(enc.encode(s), o);
    const oct = (o: number, len: number, v: number) =>
      put(o, `${v.toString(8).padStart(len - 1, '0')}\0`);
    const size = e.data?.length ?? 0;
    put(0, e.name);
    oct(100, 8, e.link ? 0o777 : 0o644);
    oct(108, 8, 0);
    oct(116, 8, 0);
    oct(124, 12, size);
    oct(136, 12, 1767225600);
    put(148, '        ');
    put(156, e.link ? '2' : '0');
    if (e.link) put(157, e.link);
    put(257, 'ustar\x0000');
    let sum = 0;
    for (const b of h) sum += b;
    put(148, `${sum.toString(8).padStart(6, '0')}\0 `);
    at += 512;
    if (e.data) out.set(e.data, at);
    at += block(size);
  }
  return out;
}

/* ---------- 網頁 ---------- */
const CSS_RULES: readonly (readonly [Role, string, string])[] = [
  ['arrow', ':root, body', 'auto'],
  [
    'text',
    'input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="password"], input[type="number"], textarea, [contenteditable="true"], p, h1, h2, h3, li',
    'text',
  ],
  [
    'hand',
    'a[href], a[href] *, button, [role="button"], [role="tab"], [role="option"], label[for], summary, select, input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"]',
    'pointer',
  ],
  ['no', ':disabled, [aria-disabled="true"]', 'not-allowed'],
  ['busy', '[aria-busy="true"]', 'wait'],
  ['working', '.cursor-progress', 'progress'],
  ['help', 'abbr[title], .cursor-help', 'help'],
  ['cross', '.cursor-crosshair', 'crosshair'],
  ['pen', '.cursor-pen', 'auto'],
  ['move', '[draggable="true"], .cursor-move', 'move'],
  ['ns', '.cursor-ns-resize', 'ns-resize'],
  ['we', '.cursor-ew-resize', 'ew-resize'],
  ['nwse', '.cursor-nwse-resize', 'nwse-resize'],
  ['nesw', '.cursor-nesw-resize', 'nesw-resize'],
  ['up', '.cursor-up', 'n-resize'],
  ['pin', '.cursor-pin', 'pointer'],
  ['person', '.cursor-person', 'pointer'],
];
/** url：圖檔的路徑或 data 網址；force：蓋過網站本來的游標（貼進 Stylus 這類外掛時） */
export function cssFile(
  images: Record<Role, { url: string; hot: readonly [number, number] }>,
  force: boolean,
): string {
  const bang = force ? ' !important' : '';
  return `${CSS_RULES.map(([role, selector, fallback]) => {
    const { url, hot } = images[role];
    return `${selector} {\n  cursor: url("${url}") ${hot[0]} ${hot[1]}, ${fallback}${bang};\n}`;
  }).join('\n')}\n`;
}
