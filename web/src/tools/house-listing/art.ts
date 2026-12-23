import { type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  type Bitmap,
  coverImage,
  createRandom,
  fitSize,
  lightness,
  mix,
  path,
  rect,
  text,
} from '@/core/vector/kit';
import { BUILDING_LABEL, buildingShapes, H, W } from './buildings';
import { type House, type HouseDoc, layoutName, neighbours, tagsOf } from './model';
import { planPicture } from './plan';
import { ageLine, depositLine, money } from './strings';

const INK = '#2a2622';
const SOFT = '#6f6860';
const LINE = '#ddd6ca';
type TextOpt = Parameters<typeof text>[4];
const t = (s: string, x: number, y: number, size: number, o: TextOpt = {}) =>
  text(s, x, y, size, { fill: INK, ...o });

/** 外觀放進一塊範圍（置中裁切） */
function photo(h: House, img: Bitmap | null, x: number, y: number, w: number, hh: number): Shape[] {
  if (img) return [coverImage(img, x, y, w, hh)];
  const k = Math.max(w / W, hh / H);
  return [
    {
      type: 'group',
      clip: `M${x} ${y}h${w}v${hh}h${-w}Z`,
      items: [
        {
          type: 'group',
          x: x + (w - W * k) / 2,
          y: y + (hh - H * k) / 2,
          scale: k,
          items: buildingShapes(h),
        },
      ],
    },
  ];
}
/** 格局圖縮進一塊範圍 */
function plan(h: House, x: number, y: number, w: number, hh: number): Shape[] {
  const p = planPicture(h, 1400, Math.round((1400 * hh) / w));
  return [{ type: 'group', x, y, scale: w / 1400, items: p.items }];
}
/** 一排標籤，超過寬度就換行；回傳畫到哪裡 */
function chips(
  list: readonly string[],
  x: number,
  y: number,
  w: number,
  size: number,
  accent: string,
) {
  const out: Shape[] = [];
  let [cx, cy] = [x, y];
  const high = size * 1.9;
  for (const s of list) {
    const cw = [...s].length * size + size * 1.4;
    if (cx > x && cx + cw > x + w) {
      cx = x;
      cy += high + size * 0.5;
    }
    out.push(
      rect(cx, cy, cw, high, { fill: mix(accent, '#ffffff', 0.86), radius: high / 2 }),
      t(s, cx + cw / 2, cy + high / 2, size, {
        anchor: 'middle',
        fill: mix(accent, '#000000', 0.3),
      }),
    );
    cx += cw + size * 0.6;
  }
  return { items: out, bottom: list.length ? cy + high : y };
}
function header(d: HouseDoc, w: number, crumb: string): Shape[] {
  const on = lightness(d.accent) < 0.62 ? '#ffffff' : INK;
  return [
    rect(0, 0, w, 96, { fill: d.accent }),
    path('M52 58V44L74 26L96 44V58H82V46H66V58Z', { fill: on }),
    t(d.site || '租屋', 112, 46, 40, { weight: 900, fill: on }),
    t('登入　｜　收藏　｜　刊登物件', w - 50, 46, 22, { anchor: 'end', fill: on, opacity: 0.9 }),
    rect(0, 96, w, 50, { fill: '#f3eee5' }),
    t(crumb, 52, 121, 20, { fill: SOFT }),
  ];
}
const priceLine = (d: HouseDoc) =>
  `${d.fee ? `管理費 ${money(d.fee)} ${d.unit}` : '不用管理費'}・${depositLine(d.deposit)}`;

