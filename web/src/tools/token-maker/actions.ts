/**
 * 需要讀資料、算遮罩、存檔的動作：讀圖（名單、嵌了設定的 PNG）、換圖片、自動選出主體、魔術棒（含改容許度時重新選）、
 * 選取的修改、讀入遮罩圖、自訂外框與遮罩、自動配色、匯出（單張、全部打包、編號組；可以嵌入設定）。
 * 每個動作的結果整理成一則通知（BatchNotice），由畫面決定怎麼顯示。
 */
import { ImageLoadError, splitImageFiles } from '@/core/assets';
import { uniqueFileName, zipFiles } from '@/core/files';
import { ensureFont } from '@/core/fonts';
import { canvasToBlob } from '@/core/image';
import { pageImageSaves } from '@/core/storage';
import { autoColor } from './autocolor';
import { detectInner } from './custom';
import {
  autoEdgeReach,
  cleanSpecks,
  edgeReach,
  fillPolygon,
  fixEdges,
  gapRemove,
  hardenMask,
  softAuto,
  speckArea,
} from './edges';
import { type EmbeddedToken, embedInPng, hasTwChunk, readEmbedded } from './embed';
import { bandFraction } from './hide';
import { badgeText, labelText } from './labels';
import {
  applyRegion,
  autoSubject,
  emptyMask,
  filledMask,
  hasTransparency,
  invertMask,
  type Mask,
  maskFromAlpha,
  maskFromImage,
  maskIsEmpty,
  maskSizeFor,
  morphMask,
  type Rgba,
  resampleMask,
  type SelectMode,
  selectedRatio,
  wandRegion,
} from './mask';
import {
  type ExportFormat,
  fitScale,
  fitScaleView,
  geom,
  type Look,
  type MaskRef,
  OVERFLOW_EPS,
  overflowMax,
  type PushDir,
  popOverflow,
  pushView,
  ratioText,
  ringMatchSat,
  type TokenItem,
  type TokenView,
  tokenBaseName,
  type ZipJob,
  zoomText,
} from './model';

export {
  allZipName,
  setFileName,
  setJobs,
  setZipName,
  stamp,
  tokenFileName,
  type ZipJob,
  zipAllJobs,
} from './model';

import {
  frameLayers,
  meanLumSat,
  type RenderSources,
  releaseScratch,
  renderTokenCanvas,
} from './render';
import {
  assets,
  decodeMaskPng,
  haloImage,
  imageRgbaAt,
  loadCustomMask,
  loadImageWork,
  loadMask,
  peekImageWork,
  peekMask,
  pinImage,
  putMask,
  releaseImageWork,
  softMaskCanvas,
  storeImage,
} from './sources';
import {
  addTokens,
  commitMask,
  currentToken,
  docNow,
  edit,
  editToken,
  effectiveMode,
  flushBurst,
  prefsNow,
  replaceImage,
  setCustomFrame,
  setCustomMask,
  setPrefs,
  setTool,
  tokenPad,
  tokenPopBounds,
  tokenZoomFloor,
  useDoc,
  useUi,
} from './store';
import { S } from './strings';
import { type RingSpot, ringSpotFor, type Suggestion, suggestMasks } from './suggest';
import { ensureTexture } from './textures';

export interface BatchNotice {
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
}

const pct = ratioText;

async function busy<T>(label: string, fn: () => Promise<T>): Promise<T> {
  useUi.setState({ busy: label });
  try {
    return await fn();
  } finally {
    useUi.setState({ busy: null });
  }
}

/* ---------- 讀圖 ---------- */

/** 嵌了設定的 PNG 要怎麼開：開啟成棋子、當成一般圖片；null＝取消 */
export type EmbedChoice = 'open' | 'plain' | null;

/** 嵌的棋子；'broken'＝有 token-workshop 的 chunk 但讀不出來（當成一般圖片，通知寫明） */
async function embeddedOf(file: File): Promise<EmbeddedToken | 'broken' | null> {
  /* 本站與 token-workshop 的 PNG、token-workshop 的 WebP */
  if (
    file.type &&
    file.type !== 'image/png' &&
    file.type !== 'image/webp' &&
    !/\.(png|webp)$/i.test(file.name)
  )
    return null;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return readEmbedded(bytes, docNow().look) ?? (hasTwChunk(bytes) ? 'broken' : null);
  } catch {
    return null;
  }
}

/** 嵌在 PNG 裡的棋子 → 新的棋子（圖片、遮罩存進資產庫）；外觀換成它的 */
async function restoreEmbedded(
  e: EmbeddedToken,
  fileName: string,
): Promise<{ token: Partial<TokenItem>; persisted: boolean }> {
  /* token-workshop 的 PNG 裡沒有原本的檔名：用讀入的檔名（去掉副檔名），下載的檔名才不會都一樣 */
  const name =
    e.source === 'token-workshop'
      ? fileName.replace(/\.[^.]+$/, '') || 'token'
      : e.image.name || 'token.png';
  const stored = await storeImage(
    new File([e.image.bytes as Uint8Array<ArrayBuffer>], name, { type: e.image.type }),
  );
  const ms = maskSizeFor(stored.ref);
  let mask: Mask | null = null;
  if (e.mask?.kind === 'png')
    /* 遮罩讀不出來：沒有出框，其他照樣開 */
    mask = await decodeMaskPng(
      new Blob([e.mask.bytes as Uint8Array<ArrayBuffer>], { type: 'image/png' }),
      e.mask.width,
      e.mask.height,
    ).catch(() => null);
  else if (e.mask?.kind === 'pixels')
    mask = {
      width: e.mask.width,
      height: e.mask.height,
      data: e.mask.data as Uint8Array<ArrayBuffer>,
    };
  if (mask && (mask.width !== ms.width || mask.height !== ms.height))
    mask = resampleMask(mask, ms.width, ms.height);
  const put = mask && !maskIsEmpty(mask) ? await putMask(mask) : null;
  return {
    token: {
      image: stored.ref,
      view: e.token.view,
      popOn: e.token.popOn,
      name: e.token.name,
      badge: e.token.badge,
      adjust: e.token.adjust,
      mask: put?.ref ?? null,
      ...(put && e.token.halo ? { halo: e.token.halo } : {}),
      /* 把一段出框藏到外框後面（本站的嵌入、token-workshop 的 Hide a side） */
      ...(e.token.hide ? { hide: e.token.hide } : {}),
    },
    persisted: stored.persisted,
  };
}

