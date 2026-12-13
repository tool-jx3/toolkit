/**
 * 從室內平面圖產生器帶來的房間擺牌（規格 F117、3.20；floor-plan F344）：純函式，Node 可測。
 *
 * - 選哪幾間：GM 專用的不要；有名字的先（面積大的優先），不夠 6 間再用沒有名字的補位置；最多 6 間，
 *   再照位置（由上而下、同一列由左而右）排成地點 1～6。
 * - 牌的中心：房間外框的中心；L 形（缺角）用沒缺的那一大塊的中心；曲線、多邊形照外框。
 *   換算：房間的座標是那張圖的 px → 圖放進地圖範圍的位置（`imageFrame`）→ 地圖範圍的比例。
 * - 房間名：A、B 都寫平面圖上的名字（同一棟建築，兩個時代的用途之後自己改）；截到房間名的上限。
 *   沒有名字的房間只用位置，名字照原本的。
 * - 牌的大小：從 70% 往下（每次 2%）縮到牌彼此不重疊為止，最小 48%；還是重疊就留給檢算報。
 */
import type { HandoffRoom, HandoffRooms } from '@/core/handoff';
import { cardSize, imageFrame } from './geometry';
import {
  CARD_GAP,
  type Doc,
  LIMITS,
  MAP_BOX,
  type MapImage,
  type Pin,
  PLACE_COUNT,
  SIZE_MIN,
  SIZE_WITH_IMAGE,
  type Side,
} from './model';

export interface PlanPick {
  /** 房間名（沒有名字時空字串：名字照原本的） */
  name: string;
  /** 牌的中心（地圖範圍的比例） */
  pin: Pin;
}

/** 房間的代表點（圖的 px） */
function roomCenter(r: HandoffRoom): [number, number] {
  if (!r.poly && r.cut) {
    const { c, w, h } = r.cut;
    /* 缺角：比較「去掉缺角那一欄」與「去掉缺角那一列」兩塊，取大的那塊的中心 */
    const west = c === 'nw' || c === 'sw';
    const north = c === 'nw' || c === 'ne';
    const colArea = (r.w - w) * r.h;
    const rowArea = r.w * (r.h - h);
    if (colArea >= rowArea) {
      const x0 = west ? r.x + w : r.x;
      return [x0 + (r.w - w) / 2, r.y + r.h / 2];
    }
    const y0 = north ? r.y + h : r.y;
    return [r.x + r.w / 2, y0 + (r.h - h) / 2];
  }
  return [r.x + r.w / 2, r.y + r.h / 2];
}

/** 選房間、換算成牌的位置（img＝這一邊的圖的大小） */
export function picksFromRooms(
  rooms: HandoffRooms,
  img: { width: number; height: number },
): PlanPick[] {
  const usable = rooms.list.filter((r) => !r.gm);
  const area = (r: HandoffRoom) => r.w * r.h;
  const named = usable.filter((r) => r.name.trim()).sort((a, b) => area(b) - area(a));
  const blank = usable.filter((r) => !r.name.trim()).sort((a, b) => area(b) - area(a));
  const chosen = [...named, ...blank].slice(0, PLACE_COUNT);
  const f = imageFrame(img);
  const sx = f.w / rooms.width;
  const sy = f.h / rooms.height;
  return chosen
    .map((r) => {
      const [cx, cy] = roomCenter(r);
      return { r, cx, cy };
    })
    .sort((a, b) => {
      /* 同一列：中心的高低差在較矮那間高度的一半以內 */
      const tol = Math.min(a.r.h, b.r.h) / 2;
      return Math.abs(a.cy - b.cy) <= tol ? a.cx - b.cx : a.cy - b.cy;
    })
    .map(({ r, cx, cy }) => ({
      name: Array.from(r.name.trim()).slice(0, LIMITS.room).join(''),
      pin: [
        (f.x + cx * sx - MAP_BOX.x) / MAP_BOX.w,
        (f.y + cy * sy - MAP_BOX.y) / MAP_BOX.h,
      ] as Pin,
    }));
}

const overlapping = (d: Doc, pins: readonly Pin[]): boolean => {
  const [w, h] = cardSize(d);
  for (let i = 0; i < pins.length; i++)
    for (let j = 0; j < i; j++) {
      const dx = Math.abs(pins[i][0] - pins[j][0]) * MAP_BOX.w;
      const dy = Math.abs(pins[i][1] - pins[j][1]) * MAP_BOX.h;
      if (dx < w + CARD_GAP && dy < h + CARD_GAP) return true;
    }
  return false;
};

/** 夾在地圖裡（同 puzzle.ts 的 clampPin；這裡不 import puzzle，避免循環） */
const clampTo = (d: Doc, [u, v]: Pin): Pin => {
  const [w, h] = cardSize(d);
  const lu = w / 2 / MAP_BOX.w;
  const lv = h / 2 / MAP_BOX.h;
  return [Math.min(1 - lu, Math.max(lu, u)), Math.min(1 - lv, Math.max(lv, v))];
};

/**
 * 照房間擺牌（直接改 draft；呼叫端先放好圖、排好其他的牌）：picks[side] 是那一邊的房間。
 * 兩邊的位置一樣時連動，不一樣時各自移動；原位設成擺好的位置。
 */
export function placeFromPlan(d: Doc, picks: [PlanPick[], PlanPick[]]): void {
  const both: Side[] = [0, 1];
  const base: [Pin[], Pin[]] = [
    d.pins.a.map(([u, v]) => [u, v] as Pin),
    (d.pins.b ?? d.pins.a).map(([u, v]) => [u, v] as Pin),
  ];
  for (const s of both)
    picks[s].forEach((p, i) => {
      base[s][i] = p.pin;
      if (p.name) d.rooms[s][i] = p.name;
    });
  /* 牌的大小：縮到不重疊（兩邊都看） */
  for (let size = SIZE_WITH_IMAGE; size >= SIZE_MIN; size -= 2) {
    d.pins.size = size;
    if (
      !both.some((s) =>
        overlapping(
          d,
          base[s].map((p) => clampTo(d, p)),
        ),
      )
    )
      break;
  }
  const a = base[0].map((p) => clampTo(d, p));
  const b = base[1].map((p) => clampTo(d, p));
  const same = a.every(
    (p, i) => Math.abs(p[0] - b[i][0]) < 1e-6 && Math.abs(p[1] - b[i][1]) < 1e-6,
  );
  d.pins.a = a;
  d.pins.b = same || d.clue === 'position' ? null : b;
  d.pins.homes = [a.map(([u, v]) => [u, v]), (d.pins.b ?? a).map(([u, v]) => [u, v])];
}

/** 收到的圖（A、B；只有一張時兩邊同一張） */
export function setPlanImages(d: Doc, a: MapImage, b: MapImage | null): void {
  d.map.images = [a, b ?? a];
}
