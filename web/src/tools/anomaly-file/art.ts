import { PICTURE_FONT, PICTURE_MONO, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  fitSize,
  line,
  linear,
  text as middleText,
  mix,
  path,
  polygon,
  radial,
  rect,
  star,
} from '@/core/vector/kit';
import { paperSheet } from '@/core/vector/paper';
import { type FileDoc, type Look, stageOf, type Tier } from './model';
import { barWidths, inkOut, parseFacts } from './rules';
import { stageName, TIER_LABEL } from './strings';

/** y 是字的底線（`text` 的 y 是字的中線） */
const text: typeof middleText = (t, x, y, size, p) => middleText(t, x, y - size * 0.36, size, p);

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
export const W = 1240;
const M = 76;
interface Skin {
  bg: string;
  ink: string;
  soft: string;
  rule: string;
  bar: string;
  head: string;
  headInk: string;
}
export const SKIN: Record<Look, Skin> = {
  archive: {
    bg: '#f1e9d3',
    ink: '#25221b',
    soft: '#6f6652',
    rule: '#a89c7f',
    bar: '#1d1b17',
    head: '#2b2822',
    headInk: '#f1e9d3',
  },
  terminal: {
    bg: '#0b1310',
    ink: '#bff3d2',
    soft: '#6fa488',
    rule: '#24453a',
    bar: '#2c5444',
    head: '#143026',
    headInk: '#c9ffe0',
  },
  lab: {
    bg: '#fbfcfd',
    ink: '#1c2733',
    soft: '#5f7081',
    rule: '#c3ced8',
    bar: '#26323f',
    head: '#1f4e79',
    headInk: '#ffffff',
  },
};
export const TIER_COLOR: Record<Tier, string> = {
  '1': '#3f9166',
  '2': '#3b7cb4',
  '3': '#c98b1b',
  '4': '#a5418d',
  '5': '#c02f2f',
};
export const tierName = (d: FileDoc): string => d.tierText.trim() || TIER_LABEL[d.tier];