/**
 * 讀圖（選檔、拖放、貼上）：每張圖一個新的棋子（名單），選取第一個新的；嵌了設定的 PNG 先問要不要開成可以再編輯的棋子。
 * 讀不了的、不是圖片的列在同一則通知裡。打開「讀入時自動選出主體」時接著自動選。
 * 選檔、拖放、貼上：這段工作登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10）。
 */
export function loadImageFiles(
  files: readonly File[],
  ask: (count: number) => Promise<EmbedChoice> = async () => 'open',
): Promise<BatchNotice | null> {
  return pageImageSaves().track(loadImageFilesNow(files, ask));
}

async function loadImageFilesNow(
  files: readonly File[],
  ask: (count: number) => Promise<EmbedChoice> = async () => 'open',
): Promise<BatchNotice | null> {
  if (!files.length) return null;
  const { images, others } = await splitImageFiles(files);
  const notes: string[] = others.map((f) => S.notImage(f.name));
  if (!images.length)
    return { title: S.noneLoaded, description: notes.join('；') || undefined, tone: 'danger' };
  const embedded = new Map<File, EmbeddedToken>();
  /** 有 token-workshop 的 chunk 但讀不出來的（CRC、JSON、類型、遮罩等不合）：當成一般圖片，通知寫明 */
  const broken = new Set<File>();
  for (const f of images) {
    const e = await embeddedOf(f);
    if (e === 'broken') broken.add(f);
    else if (e) embedded.set(f, e);
  }
  let choice: EmbedChoice = 'plain';
  if (embedded.size) {
    choice = await ask(embedded.size);
    if (choice === null) return null;
  }
  const tokens: Partial<TokenItem>[] = [];
  /** 每個讀到的棋子是不是從嵌入的設定開的（自動選出主體時略過） */
  const opened: boolean[] = [];
  const names: string[] = [];
  let notSaved = false;
  let look: Look | null = null;
  await busy(S.busy, async () => {
    for (const f of images) {
      try {
        const e = choice === 'open' ? embedded.get(f) : undefined;
        const restored = e ? await restoreEmbedded(e, f.name).catch(() => null) : null;
        if (e && restored) {
          tokens.push(restored.token);
          opened.push(true);
          if (!restored.persisted) notSaved = true;
          look = e.look;
        } else {
          /* 嵌入的設定讀不出來（資料壞掉）：當成一般圖片 */
          if (e || broken.has(f)) notes.push(S.embedBroken(f.name));
          const r = await storeImage(f);
          tokens.push({ image: r.ref, name: '' });
          opened.push(false);
          if (!r.persisted) notSaved = true;
        }
        names.push(f.name);
      } catch (err) {
        const name = err instanceof ImageLoadError ? err.fileName || f.name : f.name;
        notes.push(S.readFailed(name));
      }
    }
  });
  if (!tokens.length)
    return { title: S.noneLoaded, description: notes.join('；') || undefined, tone: 'danger' };
  /* 換外觀＋加入棋子＝一步復原 */
  const restoredLook = look as Look | null;
  flushBurst();
  useDoc.beginGesture();
  let ids: string[] = [];
  try {
    if (restoredLook) {
      const custom = docNow().custom.frame;
      edit((d) => {
        d.look =
          restoredLook.frame === 'custom' && !custom
            ? { ...restoredLook, frame: 'plain' }
            : restoredLook;
      });
    }
    ids = addTokens(tokens);
  } finally {
    useDoc.endGesture();
  }
  if (ids.length < tokens.length) notes.push(S.rosterFull(ids.length));
  if (notSaved) notes.push(S.imageNotSaved);
  if (prefsNow().autoDetect)
    for (const [i, id] of ids.entries()) if (!opened[i]) await runAuto(id, { quiet: true });
  const openedCount = opened.filter(Boolean).length;
  const title = openedCount
    ? S.embeddedOpened(openedCount)
    : ids.length === 1
      ? S.imageLoaded(names[0])
      : S.imagesLoaded(ids.length);
  return {
    title,
    description: notes.join('；') || undefined,
    tone: notes.length ? 'warning' : 'success',
  };
}

/**
 * 換掉目前棋子的圖片。
 * 選檔、拖放、貼上：這段工作登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10）。
 */
export function replaceCurrentImage(file: File): Promise<BatchNotice | null> {
  return pageImageSaves().track(replaceCurrentImageNow(file));
}

async function replaceCurrentImageNow(file: File): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token) return loadImageFiles([file]);
  try {
    const r = await busy(S.busy, () => storeImage(file));
    replaceImage(token.id, r.ref);
    if (prefsNow().autoDetect) await runAuto(token.id, { quiet: true });
    return {
      title: S.imageReplaced(file.name),
      description: r.persisted ? undefined : S.imageNotSaved,
      tone: r.persisted ? 'success' : 'warning',
    };
  } catch (err) {
    const name = err instanceof ImageLoadError ? err.fileName || file.name : file.name;
    return { title: S.readFailed(name), tone: 'danger' };
  }
}

