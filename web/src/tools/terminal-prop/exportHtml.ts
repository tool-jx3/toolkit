/** 上鎖、包成玩家的 HTML；把一個檔案的畫面畫成圖片 */
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { openSealed, type SealedText, sealText } from '@/core/interactive/seal';
import {
  estimateTextWidth,
  PICTURE_MONO,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { mountTerminal, normalizeInput, type TermConfig, type TermData } from './engine';
import { cleanFolder, type TermDoc } from './model';
import { S } from './strings';

export const playLibs = { openSealed, normalizeInput };

const lines = (s: string) => (s.trim() ? s.replace(/\s+$/, '').split('\n') : []);

export async function buildConfig(
  d: TermDoc,
  { iterations }: { iterations?: number } = {},
): Promise<TermConfig> {
  const seal = async (
    body: string,
    password: string,
  ): Promise<{ body: string; lock: SealedText | null }> => {
    const code = normalizeInput(password);
    return code
      ? { body: '', lock: await sealText(code, body, { iterations }) }
      : { body, lock: null };
  };
  const data: TermData = {
    motd: d.motd.trimEnd(),
    files: await Promise.all(
      d.files
        .filter((f) => f.name.trim())
        .map(async (f) => ({
          folder: cleanFolder(f.folder),
          name: f.name.trim(),
          hint: f.hint.trim(),
          ...(await seal(f.body, f.password)),
        })),
    ),
    mails: await Promise.all(
      d.mails.map(async (m) => ({
        from: m.from.trim(),
        subject: m.subject.trim(),
        date: m.date.trim(),
        hint: m.hint.trim(),
        ...(await seal(m.body, m.password)),
      })),
    ),
    commands: await Promise.all(
      d.commands
        .filter((c) => c.names.trim())
        .map(async (c) => {
          const names = c.names.split('\n').filter((x) => x.trim());
          return {
            names: names.map(normalizeInput),
            shown: c.listed ? (names[0]?.trim() ?? '') : '',
            hint: c.hint.trim(),
            ...(await seal(c.body, c.password)),
          };
        }),
    ),
  };
  const code = normalizeInput(d.password);
  return {
    title: d.title.trim(),
    user: d.user.trim() || 'user',
    boot: lines(d.boot),
    login: code
      ? {
          lock: await sealText(code, JSON.stringify(data), { iterations }),
          hint: d.passwordHint.trim(),
        }
      : null,
    data: code ? null : data,
    theme: d.theme,
    scan: d.scan,
    flicker: d.flicker,
    beep: d.beep,
    speed: d.speed,
    labels: { ...S.player },
  };
}

/** 底色、字、亮字 */
export const COLORS: Record<TermDoc['theme'], [string, string, string]> = {
  green: ['#04140a', '#45d67a', '#c4ffd6'],
  amber: ['#160d02', '#f0a530', '#ffe2ab'],
  white: ['#0b0d10', '#c9d1d9', '#ffffff'],
  blue: ['#10218b', '#c3cdf5', '#ffffff'],
};

const FONT =
  '"Noto Sans Mono CJK TC","Sarasa Mono TC","Cascadia Mono",Consolas,"Noto Sans TC","Microsoft JhengHei",ui-monospace,monospace';

export const playCss = (s: string): string =>
  [
    `${s}{box-sizing:border-box;position:relative;display:flex;flex-direction:column;width:100%;max-width:900px;height:min(640px,86vh);margin:0 auto;padding:16px;overflow:hidden;border:14px solid #2b2a28;border-radius:26px;box-shadow:inset 0 0 60px rgba(0,0,0,.5);font:16px/1.6 ${FONT}}`,
    ...Object.entries(COLORS).map(
      ([id, [bg, fg, hi]]) =>
        `${s}[data-theme="${id}"]{--tm-bg:${bg};--tm-fg:${fg};--tm-hi:${hi};background:${bg};color:${fg}}`,
    ),
    `${s} *{box-sizing:border-box}`,
    `${s} .tm-bar{flex:none;padding:0 0 6px;border-bottom:1px solid currentColor;color:var(--tm-hi);font-weight:700;overflow-wrap:anywhere}`,
    `${s} .tm-bar:empty{display:none}`,
    `${s} .tm-screen{flex:1;min-height:0;padding:10px 0;overflow-y:auto;overscroll-behavior:contain;scrollbar-color:var(--tm-fg) transparent;scrollbar-width:thin}`,
    `${s} .tm-line{white-space:pre-wrap;overflow-wrap:anywhere;text-shadow:0 0 6px color-mix(in srgb,var(--tm-fg) 45%,transparent)}`,
    `${s} .tm-head,${s} .tm-good{color:var(--tm-hi)}`,
    `${s} .tm-dim{opacity:.72}`,
    `${s} .tm-echo{margin-top:8px;color:var(--tm-hi)}`,
    `${s} .tm-bad{color:var(--tm-hi)}${s} .tm-bad::before{content:"! "}`,
    `${s} button{margin:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer}`,
    `${s} .tm-link{padding:1px 2px;text-align:left;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}`,
    `${s} .tm-link:hover{background:var(--tm-fg);color:var(--tm-bg)}`,
    `${s} :focus-visible{outline:2px solid var(--tm-hi);outline-offset:1px}`,
    `${s} .tm-form{flex:none;display:flex;align-items:center;gap:8px;min-width:0;padding-top:8px;border-top:1px solid currentColor}`,
    `${s} .tm-prompt{max-width:50%;color:var(--tm-hi);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`,
    `${s} .tm-input{flex:1;min-width:0;height:34px;padding:0 4px;border:0;border-radius:0;background:none;color:var(--tm-hi);caret-color:var(--tm-hi);font:inherit}`,
    `${s} .tm-secret{-webkit-text-security:disc}`,
    `${s} .tm-send,${s} .tm-key{min-height:34px;padding:2px 12px;border:1px solid currentColor}`,
    `${s} .tm-send:hover,${s} .tm-key:hover{background:var(--tm-fg);color:var(--tm-bg)}`,
    `${s} .tm-keys{flex:none;display:flex;flex-wrap:wrap;gap:6px;padding-top:8px;font-size:14px}`,
    `${s}[data-scan]::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:repeating-linear-gradient(rgba(0,0,0,.26) 0 1px,transparent 1px 3px),radial-gradient(transparent 60%,rgba(0,0,0,.28))}`,
    `@keyframes tm-flicker{0%,100%{opacity:1}48%{opacity:.93}50%{opacity:.98}52%{opacity:.9}}`,
    `@media (prefers-reduced-motion:no-preference){${s}[data-flicker] .tm-screen{animation:tm-flicker 2.8s infinite}}`,
    `@media (max-width:600px){${s}{padding:12px;border-width:8px;border-radius:18px;font-size:15px}}`,
  ].join('\n');

export async function buildHtml(d: TermDoc): Promise<InteractiveHtml> {
  return mountedHtml({
    name: S.name,
    prefix: 'tm',
    title: d.title,
    css: playCss,
    mount: mountTerminal,
    config: await buildConfig(d),
    libs: playLibs,
  });
}
export const htmlFileName = (d: TermDoc): string => interactiveFileName(S.name, d.title);

/** 畫面圖片：打開一個檔案（或信件）時的樣子 */
export function screenPicture(
  d: TermDoc,
  item: { title: string; echo: string; body: string },
): Picture {
  const [bg, fg, hi] = COLORS[d.theme];
  const W = 960;
  const size = 22;
  const lh = 36;
  const pad = 48;
  const rows: { text: string; color: string }[] = [];
  const add = (text: string, color: string) => {
    for (const p of text.split('\n'))
      for (const r of p ? wrapEstimated(p, size, W - pad * 2) : ['']) rows.push({ text: r, color });
  };
  add(`${d.user.trim() || 'user'}> ${item.echo}`, hi);
  add(`── ${item.title} ──`, hi);
  add(item.body.trimEnd(), fg);
  add(S.player.end, fg);
  const top = pad + 48;
  const H = Math.max(540, top + rows.length * lh + pad);
  const text = (t: string, x: number, y: number, fill: string, bold = false): Shape => ({
    type: 'text',
    x,
    y,
    text: t,
    size,
    fill,
    weight: bold ? 700 : 400,
    family: PICTURE_MONO,
  });
  const items: Shape[] = [
    { type: 'rect', x: 0, y: 0, w: W, h: H, fill: '#2b2a28', radius: 30 },
    { type: 'rect', x: 14, y: 14, w: W - 28, h: H - 28, fill: bg, radius: 20 },
    text(d.title.trim() || S.name, pad, pad + 10, hi, true),
    { type: 'path', d: `M${pad} ${pad + 32}H${W - pad}`, stroke: fg, width: 1.5 },
    ...rows.map((r, i) => text(r.text, pad, top + 26 + i * lh, r.color)),
  ];
  const last = rows[rows.length - 1];
  items.push({
    type: 'rect',
    x: pad + estimateTextWidth(last?.text ?? '', size) + 8,
    y: top + 26 + (rows.length - 1) * lh - 12,
    w: 12,
    h: 24,
    fill: hi,
  });
  if (d.scan) {
    let p = '';
    for (let y = 16; y < H - 16; y += 4) p += `M16 ${y}H${W - 16}`;
    items.push({ type: 'path', d: p, stroke: '#000000', width: 1.2, opacity: 0.22 });
  }
  return { width: W, height: Math.round(H), items };
}
