/**
 * 改題目的動作（每個一步復原；文字欄與滑桿由 gesture 併成一步）。介面元件只呼叫這裡。
 */

import { type PlanResult, type PlanRoom, placeFromPlan, setPlanImages } from './fromPlan';
import {
  ANSWER_INPUT_MAX,
  type ClueKind,
  copyPins,
  type Doc,
  defaultPins,
  type EffectKind,
  MAP_BOX,
  type MapImage,
  type MarkKind,
  NUDGE,
  NUDGE_SHIFT,
  type Pin,
  type PlanKind,
  type SheetFinish,
  SIZE_DEFAULT,
  SIZE_WITH_IMAGE,
  type Side,
} from './model';
import {
  arrangeForImages,
  assignStep,
  clampAllPins,
  clampPin,
  cleanAnswer,
  cryptoRand,
  homePin,
  linkPinsTo,
  pinsOf,
  randomDecoys,
  resetPinsNow,
  reshuffleRoute,
  setHomesNow,
} from './puzzle';
import { edit, useDoc } from './store';

/** 方向鍵連按：相隔這麼久以內（毫秒，照按鍵的時間）併成一步 */
export const NUDGE_MERGE_MS = 1000;

export function setAnswer(raw: string): string {
  const next = cleanAnswer(raw).slice(0, ANSWER_INPUT_MAX);
  edit((d) => {
    if (d.answer === next) return;
    d.answer = next;
    /* 答案換了，假的數字也重抽 */
    d.decoys = randomDecoys(cryptoRand);
  });
  return next;
}

export const setTitle = (v: string) =>
  edit((d) => {
    d.title = v;
  });

export const setEra = (s: Side, v: string) =>
  edit((d) => {
    d.eras[s] = v;
  });

export const setRoom = (s: Side, i: number, v: string) =>
  edit((d) => {
    d.rooms[s][i] = v;
  });

export const setTrace = (s: Side, i: number, v: string) =>
  edit((d) => {
    d.traces[s][i] = v;
  });

export const setFirst = (s: Side) =>
  edit((d) => {
    d.first = s;
  });

/** 換線索的種類；改成「只看位置」時 keep 是要留下哪一邊的位置（各自移動時） */
export function setClue(kind: ClueKind, keep: Side = 0): void {
  edit((d) => {
    if (kind === 'position' && d.pins.b) linkPinsTo(d, keep);
    d.clue = kind;
    clampAllPins(d);
  });
}

export function shuffleRoute(): void {
  edit((d) => {
    d.order = reshuffleRoute(d.order, d.answer.length, cryptoRand);
    d.decoys = randomDecoys(cryptoRand);
  });
}

export const setRouteStep = (k: number, place: number) =>
  edit((d) => {
    d.order = assignStep(d.order, k, place);
  });

export const setPlan = (p: PlanKind) =>
  edit((d) => {
    d.map.plan = p;
  });

export const setTint = (v: number) =>
  edit((d) => {
    d.map.tint = v;
  });

export const setSize = (v: number) =>
  edit((d) => {
    d.pins.size = v;
    clampAllPins(d);
  });

/**
 * 用鍵盤調滑桿（規格 F06；滑桿或旁邊的數字欄上的方向鍵、PageUp／PageDown、Home／End）：
 * 和方向鍵移動牌一樣看按鍵的時間（at＝鍵盤事件的 timeStamp），連按時併成一步復原，不是一下一步。
 */
export function keySlider(name: string, apply: (v: number) => void, v: number, at: number): void {
  useDoc.repeatStep(() => apply(v), {
    at,
    ms: NUDGE_MERGE_MS,
    key: `slider-${name}`,
  });
}

/** 各自移動：B 從 A 的位置開始 */
export const separatePins = () =>
  edit((d) => {
    if (!d.pins.b && d.clue !== 'position') d.pins.b = copyPins(d.pins.a);
  });

/** 改回連動：兩邊都照 side 的位置 */
export const linkPins = (side: Side) =>
  edit((d) => {
    if (d.pins.b) linkPinsTo(d, side);
  });

export const setHomes = () => edit(setHomesNow);

export const backHome = (side: Side, place: number) =>
  edit((d) => {
    const list = side === 1 && d.pins.b ? d.pins.b : d.pins.a;
    list[place] = homePin(d, side, place);
  });

export const arrangePins = () => edit(arrangeForImages);
export const resetPins = () => edit(resetPinsNow);

/** 拖曳放開：把牌放在 pin（夾在地圖裡） */
export const placePin = (side: Side, place: number, pin: Pin) =>
  edit((d) => {
    const list = side === 1 && d.pins.b ? d.pins.b : d.pins.a;
    list[place] = clampPin(d, pin);
  });

/** 方向鍵：一下 2 px（Shift 12 px）；連按併成一步（看按鍵的時間） */
export function nudgePin(
  side: Side,
  place: number,
  dx: number,
  dy: number,
  shift: boolean,
  at?: number,
): void {
  const k = shift ? NUDGE_SHIFT : NUDGE;
  useDoc.repeatStep(
    () =>
      edit((d) => {
        const list = side === 1 && d.pins.b ? d.pins.b : d.pins.a;
        const [u, v] = pinsOf(d, side)[place];
        list[place] = clampPin(d, [u + (dx * k) / MAP_BOX.w, v + (dy * k) / MAP_BOX.h]);
      }),
    { at, ms: NUDGE_MERGE_MS, key: `pin-${side}-${place}` },
  );
}