/* ---------- 自動選出主體 ---------- */

type AutoKind = 'alpha' | 'soft' | 'fixed' | 'hard';

/**
 * 自動選出主體的遮罩（純計算；規格 F20、F80、F81）：
 * 透明背景用透明度；背景單純的不透明圖用軟選取（token-workshop ce4c62b）；其他從四邊的背景往內找、再順便修邊。
 * 「自動時順便修邊」關掉時，軟選取變成硬的、也不修邊。
 */
export function autoMask(
  work: Rgba,
  opts: { sens: number; shrink: number; fix: boolean },
): { mask: Mask; kind: AutoKind } | null {
  if (hasTransparency(work)) return { mask: maskFromAlpha(work), kind: 'alpha' };
  const soft = softAuto(work, opts);
  if (soft)
    return opts.fix
      ? { mask: soft.mask, kind: 'soft' }
      : { mask: hardenMask(soft.mask), kind: 'hard' };
  const hard = autoSubject(work);
  if (!hard) return null;
  if (!opts.fix) return { mask: hard, kind: 'hard' };
  const f = fixEdges(hard, work, autoEdgeReach(work.width, work.height));
  return { mask: f.mask, kind: f.matte ? 'fixed' : 'hard' };
}

const autoOpts = () => {
  const p = prefsNow();
  return { sens: p.autoSens, shrink: p.autoShrink, fix: p.autoFix };
};

/** 邊緣變成半透明的結果：同一步打開去光暈 */
const haloOn = (t: TokenItem) => {
  t.halo = 100;
};
const haloOff = (t: TokenItem) => {
  delete t.halo;
};

/** 自動選出主體：有透明背景用透明度，否則依背景找；找不到時切到魔術棒 */
export async function runAuto(
  tokenId: string | null = docNow().current,
  { quiet = false } = {},
): Promise<BatchNotice | null> {
  const token = docNow().tokens.find((t) => t.id === tokenId);
  if (!token?.image) return { title: S.noImageYet, tone: 'warning' };
  const work = await loadImageWork(token.image);
  if (!work) return { title: S.imageMissing, tone: 'danger' };
  const opts = autoOpts();
  const r = await busy(S.busy, async () => {
    await new Promise((res) => setTimeout(res, 0));
    return autoMask(work.work, opts);
  });
  if (!r || maskIsEmpty(r.mask)) {
    if (!quiet) setTool('wand');
    return { title: S.autoNone, tone: 'warning' };
  }
  /* 邊緣變成半透明：打開去光暈；透明背景的立繪（邊緣是圖片本身的透明度，不是混了背景色）：關掉 */
  await commitMask(
    token.id,
    r.mask,
    r.kind === 'soft' || r.kind === 'fixed' ? haloOn : r.kind === 'alpha' ? haloOff : undefined,
  );
  useUi.setState({ wand: null });
  const title =
    r.kind === 'alpha'
      ? S.autoAlpha
      : r.kind === 'soft'
        ? S.autoSoft
        : r.kind === 'fixed'
          ? S.autoFixed
          : S.autoFound;
  return { title, tone: 'success' };
}

/**
 * 自動的靈敏度、內縮／外擴改了：用新的值重新自動選取（取代目前的選取）。拖曳中只換預覽，放開才存成一步。
 * 只對背景單純的不透明圖有用（其他時候說明）。
 */
export async function retuneAuto(final: boolean): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return null;
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  if (!work) return null;
  const opts = autoOpts();
  const soft = hasTransparency(work.work) ? null : softAuto(work.work, opts);
  if (!soft) {
    useUi.setState({ liveMask: null });
    return { title: S.autoPlainOnly, tone: 'info' };
  }
  const mask = opts.fix ? soft.mask : hardenMask(soft.mask);
  if (!final) {
    useUi.setState((u) => ({
      liveMask: { tokenId: token.id, mask, version: (u.liveMask?.version ?? 0) + 1 },
    }));
    return null;
  }
  useUi.setState((u) => ({
    liveMask: { tokenId: token.id, mask, version: (u.liveMask?.version ?? 0) + 1 },
  }));
  try {
    await commitMask(token.id, mask, opts.fix ? haloOn : undefined);
  } finally {
    const lm = useUi.getState().liveMask;
    if (lm && lm.mask === mask) useUi.setState({ liveMask: null });
  }
  useUi.setState({ wand: null });
  return null;
}

/* ---------- 自動的四個選項（規格 F97） ---------- */

export interface SuggestOutcome {
  tokenId: string;
  imageId: string;
  options: Suggestion[];
  /** 外框在遮罩 px 的位置（選項的縮圖用） */
  spot: RingSpot;
  /** 原本的「自動」什麼都沒找到（選項都是其他方法的；對話框說明） */
  noOriginal: boolean;
}

/** 一個選項的名稱（方法＋變化）與種類（全身／只有頭與頭髮） */
export function suggestionLabel(s: Pick<Suggestion, 'method' | 'variant' | 'kind'>): {
  name: string;
  kind: string;
} {
  const base = S.suggestMethods[s.method];
  return {
    name: s.variant ? `${base}，${S.suggestVariants[s.variant]}` : base,
    kind: S.suggestKinds[s.kind],
  };
}

/**
 * 讓出主執行緒一下（排一個新的工作：MessageChannel 沒有巢狀 setTimeout 的 4 ms 最短延遲，瀏覽器照樣可以畫面、處理輸入）
 */
