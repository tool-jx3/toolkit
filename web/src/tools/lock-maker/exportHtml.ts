/** 把每一道鎖加密、包成玩家的 HTML */
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { openSealed, sealText, toBase64 } from '@/core/interactive/seal';
import { pictureSvg } from '@/core/vector';
import { emblem, emblemName } from '@/core/vector/emblems';
import { answerProblem, answerText, cleanAnswer, DIAL_SIZE, keysOf } from './answers';
import {
  type LockBox,
  type LockFace,
  type LockPrize,
  type LocksConfig,
  mountLocks,
  normalizeAnswer,
} from './engine';
import { type LockDef, type LocksDoc, lockName } from './model';
import { KIND_INFO, S } from './strings';

export const answerOf = (l: LockDef) => ({
  kind: l.kind,
  answer: l.answers[l.kind],
  symbols: l.symbols,
});

/** 第一個不能用的原因 */
export function firstProblem(d: LocksDoc): string | null {
  for (const [i, l] of d.locks.entries()) {
    const p = answerProblem(answerOf(l));
    if (p) return `「${lockName(l, i)}」${p}`;
  }
  return null;
}

function faceOf(l: LockDef, i: number): LockFace {
  const v = cleanAnswer(l.kind, l.answers[l.kind]);
  const n = l.kind === 'digits' || l.kind === 'arrows' ? v.length : v.split(',').length;
  return {
    kind: l.kind,
    label: lockName(l, i),
    clue: l.clue.trim(),
    hint: l.hint.trim(),
    /* 數字鎖的轉輪一定看得出幾位 */
    length: l.kind === 'digits' || (l.showLength && l.kind !== 'text') ? n : 0,
    symbols:
      l.kind === 'symbols'
        ? l.symbols.map((id) => ({
            id,
            name: emblemName(id),
            svg: pictureSvg({
              width: 110,
              height: 110,
              items: [emblem(id, 55, 55, 100, { fill: 'currentColor' })],
            }),
          }))
        : [],
  };
}

function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function buildConfig(
  d: LocksDoc,
  images: ReadonlyMap<string, string>,
  {
    from = 0,
    iterations,
    remember = false,
  }: { from?: number; iterations?: number; remember?: boolean } = {},
): Promise<LocksConfig> {
  const problem = firstProblem(d);
  if (problem) throw new Error(problem);
  const locks = d.locks.slice(from);
  const boxes: LockBox[] = [];
  let before = '';
  for (const [i, l] of locks.entries()) {
    const key = toBase64(crypto.getRandomValues(new Uint8Array(18)));
    const next = locks[i + 1];
    const prize: LockPrize = {
      message: l.message.trim(),
      image: (l.image && images.get(l.image.id)) || '',
      next: next ? faceOf(next, from + i + 1) : null,
    };
    boxes.push({
      keys: await Promise.all(
        keysOf(answerOf(l)).map((code) => sealText(`${before}|${code}`, key, { iterations })),
      ),
      /* 鑰匙是亂數，不用再多算幾次 */
      data: await sealText(key, JSON.stringify(prize), { iterations: 1 }),
    });
    before = key;
  }
  return {
    title: d.title.trim(),
    intro: d.intro.trim(),
    first: faceOf(locks[0] as LockDef, from),
    boxes,
    hintAfter: d.hintAfter,
    wait: d.wait,
    theme: d.theme,
    accent: d.accent,
    dialSize: DIAL_SIZE,
    /* 每次匯出的鑰匙都不同，舊的進度不會套到新的檔案 */
    storageKey: remember
      ? `trpg-toolkit:lock-maker:progress:${fnv(boxes.map((b) => b.data.salt).join())}`
      : null,
    labels: { ...S.player },
  };
}

export const playLibs = { openSealed, normalizeAnswer };

/** 四角的螺絲：圓頭、中間一個凹孔 */
const SCREW =
  'radial-gradient(circle at 50% 50%,#000000b3 1.9px,#ffffff59 2.2px 2.7px,#0000 3px),radial-gradient(circle at 50% 50%,var(--lk-s2) 3px,var(--lk-s3) 5px,var(--lk-s1) 6.4px,#0000 7px)';
const screwAt = (pos: string) =>
  SCREW.split(/,(?=radial)/)
    .map((g) => `${g} ${pos}`)
    .join();

