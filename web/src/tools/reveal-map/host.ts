/**
 * 送畫面給玩家視窗：只取改到的那一小塊（已經擦掉沒揭開的部分，見 scene.ts、compose.ts），整張分成好幾塊送。
 *
 * - 塗的時候最多每 SEND_EVERY 毫秒送一次；一次最多 BATCH_PIXELS 個像素，大圖第一次分好幾批。
 * - 直接送 RGBA、不壓成 PNG：瀏覽器把畫布壓縮排到「閒下來」才做，忙的時候玩家視窗會慢上一秒。
 * - 玩家視窗打開、重新整理時會問一次，從頭送一次。黑畫面的時候什麼都不送，打開之後再補。
 * - 觸控正在塗、還可能是兩指縮放的那一筆（touchHold.ts 的 strokeUnsure）：確定之前除了黑畫面什麼都不送，
 *   改到的範圍另外記著，確定了才送、取消就丟掉。
 */
import type { Rect } from '@/core/image';
import { createMirrorHost, type MirrorHost } from '@/core/mirror';
import { type AnyCanvas, context, cutRevealed, wipeHidden } from './compose';
import { isShown, onSurface, type Surface, surfaceNow } from './engine';
import { type Area, joinArea } from './fog';
import { claimPlayerWindow } from './leader';
import { TOOL_ID } from './model';
import {
  type Patch,
  type PlayerMessage,
  type PlayerState,
  playerState,
  splitArea,
  type Tiles,
  tilesFor,
  workArea,
} from './scene';
import { docNow, liveNow, patchLive, pullShared, useDoc, useLive, useView, viewNow } from './store';
import { onStrokeSettled, strokeUnsure } from './touchHold';

const SEND_EVERY = 80;
const BATCH_PIXELS = 1_600_000;
const CAMERA_EVERY = 50;

/** GM 的畫面看得到的範圍（Board 每次畫的時候更新） */
let gmRect: Rect | null = null;
let onCamera: (() => void) | null = null;
export function reportGmView(r: Rect): void {
  const o = gmRect;
  if (o && o.x === r.x && o.y === r.y && o.width === r.width && o.height === r.height) return;
  gmRect = r;
  onCamera?.();
}

const newEpoch = () => Math.random().toString(36).slice(2, 12);