const giveTurn = (): Promise<void> =>
  new Promise((res) => {
    if (typeof MessageChannel === 'undefined') {
      setTimeout(res, 0);
      return;
    }
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      ch.port1.close();
      res();
    };
    ch.port2.postMessage(null);
  });

/**
 * 目前的棋子找出框的選項（最多 4 個，什麼都不套用）：外框中心一帶當成主體，好幾種方法各做一個、貼齊邊緣，
 * 挑出彼此不一樣的；本站原本的「自動」的結果一定在裡面。cancelled() 是 true 時（關掉選單、換了棋子）中途放棄（null）。
 */
export async function findSuggestions(
  cancelled: () => boolean = () => false,
): Promise<SuggestOutcome | BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return { title: S.noImageYet, tone: 'warning' };
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  if (!work) return { title: S.imageMissing, tone: 'danger' };
  const look = docNow().look;
  const spot = ringSpotFor(token.image, work.work, token.view, bandFraction(look));
  const p = prefsNow();
  const imageId = token.image.id;
  /* 關掉選單、換了棋子或圖片時放棄 */
  const stale = () =>
    cancelled() || docNow().current !== token.id || currentToken()?.image?.id !== imageId;
  const r = await suggestMasks(
    work.work,
    spot,
    { sens: p.autoSens, shrink: p.autoShrink, fix: p.autoFix },
    { pause: giveTurn, cancelled: stale },
  );
  if (!r || stale()) return null;
  /* 沒有選項（整張透明）：和改版前的「自動」一樣，通知找不到主體、切到魔術棒 */
  if (!r.options.length) {
    setTool('wand');
    return { title: S.autoNone, tone: 'warning' };
  }
  return { tokenId: token.id, imageId, options: r.options, spot, noOriginal: r.noOriginal };
}

/**
 * 套用一個選項（一步復原）：圖片的透明度→關掉去光暈；軟選取→「自動時順便修邊」開著時打開去光暈、關著時變硬；
 * 其他→開著時順便修邊（邊緣變成半透明時打開去光暈）。和本站原本的「自動」相同的處理（runAuto）。
 */
export async function applySuggestion(tokenId: string, s: Suggestion): Promise<BatchNotice | null> {
  const token = docNow().tokens.find((t) => t.id === tokenId);
  if (!token?.image) return null;
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  if (!work) return { title: S.imageMissing, tone: 'danger' };
  const fix = prefsNow().autoFix;
  let mask = s.mask;
  let also: ((t: TokenItem) => void) | undefined;
  let note: string = S.suggestNoteFound;
  if (s.apply === 'alpha') {
    also = haloOff;
    note = S.suggestNoteAlpha;
  } else if (s.apply === 'matte') {
    if (fix) {
      also = haloOn;
      note = S.suggestNoteSoft;
    } else mask = hardenMask(mask);
  } else if (fix && mask.width === work.work.width && mask.height === work.work.height) {
    const f = await busy(S.busy, async () => {
      await new Promise((res) => setTimeout(res, 0));
      return fixEdges(mask, work.work, autoEdgeReach(mask.width, mask.height));
    });
    mask = f.mask;
    if (f.matte) {
      also = haloOn;
      note = S.suggestNoteFixed;
    }
  }
  useUi.setState({ wand: null, retune: null });
  await commitShown(token.id, mask, also);
  const label = suggestionLabel(s);
  return { title: S.suggestApplied(label.name, label.kind), description: note, tone: 'success' };
}

/* ---------- 修邊 ---------- */

/** 存一個新的遮罩：存好之前預覽先用它（不閃）；also＝同一步一起改的 */
async function commitShown(
  tokenId: string,
  mask: Mask,
  also?: (t: TokenItem) => void,
): Promise<string | null> {
  useUi.setState((u) => ({
    liveMask: { tokenId, mask, version: (u.liveMask?.version ?? 0) + 1 },
  }));
  try {
    return await commitMask(tokenId, maskIsEmpty(mask) ? null : mask, also);
  } finally {
    const lm = useUi.getState().liveMask;
    if (lm && lm.mask === mask) useUi.setState({ liveMask: null });
  }
}

/** 一鍵修邊：邊緣依顏色變成半透明（同一步打開去光暈）＋去雜點、填洞 */
export async function fixCurrentEdges(): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return { title: S.noImageYet, tone: 'warning' };
  const base = await currentMask(token);
  if (!base || maskIsEmpty(base)) return { title: S.fixEdgesNeedSelection, tone: 'info' };
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  if (!work) return { title: S.imageMissing, tone: 'danger' };
  const r = await busy(S.busy, async () => {
    await new Promise((res) => setTimeout(res, 0));
    return fixEdges(base, work.work, edgeReach(base.width, base.height));
  });
  useUi.setState({ wand: null, retune: null });
  await commitShown(token.id, r.mask, r.matte ? haloOn : undefined);
  const cleaned = r.specks + r.filled > 0;
  if (r.matte) return { title: S.fixEdgesDone(cleaned), tone: 'success' };
  if (r.busy) return { title: S.fixEdgesBusy, tone: 'info' };
  if (r.low) return { title: S.fixEdgesLow, tone: 'info' };
  return { title: S.fixEdgesClean, tone: 'success' };
}

/** 去雜點與填洞 */
export async function cleanCurrentSpecks(): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return { title: S.noImageYet, tone: 'warning' };
  const base = await currentMask(token);
  if (!base || maskIsEmpty(base)) return { title: S.fixEdgesNeedSelection, tone: 'info' };
  const c = cleanSpecks(base, speckArea(base.width, base.height));
  if (!c.specks && !c.filled) return { title: S.cleanSpecksNone, tone: 'info' };
  useUi.setState({ wand: null, retune: null });
  await commitShown(token.id, c.mask);
  return { title: S.cleanSpecksDone(c.specks, c.filled), tone: 'success' };
}

