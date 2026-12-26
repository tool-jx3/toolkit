/**
 * 「設定分頁＋右邊一組圖」的工具外框（2026-12-23，第九～十一批）：左邊是各工具的設定分頁＋共用的「匯出」，
 * 右邊切換每一張圖；有給 `play` 的（給玩家玩的 HTML）多一個「試玩」。比 `DocToolShell` 再省一層。
 */
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import type { InteractiveHtml } from '@/core/interactive';
import type { Polished } from '@/core/polish';
import type { DocTool } from '@/core/storage';
import type { Picture, PictureFinish } from '@/core/vector';
import {
  DocToolShell,
  type DocToolShellProps,
  type NamedPicture,
  PictureExport,
  PictureStage,
} from './DocToolShell';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from './PictureMotion';
import { MountedPlay, PlayerHtmlButton } from './PlayerHtml';
import type { PolishKit, PolishTool } from './Polish';
import { Section } from './Section';
import { Segmented } from './Segmented';
import type { StageProps } from './Stage';
import { Tabs } from './Tabs';

export interface PictureView {
  value: string;
  label: string;
  /** 看到這一張或匯出時才畫 */
  picture: () => Picture;
  /** 點陣輸出的加工（改像素；用 useCallback 記住） */
  finish?: PictureFinish;
  /** 疊在圖上的操作層（座標是圖的原始尺寸） */
  overlay?: ReactNode;
  /** 檔名，不給用「標題-label」 */
  name?: string;
}
export interface PlayView<C> {
  config: C;
  css: (selector: string) => string;
  /** 放在模組最外層（`withKit(mount)`） */
  mount: (root: HTMLElement, config: C) => { destroy(): void };
  /** 匯出玩家的 HTML（照目前的內容；用 useCallback 記住） */
  build: () => InteractiveHtml | Promise<InteractiveHtml>;
  fileName: string;
  /** 「玩家的 HTML」下面的說明 */
  note: string;
  disabled?: boolean;
  /** 預覽切換的名字（預設「試玩」；2026-12-23 打字機寫信「拆信」） */
  label?: string;
  /** 「玩家的 HTML」旁邊再多的按鈕（分享連結…；2026-12-23） */
  extra?: ReactNode;
  /** 不是給玩家的時候：區塊的標題、按鈕的字（2026-12-24 說話立繪「直播用」「OBS 用的 HTML」） */
  words?: { section: string; button: string };
}
/**
 * 直接在預覽上操作的那一個（2026-12-23，打字機寫信的寫信桌），排在最前面；預覽的值是 'live'。
 * 看著它的時候，匯出的是第一張圖。
 */
