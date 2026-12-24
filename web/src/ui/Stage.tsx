/**
 * 預覽舞台：背景（棋盤格／深／淺／自訂色／上傳背景圖，只供預覽）、縮放、符合畫面。
 *
 * 內容以「原始尺寸」排版（width × height），Stage 負責縮放。內容可以是 <canvas>、DOM 子元素或兩者混用：
 *   <Stage width={512} height={512}><canvas ref={ref} width={512} height={512} className="block size-full" /></Stage>
 *
 * 鍵盤：工具列的按鈕；在舞台上 Ctrl＋滾輪縮放。
 *
 * 選填（G3 立繪工作台加的，不給時行為不變）：
 * - `wheelZoom="plain"`：不按 Ctrl 的滾輪也縮放（頁面不捲動）；`wheelFactors` 每格的倍率；`zoomRange` 範圍；
 *   `wheelLinear`：改成依滾動量加減（例如 0.5 ＝ 每 100 px 滾動量 ±50 個百分點）。
 * - `zoomBase="fit"`：數字倍率以「符合畫面」為 100%（例如 20%～500%）。
 * - `dragPan`：在空白處（或用中鍵）拖曳平移內容；`pan`／`onPanChange` 受控。
 * - 疊在內容上的元件（LayoutEditor、CropFrame）用 `useStageScale()` 或 CSS 變數 `--stage-scale` 取得目前倍率。
 *
 * 舞台區域的最高高度（預設 min(60dvh, 560px)）：`maxViewportHeight` 給一個 CSS 長度，或由外層設定 CSS 變數
 * `--stage-max-h`（例如 Tailwind 的 `xl:[--stage-max-h:calc(100dvh-8rem)]`，可以依畫面寬度不同）。高度仍跟著內容比例，只是上限不同。
 * G2 加的（選填）：背景種類 'scene'（示意場景：本站自己畫的彩色風景，只供預覽）——要在 `backgrounds` 裡列出才會出現；
 * 工具列的背景按鈕依 `backgrounds` 的順序排列。
 * scene-transition 加的（選填）：`backgroundArea="content"` 背景只鋪在內容的範圍內（舞台其他地方是素色），
 * 給「半透明圖層要和背景一樣大」的預覽用；不給時與以前相同（鋪滿整個舞台區域）。
 * anime-rig 對等驗證後加的（選填）：`onViewportDoubleClick` 在舞台區域（空白處或內容）按兩下時呼叫，例如「回到全圖」。
 * 開了 `dragPan` 時 pointerdown 會捕捉指標，dblclick 的目標變成舞台區域本身，內容上的 onDoubleClick 收不到，所以要用這個。
 * 在 pointerdown 時 stopPropagation 的子元素（控點、裁切框）與捲軸上按兩下不算。
 * 介面質感第三批（2026-12-13）加的：`surface="desk"` 舞台區域是工作台（比面板深一階的底＋很淡的點格），
 * 內容像放在桌上的紙：沒有外框線、只有 `--sheet-shadow` 的陰影，背景（棋盤格、黑、白…）只鋪在內容的範圍內。
 * 第五批（2026-12-14）起**預設是工作台**；`surface="plain"` 是以前不給時的樣子（背景鋪滿舞台區域、內容沒有陰影），
 * 不適合工作台的工具明寫（疊在畫面上的透明動畫與整個畫面、工具自己控制背景或看邊緣的），旁邊寫一句理由。
 */
