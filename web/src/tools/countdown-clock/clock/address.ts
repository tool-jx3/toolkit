/**
 * 時鐘的網址：設定全部放在「#」後面（不會送到伺服器），格式 `#1.<base64url 的 JSON>`，最前面是格式的版本。
 * 和 BASE 相同的欄位不寫。改格式時版本加 1、舊的讀法留著：使用者已經貼進 OBS 的網址要一直讀得懂。
 */
import { BASE, type ClockSpec, cleanSpec } from './spec';

export const ADDRESS_VERSION = 1;
export const ADDRESS_MAX = 4000;
/** 控制面板的網址：同一頁，「#」後面寫 panel */
export const PANEL_HASH = '#panel';

/** 每個欄位在網址裡的短名（只能增加，不能改） */
const KEYS = {
  scene: 's',
  shape: 'f',
  at: 'a',
  zone: 'z',
  early: 'e',
  rise: 'r',
  final: 'n',
  from: 'o',
  after: 'k',
  burst: 'b',
  units: 'u',
  now: 'c',
  motion: 'm',
  label: 'l',
  big: 'g',
  sub: 'w',
  accent: 'h',
  font: 't',
} as const satisfies Record<keyof ClockSpec, string>;

export type AddressResult =
  | { ok: true; spec: ClockSpec }
  /** empty：沒有設定；newer：比這一頁新的格式；broken：讀不懂 */
  | { ok: false; reason: 'empty' | 'newer' | 'broken' };

export function addressHash(spec: ClockSpec): string {
  const s = cleanSpec(spec);
  const wire: Record<string, unknown> = {};
  for (const key of Object.keys(KEYS) as (keyof ClockSpec)[])
    if (s[key] !== BASE[key]) wire[KEYS[key]] = s[key];
  let bin = '';
  for (const b of new TextEncoder().encode(JSON.stringify(wire))) bin += String.fromCharCode(b);
  const code = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#${ADDRESS_VERSION}.${code}`;
}

export function readAddress(hash: string): AddressResult {
  const body = hash.replace(/^#/, '');
  if (!body) return { ok: false, reason: 'empty' };
  const m = /^(\d{1,3})\.([\w-]+)$/.exec(body);
  if (!m || body.length > ADDRESS_MAX) return { ok: false, reason: 'broken' };
  if (Number(m[1]) !== ADDRESS_VERSION)
    return { ok: false, reason: Number(m[1]) > ADDRESS_VERSION ? 'newer' : 'broken' };
  try {
    const bin = atob(m[2].replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const raw: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
      return { ok: false, reason: 'broken' };
    const wire = raw as Record<string, unknown>;
    const o: Record<string, unknown> = { ...BASE };
    for (const [key, short] of Object.entries(KEYS)) if (short in wire) o[key] = wire[short];
    return { ok: true, spec: cleanSpec(o) };
  } catch {
    return { ok: false, reason: 'broken' };
  }
}