const sameData = (a: Mask | null, b: Mask | null) => {
  if (!a || !b) return a === b;
  if (a.width !== b.width || a.height !== b.height) return false;
  for (let i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) return false;
  return true;
};

/**
 * 去掉小縫隙（寬度＝遮罩的 px）：從第一次拖這個滑桿時的遮罩重算（遮罩被別的動作改掉之後重新起算）。
 * 拖曳中只換預覽；放開才存成一步。
 */
export async function retuneGap(width: number, final: boolean): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return null;
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  if (!work) return null;
  const ui = useUi.getState();
  let seed = ui.retune;
  if (seed?.kind !== 'gap' || seed.tokenId !== token.id || (token.mask?.id ?? null) !== seed.result)
    seed = { kind: 'gap', tokenId: token.id, base: token.mask, result: token.mask?.id ?? null };
  const size = maskSizeFor(token.image);
  const base = seed.base ? await loadMask(seed.base) : emptyMask(size.width, size.height);
  if (!base) return null;
  const r =
    width > 0 && !maskIsEmpty(base)
      ? gapRemove(base, work.work, width, edgeReach(base.width, base.height))
      : { mask: base, n: 0 };
  useUi.setState({ retune: seed, wand: null });
  if (!final) {
    useUi.setState((u) => ({
      liveMask: { tokenId: token.id, mask: r.mask, version: (u.liveMask?.version ?? 0) + 1 },
    }));
    return null;
  }
  const now = token.mask ? (peekMask(token.mask.id) ?? (await loadMask(token.mask))) : null;
  if (sameData(now, maskIsEmpty(r.mask) ? null : r.mask)) {
    useUi.setState({ liveMask: null });
    return width > 0 ? { title: S.gapNone, tone: 'info' } : null;
  }
  const id = await commitShown(token.id, r.mask);
  const cur = useUi.getState().retune;
  if (cur === seed) useUi.setState({ retune: { ...seed, result: id } });
  return width > 0 ? { title: r.n ? S.gapRemoved(r.n) : S.gapNone, tone: 'info' } : null;
}

/* ---------- 讓出框配合畫布邊界（token-workshop 70f1503） ---------- */

export type FitKind = 'scale' | PushDir;

/**
 * 縮小到剛好、往上下左右推：讓出框收進畫布裡。自動邊距時先改成手動 0%（外框碰到畫布的四邊；邊距是所有棋子共用的），
 * 和擺放的改變算同一步復原（同原作：已經放得下時也會改成手動）。
 */
export async function fitPopToFrame(kind: FitKind): Promise<BatchNotice | null> {
  const first = currentToken();
  if (first?.mask && first.popOn && !peekMask(first.mask.id)) await loadMask(first.mask);
  /* 自動邊距時改成手動 0%：名單裡其他棋子的出框有幾個會因此超出畫布（通知寫出來） */
  const others = first && docNow().look.autoMargin ? await othersOverflowing(first.id, 0) : 0;
  /* 讀遮罩的時候擺放可能又改了：讀好之後再拿一次 */
  const token = currentToken();
  if (!token?.image) return null;
  const mask = token.mask && token.popOn ? (peekMask(token.mask.id) ?? null) : null;
  const b = tokenPopBounds(token, mask);
  if (!b) return { title: S.fitNeedPop, tone: 'info' };
  const look = docNow().look;
  const wasAuto = look.autoMargin;
  const pad = wasAuto ? 0 : look.margin / 100;
  let view: TokenView | null = null;
  let title: string;
  let tone: BatchNotice['tone'];
  if (kind === 'scale') {
    /* 下限和滾輪、滑桿共用（讀進來時比 10% 小的棋子是那個值，D54） */
    const floor = tokenZoomFloor(token);
    view = fitScaleView(token.view, b, pad, floor);
    /* 縮到下限還放不下：照實說；已經在下限（沒有變化）時不改邊距、不記一步 */
    const atFloor =
      !!view && token.view.zoom * fitScale(b, pad) < Math.min(floor, token.view.zoom) - 1e-12;
    if (view && atFloor && view.zoom === token.view.zoom)
      return { title: S.fitAtFloor(zoomText(view.zoom)), tone: 'warning' };
    title = !view
      ? S.fitAlready
      : atFloor
        ? S.fitAtFloor(zoomText(view.zoom))
        : S.fitScaled(zoomText(view.zoom));
    tone = !view ? 'info' : atFloor ? 'warning' : 'success';
  } else {
    const r = pushView(token.view, b, pad, kind);
    view = r?.view ?? null;
    title = !r ? S.fitPushNone : r.rest ? S.fitPushRest : S.fitPushed;
    tone = !r ? 'info' : r.rest ? 'warning' : 'success';
  }
  edit((d) => {
    if (d.look.autoMargin) {
      d.look.autoMargin = false;
      d.look.margin = 0;
    }
    const t = d.tokens.find((x) => x.id === token.id);
    if (t && view) t.view = view;
  });
  if (!wasAuto) return { title, tone };
  return {
    title,
    description: `${S.fitAutoOff}${others ? S.fitOthersOver(others) : ''}`,
    tone: others ? 'warning' : tone,
  };
}