import { ImagePlus, Maximize, Minus, Plus } from 'lucide-react';
import {
  type CSSProperties,
  createContext,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { filesInMemory } from '@/core/files';
import { IconButton } from './Button';
import { ColorField } from './ColorField';
import { cn } from './cn';
import { Segmented } from './Segmented';
import { stageSceneUrl } from './stageScene';
import { useScrollFocus } from './useScrollFocus';

export type StageBackgroundKind = 'checker' | 'dark' | 'light' | 'color' | 'image';

/** 含示意場景（G2）的所有背景種類 */
export type StageAnyBackgroundKind = StageBackgroundKind | 'scene';

export interface StageBackground<K extends StageAnyBackgroundKind = StageBackgroundKind> {
  kind: K;
  /** kind = 'color' 時的顏色 */
  color?: string;
  /** kind = 'image' 時的圖片網址（object URL） */
  imageUrl?: string;
}

export type StageZoom = number | 'fit';

/** 舞台區域的底：'desk'（工作台，預設）或 'plain'（素色：背景鋪滿舞台區域，2026-12-14 以前不給時的樣子） */
export type StageSurface = 'desk' | 'plain';

export interface StageProps<K extends StageAnyBackgroundKind = StageBackgroundKind> {
  /** 內容的原始寬高（px） */
  width: number;
  height: number;
  children: ReactNode;
  /** 蓋在舞台區域上的東西（不跟著縮放）：還沒有內容時的 `SampleCover` */
  cover?: ReactNode;
  background?: StageBackground<K>;
  onBackgroundChange?: (bg: StageBackground<K>) => void;
  defaultBackground?: StageBackground<K>;
  zoom?: StageZoom;
  onZoomChange?: (zoom: StageZoom) => void;
  /** 顯示工具列（預設 true） */
  toolbar?: boolean;
  /**
   * 工具列提供哪些背景（預設：透明、黑、白、自訂色、背景圖；依這個順序排列）；加 'scene' 才有示意場景。
   * 空陣列：工具列不顯示背景選項（背景由工具自己控制，例如 anime-rig 的透明／綠幕／深色；anime-rig 移植時新增）。
   */
  backgrounds?: readonly K[];
  /** 工具列右側的額外按鈕 */
  toolbarExtra?: ReactNode;
  /** 放大時用最近鄰（像素圖） */
  pixelated?: boolean;
  /** 符合畫面時允許放大超過 100%（預設 false） */
  fitUpscale?: boolean;
  'aria-label'?: string;
  className?: string;
  /** 舞台區域的 class（例如改高度：h-[480px]） */
  viewportClassName?: string;
  /**
   * 舞台區域的最高高度（CSS 長度，例如 'calc(100dvh - 8rem)'；預設 'min(60dvh, 560px)'）。
   * 不給時也可以由外層元素設定 CSS 變數 --stage-max-h（會繼承）。
   */
  maxViewportHeight?: string;
  /** 滾輪縮放：'ctrl'（預設：按住 Ctrl／⌘ 才縮放）或 'plain'（直接滾就縮放，頁面不捲動） */
  wheelZoom?: 'ctrl' | 'plain';
  /** 滾輪一格的倍率 [往上（放大）, 往下（縮小）]（預設 [1.1, 1 ÷ 1.1]） */
  wheelFactors?: readonly [number, number];
  /** 滾輪改成依滾動量加減倍率：每 100 px 滾動量加減多少（例如 0.5 ＝ 50 個百分點）；給了就不用 wheelFactors */
  wheelLinear?: number;
  /** 縮放範圍（預設 [0.05, 8]；zoomBase 為 'fit' 時是相對倍率） */
  zoomRange?: readonly [number, number];
  /** 數字倍率的基準：'content'（預設，1＝原始尺寸）或 'fit'（1＝符合畫面，畫面顯示 100%） */
  zoomBase?: 'content' | 'fit';
  /** 在空白處按住拖曳（或中鍵拖曳）平移內容 */
  dragPan?: boolean;
  /** 平移量（螢幕 px；受控） */
  pan?: StagePan;
  onPanChange?: (pan: StagePan) => void;
  /**
   * 背景鋪在哪裡（scene-transition 加的，選填）：'viewport'（預設：整個舞台區域，與以前相同）或
   * 'content'（只鋪在內容的範圍內，舞台的其他地方是素色）。疊在背景上的半透明圖層要和背景一樣大時用
   * （例如轉場預覽：背景圖鋪滿 16:9 的畫面，四周不會露出沒被蓋到的背景）。
   */
  backgroundArea?: 'viewport' | 'content';
  /**
   * 在舞台區域（空白處或內容）按兩下（anime-rig 加的，選填）。開了 dragPan 時內容收不到 dblclick（指標被舞台捕捉），
   * 要用這個；在 pointerdown 時 stopPropagation 的子元素（控點、裁切框）與捲軸上按兩下不會呼叫。
   */
  onViewportDoubleClick?: () => void;
  /**
   * 舞台區域（可以捲動的那一層，`role="region"`）的 ref（screenshot-fx 第二批加的，選填）：工具自己把放大後的內容
   * 捲到某一點（例如「到選取的框」「框選放大」）、用手形工具或中鍵拖曳時捲動。不給時行為不變。
   */
  viewportRef?: Ref<HTMLElement | null>;
  /**
   * 舞台區域的底（介面質感第三批 2026-12-13 加的；第五批 2026-12-14 起預設 'desk'）：
   * - 'desk'（預設）：工作台——比面板深一階的底（`--desk`）＋很淡的點格，點固定在舞台區域上、不跟著平移縮放；
   *   內容像放在桌上的紙，沒有外框線、只有 `--sheet-shadow` 的陰影；背景（棋盤格、黑、白、自訂色、背景圖、示意場景）
   *   只鋪在內容的範圍內（同 backgroundArea="content"）；四周的桌面寬 16 px（640 px 以上 24 px），「符合畫面」照實際的留白算。
   * - 'plain'：素色，和 2026-12-14 以前不給時完全相同（舞台區域 `p-3`、背景鋪滿，或 backgroundArea="content" 時只鋪在內容裡、
   *   四周 `bg-surface-2`；內容沒有陰影）。疊在畫面上的透明動畫與整個畫面（OBS、轉場）、工具自己控制背景或看邊緣的工具明寫。
   */
  surface?: StageSurface;
}

export interface StagePan {
  x: number;
  y: number;
}

export interface StageView {
  /** 目前實際的顯示倍率（螢幕 px ÷ 內容 px） */
  scale: number;
  width: number;
  height: number;
}

const StageContext = createContext<StageView | null>(null);

/** 疊在 Stage 內容上的元件取得目前倍率（控點、標籤要維持固定的螢幕大小時用）；不在 Stage 裡時是 1 */
export function useStageScale(): number {
  return useContext(StageContext)?.scale ?? 1;
}

/** 不在 Stage 裡時是 null */
export function useStageView(): StageView | null {
  return useContext(StageContext);
}

/** 背景選項（順序即工具列順序）。深＝純黑、淺＝純白，方便檢查透明部分 */
const BACKGROUND_OPTIONS: { value: StageAnyBackgroundKind; label: string; ariaLabel: string }[] = [
  { value: 'checker', label: '透明', ariaLabel: '透明' },
  { value: 'dark', label: '黑', ariaLabel: '黑色背景' },
  { value: 'light', label: '白', ariaLabel: '白色背景' },
  { value: 'color', label: '色', ariaLabel: '自訂顏色背景' },
  { value: 'image', label: '圖', ariaLabel: '背景圖（只供預覽）' },
  { value: 'scene', label: '景', ariaLabel: '示意場景（只供預覽）' },
];

/** 預設的背景按鈕（不含示意場景；要示意場景的工具在 backgrounds 裡列出 'scene'） */
export const ALL_STAGE_BACKGROUNDS: readonly StageBackgroundKind[] = [
  'checker',
  'dark',
  'light',
  'color',
  'image',
];

const ZOOM_STEPS = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4, 6, 8];