export const setTheme = (t: number) =>
  edit((d) => {
    d.paper.theme = t;
  });

export const swapPaper = () =>
  edit((d) => {
    d.paper.swapped = !d.paper.swapped;
  });

/* ---------- 紙質與老化、跨時代的記號、UV（第三批） ---------- */

/** 改一邊的紙質、日曬、污漬、摺痕（規格 F110～F113） */
export const setFinish = (s: Side, patch: Partial<Omit<SheetFinish, 'seed'>>) =>
  edit((d) => {
    Object.assign(d.paper.finish[s], patch);
  });

/** 「換一種」：老化重抽（污漬的位置、焦邊的形狀） */
export const reseedFinish = (s: Side) =>
  edit((d) => {
    const old = d.paper.finish[s].seed;
    let next = old;
    while (next === old) next = 1 + cryptoRand(999_999);
    d.paper.finish[s].seed = next;
  });

/** 記號留在哪一邊（痕跡在另一邊；規格 F114） */
export const setMarkFrom = (s: Side) =>
  edit((d) => {
    d.marks.from = s;
  });

export const setMarkKind = (i: number, kind: MarkKind) =>
  edit((d) => {
    d.marks.list[i].kind = kind;
  });

export const setMarkText = (i: number, text: string) =>
  edit((d) => {
    d.marks.list[i].text = text;
  });

/** UV 隱形墨水（規格 F115） */
export const setUv = (s: Side, text: string) =>
  edit((d) => {
    d.uv[s] = text;
  });

/* ---------- 圖片 ---------- */

const samePins = (x: readonly Pin[], y: readonly Pin[]) =>
  x.every((p, i) => Math.abs(p[0] - y[i][0]) < 1e-9 && Math.abs(p[1] - y[i][1]) < 1e-9);

/** 放上圖片：第一次放圖時，牌還在預設位置就配合圖片排列，否則牌縮到 70% */
export function applyImages(images: [MapImage | undefined, MapImage | undefined]): void {
  if (!images[0] && !images[1]) return;
  edit((d) => {
    const first = !d.map.images.some(Boolean);
    if (images[0]) d.map.images[0] = images[0];
    if (images[1]) d.map.images[1] = images[1];
    if (first) {
      if (!d.pins.b && samePins(d.pins.a, defaultPins())) arrangeForImages(d);
      else {
        d.pins.size = SIZE_WITH_IMAGE;
        clampAllPins(d);
      }
    }
  });
}

export const removeImage = (s: Side) =>
  edit((d) => {
    d.map.images[s] = null;
    if (!d.map.images.some(Boolean)) {
      d.pins.size = SIZE_DEFAULT;
      clampAllPins(d);
    }
  });

/** 對調 A、B 的圖（各自移動時位置與原位也跟著對調） */
export const swapImages = () =>
  edit((d) => {
    d.map.images = [d.map.images[1], d.map.images[0]];
    if (d.pins.b) {
      const a = d.pins.a;
      d.pins.a = d.pins.b;
      d.pins.b = a;
      d.pins.homes = [d.pins.homes[1], d.pins.homes[0]];
    }
  });

/**
 * 室內平面圖產生器送來的圖（規格 F117）：換上 A、B 的圖（只有一張時兩邊共用），先配合圖片排列，
 * 有房間時再照房間擺牌、寫房間名（fromPlan.ts；回傳擺牌的結果給通知用）。一步復原。
 */
export function applyPlanHandoff(
  a: MapImage,
  b: MapImage | null,
  rooms: [PlanRoom[], PlanRoom[]] | null,
): PlanResult | null {
  let result: PlanResult | null = null;
  edit((d) => {
    setPlanImages(d, a, b);
    arrangeForImages(d);
    if (rooms) result = placeFromPlan(d, rooms);
  });
  return result;
}

/** 回到內建平面圖：拿掉兩張圖，牌回到預設位置與 100% */
export const clearImages = () =>
  edit((d) => {
    d.map.images = [null, null];
    d.pins.size = SIZE_DEFAULT;
    d.pins.a = defaultPins();
    if (d.pins.b) d.pins.b = defaultPins();
    setHomesNow(d);
  });

/* ---------- 故事 ---------- */

type StoryText = 'intro' | 'ending' | 'hint' | 'notes';
export const setStory = (k: StoryText, v: string) =>
  edit((d) => {
    d.story[k] = v;
  });

export const setEnding = (s: Side, v: string) =>
  edit((d) => {
    d.story.endings[s] = v;
  });

/** 改成各自的結局時，兩邊先填共用的那一段 */
export const setSeparateEndings = (on: boolean) =>
  edit((d) => {
    if (on && !d.story.endings.some((x) => x.trim()))
      d.story.endings = [d.story.ending, d.story.ending];
    d.story.separateEndings = on;
  });

/** 玩家的 HTML 有沒有號碼鎖（規格 F102） */
export const setAutoUnlock = (on: boolean) =>
  edit((d) => {
    d.story.autoUnlock = on;
  });

/** 開鎖的演出（規格 F101） */
export const setEffect = (k: EffectKind) =>
  edit((d) => {
    d.story.effect = k;
  });

/** 換成另一份題目（範例、空白；一步復原） */
export function replaceDoc(next: Doc): void {
  useDoc.getState().replace(next);
}