/**
 * 名單裡除了 exceptId 以外，邊距 pad 時看得到的出框超出畫布的棋子數。邊界點先用縮圖算好的（依 id 快取），
 * 沒有時從資產庫讀遮罩來算（不放進遮罩的快取，名單很長時不會把目前的棋子的遮罩擠掉）；讀不到的不算。
 */
async function othersOverflowing(exceptId: string, pad: number): Promise<number> {
  let n = 0;
  for (const t of docNow().tokens) {
    if (t.id === exceptId || !t.image || !t.mask || !t.popOn) continue;
    let b = tokenPopBounds(t);
    if (!b) {
      const m = peekMask(t.mask.id) ?? (await decodeStoredMask(t.mask));
      b = m ? tokenPopBounds(t, m) : null;
    }
    if (b && overflowMax(popOverflow(b, pad)) > OVERFLOW_EPS) n++;
  }
  return n;
}

async function decodeStoredMask(ref: MaskRef): Promise<Mask | null> {
  try {
    const blob = await assets.get(ref.id);
    return blob ? await decodeMaskPng(blob, ref.width, ref.height) : null;
  } catch {
    return null;
  }
}

/* ---------- 套索 ---------- */

/** 套索：圈起來的範圍（遮罩的 px）加入或去掉 */
export async function lassoSelect(
  pts: readonly { x: number; y: number }[],
  mode: SelectMode,
): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return null;
  const base = await currentMask(token);
  if (!base) return null;
  const { mask, changed } = fillPolygon(base, pts, mode === 'add' ? 255 : 0);
  useUi.setState({ wand: null });
  if (!changed) return { title: S.lassoNothing, tone: 'info' };
  await commitShown(token.id, mask);
  const r = changed / (mask.width * mask.height);
  return { title: mode === 'add' ? S.lassoAdded(pct(r)) : S.lassoRemoved(pct(r)), tone: 'success' };
}

/* ---------- 選取 ---------- */

/** 目前棋子的遮罩（還沒讀好時先讀；沒有遮罩時是空的） */
async function currentMask(token: TokenItem): Promise<Mask | null> {
  if (!token.image) return null;
  const size = token.mask ?? maskSizeFor(token.image);
  if (!token.mask) return emptyMask(size.width, size.height);
  return (await loadMask(token.mask)) ?? emptyMask(size.width, size.height);
}

/** 魔術棒：在遮罩的 (x, y) 點一下 */
export async function wandAt(
  x: number,
  y: number,
  forced?: SelectMode,
): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return null;
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  const base = await currentMask(token);
  if (!work || !base) return null;
  const p = prefsNow();
  const mode = forced ?? effectiveMode();
  const { region } = wandRegion(work.work, x, y, p.tolerance, p.contiguous);
  const { mask, changed } = applyRegion(base, region, mode);
  if (!changed) {
    useUi.setState({ wand: null });
    return { title: S.wandNothing, tone: 'info' };
  }
  const baseRef = token.mask;
  const id = await commitMask(token.id, maskIsEmpty(mask) ? null : mask);
  useUi.setState({ wand: { tokenId: token.id, x, y, mode, base: baseRef, result: id } });
  const r = changed / (mask.width * mask.height);
  return { title: mode === 'add' ? S.wandAdded(pct(r)) : S.wandRemoved(pct(r)), tone: 'success' };
}

/** 改了容許度或「只選相連的」：從魔術棒上次點的地方重新選（遮罩被別的動作改掉時不做事） */
export async function retuneWand(final = true): Promise<void> {
  const seed = useUi.getState().wand;
  const token = currentToken();
  if (!seed || !token?.image || token.id !== seed.tokenId) return;
  if ((token.mask?.id ?? null) !== seed.result) {
    useUi.setState({ wand: null });
    return;
  }
  const work = peekImageWork(token.image.id);
  if (!work) return;
  const size = maskSizeFor(token.image);
  const base = seed.base ? await loadMask(seed.base) : emptyMask(size.width, size.height);
  if (!base) return;
  const p = prefsNow();
  const { region } = wandRegion(work.work, seed.x, seed.y, p.tolerance, p.contiguous);
  const { mask } = applyRegion(base, region, seed.mode);
  if (!final) {
    /* 拖滑桿中：只換預覽（放開才存成一步） */
    useUi.setState((u) => ({
      liveMask: { tokenId: token.id, mask, version: (u.liveMask?.version ?? 0) + 1 },
    }));
    return;
  }
  const id = await commitMask(token.id, maskIsEmpty(mask) ? null : mask);
  useUi.setState({ liveMask: null });
  const now = useUi.getState().wand;
  if (now === seed) useUi.setState({ wand: { ...seed, result: id } });
}

/** 遮罩的整體修改：清除、反轉、擴大、縮小、全部選取 */
export async function changeMask(
  kind: 'clear' | 'invert' | 'grow' | 'shrink' | 'fill',
): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return { title: S.noImageYet, tone: 'warning' };
  const base = await currentMask(token);
  if (!base) return null;
  useUi.setState({ wand: null });
  if (kind === 'clear') {
    if (!token.mask) return null;
    await commitMask(token.id, null);
    return { title: S.cleared, tone: 'info' };
  }
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  const next =
    kind === 'invert'
      ? invertMask(base, work?.work ?? null)
      : kind === 'fill'
        ? filledMask(base.width, base.height)
        : morphMask(base, kind === 'grow');
  await commitMask(token.id, maskIsEmpty(next) ? null : next);
  return null;
}

/**
 * 讀入遮罩圖（拉伸到圖片的範圍；有透明的用透明度、否則用亮度）
 * 選檔、拖放、貼上：這段工作登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10）。
 */
export function loadMaskFile(file: File): Promise<BatchNotice> {
  return pageImageSaves().track(loadMaskFileNow(file));
}