function backgroundStyle(bg: StageBackground<StageAnyBackgroundKind>): {
  className: string;
  style?: CSSProperties;
} {
  switch (bg.kind) {
    case 'dark':
      return { className: '', style: { background: '#000000' } };
    case 'light':
      return { className: '', style: { background: '#ffffff' } };
    case 'color':
      /* 自訂色可以半透明：疊在棋盤格上 */
      return {
        className: 'checker',
        style: { boxShadow: `inset 0 0 0 9999px ${bg.color ?? '#808080'}` },
      };
    case 'scene':
      return {
        className: '',
        style: {
          backgroundImage: `url("${stageSceneUrl()}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        },
      };
    case 'image':
      return bg.imageUrl
        ? {
            className: '',
            style: {
              backgroundImage: `url("${bg.imageUrl}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            },
          }
        : { className: 'checker' };
    default:
      return { className: 'checker' };
  }
}

export function Stage<K extends StageAnyBackgroundKind = StageBackgroundKind>({
  width,
  height,
  children,
  cover,
  background,
  onBackgroundChange,
  defaultBackground = { kind: 'checker' as K },
  zoom,
  onZoomChange,
  toolbar = true,
  backgrounds = ALL_STAGE_BACKGROUNDS as readonly K[],
  toolbarExtra,
  pixelated,
  fitUpscale = false,
  className,
  viewportClassName,
  maxViewportHeight,
  wheelZoom = 'ctrl',
  wheelFactors = [1.1, 1 / 1.1],
  wheelLinear,
  zoomRange = [0.05, 8],
  zoomBase = 'content',
  dragPan = false,
  pan,
  onPanChange,
  backgroundArea = 'viewport',
  onViewportDoubleClick,
  viewportRef,
  surface = 'desk',
  ...rest
}: StageProps<K>) {
  const desk = surface === 'desk';
  const [innerBg, setInnerBg] = useState<StageBackground<K>>(defaultBackground);
  const bg = background ?? innerBg;
  const setBg = (b: StageBackground<K>) => {
    if (!background) setInnerBg(b);
    onBackgroundChange?.(b);
  };
  const [innerZoom, setInnerZoom] = useState<StageZoom>('fit');
  const z = zoom ?? innerZoom;
  const setZoom = (v: StageZoom) => {
    if (zoom === undefined) setInnerZoom(v);
    onZoomChange?.(v);
  };

  const viewport = useRef<HTMLDivElement>(null);
  useScrollFocus(viewport);
  /* 舞台區域交給工具的 ref（物件 ref 或函式 ref 都可以） */
  const setViewport = useCallback(
    (el: HTMLDivElement | null) => {
      viewport.current = el;
      if (typeof viewportRef === 'function') viewportRef(el);
      else if (viewportRef) (viewportRef as { current: HTMLElement | null }).current = el;
    },
    [viewportRef],
  );
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const measure = () => {
      /* 四周的留白：一般是 p-3（12 px × 2）；工作台照實際的內距（窄畫面與寬畫面不同） */
      let padX = 24;
      let padY = 24;
      if (desk) {
        const cs = getComputedStyle(el);
        padX = (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
        padY = (Number.parseFloat(cs.paddingTop) || 0) + (Number.parseFloat(cs.paddingBottom) || 0);
      }
      const s = Math.min((el.clientWidth - padX) / width, (el.clientHeight - padY) / height);
      setFit(Math.max(0.02, fitUpscale ? s : Math.min(1, s)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height, fitUpscale, desk]);
  const relative = zoomBase === 'fit';
  /* 工具列與滾輪操作的倍率（zoomBase 'fit' 時是相對於符合畫面的倍率） */
  const level = z === 'fit' ? (relative ? 1 : fit) : z;
  const scale = relative ? level * fit : level;
  const view = useMemo(() => ({ scale, width, height }), [scale, width, height]);
  const [zMin, zMax] = zoomRange;
  const clampZoom = (v: number) => Math.min(zMax, Math.max(zMin, v));

  const [innerPan, setInnerPan] = useState<StagePan>({ x: 0, y: 0 });
  const p = pan ?? innerPan;
  const setPan = (v: StagePan) => {
    if (pan === undefined) setInnerPan(v);
    onPanChange?.(v);
  };

  /* Ctrl＋滾輪縮放（要非被動監聽才能阻止頁面縮放）；wheelZoom="plain" 時不按 Ctrl 也縮放 */
  const zoomRef = useRef({ level, setZoom, wheelZoom, wheelFactors, wheelLinear, clampZoom });
  zoomRef.current = { level, setZoom, wheelZoom, wheelFactors, wheelLinear, clampZoom };
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const r = zoomRef.current;
      if (!e.ctrlKey && !e.metaKey && r.wheelZoom !== 'plain') return;
      if (e.deltaY === 0) return;
      e.preventDefault();
      if (r.wheelLinear) {
        const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1;
        r.setZoom(
          r.clampZoom(Number((r.level - ((e.deltaY * unit) / 100) * r.wheelLinear).toFixed(4))),
        );
        return;
      }
      const f = e.deltaY < 0 ? r.wheelFactors[0] : r.wheelFactors[1];
      r.setZoom(r.clampZoom(Number((r.level * f).toFixed(4))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const stepZoom = (dir: 1 | -1) => {
    const next =
      dir > 0
        ? ZOOM_STEPS.find((s) => s > level + 1e-3)
        : [...ZOOM_STEPS].reverse().find((s) => s < level - 1e-3);
    setZoom(clampZoom(next ?? (dir > 0 ? 8 : 0.1)));
  };

  /* 拖曳平移：子元素（裁切框、版面物件）在 pointerdown 時 stopPropagation 就不會觸發 */
  const panDrag = useRef<{ id: number; x: number; y: number; start: StagePan } | null>(null);
  const [panning, setPanning] = useState(false);
  /* 最後一次 pointerdown 是否到了舞台區域（沒被子元素擋下、不在捲軸上）；按兩下時用 */
  const downOnViewport = useRef(false);
  const onViewportDown = (e: ReactPointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    /* 點在捲軸上時不算（不平移） */
    if (e.target === el) {
      const r = el.getBoundingClientRect();
      if (e.clientX - r.left > el.clientWidth || e.clientY - r.top > el.clientHeight) return;
    }
    downOnViewport.current = true;
    onPanDown(e);
  };
  const onPanDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!dragPan || (e.button !== 0 && e.button !== 1)) return;
    const el = e.currentTarget;
    if (e.button === 1) e.preventDefault();
    panDrag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: p };
    el.setPointerCapture?.(e.pointerId);
    setPanning(true);
  };
  const onPanMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = panDrag.current;
    if (!d || d.id !== e.pointerId) return;
    setPan({ x: d.start.x + e.clientX - d.x, y: d.start.y + e.clientY - d.y });
  };
  const onPanUp = (e: ReactPointerEvent<HTMLElement>) => {
    if (panDrag.current?.id !== e.pointerId) return;
    panDrag.current = null;
    setPanning(false);
  };

  const fileInput = useRef<HTMLInputElement>(null);
  const lastUrl = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
    },
    [],
  );

  const look = backgroundStyle(bg);
  /* 工作台：背景只鋪在內容（作品）的範圍內 */
  const onContent = backgroundArea === 'content' || desk;
  /* 自訂色用 inset 的陰影疊在棋盤格上：和作品的陰影寫在同一個 box-shadow */
  const sheetShadow =
    desk && look.style?.boxShadow ? `${look.style.boxShadow}, var(--sheet-shadow)` : undefined;
  const label = rest['aria-label'] ?? '預覽';

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface',
        className,
      )}
    >
      {toolbar ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-2 py-1.5">
          {backgrounds.length ? (
            <Segmented
              aria-label="預覽背景"
              size="sm"
              value={bg.kind}
              onValueChange={(kind) => {
                if (kind === 'image' && !bg.imageUrl) fileInput.current?.click();
                setBg({ ...bg, kind: kind as K });
              }}
              options={backgrounds.flatMap((k) => BACKGROUND_OPTIONS.filter((o) => o.value === k))}
            />
          ) : null}
          {bg.kind === 'color' ? (
            <ColorField
              aria-label="背景色"
              value={bg.color ?? '#808080'}
              onChange={(color) => setBg({ ...bg, color })}
              showInput={false}
              className="w-auto"
            />
          ) : null}
          {bg.kind === 'image' ? (
            <IconButton
              label="選擇背景圖（只供預覽，不會匯出）"
              icon={<ImagePlus />}
              size="sm"
              variant="secondary"
              onClick={() => fileInput.current?.click()}
            />
          ) : null}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              /* 先讀進記憶體再做網址：背景圖之後切換時還會再讀（Android 的相片挑選器給的檔案，讀取權限之後會失效） */
              void filesInMemory([f]).then(([copy]) => {
                if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
                const url = URL.createObjectURL(copy);
                lastUrl.current = url;
                setBg({ kind: 'image' as K, imageUrl: url });
              });
            }}
          />
          <div className="ml-auto flex items-center gap-0.5">
            {toolbarExtra}
            <IconButton label="縮小" icon={<Minus />} size="sm" onClick={() => stepZoom(-1)} />
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                if (dragPan) setPan({ x: 0, y: 0 });
              }}
              aria-label={`目前縮放 ${Math.round(level * 100)}%，按一下回到 100%`}
              className="h-7 min-w-14 rounded-md px-1 text-xs tabular-nums text-muted hover:bg-surface-2 hover:text-fg"
            >
              {Math.round(level * 100)}%
            </button>
            <IconButton label="放大" icon={<Plus />} size="sm" onClick={() => stepZoom(1)} />
            <IconButton
              label="符合畫面"
              icon={<Maximize />}
              size="sm"
              pressed={z === 'fit'}
              onClick={() => {
                setZoom('fit');
                if (dragPan) setPan({ x: 0, y: 0 });
              }}
            />
          </div>
        </div>
      ) : null}
      <section
        ref={setViewport}
        aria-label={label}
        data-zoom={Math.round(level * 100)}
        className={cn(
          'relative flex max-h-[var(--stage-max-h,min(60dvh,560px))] min-h-64 w-full overflow-auto focus-visible:focus-ring',
          desk ? 'tk-desk p-4 sm:p-6' : 'p-3',
          desk ? null : onContent ? 'bg-surface-2' : look.className,
          dragPan && 'touch-none',
          dragPan && (panning ? 'cursor-grabbing select-none' : 'cursor-grab'),
          viewportClassName,
        )}
        /* 高度跟著內容比例（橫幅不會留一大塊空白），最高 60dvh／560px（或 --stage-max-h） */
        style={
          {
            aspectRatio: `${width} / ${height}`,
            ...(maxViewportHeight ? { '--stage-max-h': maxViewportHeight } : null),
            ...(onContent ? null : look.style),
          } as CSSProperties
        }
        onPointerDownCapture={
          onViewportDoubleClick
            ? () => {
                downOnViewport.current = false;
              }
            : undefined
        }
        onPointerDown={dragPan || onViewportDoubleClick ? onViewportDown : undefined}
        onDoubleClick={
          onViewportDoubleClick
            ? () => {
                if (downOnViewport.current) onViewportDoubleClick();
              }
            : undefined
        }
        onPointerMove={dragPan ? onPanMove : undefined}
        onPointerUp={dragPan ? onPanUp : undefined}
        onPointerCancel={dragPan ? onPanUp : undefined}
      >
        {cover}
        {/* m-auto：放得下時置中，放不下時從左上角開始捲動 */}
        <div
          style={{
            width: width * scale,
            height: height * scale,
            transform: p.x || p.y ? `translate(${p.x}px, ${p.y}px)` : undefined,
            ...(onContent ? look.style : null),
            ...(sheetShadow ? { boxShadow: sheetShadow } : null),
          }}
          className={cn(
            'relative m-auto shrink-0',
            onContent && look.className,
            desk && 'tk-sheet',
          )}
          data-stage-background={onContent ? bg.kind : undefined}
          data-stage-sheet={desk ? '' : undefined}
        >
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={
              {
                width,
                height,
                transform: `scale(${scale})`,
                imageRendering: pixelated && scale > 1 ? 'pixelated' : undefined,
                '--stage-scale': scale,
              } as CSSProperties
            }
          >
            <StageContext.Provider value={view}>{children}</StageContext.Provider>
          </div>
        </div>
      </section>
    </div>
  );
}