export const playCss = (s: string): string =>
  [
    `${s}{--lk-body:#3f464f;--lk-top:#5a636e;--lk-low:#2b3037;--lk-edge:#6c7580;--lk-panel:#1b1e23;--lk-text:#f0eee9;--lk-s1:#5d656f;--lk-s2:#f1f4f7;--lk-s3:#a3acb7;--lk-drum:#e4e6e9;--lk-ink:#1f242b;--lk-grain:repeating-linear-gradient(90deg,#fff0 0 2px,#ffffff09 2px 3px,#fff0 3px 7px,#0000000d 7px 8px);box-sizing:border-box;width:100%;max-width:640px;margin:0 auto;padding:18px;border-radius:14px;background:radial-gradient(90% 60% at 50% 34%,#2f323b,#1a1c21);color:#eceae5;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:16px;line-height:1.65}`,
    `${s}[data-theme="brass"]{--lk-body:#76561f;--lk-top:#8d6a2b;--lk-low:#4f3911;--lk-edge:#cba251;--lk-panel:#241a0a;--lk-text:#fff6df;--lk-s1:#85642a;--lk-s2:#fff0c2;--lk-s3:#d3ab58;--lk-drum:#f4e8c9;--lk-ink:#33240c}`,
    `${s}[data-theme="wood"]{--lk-body:#5b3a23;--lk-top:#70492d;--lk-low:#432817;--lk-edge:#90664a;--lk-panel:#22140c;--lk-text:#f9ecdd;--lk-s1:#4b4844;--lk-s2:#d8d3ca;--lk-s3:#8f8a82;--lk-drum:#e9dcc4;--lk-ink:#352013;--lk-grain:repeating-linear-gradient(1deg,#0000 0 9px,#0000001f 10px 11px,#0000 12px 23px,#00000014 24px 26px,#ffffff08 27px 31px)}`,
    `${s}[data-theme="neon"]{--lk-body:#10161f;--lk-top:#1a2432;--lk-low:#0a0e15;--lk-edge:var(--lk-accent);--lk-panel:#05080d;--lk-text:#e6f3ff;--lk-s1:var(--lk-accent);--lk-s2:#fff;--lk-s3:var(--lk-accent);--lk-drum:#0d141e;--lk-ink:var(--lk-accent);--lk-grain:linear-gradient(#0000,#0000)}`,
    `${s} *{box-sizing:border-box}`,
    `${s} [hidden]{display:none!important}`,
    `${s} .lk-title{margin:0 0 4px;font-size:24px;line-height:1.35;overflow-wrap:anywhere}`,
    `${s} .lk-intro{margin:0 0 14px;color:#b5bac1;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .lk-past{display:flex;flex-direction:column;gap:10px;margin:0 0 14px;padding:0;list-style:none}`,
    `${s} .lk-past:empty{display:none}`,
    `${s} .lk-open{padding:12px 16px;border-left:4px solid var(--lk-accent);border-radius:8px;background:#2a2d35}`,
    `${s} .lk-open-name{color:var(--lk-accent)}`,
    `${s} .lk-message{margin:4px 0 0;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .lk-image{display:block;max-width:100%;height:auto;margin:10px 0 0;border-radius:6px}`,
    `${s} .lk-card{position:relative;padding-top:74px}`,
    `${s} .lk-shackle{position:absolute;left:50%;top:0;width:128px;height:100px;margin-left:-64px;background:radial-gradient(circle at 50% 100%,#0000 45px,var(--lk-s1) 46px,var(--lk-s3) 49px,var(--lk-s2) 54px,var(--lk-s3) 58px,var(--lk-s1) 63px,#0000 64px) 0 0/100% 64px no-repeat,linear-gradient(90deg,var(--lk-s1),var(--lk-s2) 45%,var(--lk-s3) 65%,var(--lk-s1)) 0 100%/18px calc(100% - 63px) no-repeat,linear-gradient(90deg,var(--lk-s1),var(--lk-s3) 35%,var(--lk-s2) 55%,var(--lk-s1)) 100% 100%/18px calc(100% - 63px) no-repeat;transform-origin:calc(100% - 9px) 100%;transition:transform .45s ease-out}`,
    `${s} .lk-card[data-open] .lk-shackle{transform:translateY(-26px) rotate(18deg)}`,
    `${s} .lk-body{position:relative;padding:26px 22px 20px;border:1px solid var(--lk-edge);border-radius:26px 26px 34px 34px;background:var(--lk-grain),linear-gradient(var(--lk-top),var(--lk-body) 34%,var(--lk-low));color:var(--lk-text);text-align:center;box-shadow:inset 0 2px 0 #ffffff4d,inset 0 -3px 0 #00000059,inset 0 0 0 7px #ffffff0d,inset 0 0 0 8px #00000038,0 10px 24px #00000073}`,
    `${s} .lk-body::before{content:"";position:absolute;left:50%;top:-7px;width:140px;height:10px;margin-left:-70px;background:linear-gradient(90deg,var(--lk-s1),var(--lk-s2) 45%,var(--lk-s1)) 0 0/30px 100% no-repeat,linear-gradient(90deg,var(--lk-s1),var(--lk-s2) 45%,var(--lk-s1)) 100% 0/30px 100% no-repeat;border-radius:3px}`,
    `${s} .lk-body::after{content:"";position:absolute;inset:14px;pointer-events:none;background:${['0 0', '100% 0', '0 100%', '100% 100%'].map(screwAt).join()};background-size:15px 15px;background-repeat:no-repeat}`,
    `${s}[data-theme="neon"] .lk-body{box-shadow:0 0 22px -4px var(--lk-accent),inset 0 0 26px -12px var(--lk-accent)}${s}[data-theme="neon"] .lk-shackle{filter:drop-shadow(0 0 5px var(--lk-accent))}`,
    `${s} .lk-step{margin:0;font-size:13px;opacity:.75}`,
    `${s} .lk-name{margin:0;font-size:20px;line-height:1.4;overflow-wrap:anywhere}`,
    `${s} .lk-clue{margin:6px 0 0;white-space:pre-line;overflow-wrap:anywhere}`,
    `${s} .lk-panel{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:16px 0;padding:16px;border-radius:14px;background:var(--lk-panel);box-shadow:inset 0 3px 9px #000000b3,inset 0 0 0 1px #00000080,0 1px 0 #ffffff38}`,
    `${s} .lk-row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}`,
    `${s} .lk-btn{min-height:40px;margin:0;padding:6px 18px;border:1px solid var(--lk-edge);border-radius:9px;background:rgba(0,0,0,.28);color:inherit;font:inherit;cursor:pointer}`,
    `${s} .lk-btn:hover{background:rgba(0,0,0,.45)}`,
    `${s} .lk-btn:disabled{opacity:.5;cursor:default}`,
    `${s} .lk-go{border-color:var(--lk-accent);background:linear-gradient(#ffffff4d,#fff0 55%,#0000001f),var(--lk-accent);box-shadow:0 2px 5px #00000066,inset 0 1px 0 #ffffff80;color:#17191d;font-weight:700}`,
    `${s} .lk-go:hover{background:linear-gradient(#ffffff4d,#fff0 55%,#0000001f),var(--lk-accent);filter:brightness(1.1)}`,
    `${s} :focus-visible{outline:3px solid var(--lk-accent);outline-offset:2px}`,
    `${s} .lk-status{min-height:1.65em;margin:10px 0 0}`,
    `${s} .lk-hint{margin:6px 0 0;font-size:15px}`,
    `${s} .lk-hint summary{cursor:pointer}`,
    `${s} .lk-hint p{margin:4px 0 0;overflow-wrap:anywhere;white-space:pre-line}`,
    `${s} .lk-wheel{display:flex;flex-direction:column;align-items:stretch;width:48px}`,
    `${s} .lk-step-btn{height:30px;padding:0;border:0;background:none;color:inherit;font-size:13px;cursor:pointer;opacity:.7}`,
    `${s} .lk-step-btn:hover{opacity:1}`,
    `${s} .lk-digit{position:relative;height:96px;border-radius:6px;background:linear-gradient(#000000b8,#00000040 24%,#ffffff40 46%,#ffffff40 54%,#00000040 76%,#000000b8),repeating-linear-gradient(#0000 0 5px,#00000024 5px 6px) 0 0/5px 100% no-repeat,repeating-linear-gradient(#0000 0 5px,#00000024 5px 6px) 100% 0/5px 100% no-repeat,var(--lk-drum);color:var(--lk-ink);box-shadow:0 0 0 1px #000,0 0 0 2px #ffffff24;font:700 36px/96px ui-monospace,Consolas,monospace;overflow:hidden;cursor:ns-resize;touch-action:none;user-select:none;-webkit-user-select:none}`,
    `${s} .lk-digit::before,${s} .lk-digit::after{position:absolute;left:0;right:0;font-size:20px;line-height:24px;opacity:.35}`,
    `${s} .lk-digit::before{content:attr(data-up);top:0}`,
    `${s} .lk-digit::after{content:attr(data-down);bottom:0}`,
    `${s} .lk-input{width:100%;max-width:360px;min-height:46px;padding:6px 14px;border:1px solid var(--lk-edge);border-radius:9px;background:#0004;color:inherit;font:inherit;font-size:20px;text-align:center}`,
    `${s} .lk-seq{width:100%;min-height:1.6em;margin:0;font-size:22px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}`,
    `${s} .lk-pad{display:grid;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(3,64px);gap:6px}`,
    `${s} .lk-arrow{border:1px solid var(--lk-edge);border-radius:12px;background:linear-gradient(#ffffff2e,#fff0 50%,#00000038),var(--lk-body);box-shadow:0 2px 4px #00000080,inset 0 1px 0 #ffffff40;color:inherit;font-size:28px;cursor:pointer}`,
    `${s} .lk-arrow:active,${s} .lk-symbol:active{transform:translateY(2px)}`,
    `${s} .lk-arrow-U{grid-area:1/2}${s} .lk-arrow-L{grid-area:2/1}${s} .lk-arrow-R{grid-area:2/3}${s} .lk-arrow-D{grid-area:3/2}`,
    `${s} .lk-pattern{width:min(280px,100%);touch-action:none;cursor:pointer}`,
    `${s} .lk-dot{fill:var(--lk-text);opacity:.55;outline-offset:6px}`,
    `${s} .lk-dot[data-on]{fill:var(--lk-accent);opacity:1}`,
    `${s} .lk-line{fill:none;stroke:var(--lk-accent);stroke-width:10;stroke-linecap:round;stroke-linejoin:round;opacity:.8}`,
    `${s} .lk-dial{width:min(260px,100%);border-radius:50%;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}`,
    `${s} .lk-dial svg{display:block;width:100%}`,
    `${s} .lk-dial-rim{fill:var(--lk-edge)}${s} .lk-dial-plate{fill:#14161a}${s} .lk-dial-knob{fill:var(--lk-body);stroke:var(--lk-edge);stroke-width:3}${s} .lk-dial-mark{fill:var(--lk-accent)}`,
    `${s} .lk-symbols{display:grid;grid-template-columns:repeat(3,72px);gap:8px}`,
    `${s} .lk-symbol{height:72px;padding:10px;border:1px solid var(--lk-edge);border-radius:12px;background:linear-gradient(#ffffff2e,#fff0 50%,#00000038),var(--lk-body);box-shadow:0 2px 4px #00000080,inset 0 1px 0 #ffffff40;color:inherit;cursor:pointer}`,
    `${s} .lk-symbol svg,${s} .lk-slot svg{display:block;width:100%;height:100%}`,
    `${s} .lk-slots{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}`,
    `${s} .lk-slot{width:40px;height:40px;padding:5px;border-bottom:2px solid var(--lk-edge)}`,
    `${s} .lk-done{margin:0 0 10px;font-size:18px;font-weight:700;color:var(--lk-accent)}`,
    `@keyframes lk-shake{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}`,
    `${s} .lk-card[data-wrong]{animation:lk-shake .35s}`,
    `@media (prefers-reduced-motion:reduce){${s} .lk-card[data-wrong]{animation:none}${s} .lk-shackle{transition:none}}`,
  ].join('\n');

export async function buildHtml(
  d: LocksDoc,
  images: ReadonlyMap<string, string>,
): Promise<InteractiveHtml> {
  return mountedHtml({
    name: S.name,
    prefix: 'lk',
    title: d.title,
    css: playCss,
    mount: mountLocks,
    config: await buildConfig(d, images, { remember: true }),
    libs: playLibs,
  });
}

export const htmlFileName = (d: LocksDoc): string => interactiveFileName(S.name, d.title);

/** 主持人的答案表 */
export function gmText(d: LocksDoc): string {
  const out = [d.title.trim() || S.name, '（主持人用，不要給玩家）', ''];
  for (const [i, l] of d.locks.entries()) {
    out.push(`${i + 1}. ${lockName(l, i)}（${KIND_INFO[l.kind].name}）`);
    if (l.clue.trim()) out.push(`   題目：${l.clue.trim()}`);
    out.push(`   答案：${answerText(answerOf(l))}`);
    if (l.hint.trim()) out.push(`   提示：${l.hint.trim()}`);
    if (l.message.trim()) out.push(`   打開後：${l.message.trim()}`);
    if (l.image) out.push(`   打開後的圖：${l.image.name || '圖片'}`);
    out.push('');
  }
  return out.join('\n');
}
