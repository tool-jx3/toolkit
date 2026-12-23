/**
 * 字型檔 → 字的外框（2026-12-23，斜切標題 Logo）：每個字回傳一圈一圈的折線，拿來變形、切開、存成真的向量 SVG。
 *
 * - 單位是 em，y 往下，基線在 0；曲線已經分成短線段。
 * - Google 字型只下載用到的字；上傳的、本站附帶的、電腦的字型讀整個檔案。
 * - 選的字型沒有的字照順序找備用的（繁中 → 日文 → 韓文黑體）；都沒有就列在 `missing`。
 *
 * ```ts
 * const book = await loadOutlines({ source: 'google', family: 'Noto Sans TC', weight: 700 }, '幽霧鎮');
 * book.glyphs.get('幽'); // { rings, advance }
 * ```
 */
import type { FontValue } from './index';

export type OutlinePoint = readonly [x: number, y: number];
export type OutlineRing = readonly OutlinePoint[];
export interface GlyphOutline {
  rings: readonly OutlineRing[];
  advance: number;
}
export interface OutlineBook {
  glyphs: ReadonlyMap<string, GlyphOutline>;
  /** 每個字型都沒有的字 */
  missing: string;
  /** 用了備用字型的字 */
  borrowed: string;
  /** 選的字型讀不到（離線、電腦字型沒有權限…），整段都用了備用字型 */
  failed: boolean;
}
interface PathCommand {
  command: string;
  args: number[];
}
/** 用到的 fontkit 介面 */
interface OutlineFont {
  unitsPerEm: number;
  hasGlyphForCodePoint(cp: number): boolean;
  glyphForCodePoint(cp: number): { path: { commands: PathCommand[] }; advanceWidth: number };
}

/** 路徑 → 折線（每段曲線分成 `steps` 段）；k 是縮放，y 反過來 */
export function flattenOutline(
  commands: readonly PathCommand[],
  k: number,
  steps = 8,
): OutlineRing[] {
  const rings: OutlinePoint[][] = [];
  let ring: OutlinePoint[] = [];
  let [x, y] = [0, 0];
  const to = (px: number, py: number) => {
    const last = ring[ring.length - 1];
    if (last && Math.hypot(last[0] - px * k, last[1] + py * k) < 1e-5) return;
    ring.push([px * k, -py * k]);
  };
  const end = () => {
    const [a, b] = [ring[0], ring[ring.length - 1]];
    if (a && b && ring.length > 1 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5) ring.pop();
    if (ring.length > 2) rings.push(ring);
    ring = [];
  };
  for (const { command, args: a } of commands) {
    if (command === 'moveTo') {
      end();
      to(a[0]!, a[1]!);
    } else if (command === 'lineTo') to(a[0]!, a[1]!);
    else if (command === 'quadraticCurveTo')
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        to(
          u * u * x + 2 * u * t * a[0]! + t * t * a[2]!,
          u * u * y + 2 * u * t * a[1]! + t * t * a[3]!,
        );
      }
    else if (command === 'bezierCurveTo')
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const;
        to(
          w[0] * x + w[1] * a[0]! + w[2] * a[2]! + w[3] * a[4]!,
          w[0] * y + w[1] * a[1]! + w[2] * a[3]! + w[3] * a[5]!,
        );
      }
    else end();
    if (a.length >= 2) [x, y] = [a[a.length - 2]!, a[a.length - 1]!];
  }
  end();
  return rings;
}

const FALLBACKS: readonly FontValue[] = [
  { source: 'google', family: 'Noto Sans TC', weight: 700 },
  { source: 'google', family: 'Noto Sans JP', weight: 700 },
  { source: 'google', family: 'Noto Sans KR', weight: 700 },
];
const keyOf = (f: FontValue) => `${f.source}|${f.family}|${f.source === 'google' ? f.weight : ''}`;

async function parse(bytes: Uint8Array): Promise<OutlineFont> {
  const [mod, { extractTtcFace, ttcFaceOffsets }] = await Promise.all([
    import('@pdf-lib/fontkit'),
    import('./sfnt'),
  ]);
  const kit = (mod as unknown as { default?: typeof mod }).default ?? mod;
  const face = ttcFaceOffsets(bytes);
  return kit.create(
    face?.length ? extractTtcFace(bytes, face[0]!) : bytes,
  ) as unknown as OutlineFont;
}
/** 讀過的字：null＝這個字型沒有 */
const read = new Map<string, Map<string, GlyphOutline | null>>();
/** 整個檔案讀進來的字型（上傳、附帶、電腦） */
const whole = new Map<string, Promise<OutlineFont>>();

function take(font: OutlineFont, chars: readonly string[], into: Map<string, GlyphOutline | null>) {
  const k = 1 / (font.unitsPerEm || 1000);
  for (const c of chars) {
    const cp = c.codePointAt(0) ?? 0;
    if (!font.hasGlyphForCodePoint(cp)) continue;
    const g = font.glyphForCodePoint(cp);
    into.set(c, { rings: flattenOutline(g.path.commands, k), advance: g.advanceWidth * k });
  }
}
async function wholeFont(f: FontValue): Promise<OutlineFont> {
  const { localFontFile, uploadedFontFile } = await import('./index');
  if (f.source === 'local') return parse(await localFontFile(f.family));
  const file = await uploadedFontFile(f.family);
  if (!file) throw new Error('找不到這個字型的檔案。');
  return parse(new Uint8Array(file.data));
}
/** 把這些字讀進快取；字型讀不到時丟錯 */
async function fill(
  f: FontValue,
  chars: readonly string[],
): Promise<Map<string, GlyphOutline | null>> {
  const key = keyOf(f);
  const cache = read.get(key) ?? new Map<string, GlyphOutline | null>();
  read.set(key, cache);
  const need = chars.filter((c) => !cache.has(c));
  if (!need.length) return cache;
  if (f.source === 'google') {
    const { fetchGoogleFontSubset } = await import('./index');
    for (const bytes of await fetchGoogleFontSubset(f.family, f.weight, need.join('')))
      take(await parse(bytes), need, cache);
  } else {
    let font = whole.get(key);
    if (!font) {
      font = wholeFont(f);
      whole.set(key, font);
      /* 失敗了下次再試 */
      font.catch(() => whole.delete(key));
    }
    take(await font, need, cache);
  }
  for (const c of need) if (!cache.has(c)) cache.set(c, null);
  return cache;
}

export async function loadOutlines(font: FontValue, text: string): Promise<OutlineBook> {
  const chars = [...new Set([...text])].filter((c) => c.trim());
  const glyphs = new Map<string, GlyphOutline>();
  let left = chars;
  let failed = false;
  let borrowed = '';
  for (const [i, f] of [font, ...FALLBACKS].entries()) {
    if (!left.length) break;
    if (i && keyOf(f) === keyOf(font)) continue;
    try {
      const cache = await fill(f, left);
      const rest: string[] = [];
      for (const c of left) {
        const g = cache.get(c);
        if (g) {
          glyphs.set(c, g);
          if (i) borrowed += c;
        } else rest.push(c);
      }
      left = rest;
    } catch {
      if (!i) failed = true;
    }
  }
  return { glyphs, missing: left.join(''), borrowed, failed };
}
