import { PICTURE_SERIF, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { type EmblemId, emblem } from '@/core/vector/emblems';
import {
  arcText,
  circle,
  fitSize,
  line,
  mix,
  path,
  polygon,
  rect,
  shadow,
  star,
  text,
  vertical,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet } from '@/core/vector/paper';
import { type CardDoc, MAX_PEOPLE } from './model';
import { type Person, parsePeople } from './strings';

const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
/** 9 × 5.4 公分，1 公釐 = 12 */
export const [W, H] = [1080, 648];
const PAD = 40;
const mid = { anchor: 'middle' } as const;

const contacts = (p: Person, d: CardDoc): string[] =>
  [
    p.phone && `電話　${p.phone}`,
    p.mail && `信箱　${p.mail}`,
    d.address.trim() && `地址　${d.address.trim()}`,
  ].filter((v): v is string => !!v);
const logo = (d: CardDoc, x: number, y: number, s: number, fill: string): Shape[] =>
  d.emblem ? [emblem(d.emblem as EmblemId, x, y, s, { fill })] : [];

function modern(d: CardDoc, p: Person): Shape[] {
  const soft = mix(d.ink, d.paper, 0.4);
  const list = contacts(p, d);
  return [
    rect(0, 0, 26, H, { fill: d.accent }),
    path(
      polygon([
        [W, H],
        [W - 250, H],
        [W, H - 250],
      ]),
      { fill: d.accent, opacity: 0.12 },
    ),
    path(
      polygon([
        [W, H],
        [W - 140, H],
        [W, H - 140],
      ]),
      { fill: d.accent, opacity: 0.24 },
    ),
    ...logo(d, 134, 122, 108, d.accent),
    text(d.org, d.emblem ? 214 : 84, 106, fitSize(d.org, 44, W - 290), {
      weight: 700,
      fill: d.ink,
    }),
    text(d.slogan, d.emblem ? 216 : 86, 154, fitSize(d.slogan, 23, W - 290), { fill: d.accent }),
    text(p.name, 84, 316, fitSize(p.name, 84, 560), { weight: 700, fill: d.ink }),
    text(p.role, 88, 390, fitSize(p.role, 31, 620), { fill: soft }),
    line(86, 434, 226, 434, { stroke: d.accent, width: 5 }),
    ...list.map((l, i) => text(l, 86, 484 + i * 44, fitSize(l, 27, W - 270), { fill: d.ink })),
  ];
}
function classic(d: CardDoc, p: Person): Shape[] {
  const list = contacts(p, d);
  const f = PICTURE_SERIF;
  return [
    rect(34, 34, W - 68, H - 68, { stroke: d.accent, width: 4 }),
    rect(46, 46, W - 92, H - 92, { stroke: d.accent, width: 1.6 }),
    ...logo(d, W / 2, 124, 96, d.accent),
    text(d.org, W / 2, 218, fitSize(d.org, 62, W - 180), {
      ...mid,
      weight: 700,
      fill: d.ink,
      family: f,
    }),
    text(d.slogan, W / 2, 272, fitSize(d.slogan, 26, W - 200), {
      ...mid,
      fill: d.accent,
      family: f,
    }),
    path(`M${W / 2 - 180} 314H${W / 2 - 22}M${W / 2 + 22} 314H${W / 2 + 180}`, {
      stroke: d.accent,
      width: 2.4,
    }),
    path(polygon(star(W / 2, 314, 13, 4)), { fill: d.accent }),
    text(
      [p.role, p.name].filter(Boolean).join('　'),
      W / 2,
      384,
      fitSize(`${p.role}　${p.name}`, 62, W - 220),
      {
        ...mid,
        weight: 700,
        fill: d.ink,
        family: f,
      },
    ),
    ...list.map((l, i) =>
      text(l, W / 2, 462 + i * 42, fitSize(l, 27, W - 180), { ...mid, fill: d.ink, family: f }),
    ),
  ];
}
function japanese(d: CardDoc, p: Person): Shape[] {
  const f = PICTURE_SERIF;
  const col = (t: string, x: number, top: number, size: number, max: number, color = d.ink) => {
    const n = [...t].length;
    const s = Math.min(size, max / Math.max(1, n) / 1.1);
    return vertical(t, x, top + s / 2, s, { pitch: s * 1.1, fill: color, family: f, weight: 700 });
  };
  const n = [...p.name].length;
  const s = Math.min(132, 470 / Math.max(1, n) / 1.12);
  const tall = n * s * 1.12;
  return [
    ...(d.emblem
      ? [
          circle(W - 132, 126, 74, { stroke: d.accent, width: 6 }),
          emblem(d.emblem, W - 132, 126, 100, { fill: d.accent }),
        ]
      : []),
    ...col(d.org.trim(), W - 132, d.emblem ? 232 : 70, 78, d.emblem ? 356 : 500),
    ...col(d.slogan.trim(), W - 250, 70, 38, 480),
    ...col(p.role, W / 2 + 118, 86, 44, 420),
    ...vertical(p.name, W / 2 - 10, (H - tall) / 2 + s / 2, s, {
      pitch: s * 1.12,
      weight: 700,
      fill: d.ink,
      family: f,
    }),
    ...col(d.address.trim(), 208, 90, 30, 480),
    text(p.phone, 158, H - 54, fitSize(p.phone, 27, 260), { ...mid, fill: d.ink, family: f }),
    line(284, 66, 284, H - 66, { stroke: d.accent, width: 2 }),
  ];
}
function dark(d: CardDoc, p: Person): Shape[] {
  const f = PICTURE_SERIF;
  return [
    ...Array.from({ length: 9 }, (_, i) =>
      path(
        polygon([
          [W / 2, -120 - i * 34],
          [W + 180 + i * 50, H / 2],
          [W / 2, H + 120 + i * 34],
          [-180 - i * 50, H / 2],
        ]),
        {
          stroke: d.accent,
          width: 1.4,
          opacity: 0.09,
        },
      ),
    ),
    rect(30, 30, W - 60, H - 60, { stroke: d.accent, width: 3 }),
    ...[
      [30, 30],
      [W - 30, 30],
      [30, H - 30],
      [W - 30, H - 30],
    ].map(([x, y]) => circle(x!, y!, 13, { fill: d.paper, stroke: d.accent, width: 3 })),
    ...logo(d, W / 2, 190, 196, d.accent),
    text(d.org, W / 2, 352, fitSize(d.org, 74, W - 180), {
      ...mid,
      weight: 700,
      fill: d.accent,
      family: f,
    }),
    text(d.slogan, W / 2, 412, fitSize(d.slogan, 27, W - 220), { ...mid, fill: d.ink, family: f }),
    text(
      [p.name, p.role].filter(Boolean).join('　'),
      W / 2,
      494,
      fitSize(`${p.name}　${p.role}`, 40, W - 200),
      {
        ...mid,
        fill: d.ink,
        family: f,
      },
    ),
    ...[contacts(p, { ...d, address: '' })[0] ?? '', d.address.trim()].filter(Boolean).map((l, i) =>
      text(l, W / 2, 548 + i * 34, fitSize(l, 24, W - 200), {
        ...mid,
        fill: mix(d.ink, d.paper, 0.35),
        family: f,
      }),
    ),
  ];
}
function victorian(d: CardDoc, p: Person): Shape[] {
  const f = PICTURE_SERIF;
  const corner: Shape = {
    type: 'path',
    d: 'M0 96C0 40 40 0 96 0M14 128C22 62 62 22 128 14M30 30C60 24 84 44 78 66C74 82 52 82 50 68C49 58 60 54 65 62M30 30C24 60 44 84 66 78C82 74 82 52 68 50C58 49 54 60 62 65M96 0C120 10 130 -4 150 4M0 96C10 120 -4 130 4 150',
    stroke: d.accent,
    width: 3.4,
    cap: 'round',
  };
  const list = [p.phone, p.mail].filter(Boolean);
  return [
    ...[
      [38, 38, 0],
      [W - 38, 38, 90],
      [W - 38, H - 38, 180],
      [38, H - 38, 270],
    ].map(([x, y, a]): Shape => ({ type: 'group', x: x!, y: y!, rotate: a!, items: [corner] })),
    path(`M206 44H${W - 206}M206 ${H - 44}H${W - 206}M44 206V${H - 206}M${W - 44} 206V${H - 206}`, {
      stroke: d.accent,
      width: 2.6,
    }),
    ...logo(d, W / 2, 128, 92, d.accent),
    ...(d.emblem
      ? [
          text(d.org, W / 2, 212, fitSize(d.org, 36, W - 260), {
            ...mid,
            fill: d.accent,
            family: f,
          }),
        ]
      : arcText(d.org, W / 2, 720, 590, 42, { fill: d.accent, family: f, span: 74 })),
    text(p.name, W / 2, 330, fitSize(p.name, 84, W - 210), {
      ...mid,
      fill: d.ink,
      family: `"Snell Roundhand", "Apple Chancery", "Palatino Linotype", ${f}`,
      weight: 700,
    }),
    text(p.role, W / 2, 402, fitSize(p.role, 34, W - 240), { ...mid, fill: d.ink, family: f }),
    path(`M${W / 2 - 150} 448Q${W / 2 - 60} 430 ${W / 2} 448T${W / 2 + 150} 448`, {
      stroke: d.accent,
      width: 2.6,
    }),
    ...[...list, d.address.trim()]
      .filter(Boolean)
      .map((l, i) =>
        text(l, W / 2, 492 + i * 38, fitSize(l, 28, W - 260), { ...mid, fill: d.ink, family: f }),
      ),
  ];
}
const DRAW = { modern, classic, japanese, dark, victorian };
/** 卡片的正面，左上角在 (0, 0) */
export const cardFront = (d: CardDoc, p: Person): Shape[] =>
  paperSheet(W, H, { color: d.paper, wear: d.wear, seed: `card${d.seed}` }, DRAW[d.look](d, p));
export function cardBack(d: CardDoc): Shape[] {
  const strong = d.look === 'modern' || d.look === 'dark';
  const back = d.back.trim();
  const note = d.note.trim();
  const face = strong && d.look === 'modern' ? d.accent : d.paper;
  const on = d.look === 'modern' ? '#ffffff' : d.accent;
  const items: Shape[] = [
    ...(d.look === 'modern' ? [rect(0, 0, W, H, { fill: d.accent })] : []),
    ...(d.emblem
      ? [
          emblem(d.emblem, W / 2, note ? 170 : H / 2 - (back ? 40 : 0), note ? 190 : 260, {
            fill: on,
          }),
        ].map((s): Shape => ({ type: 'group', opacity: note ? 0.5 : 0.9, items: [s] }))
      : [
          rect(44, 44, W - 88, H - 88, { stroke: d.accent, width: 2.4 }),
          text(d.org, W / 2, note ? 120 : H / 2, fitSize(d.org, 44, W - 200), {
            ...mid,
            fill: d.accent,
            family: PICTURE_SERIF,
          }),
        ]),
    ...(back
      ? [
          text(back, W / 2, H - 84, fitSize(back, 34, W - 160), {
            ...mid,
            fill: on,
            family: d.look === 'modern' ? undefined : PICTURE_SERIF,
          }),
        ]
      : []),
  ];
  if (note) {
    let s = 78;
    let rows = wrapEstimated(note, s, W - 200);
    while (rows.length * s * 1.4 > (back ? 230 : 310) && s > 20) {
      s *= 0.92;
      rows = wrapEstimated(note, s, W - 200);
    }
    const color = strong ? '#f6f0dc' : '#26396e';
    const top = 300 + ((back ? 230 : 310) - rows.length * s * 1.4) / 2;
    items.push({
      type: 'group',
      x: 0,
      y: 26,
      rotate: -2.4,
      items: rows.map((l, i) =>
        text(l, W / 2, top + (i + 0.5) * s * 1.4, s, { ...mid, fill: color, family: HAND }),
      ),
    });
  }
  return paperSheet(W, H, { color: face, wear: d.wear, seed: `back${d.seed}` }, items);
}
const single = (items: Shape[]): Picture => ({
  width: W + PAD * 2,
  height: H + PAD * 2,
  items: [...shadow(PAD + 4, PAD + 6, W - 8, H - 8), { type: 'group', x: PAD, y: PAD, items }],
});
export const people = (d: CardDoc): Person[] => parsePeople(d.people, MAX_PEOPLE);
export const personAt = (d: CardDoc): Person => {
  const list = people(d);
  return list[Math.min(list.length, d.who) - 1]!;
};
export const frontPicture = (d: CardDoc, p: Person): Picture => single(cardFront(d, p));
export const backPicture = (d: CardDoc): Picture => single(cardBack(d));

/** A4 一頁十張（210 × 297 公釐，1 公釐 = 12），附裁切線；印背面的那頁不用左右相反（每張都一樣） */
export function sheetPictures(d: CardDoc): Picture[] {
  const list = people(d);
  const [pw, ph] = [2520, 3564];
  const [x0, y0] = [(pw - W * 2) / 2, (ph - H * 5) / 2];
  /* 只有一個人就印滿一頁；人多時一人一張接著排 */
  const cards = list.length === 1 ? Array.from({ length: 10 }, () => list[0]!) : list;
  const marks: Shape = path(
    [
      ...[0, 1, 2].map((i) => {
        const x = x0 + i * W;
        return `M${x} ${y0 - 70}V${y0 - 14}M${x} ${ph - y0 + 14}V${ph - y0 + 70}`;
      }),
      ...[0, 1, 2, 3, 4, 5].map((i) => {
        const y = y0 + i * H;
        return `M${x0 - 70} ${y}H${x0 - 14}M${pw - x0 + 14} ${y}H${pw - x0 + 70}`;
      }),
    ].join(''),
    { stroke: '#555555', width: 2 },
  );
  const out: Picture[] = [];
  for (let i = 0; i < cards.length; i += 10) {
    const page = cards.slice(i, i + 10);
    const put = (n: number, items: Shape[], flip: boolean): Shape => ({
      type: 'group',
      x: x0 + (flip ? 1 - (n % 2) : n % 2) * W,
      y: y0 + Math.floor(n / 2) * H,
      items,
    });
    out.push(
      {
        width: pw,
        height: ph,
        background: '#ffffff',
        items: [...page.map((p, n) => put(n, cardFront(d, p), false)), marks],
      },
      {
        width: pw,
        height: ph,
        background: '#ffffff',
        items: [...page.map((_, n) => put(n, cardBack(d), true)), marks],
      },
    );
  }
  return out;
}
