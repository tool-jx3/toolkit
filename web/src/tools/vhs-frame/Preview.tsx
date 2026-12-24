/**
 * 預覽區（規格 1.6、1.7）：預覽模式（錄影帶／GIF 動畫）、舞台（直接拖曳、縮放照片）、播放列、共用的匯出區。
 * - 錄影帶：一直在播（0～58 秒一輪、每 1/24 秒一格）；PNG 存目前這一格。播放中、拖曳與縮放照片時以畫面顯示的大小
 *   （含 devicePixelRatio，最多 1280 寬）畫，暫停而且沒在操作時以 PNG 的大小畫（暫停時的預覽＝下載的 PNG）。
 * - GIF 動畫：以動畫的大小畫出跟匯出一樣的影格（預設 24 格；場景依序換、字幕逐字打出、開場與收尾）。
 * 合成好的照片層依「照片、位置、比例、寬度、調色」快取（最近 4 份），切換預覽模式、播放與暫停不重新縮照片。
 * 畫一格比一格的時間還久時少畫幾格（播放的時間照走），主執行緒不被佔滿；停下來時一定畫到最新的狀態。
 */

import { Loader2 } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { create } from 'zustand';
import { useAssetImage } from '@/core/assets';
import { uniformFrames } from '@/core/timeline';
import {
  cn,
  ExportPanel,
  type ExportPanelHandle,
  type ExportSettings,
  Field,
  Notice,
  Segmented,
  Select,
  Stage,
  Toggle,
  Transport,
  usePlayback,
  usePlaybackFrame,
  useStageView,
  useWebpSupport,
} from '@/ui';
import { SampleCover } from '@/ui/SampleCover';
import type { Shot } from './camera';
import { digitalFrameAt } from './digital';
import { type DigitalCamera, openDigitalCamera } from './digitalClient';
import {
  composeLook,
  masterFor as composeMaster,
  digitalTimes,
  type ExportJob,
  type FrameSource,
  outputSize,
  renderAnimFrame,
  renderInto,
  renderSteps,
  runExport,
} from './exporter';
import { fontLoads, useEnsureFonts, useFontTick } from './fonts';
import {
  ANIM_SIZES,
  animPlan,
  animSize,
  EXPORT_FORMATS,
  type ExportFormat,
  GIF_COLOR_OPTIONS,
  GIF_COLORS,
  GIF_STEP,
  gifFrameAt,
  gifFrameTime,
  heightFor,
  KEY_STEP,
  KEY_STEP_BIG,
  KEY_ZOOM,
  masterWidthFor,
  type PhotoView,
  PNG_WIDTHS,
  panView,
  pngSize,
  SCREEN_W,
  screenSize,
  TAPE_FPS,
  TAPE_LOOP,
  tapeFrameTime,
  WHEEL_ZOOM,
  wheelPixels,
  zoomViewAt,
} from './model';
import { type Master, placePhoto, VhsRenderer } from './render';
import { isFresh, loadSample } from './sample';
import samplePicture from './sample.webp';
import {
  assets,
  COMPARE_RANGE,
  docNow,
  dropMissingPhoto,
  edit,
  gesture,
  type PreviewMode,
  prefsNow,
  setPrefs,
  setView,
  useDoc,
  useMissingPhoto,
  usePrefs,
  WHEEL_MERGE_MS,
} from './store';
import { S } from './strings';
import { nextTask } from './tasks';

const PREVIEW_MODES: readonly PreviewMode[] = ['tape', 'gif'];

/** 照片層的快取份數 */
const MASTER_CACHE = 4;
/** 拖曳、滾輪、方向鍵停下來多久之後改回全尺寸（毫秒） */
const SETTLE_MS = 250;
/** 一格的時間（毫秒）：畫一格比這個久時少畫幾格 */
const FRAME_MS = 1000 / TAPE_FPS;
/** 數位攝影等了多久才顯示「處理中」（毫秒；很快就算好時不閃一下） */
const BUSY_DELAY_MS = 200;
/** 播放中數位攝影多要後面幾格（約 1/3 秒；Worker 先算起來） */
const lookahead = (fps: number) => Math.max(2, Math.ceil(fps / 3));

/** 回報畫面在螢幕上的寬（CSS px＝內容寬 × 顯示倍率；錄影帶與 GIF 動畫都是填滿同一個舞台，換模式時差不多） */
function ScaleProbe({ onWidth }: { onWidth: (cssWidth: number) => void }) {
  const view = useStageView();
  const css = view ? view.width * view.scale : 0;
  useEffect(() => {
    if (css > 0) onWidth(css);
  }, [css, onWidth]);
  return null;
}

/** 「錄影帶」目前的那一格與是否在播（PNG 的說明用；每 1/24 秒更新一次） */
const useTapeClock = create<{ t: number; playing: boolean }>(() => ({ t: 0, playing: false }));

/** 數位攝影在 Worker 裡算、預覽還沒有這一格（2026-12-09）：on＝在等；done／total＝這一段算到第幾格 */
const useDigitalBusy = create<{ on: boolean; done: number; total: number }>(() => ({
  on: false,
  done: 0,
  total: 0,
}));

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface ScreenHandle {
  /** 播放／暫停目前的預覽 */
  toggle: () => void;
  /** 回到開頭：暫停並停在第一格（目前的預覽） */
  rewind: () => void;
  /** 焦點移到畫面（重設位置之後） */
  focus: () => void;
  /** 「錄影帶」目前這一格的 t（PNG 用） */
  tapeT: () => number;
  /** 預覽已經算好的數位攝影的格（匯出 PNG 時先拿來用，不必再算；2026-12-09） */
  cachedShot: (key: string, n: number) => Shot | undefined;
  /** 停在某個時間（測試、對等驗證用）；mode 不給時是目前的預覽 */
  seek: (t: number, mode?: PreviewMode) => void;
  state: () => {
    mode: PreviewMode;
    t: number;
    playing: boolean;
    drawn: number;
    /** 合成了幾次照片層（快取沒中的次數） */
    composed: number;
    /** 目前是不是以顯示的大小畫（播放中或操作中） */
    live: boolean;
    /** 「GIF 動畫」的格數 */
    frames: number;
  };
}

/* ---------- 畫面（舞台＋播放列） ---------- */