async function loadMaskFileNow(file: File): Promise<BatchNotice> {
  const token = currentToken();
  if (!token?.image) return { title: S.noImageYet, tone: 'warning' };
  const size = maskSizeFor(token.image);
  try {
    const rgba = await imageRgbaAt(file, size.width, size.height);
    const mask = maskFromImage(rgba);
    await commitMask(token.id, maskIsEmpty(mask) ? null : mask);
    useUi.setState({ wand: null });
    return { title: S.maskLoaded, tone: 'success' };
  } catch {
    return { title: S.maskLoadFailed, description: file.name, tone: 'danger' };
  }
}

export function selectionText(mask: Mask | null): string {
  const r = selectedRatio(mask);
  return r > 0 ? S.selectedRatio(pct(r)) : S.selectedNone;
}

/* ---------- 匯出 ---------- */

/** 匯出一個棋子要用的東西都讀好（圖片、遮罩、質感、自訂外框與遮罩、字型），算出邊距 */
export async function prepareToken(
  token: TokenItem,
  look: Look,
  badge?: string | null,
): Promise<{ src: RenderSources; pad: number } | null> {
  if (!token.image) return null;
  const work = await loadImageWork(token.image);
  if (!work) return null;
  const mask = token.mask
    ? (peekMask(token.mask.id) ?? (await loadMask(token.mask)) ?? null)
    : null;
  const texture = await ensureTexture(look.texture, look.texSeed).catch(() => null);
  /* 去光暈：出框用扣掉背景色的那一份圖片 */
  const popImage =
    mask && token.popOn && token.halo ? haloImage(token.image.id, work, mask, token.halo) : null;
  const custom = docNow().custom;
  const frameImg =
    look.frame === 'custom' && custom.frame
      ? ((await assets.bitmap(custom.frame.id).catch(() => undefined)) ?? null)
      : null;
  const customMask = custom.mask ? await loadCustomMask(custom.mask.id) : null;
  const text = `${labelText(look, token)}${badgeText(look, token, badge)}`;
  if (text && look.font.family)
    await ensureFont(look.font.family, look.font.weight, text).catch(() => false);
  return {
    src: {
      image: work.bitmap,
      size: token.image,
      popMask: mask && token.popOn ? softMaskCanvas(mask, look.feather) : null,
      texture,
      customFrame: frameImg,
      customFrameId: custom.frame?.id ?? null,
      customMask,
      popImage,
    },
    pad: tokenPad(look, token, mask),
  };
}

export const MIME: Record<ExportFormat, string> = { png: 'image/png', webp: 'image/webp' };

export interface RenderBlobOptions {
  /** 徽章換成這個（編號組） */
  badge?: string | null;
  /** 把設定嵌進 PNG */
  embed?: boolean;
}

/** 嵌進 PNG 的內容：外觀、棋子的設定、原圖與遮罩 */
async function embedFor(
  token: TokenItem,
  look: Look,
  badge: string | null | undefined,
  png: Uint8Array,
): Promise<Uint8Array> {
  if (!token.image) return png;
  const img = await assets.get(token.image.id);
  if (!img) return png;
  const maskBlob = token.mask ? await assets.get(token.mask.id) : undefined;
  return embedInPng(png, {
    look,
    token: {
      name: token.name,
      badge: badge ?? token.badge,
      view: token.view,
      popOn: token.popOn,
      adjust: token.adjust,
      ...(token.halo && token.mask ? { halo: token.halo } : {}),
      ...(token.hide ? { hide: token.hide } : {}),
    },
    image: {
      name: token.image.name,
      type: img.type || 'image/png',
      bytes: new Uint8Array(await img.arrayBuffer()),
    },
    mask:
      token.mask && maskBlob
        ? {
            width: token.mask.width,
            height: token.mask.height,
            bytes: new Uint8Array(await maskBlob.arrayBuffer()),
          }
        : null,
  });
}

/** 一個棋子的圖檔 */
export async function renderTokenBlob(
  token: TokenItem,
  look: Look,
  N: number,
  format: ExportFormat,
  { badge, embed = false }: RenderBlobOptions = {},
): Promise<Blob> {
  /* 畫完之前這張大圖不會被放掉 */
  const unpin = token.image ? pinImage(token.image.id) : () => undefined;
  try {
    const prep = await prepareToken(token, look, badge);
    if (!prep) throw new Error('no image');
    const canvas = renderTokenCanvas(
      { N, pad: prep.pad, look, token, cacheFrame: N <= 1024, badge },
      prep.src,
    );
    unpin();
    const blob = await canvasToBlob(canvas, MIME[format], format === 'webp' ? 0.95 : undefined);
    if (!embed || format !== 'png') return blob;
    const bytes = await embedFor(token, look, badge, new Uint8Array(await blob.arrayBuffer()));
    return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/png' });
  } finally {
    unpin();
    if (N > 1024) releaseScratch();
  }
}

/** 一張一張畫好打包成 ZIP（每張之間讓畫面喘口氣）；onProgress(i, n) */
export async function zipTokens(
  jobs: readonly ZipJob[],
  look: Look,
  N: number,
  format: ExportFormat,
  embed: boolean,
  onProgress?: (i: number, n: number) => void,
): Promise<Blob> {
  const used = new Set<string>();
  const entries: { name: string; data: Uint8Array }[] = [];
  for (const [i, job] of jobs.entries()) {
    onProgress?.(i + 1, jobs.length);
    const blob = await renderTokenBlob(job.token, look, N, format, { badge: job.badge, embed });
    entries.push({
      name: uniqueFileName(job.name, used),
      data: new Uint8Array(await blob.arrayBuffer()),
    });
    /* 畫完就放掉這張大圖（目前的棋子留著） */
    if (job.token.image) releaseImageWork(job.token.image.id);
    await new Promise((r) => setTimeout(r, 0));
  }
  const bytes = await zipFiles(
    entries.map((e) => ({ ...e, level: 0 })),
    {},
  );
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}