export function pagePicture(d: HouseDoc, img: Bitmap | null): Picture {
  const PW = 1500;
  const out: Shape[] = header(
    d,
    PW,
    `首頁 › ${d.address.replace(/[\d ]+號$/, '')} › ${BUILDING_LABEL[d.building]} › ${d.name}`,
  );
  const x = 52;
  const inner = PW - x * 2;
  out.push(
    t(d.name, x, 196, fitSize(d.name, 52, 900), { weight: 900 }),
    t(`${layoutName(d)}・${d.area} 坪・${BUILDING_LABEL[d.building]}`, x, 250, 26, { fill: SOFT }),
  );
  const price = money(d.rent);
  out.push(
    t(price, PW - x - 110, 196, fitSize(price, 66, 420), {
      weight: 900,
      anchor: 'end',
      fill: d.accent,
    }),
    t(`${d.unit}／月`, PW - x, 204, 26, { anchor: 'end', fill: d.accent, weight: 700 }),
    t(priceLine(d), PW - x, 250, 22, { anchor: 'end', fill: SOFT }),
  );
  out.push(...photo(d, img, x, 290, 830, 560));
  out.push(
    rect(x + 850, 290, inner - 850, 560, { fill: '#ffffff', stroke: LINE, width: 2 }),
    ...plan(d, x + 856, 330, inner - 862, 480),
    t('格局圖', x + 870, 316, 20, { fill: SOFT, weight: 700 }),
    rect(x + 14, 802, 120, 34, { fill: '#000000', opacity: 0.55, radius: 6 }),
    t('外觀 1／1', x + 74, 819, 18, { fill: '#ffffff', anchor: 'middle' }),
  );
  let y = 890;
  const rows: [string, string][] = [
    ['地址', d.address],
    ['交通', d.access],
    ['樓層', d.floor],
    ['屋齡', ageLine(d.age)],
    ['格局', layoutName(d)],
    ['坪數', `${d.area} 坪`],
  ];
  const half = inner / 2;
  rows.forEach(([k, v], i) => {
    const [rx, ry] = [x + (i % 2) * half, y + Math.floor(i / 2) * 58];
    out.push(
      rect(rx, ry, half, 58, { stroke: LINE, width: 2 }),
      rect(rx, ry, 130, 58, { fill: '#f3eee5', stroke: LINE, width: 2 }),
      t(k, rx + 65, ry + 29, 22, { anchor: 'middle', fill: SOFT, weight: 700 }),
      t(v, rx + 150, ry + 29, fitSize(v, 24, half - 170)),
    );
  });
  y += 58 * 3 + 40;
  const tags = tagsOf(d);
  if (tags.length) {
    out.push(t('設備與條件', x, y, 28, { weight: 900 }));
    const c = chips(tags, x, y + 28, inner, 22, d.accent);
    out.push(...c.items);
    y = c.bottom + 50;
  }
  const say = d.agent.trim();
  if (say) {
    const lines = wrapEstimated(say, 25, inner - 190);
    const high = Math.max(130, lines.length * 42 + 76);
    out.push(
      rect(x, y, inner, high, { fill: '#f8f4ec', radius: 14 }),
      ...clerk(x + 74, y + high / 2, d.accent),
      t('服務人員的話', x + 150, y + 36, 22, { weight: 700, fill: d.accent }),
      ...lines.map((l, i) => t(l, x + 150, y + 76 + i * 42, 25)),
    );
    y += high + 34;
  }
  const notice = d.notice.trim();
  if (notice) {
    const lines = notice.split('\n').flatMap((l) => wrapEstimated(l, 22, inner - 60));
    const high = lines.length * 36 + 70;
    out.push(
      rect(x, y, inner, high, { fill: '#fffdf6', stroke: '#b53a2c', width: 2 }),
      t('※ 告知事項', x + 26, y + 32, 22, { weight: 900, fill: '#b53a2c' }),
      ...lines.map((l, i) => t(l, x + 26, y + 70 + i * 36, 22)),
    );
    y += high + 34;
  }
  const on = lightness(d.accent) < 0.62 ? '#ffffff' : INK;
  out.push(
    rect(x, y, inner, 84, { fill: d.accent, radius: 12 }),
    t('預約看屋', x + 40, y + 42, 32, { weight: 900, fill: on }),
    t(d.contact, PW - x - 40, y + 42, fitSize(d.contact, 26, inner - 320), {
      anchor: 'end',
      fill: on,
    }),
  );
  y += 84 + 50;
  return { width: PW, height: Math.round(y), background: '#ffffff', items: out };
}
/** 打領帶的店員 */
function clerk(x: number, y: number, accent: string): Shape[] {
  return [
    {
      type: 'group',
      clip: `M${x - 46} ${y}a46 46 0 1 0 92 0a46 46 0 1 0 -92 0Z`,
      items: [
        rect(x - 46, y - 46, 92, 92, { fill: mix(accent, '#ffffff', 0.7) }),
        path(`M${x - 40} ${y + 50}q0-34 40-34t40 34Z`, { fill: '#3c4a5c' }),
        path(`M${x - 9} ${y + 16}L${x} ${y + 46}L${x + 9} ${y + 16}Z`, { fill: '#ffffff' }),
        path(`M${x} ${y + 20}l-5 6 5 20 5-20Z`, { fill: accent }),
        path(`M${x - 19} ${y - 10}a19 23 0 1 0 38 0a19 23 0 1 0 -38 0Z`, { fill: '#f2cfb0' }),
        path(`M${x - 22} ${y - 6}q-2-32 22-32t22 32q-6-16-20-16t-24 16Z`, { fill: '#3b2e28' }),
        path(`M${x - 8} ${y + 1}q8 7 16 0`, { stroke: '#8a4a3a', width: 2.5, cap: 'round' }),
        path(`M${x - 8} ${y - 8}v3M${x + 8} ${y - 8}v3`, {
          stroke: '#2b2320',
          width: 3.5,
          cap: 'round',
        }),
      ],
    },
  ];
}