function Screen({ mode, ref }: { mode: PreviewMode; ref: Ref<ScreenHandle> }) {
  const s = useDoc((st) => st.data);
  const animIndex = usePrefs((p) => p.data.animSize);
  const pngIndex = usePrefs((p) => p.data.pngSize);
  const tapePaused = usePrefs((p) => p.data.tapePaused);
  const compare = usePrefs((p) => p.data.compare);
  const compareAt = usePrefs((p) => p.data.compareAt);
  /* 動畫的安排（長度、場景、開場、收尾） */
  const plan = useMemo(() => animPlan(s), [s]);
  const photo = useAssetImage(assets, s.photo?.id);
  const loads = useMemo(() => fontLoads(s), [s]);
  useEnsureFonts(loads);
  const tick = useFontTick();
  const renderer = useMemo(() => new VhsRenderer(), []);
  /* 分段畫（暫停時的 Screen Loop）用另一組中間畫布：分段之間別的畫圖不會蓋到它的 */
  const jobRenderer = useMemo(() => new VhsRenderer(), []);
  const lastFrame = useRef<HTMLCanvasElement | null>(null);

  /* 舞台上的大小（內容座標）：錄影帶＝畫面（1280 寬）、GIF 動畫＝動畫的大小；暫停的錄影帶以 PNG 的大小畫 */
  const size = mode === 'tape' ? screenSize(s.aspect) : animSize(s.aspect, animIndex);
  const png = pngSize(s.aspect, pngIndex);
  const bitmap = photo.bitmap && s.photo ? photo.bitmap : null;

  /* 操作中（拖曳、捏合、滾輪、方向鍵）：停下來 SETTLE_MS 之後才算結束 */
  const [interacting, setInteracting] = useState(false);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const poke = (hold = false) => {
    setInteracting(true);
    if (settle.current) clearTimeout(settle.current);
    settle.current = hold ? null : setTimeout(() => setInteracting(false), SETTLE_MS);
  };
  useEffect(
    () => () => {
      if (settle.current) clearTimeout(settle.current);
    },
    [],
  );
  const [shownWidth, setShownWidth] = useState(640);
  const onWidth = useCallback((v: number) => setShownWidth(v), []);

  /*
   * 播放：錄影帶與 GIF 動畫各一條時間軸；只有目前的模式在播。
   * 時間不進 React 的 state：畫面訂閱目前模式的時鐘，換格時才畫（整個畫面不會每格重新 render）。
   */
  const tapePrefs = useRef(prefsNow());
  const tape = usePlayback({
    duration: TAPE_LOOP,
    loop: true,
    autoPlay: tapePrefs.current.tapePaused ? false : undefined,
  });
  const gif = usePlayback({
    duration: plan.total * GIF_STEP,
    loop: true,
    autoPlay: false,
  });
  const pb = useRef({ tape, gif });
  pb.current = { tape, gif };
  const active = mode === 'tape' ? tape : gif;
  /*
   * 錄影帶播放中（或照上次的設定馬上要接著播：切回錄影帶、開頁自動播放的第一格）、操作中：
   * 以顯示的大小畫（含 devicePixelRatio，最多 PNG 的大小）。暫停（記在 prefs）而且沒在操作時才畫全尺寸。
   */
  const live =
    mode === 'tape' && (tape.playing || interacting || (!tapePaused && !reducedMotion()));
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const liveW = Math.min(SCREEN_W, Math.max(64, Math.ceil(shownWidth * dpr)));
  const target =
    mode === 'tape' ? (live ? { width: liveW, height: heightFor(liveW, s.aspect) } : png) : size;
  /* 暫停的錄影帶＝PNG：照片層以 PNG 的寬合成 */
  const masterRes = mode === 'tape' && !live ? png.width : masterWidthFor(target.width);

  /*
   * 照片層的快取（照片、位置、比例、寬度、調色與反轉；最近 MASTER_CACHE 份）。
   * 數位攝影開著時，照片層每一格不同：鍵加上數位攝影的設定與第幾格。
   */
  const masters = useRef(new Map<string, Master>());
  const composed = useRef(0);
  /** 這一次畫的數位攝影是不是要的那一格（播放中、操作中先用最近算好的格時 false：照片層不放進快取） */
  const exactShots = useRef(true);
  const masterKey = (res: number, t: number): string | null => {
    if (!bitmap || !s.photo) return null;
    const v = s.view;
    const look = composeLook(s);
    const dg = s.digital.on
      ? `|${JSON.stringify(s.digital)}|${digitalFrameAt(t, s.digital.fps)}`
      : '';
    return `${s.photo.id}|${s.aspect}|${v.zoom}|${v.x}|${v.y}|${res}|${look.tone}|${look.brightness}|${look.saturation}|${look.flip}${dg}`;
  };
  const masterFor = (res: number, t: number): Master | null => {
    const key = masterKey(res, t);
    if (!key || !bitmap) return null;
    const cache = masters.current;
    const hit = cache.get(key);
    if (hit) {
      cache.delete(key);
      cache.set(key, hit);
      return hit;
    }
    const m = composeMaster(renderer, s, bitmap, res, t);
    if (!m) return null;
    composed.current++;
    if (!exactShots.current) return m;
    cache.set(key, m);
    while (cache.size > MASTER_CACHE) cache.delete(cache.keys().next().value as string);
    return m;
  };

  /*
   * 數位攝影在 Worker 裡算（2026-12-09，規格 F114、D55）：要用時才開 Worker（離開頁面時結束）。
   * 暫停時等要的格算好才畫（保留上一張、顯示「處理中」）；播放中、操作中先用最近算好的格畫（簡化的預覽），算好了再畫。
   * 改了設定、時間就換成新的要求（Worker 在格與格之間停下舊的；舊的結果不會畫上去：畫的永遠是目前的設定與時間）。
   */
  const cameraBox = useRef<DigitalCamera | null>(null);
  /** 目前在等的格（攝影機的鍵、第幾格；draft＝播放中、操作中） */
  const digitalWait = useRef<{ key: string; ns: number[]; draft: boolean } | null>(null);
  const onDigital = useRef(() => {});
  const digitalCamera = (): DigitalCamera | null => {
    let cam = cameraBox.current;
    if (!cam) {
      cam = openDigitalCamera();
      cameraBox.current = cam;
      cam.subscribe(() => onDigital.current());
    }
    return cam.broken ? null : cam;
  };
  useEffect(
    () => () => {
      cameraBox.current?.close();
      cameraBox.current = null;
      useDigitalBusy.setState({ on: false, done: 0, total: 0 });
    },
    [],
  );
  const showBusy = () => {
    const w = digitalWait.current;
    const cam = cameraBox.current;
    const on = !!w && !!cam && !cam.broken && !w.ns.every((n) => cam.has(w.key, n));
    const p = on ? cam?.progress : null;
    useDigitalBusy.setState({ on, done: p?.done ?? 0, total: p?.total ?? 0 });
  };
  /**
   * 這一格（時間 t）要用的數位攝影的格：'ready'＝都有了（或不用數位攝影、Worker 不能用：在主執行緒算）；
   * 'draft'＝播放中、操作中還沒算好，先用最近算好的格；'wait'＝還沒有可以畫的（保留上一張，算好再畫）。
   */
  const prepareDigital = (t: number, draft: boolean): 'ready' | 'draft' | 'wait' => {
    renderer.setShots(null);
    jobRenderer.setShots(null);
    exactShots.current = true;
    digitalWait.current = null;
    if (!s.digital.on || !bitmap || !s.photo) {
      showBusy();
      return 'ready';
    }
    const cam = digitalCamera();
    if (!cam) {
      showBusy();
      return 'ready';
    }
    const ref = renderer.cameraRef(bitmap, s.photo, s.view, s.aspect, s.flip, s.digital);
    /* 照片層已經在快取裡的不必再要 */
    const ns = [
      ...new Set(
        digitalTimes(s, t, draft)
          .filter((x) => !(x.master && masters.current.has(masterKey(masterRes, x.t) ?? '')))
          .map((x) => digitalFrameAt(x.t, s.digital.fps)),
      ),
    ];
    if (!ns.length) {
      showBusy();
      return 'ready';
    }
    const all = cam.request(ref, ns, {
      ahead: active.playing ? lookahead(s.digital.fps) : 0,
    });
    /* 畫的這一次用的格先拿出來（之後被快取丟掉也不影響；Screen Loop 分段畫的途中也是這幾格） */
    const shots = new Map<number, Shot>();
    for (const n of ns) {
      const shot = cam.frame(ref.key, n) ?? (draft ? cam.nearest(ref.key, n) : undefined);
      if (shot) shots.set(n, shot);
    }
    let result: 'ready' | 'draft' | 'wait' = 'wait';
    if (shots.size === ns.length) {
      const lookup = (key: string, n: number) => (key === ref.key ? shots.get(n) : undefined);
      renderer.setShots(lookup);
      jobRenderer.setShots(lookup);
      result = all ? 'ready' : 'draft';
      exactShots.current = all;
    }
    if (result !== 'ready') digitalWait.current = { key: ref.key, ns, draft };
    showBusy();
    return result;
  };

  /* 開頁：回到上次的時間 */
  useEffect(() => {
    pb.current.tape.onTimeChange(tapePrefs.current.tapeTime);
  }, []);

  /* 換預覽模式：另一條停下來；GIF 動畫自動播，錄影帶照上次的播放／暫停 */
  useEffect(() => {
    const { tape: tp, gif: gf } = pb.current;
    if (mode === 'gif') {
      tp.pause();
      if (!reducedMotion()) gf.play();
    } else {
      gf.pause();
      if (!prefsNow().tapePaused && !reducedMotion()) tp.play();
    }
  }, [mode]);

  /* 錄影帶的播放／暫停與時間記在 prefs（暫停時才記時間） */
  const tapePlaying = (playing: boolean) => {
    if (playing) pb.current.tape.play();
    else pb.current.tape.pause();
    setPrefs({ tapePaused: !playing, tapeTime: tapeFrameTime(pb.current.tape.clock.time) });
  };
  /* 播放列的拖曳、←／→：算操作中（以顯示的大小畫，停下來之後才畫全尺寸） */
  const tapeSeek = (t: number) => {
    poke();
    pb.current.tape.onTimeChange(t);
    if (!pb.current.tape.playing) setPrefs({ tapeTime: tapeFrameTime(t) });
  };
  /* 關掉循環、播到最後停下來：記成暫停（之後畫全尺寸） */
  const stopAtEnd = useCallback(
    (t: number) => {
      if (
        mode === 'tape' &&
        !tape.playing &&
        !tape.loop &&
        t >= TAPE_LOOP - 1e-6 &&
        !prefsNow().tapePaused
      )
        setPrefs({ tapePaused: true, tapeTime: tapeFrameTime(t) });
    },
    [mode, tape.playing, tape.loop],
  );
  usePlaybackFrame(tape.clock, stopAtEnd);

  /* 目前要畫的那一格（錄影帶：1/24 秒一格；GIF 動畫：第幾格） */
  const frameKeyOf = useCallback(
    (t: number) => (mode === 'tape' ? tapeFrameTime(t) : gifFrameAt(t, plan.total)),
    [mode, plan.total],
  );
  const tapePlayingNow = tape.playing;
  const toTapeClock = useCallback(
    (t: number) => useTapeClock.setState({ t: tapeFrameTime(t), playing: tapePlayingNow }),
    [tapePlayingNow],
  );
  usePlaybackFrame(tape.clock, toTapeClock);

  /*
   * 畫：播放中、操作中畫一格比一格的時間（1/24 秒）還久時，休息同樣長的時間才畫下一格（主執行緒不被佔滿）；
   * 停下來時一定畫到最新的狀態。設定、大小改變時在畫面更新之前畫（layout effect）：換大小時畫布會被清空，不會閃一下空白。
   * 播放中換格時由時鐘的訂閱直接畫（不重新 render）；暫停中改時間（拖時間軸、方向鍵）照以前重新 render 再畫
   * （操作中、暫停的狀態和時間一起生效）。和以前一樣，每次重畫先取消還沒畫完的分段（Screen Loop）。
   */
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const nextAllowed = useRef(0);
  const drawn = useRef(0);
  /** 上一次要畫的那一格（換格才畫）與取消還沒畫完的分段 */
  const lastKey = useRef<number | null>(null);
  const cancelJob = useRef<(() => void) | null>(null);
  const moving = active.playing || interacting;
  const paint = (frameKey: number) => {
    cancelJob.current?.();
    cancelJob.current = null;
    lastKey.current = frameKey;
    const c = canvas.current;
    if (!c) return;
    if (moving && performance.now() < nextAllowed.current) return;
    const start = performance.now();
    const src: FrameSource = {
      photo: bitmap,
      res: masterRes,
      master: (t) => masterFor(masterRes, t),
      /* 播放中、操作中：簡化的預覽（NTSC 以一半的解析度、Screen Loop 最多 3 層）；停下來之後照設定畫 */
      draft: live || (mode === 'gif' && moving),
    };
    const loopOn = s.loop.on && !!bitmap && !!s.photo;
    const digitalOn = s.digital.on && !!bitmap && !!s.photo;
    /*
     * 畫好之後：比較原圖（只在預覽上，匯出不經過這裡）、記下畫了哪一格；留一份（Screen Loop 分段畫、數位攝影等算好時，
     * 換了大小的畫布會被清空，先拿它放大蓋上；2026-12-09 起每次都留，打開 Screen Loop、數位攝影時不會拿到很久以前的那一張）
     */
    const done = () => {
      if (compare && bitmap && s.photo) paintOriginal(c, bitmap, s, compareAt);
      drawn.current++;
      c.dataset.frame = String(frameKey);
      c.dataset.busy = 'false';
      c.removeAttribute('aria-busy');
      keepFrame(lastFrame, c);
    };
    /* 數位攝影的格還沒算好（暫停）：保留上一張（換了大小時畫布被清空，先拿上一張放大蓋上），算好再畫 */
    const shotState = prepareDigital(
      mode === 'tape' ? frameKey : gifFrameTime(frameKey),
      !!src.draft,
    );
    if (shotState === 'wait') {
      const g = c.getContext('2d');
      const kept = lastFrame.current;
      if (g && kept && (kept.width !== c.width || kept.height !== c.height))
        g.drawImage(kept, 0, 0, c.width, c.height);
      delete c.dataset.frame;
      c.dataset.busy = 'true';
      c.setAttribute('aria-busy', 'true');
      nextAllowed.current = 0;
      return;
    }
    if ((loopOn || digitalOn) && !src.draft) {
      /*
       * Screen Loop 照設定的層數（暫停、停止操作之後）：一格要好幾百毫秒，在另一張畫布上分段畫、每一段之間讓出主執行緒，
       * 畫好才換上（先把上一張放大蓋上：換大小時畫布會被清空）。改了設定、時間就取消重畫。
       * 數位攝影（2026-12-09）也這樣畫：照片層（每一格重做）和這一格分成兩段。
       */
      const g = c.getContext('2d');
      if (g && lastFrame.current) g.drawImage(lastFrame.current, 0, 0, c.width, c.height);
      const off = freshCanvas(c.width, c.height);
      const steps = renderSteps(
        jobRenderer,
        off,
        s,
        src,
        frameKey,
        mode === 'gif' ? frameKey : undefined,
      );
      let cancelled = false;
      c.dataset.busy = 'true';
      /* 數位攝影：畫好之前不說畫好了哪一格（改了設定、時間還是同一格時，等的人才不會拿到上一張） */
      if (digitalOn) delete c.dataset.frame;
      void (async () => {
        for (;;) {
          if (cancelled) return;
          if (steps.next().done) break;
          await nextTask();
        }
        if (cancelled || !g) return;
        swapIn(c, off);
        nextAllowed.current = 0;
        done();
      })();
      cancelJob.current = () => {
        cancelled = true;
      };
      return;
    }
    /*
     * 錄影帶暫停、停止操作之後（2026-12-10，規格 D58）：也在一張新的畫布上畫好再整張換上，和匯出的 PNG（新的畫布）逐像素相同（F44）。
     * 直接畫在看得到的畫布上時，它畫過之前的格（暗角、玻璃反光的漸層）之後，螢光粉遮罩會差 1 階、再被亮度補償與光暈帶開（見 freshCanvas）。
     * 播放中、操作中照舊直接畫（以顯示的大小，本來就不等於 PNG）。GIF 動畫模式照舊直接畫：動畫的匯出整段重用一張畫布，
     * 第 2 格以後也是畫在畫過前一格的畫布上，直接畫才和匯出的那幾格相同（F40；D58）。
     */
    const out = src.draft || mode !== 'tape' ? c : freshCanvas(c.width, c.height);
    if (mode === 'tape') renderInto(renderer, out, s, src, frameKey);
    else renderAnimFrame(renderer, out, s, src, plan, frameKey);
    if (out !== c) swapIn(c, out);
    const end = performance.now();
    const cost = end - start;
    nextAllowed.current = cost > FRAME_MS ? end + cost : 0;
    done();
  };
  const paintNow = useRef(paint);
  paintNow.current = paint;
  const playingNow = useRef(active.playing);
  playingNow.current = active.playing;
  /* 數位攝影：Worker 送來要的格（或 Worker 出錯，改在主執行緒算）就照目前的設定與時間重畫；播放中的簡化預覽交給下一格 */
  onDigital.current = () => {
    showBusy();
    const w = digitalWait.current;
    const cam = cameraBox.current;
    if (!w || !cam || lastKey.current === null) return;
    const ready = cam.broken || w.ns.every((n) => cam.has(w.key, n));
    const something = w.draft && !ready && w.ns.every((n) => !!cam.nearest(w.key, n));
    if (w.draft && playingNow.current) return;
    if (ready || (something && canvas.current?.dataset.busy === 'true'))
      paintNow.current(lastKey.current);
  };
  /** 暫停中換格：重新 render（layout effect 照目前的時間畫） */
  const [seeks, bumpSeek] = useReducer((n: number) => n + 1, 0);
  /* 設定、大小、播放／操作狀態改變時：照目前的時間畫 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 只用來在字型載好後重畫；paint 依 s、bitmap 等（都列在這裡）
  useLayoutEffect(() => {
    paintNow.current(frameKeyOf(active.clock.time));
    return () => {
      cancelJob.current?.();
      cancelJob.current = null;
    };
  }, [
    seeks,
    mode,
    frameKeyOf,
    active.clock,
    s,
    plan,
    bitmap,
    tick,
    target.width,
    target.height,
    masterRes,
    moving,
    renderer,
    jobRenderer,
    compare,
    compareAt,
  ]);
  /* 換格時才畫：播放中直接畫，暫停中重新 render 再畫（訂閱之前就改了時間的話〔開頁時回到上次的時間〕先補上） */
  useEffect(() => {
    const follow = (t: number) => {
      const k = frameKeyOf(t);
      if (k === lastKey.current) return;
      if (playingNow.current) paintNow.current(k);
      else bumpSeek();
    };
    follow(active.clock.time);
    return active.clock.subscribe(follow);
  }, [active.clock, frameKeyOf]);

  /* 暫停並停在某個時間（錄影帶的暫停與時間一併記進 prefs） */
  const seekPaused = (t: number, m: PreviewMode = mode) => {
    if (m === 'tape') {
      pb.current.tape.pause();
      pb.current.tape.onTimeChange(t);
      setPrefs({ tapePaused: true, tapeTime: tapeFrameTime(t) });
    } else {
      pb.current.gif.pause();
      pb.current.gif.onTimeChange(t);
    }
  };

  useImperativeHandle(ref, () => ({
    toggle: () => {
      if (mode === 'tape') tapePlaying(!pb.current.tape.playing);
      else pb.current.gif.toggle();
    },
    rewind: () => seekPaused(0),
    focus: () => surface.current?.focus(),
    tapeT: () => tapeFrameTime(pb.current.tape.clock.time),
    cachedShot: (key, n) => cameraBox.current?.frame(key, n),
    seek: seekPaused,
    state: () => {
      const p = mode === 'tape' ? pb.current.tape : pb.current.gif;
      return {
        mode,
        t: p.clock.time,
        playing: p.playing,
        drawn: drawn.current,
        composed: composed.current,
        live,
        frames: plan.total,
      };
    },
  }));

  /* ---------- 照片的拖曳、滾輪、捏合、鍵盤（座標換成 1280 寬的畫面 px） ---------- */

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ p: { x: number; y: number }; view: PhotoView } | null>(null);
  const pinch = useRef(0);
  const box = screenSize(s.aspect);

  const toScreen = (clientX: number, clientY: number) => {
    const r = surface.current?.getBoundingClientRect();
    if (!r?.width || !r.height) return { x: 0, y: 0 };
    return {
      x: ((clientX - r.left) / r.width) * box.width,
      y: ((clientY - r.top) / r.height) * box.height,
    };
  };
  const mid = (pts: { x: number; y: number }[]) => ({
    x: (pts[0].x + pts[1].x) / 2,
    y: (pts[0].y + pts[1].y) / 2,
    d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
  });

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const d = docNow();
    if (!d.photo || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    /* 還沒套用的滾輪先套用：不併進這次拖曳 */
    if (!pointers.current.size) {
      flushView();
      gesture.begin();
    }
    poke(true);
    pointers.current.set(e.pointerId, toScreen(e.clientX, e.clientY));
    const pts = [...pointers.current.values()];
    if (pts.length === 1) drag.current = { p: pts[0], view: d.view };
    else if (pts.length === 2) {
      drag.current = null;
      pinch.current = mid(pts).d;
    }
  };
  /*
   * 拖曳、捏合、滾輪：同一個畫面更新裡的多次變更合成一次（每次位置變了都要重新合成照片層、重畫）。
   * 還沒套用的位置記在 pendingView，接著的變更以它為準；放開、按鍵之前先套用。
   */
  const pendingView = useRef<PhotoView | null>(null);
  /* 還沒套用的滾輪：第一下與最後一下的時間（事件的 timeStamp） */
  const pendingWheel = useRef<{ from: number; at: number } | null>(null);
  const viewRaf = useRef(0);
  const currentView = (): PhotoView => pendingView.current ?? docNow().view;
  const flushView = () => {
    if (viewRaf.current) cancelAnimationFrame(viewRaf.current);
    viewRaf.current = 0;
    const v = pendingView.current;
    const w = pendingWheel.current;
    pendingView.current = null;
    pendingWheel.current = null;
    if (!v) return;
    /* 滾輪：連續的滾動看事件的時間併成一步（同一個畫面更新裡的好幾下一起套用：第一下和上一下比）；拖曳、捏合在手勢裡 */
    if (w) useDoc.repeatStep(() => setView(v), { at: w.at, from: w.from, ms: WHEEL_MERGE_MS });
    else setView(v);
  };
  /*
   * 滾輪的一下：連續的滾動看滾輪事件的時間（timeStamp）併成一步，不是處理的時間（2026-12-10）。
   * 還沒套用的那幾下和這一下相隔超過 0.4 秒（主執行緒卡住、排在同一個畫面更新）：先把前面的套用掉，這一下另算
   */
  const noteWheel = (t: number) => {
    const w = pendingWheel.current;
    if (w && t - w.at > WHEEL_MERGE_MS) flushView();
    pendingWheel.current = { from: pendingWheel.current?.from ?? t, at: t };
  };
  const queueView = (v: PhotoView) => {
    pendingView.current = v;
    if (!viewRaf.current) viewRaf.current = requestAnimationFrame(flushView);
  };
  useEffect(
    () => () => {
      if (viewRaf.current) cancelAnimationFrame(viewRaf.current);
    },
    [],
  );

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const d = docNow();
    if (!d.photo) return;
    pointers.current.set(e.pointerId, toScreen(e.clientX, e.clientY));
    const pts = [...pointers.current.values()];
    if (pts.length === 1 && drag.current) {
      const from = drag.current;
      queueView(panView(d.photo, box, from.view, pts[0].x - from.p.x, pts[0].y - from.p.y));
    } else if (pts.length >= 2) {
      const m = mid(pts);
      if (pinch.current > 0)
        queueView(zoomViewAt(d.photo, box, currentView(), m.x, m.y, m.d / pinch.current));
      pinch.current = m.d;
    }
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    flushView();
    const pts = [...pointers.current.values()];
    drag.current = pts.length === 1 ? { p: pts[0], view: docNow().view } : null;
    pinch.current = 0;
    if (!pts.length) {
      gesture.commit();
      poke();
    }
  };

  /* 滾輪：原生的監聽（React 的 wheel 是被動的，擋不住頁面捲動） */
  const boxRef = useRef(box);
  boxRef.current = box;
  /* 滾輪的監聽只掛一次：用到的函式從這裡拿最新的 */
  const wheelOps = useRef({ poke, queueView, currentView, noteWheel });
  wheelOps.current = { poke, queueView, currentView, noteWheel };
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const d = docNow();
      if (!d.photo || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const b = boxRef.current;
      const px = ((e.clientX - r.left) / r.width) * b.width;
      const py = ((e.clientY - r.top) / r.height) * b.height;
      const dy = wheelPixels(e.deltaY, e.deltaMode, window.innerHeight);
      const ops = wheelOps.current;
      ops.poke();
      ops.noteWheel(e.timeStamp);
      ops.queueView(zoomViewAt(d.photo, b, ops.currentView(), px, py, Math.exp(-dy * WHEEL_ZOOM)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    flushView();
    const d = docNow();
    if (!d.photo || e.ctrlKey || e.metaKey || e.altKey) return;
    const step = e.shiftKey ? KEY_STEP_BIG : KEY_STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const mv = moves[e.key];
    let next: PhotoView | null = null;
    if (mv) next = panView(d.photo, box, d.view, mv[0], mv[1]);
    else if (e.key === '+' || e.key === '=')
      next = zoomViewAt(d.photo, box, d.view, box.width / 2, box.height / 2, KEY_ZOOM);
    else if (e.key === '-' || e.key === '_')
      next = zoomViewAt(d.photo, box, d.view, box.width / 2, box.height / 2, 1 / KEY_ZOOM);
    if (!next) return;
    e.preventDefault();
    poke();
    const view = next;
    /* 連按（方向鍵、+／-）看按鍵的時間（timeStamp）併成一步，不是處理的時間 */
    useDoc.repeatStep(() => setView(view), { at: e.timeStamp });
  };

  /* GIF 動畫的影格表（播放列的 ←／→ 逐格） */
  const gifTable = useMemo(() => uniformFrames(plan.total, 1 / GIF_STEP), [plan.total]);

  const v = s.view;
  return (
    <>
      <Stage
        /* 素色：疊在畫面上的透明動畫或整個畫面，預覽不是一張紙（介面質感 D61） */
        surface="plain"
        width={size.width}
        height={size.height}
        fitUpscale
        defaultBackground={{ kind: 'dark' }}
        aria-label={S.previewModeAria[mode]}
        className="shrink-0"
        cover={
          isFresh(s) ? (
            <SampleCover
              src={samplePicture}
              alt="醫院走廊的錄影帶畫面"
              note="這是範例，放進照片就會換掉。"
              onUse={loadSample}
            />
          ) : null
        }
      >
        <ScaleProbe onWidth={onWidth} />
        <div
          ref={surface}
          role="application"
          aria-label={S.screenLabel}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: 畫面可以用方向鍵移動照片、＋／－ 縮放
          tabIndex={0}
          className={cn(
            'size-full outline-none focus-visible:[outline:calc(2px/var(--stage-scale,1))_solid_var(--focus)]',
            /* 有照片時觸控留給拖曳與捏合；沒有照片時照常捲動頁面 */
            s.photo && 'touch-none',
          )}
          style={{ cursor: s.photo ? 'grab' : 'default' }}
          data-testid="vhs-screen"
          data-view={`${v.zoom.toFixed(4)},${v.x.toFixed(4)},${v.y.toFixed(4)}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onKeyDown={onKeyDown}
        >
          <canvas
            ref={canvas}
            width={target.width}
            height={target.height}
            className="block size-full"
            data-testid="vhs-canvas"
            data-mode={mode}
            data-size={`${size.width}x${size.height}`}
            data-live={live ? 'true' : 'false'}
          />
          {compare && s.photo ? <CompareLine at={compareAt} surface={surface} /> : null}
          {s.loop.on && s.photo ? <VanishDot surface={surface} onActive={poke} /> : null}
          {s.digital.on && s.photo ? <DigitalBusy /> : null}
        </div>
      </Stage>
      {mode === 'tape' ? (
        <Transport
          clock={tape.clock}
          duration={tape.duration}
          playing={tape.playing}
          loop={tape.loop}
          onLoopChange={tape.onLoopChange}
          onTimeChange={tapeSeek}
          onPlayingChange={tapePlaying}
          onRestart={() => {
            tapeSeek(0);
            tapePlaying(true);
          }}
          onRewind={() => seekPaused(0, 'tape')}
          fps={TAPE_FPS}
          legend={false}
        />
      ) : (
        <Transport
          clock={gif.clock}
          duration={gif.duration}
          playing={gif.playing}
          loop={gif.loop}
          onLoopChange={gif.onLoopChange}
          onTimeChange={gif.onTimeChange}
          onPlayingChange={gif.onPlayingChange}
          onRestart={gif.onRestart}
          frames={gifTable}
          fps={Math.round(1 / GIF_STEP)}
          legend={false}
        />
      )}
    </>
  );
}

/**
 * 暫停的預覽畫在一張新的畫布上（2026-12-10，規格 5、D58）。Chromium 的畫布填過漸層（每一格最後的暗角與玻璃反光）之後，
 * 之後在它上面以圖樣相乘（螢光粉遮罩）的結果差 1 階，亮度補償與光暈再把差帶開（量到最多 12 階）；
 * 新開的畫布和匯出的 PNG、測試入口畫的逐像素相同。整張換上只是 1:1 的複製（1280 × 960 約 1 ms）。
 */
function freshCanvas(width: number, height: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  return off;
}

/** 畫好的 off 整張換上看得到的畫布（清空再畫上：疊在透明上的 1:1 複製，逐像素相同） */
function swapIn(c: HTMLCanvasElement, off: HTMLCanvasElement): void {
  const g = c.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(off, 0, 0);
}

/** 把畫好的這一格複製到 keep（沒有就建一張） */
function keepFrame(keep: { current: HTMLCanvasElement | null }, c: HTMLCanvasElement): void {
  let k = keep.current;
  if (!k) {
    k = document.createElement('canvas');
    keep.current = k;
  }
  if (k.width !== c.width || k.height !== c.height) {
    k.width = c.width;
    k.height = c.height;
  }
  const g = k.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, k.width, k.height);
  g.drawImage(c, 0, 0);
}

/** 比較原圖：canvas 的右邊（從 at 起）畫上照片的原樣（依位置、左右反轉，沒有任何效果） */
function paintOriginal(
  c: HTMLCanvasElement,
  photo: CanvasImageSource,
  s: ReturnType<typeof docNow>,
  at: number,
): void {
  const g = c.getContext('2d');
  if (!g || !s.photo) return;
  const x = Math.round(c.width * at);
  g.save();
  g.beginPath();
  g.rect(x, 0, c.width - x, c.height);
  g.clip();
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.fillStyle = '#000';
  g.fillRect(x, 0, c.width - x, c.height);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  placePhoto(g, photo, s.photo, s.view, s.aspect, c.width, s.flip);
  g.restore();
}

/** 指標在畫面上的位置（0～1） */
function pointerAt(el: HTMLElement | null, clientX: number, clientY: number) {
  const r = el?.getBoundingClientRect();
  if (!r?.width || !r.height) return { x: 0.5, y: 0.5 };
  return { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height };
}

/** 舞台縮放下維持固定的螢幕大小（px） */
const screenPx = (px: number) => `calc(${px}px / var(--stage-scale, 1))`;

/** 比較原圖的分割線：拖曳或左右方向鍵移動（Shift 移動得多、Home／End 到兩端）；記在瀏覽器（不列入復原） */
function CompareLine({
  at,
  surface,
}: {
  at: number;
  surface: React.RefObject<HTMLDivElement | null>;
}) {
  const clampAt = (v: number) => Math.min(COMPARE_RANGE.max, Math.max(COMPARE_RANGE.min, v));
  const move = (v: number) => setPrefs({ compareAt: Math.round(clampAt(v) * 1000) / 1000 });
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    move(pointerAt(surface.current, e.clientX, e.clientY).x);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const next: Record<string, number> = {
      ArrowLeft: at - step,
      ArrowRight: at + step,
      Home: COMPARE_RANGE.min,
      End: COMPARE_RANGE.max,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    e.stopPropagation();
    move(next[e.key]);
  };
  const pct = Math.round(at * 100);
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute top-0 rounded-sm bg-[rgba(0,0,0,0.6)] text-white"
        style={{
          right: `${100 - pct}%`,
          margin: screenPx(6),
          padding: `${screenPx(1)} ${screenPx(6)}`,
          fontSize: screenPx(12),
        }}
      >
        {S.compareLeft}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute top-0 rounded-sm bg-[rgba(0,0,0,0.6)] text-white"
        style={{
          left: `${pct}%`,
          margin: screenPx(6),
          padding: `${screenPx(1)} ${screenPx(6)}`,
          fontSize: screenPx(12),
        }}
      >
        {S.compareRight}
      </span>
      <div
        role="slider"
        tabIndex={0}
        aria-label={S.compareLine}
        aria-valuemin={Math.round(COMPARE_RANGE.min * 100)}
        aria-valuemax={Math.round(COMPARE_RANGE.max * 100)}
        aria-valuenow={pct}
        aria-valuetext={`${pct}%`}
        data-testid="compare-line"
        className="absolute top-0 bottom-0 flex cursor-ew-resize touch-none justify-center outline-none focus-visible:[outline:calc(2px/var(--stage-scale,1))_solid_var(--focus)]"
        style={{ left: `${at * 100}%`, width: screenPx(24), marginLeft: screenPx(-12) }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
      >
        <span
          aria-hidden
          className="h-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
          style={{ width: screenPx(2) }}
        />
      </div>
    </>
  );
}

/**
 * Screen Loop 的消失點：拖曳或方向鍵移動（1%，Shift 5%）；拖曳一次算一步復原。
 * 拖曳、按鍵算「操作中」（onActive：預覽以顯示的大小、最多 3 層畫，停下來之後照設定畫）。
 */
function VanishDot({
  surface,
  onActive,
}: {
  surface: React.RefObject<HTMLDivElement | null>;
  onActive: (hold?: boolean) => void;
}) {
  const loop = useDoc((st) => st.data.loop);
  const R = { min: -45, max: 45 };
  const clampV = (v: number) => Math.min(R.max, Math.max(R.min, Math.round(v)));
  const put = (cx: number, cy: number) =>
    edit((d) => {
      d.loop.cx = clampV(cx);
      d.loop.cy = clampV(cy);
    });
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    onActive(true);
    gesture.begin();
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    const p = pointerAt(surface.current, e.clientX, e.clientY);
    put((p.x - 0.5) * 100, (p.y - 0.5) * 100);
  };
  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture?.(e.pointerId))
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    gesture.commit();
    onActive();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 5 : 1;
    const mv: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = mv[e.key];
    if (!m) return;
    e.preventDefault();
    e.stopPropagation();
    onActive();
    put(loop.cx + m[0], loop.cy + m[1]);
  };
  return (
    <button
      type="button"
      aria-label={S.vanishHandle(S.vanishText(loop.cx, loop.cy))}
      data-testid="vanish-dot"
      data-at={`${loop.cx},${loop.cy}`}
      className="absolute cursor-move touch-none rounded-full border-white bg-success outline-none focus-visible:[outline:calc(2px/var(--stage-scale,1))_solid_var(--focus)]"
      style={{
        left: `${50 + loop.cx}%`,
        top: `${50 + loop.cy}%`,
        width: screenPx(18),
        height: screenPx(18),
        marginLeft: screenPx(-9),
        marginTop: screenPx(-9),
        borderWidth: screenPx(2),
        boxShadow: `0 0 0 ${screenPx(1)} rgba(0,0,0,0.6)`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    />
  );
}

/**
 * 數位攝影在背景算、預覽還沒有這一格時（2026-12-09）：畫面左下角「數位攝影處理中（i／n 格）」。
 * 等超過 BUSY_DELAY_MS 才出現（很快就算好時不閃一下）；畫面上是上一張或最近算好的格。
 */
function DigitalBusy() {
  const on = useDigitalBusy((b) => b.on);
  const done = useDigitalBusy((b) => b.done);
  const total = useDigitalBusy((b) => b.total);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!on) {
      setShown(false);
      return;
    }
    const id = setTimeout(() => setShown(true), BUSY_DELAY_MS);
    return () => clearTimeout(id);
  }, [on]);
  if (!on || !shown) return null;
  return (
    <div
      role="status"
      data-testid="digital-busy"
      className="pointer-events-none absolute bottom-0 left-0 flex items-center rounded-sm bg-[rgba(0,0,0,0.6)] text-white tabular-nums"
      style={{
        margin: screenPx(6),
        padding: `${screenPx(2)} ${screenPx(8)}`,
        gap: screenPx(6),
        fontSize: screenPx(12),
      }}
    >
      <Loader2
        aria-hidden
        className="shrink-0 animate-spin"
        style={{ width: screenPx(12), height: screenPx(12) }}
      />
      {S.digitalBusy(done, total)}
    </div>
  );
}

/** PNG 存哪一格的說明（播放中／暫停在幾秒） */
function PngFrameNote() {
  const t = useTapeClock((c) => c.t);
  const playing = useTapeClock((c) => c.playing);
  return (
    <p className="m-0 text-xs text-muted tabular-nums" data-testid="png-frame">
      {playing ? S.pngFramePlaying : S.pngFrame(S.seconds(t))}
    </p>
  );
}

/* ---------- 預覽區 ---------- */

export function Preview({
  screenRef,
  exportRef,
}: {
  screenRef: Ref<ScreenHandle>;
  exportRef: Ref<ExportPanelHandle>;
}) {
  const prefs = usePrefs((p) => p.data);
  const aspect = useDoc((st) => st.data.aspect);
  const photoId = useDoc((st) => st.data.photo?.id);
  const photo = useAssetImage(assets, photoId);
  const hasPhoto = !!photoId;
  const missing = useMissingPhoto((m) => m.name);
  /* 照片讀不回來：從內容裡拿掉（回到無訊號，檔名、按鈕一起清掉），提醒留著 */
  useEffect(() => {
    if (photo.status === 'missing' && photoId) dropMissingPhoto(photoId);
  }, [photo.status, photoId]);
  const webpOk = useWebpSupport();
  const handle = useRef<ScreenHandle | null>(null);
  useImperativeHandle(screenRef, () => ({
    toggle: () => handle.current?.toggle(),
    rewind: () => handle.current?.rewind(),
    focus: () => handle.current?.focus(),
    tapeT: () => handle.current?.tapeT() ?? 0,
    cachedShot: (key, n) => handle.current?.cachedShot(key, n),
    seek: (t: number, m?: PreviewMode) => handle.current?.seek(t, m),
    state: () =>
      handle.current?.state() ?? {
        mode: prefs.preview,
        t: 0,
        playing: false,
        drawn: 0,
        composed: 0,
        live: false,
        frames: 0,
      },
  }));

  const formats = useMemo(
    () =>
      EXPORT_FORMATS.map((id) => ({
        id,
        label: S.formats[id],
        description: S.formatDesc[id],
        animated: false,
        supportsLoop: id !== 'png',
        supportsQuantize: id === 'apng',
        disabled: id === 'webp' && !webpOk,
        disabledReason: id === 'webp' && !webpOk ? S.webpUnsupported : undefined,
      })),
    [webpOk],
  );
  const settings: ExportSettings = {
    format: prefs.format,
    fps: Math.round(1 / GIF_STEP),
    plays: prefs.plays,
    scale: 1,
    quantize: prefs.quantize,
  };
  const out = outputSize(
    { aspect },
    { format: prefs.format, animSize: prefs.animSize, pngSize: prefs.pngSize },
  );
  /* 影響輸出的設定改了：已完成的結果卡作廢（錄影帶的時間不算，播放中一直在變） */
  const doc = useDoc((st) => st.data);
  const frames = useMemo(() => animPlan(doc).total, [doc]);
  const resetKey = useMemo(
    () => ({
      doc,
      f: prefs.format,
      a: prefs.animSize,
      p: prefs.plays,
      q: prefs.quantize,
      s: prefs.pngSize,
      c: prefs.gifColors,
    }),
    [
      doc,
      prefs.format,
      prefs.animSize,
      prefs.plays,
      prefs.quantize,
      prefs.pngSize,
      prefs.gifColors,
    ],
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden className="text-sm text-muted">
          {S.previewMode}
        </span>
        <Segmented<PreviewMode>
          aria-label={S.previewMode}
          value={prefs.preview}
          onValueChange={(v) => setPrefs({ preview: v })}
          options={PREVIEW_MODES.map((m) => ({
            value: m,
            label: S.previewModes[m],
            ariaLabel: S.previewModeAria[m],
          }))}
        />
      </div>
      <Screen mode={prefs.preview} ref={handle} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Toggle
          label={S.compare}
          aria-label={S.compareAria}
          checked={prefs.compare && hasPhoto}
          disabled={!hasPhoto}
          onCheckedChange={(v) => setPrefs({ compare: v })}
        />
        <span className="text-xs text-muted">{hasPhoto ? S.compareHint : S.compareNeedsPhoto}</span>
      </div>
      <p className="m-0 px-1 text-xs text-muted" data-testid="preview-hint">
        {hasPhoto ? S.hintPhoto : S.hintNoPhoto}{' '}
        {prefs.preview === 'tape' ? S.hintTape : S.hintGif(frames)}
      </p>
      {missing !== null ? <Notice tone="warning">{S.photoMissing}</Notice> : null}
      <ExportPanel
        ref={exportRef}
        title={S.exportTitle}
        formats={formats}
        headerShortcut
        settings={settings}
        onSettingsChange={(next) =>
          setPrefs({
            format: next.format as ExportFormat,
            plays: Math.max(0, next.plays),
            quantize: next.quantize,
          })
        }
        fixedFps={Math.round(1 / GIF_STEP)}
        fixedFpsHint={S.animFrames(frames)}
        loopHint={prefs.format === 'gif' ? S.loopHint : undefined}
        resetKey={resetKey}
        extra={
          prefs.format === 'png' ? (
            <div className="flex min-w-0 flex-col gap-2">
              <Field label={S.pngSizeLabel}>
                <Select
                  value={String(prefs.pngSize)}
                  onValueChange={(v) => setPrefs({ pngSize: Number(v) })}
                  options={PNG_WIDTHS.map((w, i) => {
                    const sz = pngSize(aspect, i);
                    return {
                      value: String(i),
                      label: S.animSizeOption(S.pngSizes[i], sz.width, sz.height, w === SCREEN_W),
                    };
                  })}
                />
              </Field>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="m-0 text-xs text-muted tabular-nums" data-testid="export-size">
                  {S.pngSize(out.width, out.height)}
                </p>
                <PngFrameNote />
              </div>
            </div>
          ) : (
            <div className="flex min-w-0 flex-col gap-2">
              <Field
                label={S.animSize}
                hint={<span data-testid="export-frames">{S.animFrames(frames)}</span>}
              >
                <Select
                  value={String(prefs.animSize)}
                  onValueChange={(v) => setPrefs({ animSize: Number(v) })}
                  options={ANIM_SIZES[aspect].map((sz, i) => ({
                    value: String(i),
                    label: S.animSizeOption(S.animSizes[i], sz.width, sz.height, i === 0),
                  }))}
                />
              </Field>
              {prefs.format === 'gif' ? (
                <Field label={S.gifColors} hint={S.gifColorsHint}>
                  <Select
                    value={String(prefs.gifColors)}
                    onValueChange={(v) => setPrefs({ gifColors: Number(v) })}
                    options={GIF_COLOR_OPTIONS.map((n) => ({
                      value: String(n),
                      label: S.gifColorOption(n, n === GIF_COLORS),
                    }))}
                  />
                </Field>
              ) : null}
            </div>
          )
        }
        onExport={(st, { signal, onProgress }) => {
          const job: ExportJob = {
            format: st.format as ExportFormat,
            animSize: prefsNow().animSize,
            plays: st.plays,
            quantize: st.quantize,
            tapeTime: handle.current?.tapeT() ?? 0,
            pngSize: prefsNow().pngSize,
            gifColors: prefsNow().gifColors,
          };
          return runExport(docNow(), photo.bitmap, job, {
            signal,
            onProgress,
            shots: (key, n) => handle.current?.cachedShot(key, n),
          });
        }}
      />
    </>
  );
}