/* ---------- 自訂外框、自訂遮罩、自動配色 ----------。
 * 選檔、拖放、貼上：這段工作登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10）。
 */

export function loadCustomFrame(file: File): Promise<BatchNotice> {
  return pageImageSaves().track(loadCustomFrameNow(file));
}

async function loadCustomFrameNow(file: File): Promise<BatchNotice> {
  try {
    const r = await storeImage(file);
    const bmp = await assets.bitmap(r.ref.id);
    if (!bmp) throw new Error('decode');
    const inner = Math.round(Math.max(30, Math.min(100, detectInner(bmp) * 100)));
    setCustomFrame(r.ref, inner);
    return {
      title: S.customFrameLoaded(inner),
      tone: r.persisted ? 'success' : 'warning',
      description: r.persisted ? undefined : S.imageNotSaved,
    };
  } catch {
    return { title: S.readFailed(file.name), tone: 'danger' };
  }
}

export function loadCustomMaskFile(file: File): Promise<BatchNotice> {
  return pageImageSaves().track(loadCustomMaskFileNow(file));
}

async function loadCustomMaskFileNow(file: File): Promise<BatchNotice> {
  try {
    const r = await storeImage(file);
    const c = await loadCustomMask(r.ref.id);
    if (!c) throw new Error('decode');
    setCustomMask(r.ref);
    return {
      title: S.customMaskLoaded,
      tone: r.persisted ? 'success' : 'warning',
      description: r.persisted ? undefined : S.imageNotSaved,
    };
  } catch {
    return { title: S.readFailed(file.name), tone: 'danger' };
  }
}

/** 自動配色：從目前棋子的圖片挑外框色或第二色（每按一次換下一個候選） */
export async function autoPickColor(kind: 'frame' | 'accent'): Promise<BatchNotice | null> {
  const token = currentToken();
  if (!token?.image) return { title: S.noImageYet, tone: 'warning' };
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  if (!work) return { title: S.imageMissing, tone: 'danger' };
  const look = docNow().look;
  const seed = useUi.getState().autoSeed;
  useUi.setState({ autoSeed: seed + 1 });
  const main = look.colorMode === 'gradient' ? look.g1 : look.color;
  const hex = autoColor(work.work, kind, main, kind === 'frame' ? main : look.accent, seed);
  if (!hex) return { title: S.autoColorNone, tone: 'warning' };
  edit((d) => {
    if (kind === 'frame') {
      d.look.colorMode = 'solid';
      d.look.color = hex;
      d.look.colorKey = 'custom';
    } else {
      d.look.accent = hex;
      d.look.accentOn = true;
    }
  });
  return null;
}

/* ---------- 配合外框調整圖片的顏色 ---------- */

/**
 * 配合外框調整圖片的顏色（token-workshop 的 Match picture colour to ring；規格 F95）：外框（128 px、目前的邊距）
 * 與圖片的平均飽和度比 → 目前棋子的飽和度（100＋原作的值 %，−30～30）；亮度不動。一步復原。
 */
export async function matchPictureToRing(): Promise<BatchNotice> {
  const token = currentToken();
  if (!token?.image) return { title: S.noImageYet, tone: 'warning' };
  const work = peekImageWork(token.image.id) ?? (await loadImageWork(token.image));
  if (!work) return { title: S.imageMissing, tone: 'danger' };
  const look = docNow().look;
  const texture = await ensureTexture(look.texture, look.texSeed).catch(() => null);
  const custom = docNow().custom;
  const frameImg =
    look.frame === 'custom' && custom.frame
      ? ((await assets.bitmap(custom.frame.id).catch(() => undefined)) ?? null)
      : null;
  const ring = frameLayers(look, geom(128, tokenPad(look, token)), texture, false, {
    image: frameImg,
    id: custom.frame?.id ?? null,
  }).frame;
  const sat = 100 + ringMatchSat(meanLumSat(ring).s, meanLumSat(work.bitmap).s);
  editToken(token.id, (t) => {
    t.adjust = { ...t.adjust, sat };
  });
  return { title: S.matchRingDone(sat), description: S.matchRingDoneHint, tone: 'success' };
}

/* ---------- 參考圖 ---------- */

/** 讀入參考圖（存進資產庫；記在偏好裡） */
export async function loadRefImage(file: File): Promise<BatchNotice> {
  try {
    const r = await storeImage(file);
    setPrefs({ refImage: r.ref.id, refKind: 'custom' });
    return { title: S.refLoaded, tone: 'success' };
  } catch {
    return { title: S.readFailed(file.name), tone: 'danger' };
  }
}

/** 名單裡的棋子照匯出的樣子畫成參考圖（eidolon-ui 的「當參考」） */
export async function tokenAsRef(token: TokenItem): Promise<BatchNotice> {
  try {
    const blob = await renderTokenBlob(token, docNow().look, 1024, 'png');
    if (token.image) releaseImageWork(token.image.id);
    const r = await storeImage(new File([blob], 'reference.png', { type: 'image/png' }));
    setPrefs({ refImage: r.ref.id, refKind: 'custom' });
    return { title: S.refFromToken(tokenBaseName(token) || S.untitled), tone: 'success' };
  } catch {
    return { title: S.exportFailed, tone: 'danger' };
  }
}