/** 送畫面的一邊（這個分頁輪到自己時才開著） */
function openHost(onAutoBlack: () => void): (bye: boolean) => void {
  /* 剛輪到這個分頁：先和存著的對一次（別的分頁剛切的黑畫面、剛蓋住的地方，事件可能還沒到） */
  pullShared();
  let closed = false;
  let epoch = '';
  /** 目前送的是哪一張地圖 */
  let map = '';
  let tiles: Tiles | null = null;
  /** 還沒送的：每一塊裡改到的範圍 */
  const dirty = new Map<number, Area>();
  /** 還沒確定的那一筆改到的範圍 */
  let held: Area[] = [];
  /** 因為還沒確定而沒送的（玩家視窗剛打開、剛輪到這個分頁…）：確定之後補 */
  let owed = false;
  /** 這一張地圖已經告訴玩家視窗了（黑畫面的時候還沒） */
  let introduced = false;
  let lastState = '';
  let timer: ReturnType<typeof setTimeout> | null = null;
  let camera: ReturnType<typeof setTimeout> | null = null;
  let queued = false;
  /** 正在從頭送整張 */
  let whole = false;
  /** 下一個工作（不經過計時器、也不擋住畫面） */
  const next = new MessageChannel();
  next.port1.onmessage = () => {
    queued = false;
    work();
  };
  let sentAt = 0;

  const host: MirrorHost<PlayerMessage> = createMirrorHost<PlayerMessage>(TOOL_ID, {
    onHello: () => {
      if (closed) return;
      introduced = false;
      flush();
    },
  });

  const stateNow = (): PlayerState | null => {
    const s = surfaceNow();
    const m = s && docNow().maps.find((x) => x.id === s.map);
    if (!s || !m) return null;
    const v = viewNow();
    const { black } = liveNow();
    return playerState(docNow(), m, { black, view: v.playerView, gmRect }, isShown);
  };

  const mark = (a: Area) => {
    if (!tiles) return;
    for (const [i, part] of splitArea(tiles, a))
      dirty.set(i, joinArea(dirty.get(i) ?? null, part) as Area);
  };

  /**
   * 要送的地圖和上次給玩家看的不是同一張、又開著「換地圖時先切到黑畫面」：先切到黑畫面，回傳 true。
   * 在這裡判斷，不靠每個操作（切換、加入、刪除、復原、開專案檔、換一個分頁送…）自己記得。
   */
  function switching(): boolean {
    const id = viewNow().map;
    const { black, blackOnSwitch, shown } = liveNow();
    if (!id || shown === id) return false;
    /* 黑畫面中換的地圖：打開時就是要給玩家看這一張 */
    if (black) patchLive({ shown: id });
    if (black || !shown || !blackOnSwitch) return false;
    /* 切成黑的時候 useLive 的訂閱會再叫一次 flush，由它送 */
    patchLive({ black: true, shown: id });
    onAutoBlack();
    return true;
  }

  /** 現在該送的都送出去（圖排到 work） */
  function flush() {
    if (closed || switching()) return;
    if (strokeUnsure() && !liveNow().black) {
      owed = true;
      return;
    }
    owed = false;
    const s = surfaceNow();
    const state = stateNow();
    if (!s || !tiles || !state || state.black) {
      /* 讀圖中不送黑的：同一張地圖重新整理時，玩家視窗留著原本的畫面 */
      if (!state?.black && !liveNow().black && docNow().maps.length) return;
      host.publish({ v: 1, kind: 'black', fogColor: docNow().play.fogColor });
      introduced = false;
      return;
    }
    const key = JSON.stringify(state);
    if (!introduced) {
      introduced = true;
      lastState = key;
      if (liveNow().shown !== map) patchLive({ shown: map });
      host.publish({
        v: 1,
        kind: 'scene',
        epoch,
        map,
        size: { width: s.width, height: s.height },
        sheet: { width: tiles.width, height: tiles.height },
        state,
      });
      mark({ x0: 0, y0: 0, x1: tiles.width, y1: tiles.height });
      whole = true;
    } else if (key !== lastState) {
      lastState = key;
      host.publish({ v: 1, kind: 'state', epoch, state });
    }
    plan();
  }

  /**
   * 排下一批。點一下、塗的第一筆馬上做，接著塗的才限制頻率；從頭送一次時一批接一批。
   * 只有塗的時候用計時器：GM 的分頁在背景（被玩家視窗整個蓋住也算）時，計時器會被瀏覽器慢到 1 秒、甚至 1 分鐘一次。
   */
  function plan() {
    if (closed || queued || timer || !dirty.size || liveNow().black || strokeUnsure()) return;
    const wait = whole ? 0 : sentAt + SEND_EVERY - performance.now();
    if (wait <= 0) {
      queued = true;
      next.port2.postMessage(null);
      return;
    }
    timer = setTimeout(() => {
      timer = null;
      work();
    }, wait);
  }

  function work() {
    const s = surfaceNow();
    const t = tiles;
    if (closed || !introduced || !s || !t || s.map !== map) return;
    /* 排好之後才切到黑畫面、才開始塗的：打開、確定之後會再排 */
    if (liveNow().black || strokeUnsure()) return;
    const list: Patch[] = [];
    let pixels = 0;
    for (const [i, a] of dirty) {
      const box = { x: a.x0, y: a.y0, w: a.x1 - a.x0, h: a.y1 - a.y0 };
      const ink = hasInk(s, t, box);
      if (ink && pixels && pixels + box.w * box.h > BATCH_PIXELS) break;
      dirty.delete(i);
      if (ink) pixels += box.w * box.h;
      list.push({ ...box, rgba: ink ? take(s, t, box) : null });
    }
    if (list.length) host.publish({ v: 1, kind: 'patches', epoch, list });
    sentAt = performance.now();
    if (!dirty.size) whole = false;
    plan();
  }

  const reset = () => {
    const s = surfaceNow();
    if (!s) {
      tiles = null;
      map = '';
      flush();
      return;
    }
    epoch = newEpoch();
    map = s.map;
    tiles = tilesFor(s.image.width, s.image.height);
    dirty.clear();
    held = [];
    introduced = false;
    flush();
  };

  const offs = [
    onSurface((area, unsure) => {
      const s = surfaceNow();
      if (!area || !s || !tiles) {
        reset();
        return;
      }
      const a = workArea(tiles, area, s.size.width, s.size.height);
      if (unsure) {
        held.push(a);
        return;
      }
      mark(a);
      plan();
      scheduleState();
    }),
    onStrokeSettled((kept) => {
      if (kept) for (const a of held) mark(a);
      held = [];
      if (introduced || owed) flush();
    }),
    useDoc.subscribe(scheduleState),
    useView.subscribe((v, prev) => {
      if (v.data.playerView !== prev.data.playerView) flush();
    }),
    useLive.subscribe((v, prev) => {
      if (v.data.black !== prev.data.black) flush();
    }),
  ];

  /* 標記、格線…：同一輪的好幾個變更一起送 */
  let stateQueued = false;
  function scheduleState() {
    if (stateQueued) return;
    stateQueued = true;
    queueMicrotask(() => {
      stateQueued = false;
      if (introduced) flush();
    });
  }

  let movedAt = 0;
  const follow = () => {
    movedAt = performance.now();
    if (introduced) flush();
  };
  onCamera = () => {
    if (camera || viewNow().playerView !== 'follow') return;
    const wait = movedAt + CAMERA_EVERY - performance.now();
    if (wait <= 0) {
      follow();
      return;
    }
    camera = setTimeout(() => {
      camera = null;
      follow();
    }, wait);
  };
  reset();

  return (bye) => {
    closed = true;
    onCamera = null;
    if (timer) clearTimeout(timer);
    if (camera) clearTimeout(camera);
    for (const off of offs) off();
    next.port1.close();
    host.close({ bye });
  };
}