export interface LiveView {
  label: string;
  content: ReactNode;
}
/** 會動的那一個預覽（2026-12-23，指令呼叫器、拼點對決）：選到它時，匯出換成 GIF／WebP／APNG */
export interface MotionView {
  label: string;
  /** 用 useMemo 記住 */
  clip: PictureClip;
  fps?: number;
  fpsOptions?: readonly number[];
  /** 可以選的倍率（像素畫只給整數倍） */
  scaleOptions?: readonly number[];
  /** WebP 的品質 0～1；不給時無損（畫面有漸層、花紋時無損會大好幾倍） */
  webpQuality?: number;
  /** 預覽每輪播完先停在最後一格幾秒（只播一次的動畫用） */
  gap?: number;
}
const NO_CLIP: PictureClip = {
  width: 1,
  height: 1,
  duration: 1,
  loop: false,
  frame: () => ({ width: 1, height: 1, items: [] }),
};
const NO_VIEW: PictureView = { value: '', label: '', picture: () => NO_CLIP.frame(0) };
const NO_VIEWS: readonly PictureView[] = [];
export function PictureToolShell<D extends object, C = unknown>({
  tool,
  id,
  name,
  title,
  usage,
  tabs,
  live,
  play,
  motion: rawMotion,
  views: rawViews = NO_VIEWS,
  below,
  strip,
  output,
  polish,
  start,
  view: shown,
  onView,
  tab,
  onTab,
  bundle,
  exact,
  waiting,
  options,
  files,
  stage,
  pictureFonts,
  settingsResize,
}: {
  tool: DocTool<D>;
  /** testId 與元件 id 的開頭：`<id>-canvas`、`<id>-below`、`<id>-play`、`<id>-html` */
  id: string;
  /** 工具的名稱 */
  name: string;
  /** 檔名用的標題；空的時候用工具的名稱 */
  title: string;
  usage: readonly string[];
  tabs: readonly { value: string; label: string; content: ReactNode }[];
  live?: LiveView;
  play?: PlayView<C>;
  /** 動畫的預覽，排在 `play` 後面；testId 是 `<id>-motion`、預覽的值是 'motion' */
  motion?: MotionView;
  /** 用 useMemo 記住；有 motion 時可以不給，匯出就一直是動畫（停住的那一格可以存 PNG） */
  views?: readonly PictureView[];
  /** 預覽下面的一行（最少幾步…） */
  below?: ReactNode;
  /** 預覽下面一整塊的操作（一組圖的縮圖列…） */
  strip?: ReactNode;
  /** 匯出分頁最下面再多的東西 */
  output?: ReactNode;
  /** 多一個「後製」分頁（傳 `@/ui/Polish` 的 `POLISH`；文件要用 `withPolish` 包過） */
  polish?: PolishKit;
  /** 一開始看哪一個（預設：有 play 是試玩，不然是第一張） */
  start?: string;
  /** 由工具決定看哪一個預覽（和 onView 一起用；不給就自己記） */
  view?: string;
  onView?: (view: string) => void;
  /** 由工具決定停在哪個設定分頁（和 onTab 一起用；不給就自己記） */
  tab?: string;
  /** 換設定分頁時（最後一個是 output） */
  onTab?: (tab: string) => void;
  /** 打包的內容和右邊看得到的不一樣時（每人一張…）；null 是不要打包 */
  bundle?: { label: string; pictures: () => NamedPicture[] } | null;
  /** 圖的大小由工具自己決定（像素算出來的圖）：匯出不選幾倍（2026-12-24） */
  exact?: boolean;
  /** 圖還在算：按了匯出會等到算好再存（2026-12-24） */
  waiting?: boolean;
  /** 匯出按鈕上面的其他設定 */
  options?: ReactNode;
  /** 專案檔附帶的圖片（`docAssets(tool, assets, ids)`） */
  files?: Pick<DocToolShellProps<D>, 'getFiles' | 'beforeLoad'>;
  /** 預覽區：最高多高、照螢幕大小畫（整頁小字的圖）、背景（由工具決定時；2026-12-23 斜切標題 Logo） */
  stage?: { maxViewportHeight?: string; sharp?: boolean } & Pick<
    StageProps,
    'background' | 'onBackgroundChange'
  >;
  /** 工具自己有完整的字型選擇時給 false（同 DocToolShell） */
  pictureFonts?: boolean;
  /** 設定欄可以拖寬（同 DocToolShell；2026-12-24 ink 分支劇情，左邊寫長文） */
  settingsResize?: DocToolShellProps<D>['settingsResize'];
}) {
  const look = tool.use((d) => (polish ? (d as Polished).polish : undefined));
  const views = useMemo(
    () =>
      polish && look
        ? rawViews.map((v) => ({ ...v, finish: polish.finish(look, v.finish) }))
        : rawViews,
    [rawViews, polish, look],
  );
  const motion = useMemo(
    () =>
      polish && look && rawMotion
        ? { ...rawMotion, clip: polish.clip(rawMotion.clip, look) }
        : rawMotion,
    [rawMotion, polish, look],
  );
  const [own, setOwn] = useState(
    start ?? (live ? 'live' : play ? 'play' : motion ? 'motion' : views[0]!.value),
  );
  const view = shown ?? own;
  const setView = onView ?? setOwn;
  const lively = !!live && view === 'live';
  const playing = !!play && view === 'play';
  const moving = !!motion && (view === 'motion' || !views.length);
  const playback = useClipPlayback(motion?.clip ?? NO_CLIP, motion?.gap);
  const current = views.find((v) => v.value === view) ?? views[0] ?? NO_VIEW;
  /* 只跟著原圖重畫：調後製時 current 會換，圖沒有變 */
  const picture = useMemo(() => current.picture(), [current.picture]);
  const base = title.trim() || name;
  const nameOf = (v: PictureView) => v.name ?? (views.length > 1 ? `${base}-${v.label}` : base);
  const build = play?.build;
  const html = useCallback(async () => build!(), [build]);
  const all = () =>
    bundle?.pictures().map((p) => (polish ? { ...p, finish: polish.finish(look, p.finish) } : p)) ??
    views.map((v) => ({ name: nameOf(v), picture: v.picture(), finish: v.finish }));
  return (
    <DocToolShell
      tool={tool}
      usage={usage}
      pictureFonts={pictureFonts}
      settingsResize={settingsResize}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue={tabs[0]!.value}
          value={tab}
          onValueChange={onTab}
          items={[
            ...tabs,
            ...(polish
              ? [
                  {
                    value: 'polish',
                    label: '後製',
                    content: (
                      <polish.Tab
                        tool={tool as unknown as PolishTool<Polished>}
                        picture={picture}
                        finish={rawViews.find((v) => v.value === current.value)?.finish}
                        clip={moving ? rawMotion?.clip : undefined}
                      />
                    ),
                  },
                ]
              : []),
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  {play && (
                    <Section title={play.words?.section ?? '給玩家'} persistKey={`${id}:html`}>
                      <PlayerHtmlButton
                        build={html}
                        fileName={play.fileName}
                        note={play.note}
                        disabled={play.disabled}
                        testId={`${id}-html`}
                        label={play.words?.button}
                      />
                      {play.extra}
                    </Section>
                  )}
                  {moving ? (
                    <PictureMotionExport
                      clip={motion.clip}
                      name={base}
                      playback={playback}
                      fps={motion.fps}
                      fpsOptions={motion.fpsOptions}
                      scaleOptions={motion.scaleOptions}
                      webpQuality={motion.webpQuality}
                    />
                  ) : (
                    <PictureExport
                      exact={exact}
                      waiting={waiting}
                      current={{ name: nameOf(current), picture, finish: current.finish }}
                      bundle={
                        bundle === null || (!bundle && views.length < 2)
                          ? undefined
                          : {
                              label:
                                bundle?.label ?? `${views.map((v) => v.label).join('、')}（ZIP）`,
                              name: base,
                              build: () => ({ pictures: all() }),
                            }
                      }
                    >
                      {options}
                    </PictureExport>
                  )}
                  {output}
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          {(live || play || motion || views.length > 1) && (
            <Segmented
              aria-label="預覽"
              value={lively ? 'live' : playing ? 'play' : moving ? 'motion' : current.value}
              onValueChange={setView}
              options={[
                ...(live ? [{ value: 'live', label: live.label }] : []),
                ...(play ? [{ value: 'play', label: play.label ?? '試玩' }] : []),
                ...(motion ? [{ value: 'motion', label: motion.label }] : []),
                ...views.map((v) => ({ value: v.value, label: v.label })),
              ]}
            />
          )}
          {lively ? (
            live.content
          ) : playing ? (
            <MountedPlay
              id={`${id}-play`}
              css={play.css}
              mount={play.mount}
              config={play.config}
              testId={`${id}-play`}
            />
          ) : moving ? (
            <PictureMotionStage
              background={stage?.background}
              onBackgroundChange={stage?.onBackgroundChange}
              clip={motion.clip}
              label={`${name}：${motion.label}`}
              testId={`${id}-motion`}
              playback={playback}
            />
          ) : (
            <PictureStage
              {...stage}
              picture={picture}
              finish={current.finish}
              label={`${name}${views.length > 1 ? `：${current.label}` : '預覽'}`}
              testId={`${id}-canvas`}
            >
              {current.overlay}
            </PictureStage>
          )}
          {below && (
            <p className="m-0 text-sm text-muted" data-testid={`${id}-below`}>
              {below}
            </p>
          )}
          {strip}
        </div>
      }
    />
  );
}