/** `stage`：玩家解開到第幾階；'all' 是主持人看的 */
export function filePicture(d: FileDoc, stage: number | 'all', images: Images): Picture {
  const P = SKIN[d.look];
  const host = stage === 'all';
  const sees = (n: number) => host || stageOf(d, n) <= stage;
  const say = (t: string) => inkOut(t, host);
  const font = { family: d.look === 'terminal' ? PICTURE_MONO : PICTURE_FONT, fill: P.ink };
  const tier = TIER_COLOR[d.tier];
  const items: Shape[] = [];
  const bars = (t: string, x: number, y: number, w: number, size: number, gap: number, max = 6) => {
    const list = barWidths(t, Math.floor(w / size), max);
    list.forEach((k, i) => {
      items.push(rect(x, y - size * 0.86 + i * gap, w * k, size * 1.08, { fill: P.bar }));
    });
    return list.length;
  };
  /* ---------- 頁首 ---------- */
  items.push(
    rect(0, 0, W, 92, { fill: P.head }),
    text(d.org.trim(), M, 57, fitSize(d.org.trim(), 30, 760), {
      ...font,
      weight: 700,
      fill: P.headInk,
    }),
    text(
      host ? '主持人用（全部公開）' : d.stages.length ? `調查 ${stage}／${d.stages.length} 階` : '',
      W - M,
      57,
      26,
      { ...font, fill: P.headInk, anchor: 'end' },
    ),
    rect(0, 92, W, 10, { fill: tier }),
  );
  const code = d.code.trim() || '—';
  items.push(
    text(code, M, 196, fitSize(code, 84, 720), { ...font, weight: 900, family: PICTURE_MONO }),
  );
  const name = d.name.trim();
  if (sees(d.nameStage))
    items.push(text(name, M, 262, fitSize(name, 46, 720), { ...font, weight: 700 }));
  else items.push(rect(M, 222, 330, 50, { fill: P.bar }));
  /* 等級的標記 */
  const [bx, by] = [W - M - 92, 196];
  const label = tierName(d);
  items.push(
    path(polygon(star(bx, by, 92, 6)), { fill: tier }),
    path(polygon(star(bx, by, 78, 6)), { stroke: '#ffffff', width: 3 }),
    text(['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][Number(d.tier) - 1]!, bx, by + 6, 58, {
      weight: 900,
      fill: '#ffffff',
      anchor: 'middle',
      family: PICTURE_FONT,
    }),
    text(label, bx, by + 44, fitSize(label, 26, 118), {
      weight: 700,
      fill: '#ffffff',
      anchor: 'middle',
      family: PICTURE_FONT,
    }),
  );
  let y = 318;
  /* ---------- 影像 ---------- */
  const [iw, ih] = [420, 420];
  const clip = `M0 0H${iw}V${ih}H0Z`;
  const inside: Shape[] = [];
  if (sees(d.imageStage)) {
    const im = d.image && images.get(d.image.id);
    if (im) {
      const k = Math.max(iw / im.width, ih / im.height);
      const [w, h] = [im.width * k, im.height * k];
      inside.push({ type: 'image', source: im, x: (iw - w) / 2, y: (ih - h) * 0.3, w, h });
    } else {
      inside.push(
        rect(0, 0, iw, ih, {
          fill: radial(
            iw / 2,
            ih * 0.42,
            iw * 0.72,
            [0, mix(tier, '#1a1c20', 0.45)],
            [1, '#0b0c0e'],
          ),
        }),
        emblem(d.emblem, iw / 2, ih / 2, 270, { fill: '#0b0c0e' }),
        emblem(d.emblem, iw / 2 - 5, ih / 2 - 7, 270, { fill: mix(tier, '#e8e4da', 0.6) }),
      );
      for (let i = 40; i < ih; i += 40)
        inside.push(line(0, i, i % 80 ? 10 : 20, i, { stroke: '#ffffff88', width: 2 }));
    }
  } else {
    inside.push(rect(0, 0, iw, ih, { fill: '#15171a' }));
    for (let i = 0; i < 70; i++) {
      const at = (i * 61) % ih;
      inside.push(
        rect((i * 97) % iw, at, 30 + ((i * 37) % 120), 3, {
          fill: i % 3 ? '#ffffff14' : '#ffffff2b',
        }),
      );
    }
    inside.push(
      rect(iw / 2 - 36, ih / 2 - 26, 72, 58, { fill: '#c9ccd2', radius: 8 }),
      path(
        `M${iw / 2 - 22} ${ih / 2 - 26}V${ih / 2 - 48}A22 22 0 0 1 ${iw / 2 + 22} ${ih / 2 - 48}V${ih / 2 - 26}`,
        {
          stroke: '#c9ccd2',
          width: 11,
        },
      ),
      circle(iw / 2, ih / 2 + 2, 7, { fill: '#15171a' }),
      text('影像未公開', iw / 2, ih / 2 + 84, 26, { ...font, fill: '#c9ccd2', anchor: 'middle' }),
    );
  }
  items.push(
    { type: 'group', x: M, y, clip, items: inside },
    rect(M, y, iw, ih, { stroke: P.ink, width: 3 }),
  );
  /* ---------- 基本資料 ---------- */
  const fx = M + iw + 40;
  const fw = W - M - fx;
  let fy = y;
  const open = sees(d.factsStage);
  for (const { label: k, value } of parseFacts(d.facts)) {
    const rows = wrapEstimated(say(value) || '—', 25, fw - 172);
    items.push(text(k, fx, fy + 32, fitSize(k, 23, 156), { ...font, fill: P.soft, weight: 700 }));
    let n = rows.length;
    if (open)
      rows.forEach((r, i) => {
        items.push(text(r, fx + 172, fy + 32 + i * 36, 25, font));
      });
    else n = bars(value, fx + 172, fy + 32, fw - 172, 25, 36, 3);
    fy += n * 36 + 18;
    items.push(line(fx, fy, W - M, fy, { stroke: P.rule, width: 1.5 }));
    fy += 6;
  }
  y = Math.max(y + ih, fy) + 40;
  /* ---------- 段落 ---------- */
  for (const p of d.parts) {
    const at = stageOf(d, p.stage);
    const shown = sees(p.stage);
    const title = p.title.trim();
    items.push(
      rect(M, y, 10, 38, { fill: tier }),
      shown || d.titles
        ? text(title, M + 26, y + 31, fitSize(title, 30, 780), { ...font, weight: 700 })
        : rect(M + 26, y + 4, 210, 30, { fill: P.bar }),
    );
    if (host || !shown)
      items.push(
        text(host ? stageName(at) : `權限不足：${stageName(at)}`, W - M, y + 29, 22, {
          ...font,
          fill: P.soft,
          anchor: 'end',
        }),
      );
    y += 52;
    if (shown) {
      const rows = wrapEstimated(say(p.text), 26, W - M * 2 - 26);
      rows.forEach((r, i) => {
        items.push(text(r, M + 26, y + 30 + i * 42, 26, font));
      });
      y += rows.length * 42;
    } else y += bars(p.text, M + 26, y + 30, W - M * 2 - 26, 26, 42) * 42;
    y += 34;
  }
  /* ---------- 主持人的授權碼表 ---------- */
  if (host && d.stages.length) {
    items.push(
      rect(M, y, W - M * 2, 60 + d.stages.length * 44, { stroke: tier, width: 3, dash: [12, 8] }),
      text('授權碼', M + 24, y + 40, 26, { ...font, weight: 700 }),
    );
    d.stages.forEach((s, i) => {
      const t = `${s.code.trim() || '（還沒寫）'}${s.note.trim() ? `　${s.note.trim()}` : ''}`;
      items.push(
        text(stageName(i + 1), M + 24, y + 84 + i * 44, 24, { ...font, fill: P.soft }),
        text(t, M + 134, y + 84 + i * 44, fitSize(t, 24, W - M * 2 - 160), font),
      );
    });
    y += 90 + d.stages.length * 44;
  }
  const H = Math.max(1500, Math.ceil(y + 60));
  /* 章 */
  const stamp = d.stamp.trim();
  if (stamp) {
    const w = stamp.length * 62 + 44;
    items.push({
      type: 'group',
      x: W - M - 330,
      y: 236,
      rotate: -11,
      opacity: d.look === 'terminal' ? 0.75 : 0.8,
      items: [
        rect(-w / 2, -48, w, 96, { stroke: '#c0332b', width: 7, radius: 8 }),
        text(stamp, 0, 21, 58, {
          weight: 900,
          fill: '#c0332b',
          anchor: 'middle',
          family: PICTURE_FONT,
        }),
      ],
    });
  }
  if (d.look === 'archive')
    return {
      width: W,
      height: H,
      items: paperSheet(W, H, { color: P.bg, wear: 28, seed: d.code, folds: true }, items),
    };
  if (d.look === 'terminal') {
    for (let i = 0; i < H; i += 6) items.push(rect(0, i, W, 2, { fill: '#00000030' }));
    items.push(
      rect(0, 0, W, H, {
        fill: linear(
          0,
          0,
          W,
          0,
          [0, '#00000055'],
          [0.12, '#00000000'],
          [0.88, '#00000000'],
          [1, '#00000055'],
        ),
      }),
    );
  } else items.push(rect(12, 12, W - 24, H - 24, { stroke: alpha(P.head, 0.5), width: 3 }));
  return { width: W, height: H, background: P.bg, items };
}