let scratch: AnyCanvas | undefined;

/** 取一塊揭開的部分的 RGBA */
function take(s: Surface, t: Tiles, box: { x: number; y: number; w: number; h: number }) {
  const { width, height } = t;
  scratch = cutRevealed({ image: s.image, alpha: s.alpha, width, height, box }, scratch);
  const { data } = context(scratch).getImageData(0, 0, box.w, box.h);
  wipeHidden(data, box, t, s.mask, s.size);
  return data.buffer as ArrayBuffer;
}

/** 這一塊裡有沒有揭開的地方（看遮罩；沒有就不必取圖） */
function hasInk(s: Surface, t: Tiles, b: { x: number; y: number; w: number; h: number }): boolean {
  const { width, height } = s.size;
  const x0 = Math.max(0, Math.floor((b.x * width) / t.width) - 1);
  const x1 = Math.min(width, Math.ceil(((b.x + b.w) * width) / t.width) + 1);
  const y0 = Math.max(0, Math.floor((b.y * height) / t.height) - 1);
  const y1 = Math.min(height, Math.ceil(((b.y + b.h) * height) / t.height) + 1);
  for (let y = y0; y < y1; y++) {
    const at = s.mask.subarray(y * width + x0, y * width + x1).indexOf(1);
    if (at >= 0) return true;
  }
  return false;
}

/** 開始送畫面給玩家視窗（App 掛上時）；輪到別的分頁時停、輪回來時從頭送。`onAutoBlack`：換地圖時自動切到黑畫面了 */
export function startPlayerHost(onAutoBlack: () => void): () => void {
  let stop: ((bye: boolean) => void) | null = null;
  let leaving = false;
  const off = claimPlayerWindow(TOOL_ID, (leading) => {
    if (leading) stop ??= openHost(onAutoBlack);
    else {
      stop?.(leaving);
      stop = null;
    }
  });
  return () => {
    leaving = true;
    off();
  };
}