export function searchPicture(d: HouseDoc, img: Bitmap | null): Picture {
  const PW = 1500;
  const list = neighbours(d, 4);
  const at = createRandom(`row-${d.seed}`).int(1, 2);
  const all: { h: House; self: boolean }[] = list.map((h) => ({ h, self: false }));
  all.splice(at, 0, { h: d, self: true });
  const out: Shape[] = header(d, PW, `首頁 › ${d.address.replace(/[\d ]+號$/, '')}的租屋`);
  out.push(
    t(`找到 ${128 + (d.seed % 700)} 間`, 52, 192, 34, { weight: 900 }),
    t('排序：更新時間　▾', PW - 52, 192, 22, { anchor: 'end', fill: SOFT }),
  );
  let y = 232;
  for (const { h, self } of all) {
    const x = 52;
    const w = PW - x * 2;
    const high = 236;
    out.push(
      rect(x, y, w, high, { fill: '#ffffff', stroke: LINE, width: 2, radius: 10 }),
      ...photo(h, self ? img : null, x + 12, y + 12, 300, high - 24),
      ...plan(h, x + 322, y + 12, 280, high - 24),
      t(h.name, x + 630, y + 44, fitSize(h.name, 32, 420), { weight: 900 }),
      t(h.address, x + 630, y + 88, fitSize(h.address, 20, 420), { fill: SOFT }),
      t(h.access, x + 630, y + 120, fitSize(h.access, 20, 420), { fill: SOFT }),
      t(`${layoutName(h)}・${h.area} 坪・${ageLine(h.age)}`, x + 630, y + 152, 20, { fill: SOFT }),
      ...chips(tagsOf(h).slice(0, 4), x + 630, y + 178, 700, 18, d.accent).items,
      t(money(h.rent), x + w - 100, y + 58, fitSize(money(h.rent), 48, 220), {
        anchor: 'end',
        weight: 900,
        fill: d.accent,
      }),
      t(`${d.unit}／月`, x + w - 24, y + 64, 20, { anchor: 'end', fill: d.accent }),
      t(priceLine({ ...d, fee: h.fee, deposit: h.deposit }), x + w - 24, y + 102, 18, {
        anchor: 'end',
        fill: SOFT,
      }),
    );
    if (self && d.notice.trim())
      out.push(
        rect(x + w - 140, y + 122, 116, 34, { stroke: '#b53a2c', width: 2, radius: 4 }),
        t('告知事項', x + w - 82, y + 139, 20, { anchor: 'middle', fill: '#b53a2c', weight: 700 }),
      );
    y += high + 18;
  }
  return { width: PW, height: y + 34, background: '#faf7f1', items: out };
}

/** 貼在櫥窗上的傳單（A4 直式） */
export function flyerPicture(d: HouseDoc, img: Bitmap | null): Picture {
  const [PW, PH] = [1240, 1754];
  const on = lightness(d.accent) < 0.62 ? '#ffffff' : INK;
  const price = money(d.rent);
  const size = fitSize(price, 190, 760);
  const out: Shape[] = [
    rect(0, 0, PW, 190, { fill: d.accent }),
    t(d.name, 60, 80, fitSize(d.name, 78, 860), { weight: 900, fill: on }),
    t(`${layoutName(d)}　${d.area} 坪`, 60, 150, 38, { fill: on, weight: 700 }),
    rect(PW - 250, 40, 190, 110, { fill: '#ffe14f', radius: 10 }),
    t('出租', PW - 155, 95, 70, { anchor: 'middle', weight: 900, fill: '#b3271c' }),
    ...photo(d, img, 60, 230, 640, 560),
    ...plan(d, 720, 230, 460, 560),
    rect(60, 230, 640, 560, { stroke: INK, width: 3 }),
    rect(720, 230, 460, 560, { stroke: INK, width: 3 }),
    t('月租', 60, 890, 60, { weight: 900, fill: '#b3271c' }),
    t(price, 960, 890, size, { weight: 900, anchor: 'end', fill: '#b3271c' }),
    t(d.unit, 980, 926, 70, { weight: 900, fill: '#b3271c' }),
    t(priceLine(d), 60, 1016, 34, { weight: 700 }),
    path('M60 1056H1180', { stroke: INK, width: 3 }),
  ];
  let y = 1100;
  for (const [k, v] of [
    ['地址', d.address],
    ['交通', d.access],
    ['樓層', `${d.floor}　${ageLine(d.age)}`],
  ] as const) {
    out.push(
      rect(60, y - 24, 100, 48, { fill: INK }),
      t(k, 110, y, 28, { anchor: 'middle', fill: '#ffffff', weight: 700 }),
      t(v, 184, y, fitSize(v, 34, 980), { weight: 700 }),
    );
    y += 66;
  }
  const c = chips(tagsOf(d), 60, y - 12, 1120, 28, d.accent);
  out.push(...c.items);
  y = c.bottom + 48;
  const small = [
    ...wrapEstimated(d.agent.trim(), 27, 1120).map((l) => ({ l, red: false })),
    ...(d.notice.trim() ? [`※ 告知事項：${d.notice.trim().replace(/\n/g, '')}`] : [])
      .flatMap((l) => wrapEstimated(l, 24, 1120))
      .map((l) => ({ l, red: true })),
  ];
  for (const { l, red } of small) {
    if (y > PH - 170) break;
    out.push(t(l, 60, y, red ? 24 : 27, { fill: red ? '#b3271c' : INK }));
    y += 42;
  }
  out.push(
    rect(0, PH - 130, PW, 130, { fill: INK }),
    t(d.site, 60, PH - 66, 50, { weight: 900, fill: '#ffffff' }),
    t(d.contact, PW - 60, PH - 66, fitSize(d.contact, 40, 780), {
      anchor: 'end',
      fill: '#ffe14f',
      weight: 700,
    }),
  );
  return { width: PW, height: PH, background: '#fffdf8', items: out };
}
export const outsidePicture = (d: HouseDoc, img: Bitmap | null): Picture => ({
  width: W,
  height: H,
  items: photo(d, img, 0, 0, W, H),
});
export const floorPicture = (d: HouseDoc): Picture => planPicture(d);
