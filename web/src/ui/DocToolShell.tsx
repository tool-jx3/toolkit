/**
 * 一份文件的工具的外框（2026-12-22）：ToolShell＋復原／重做、專案檔選單、Ctrl＋Z 等快捷鍵。
 * 狀態用 `@/core/storage` 的 createDocTool。另有向量圖（`@/core/vector`）的預覽與匯出：PictureStage、PictureExport。
 */
import { Redo2, Undo2 } from 'lucide-react';
import {
  type ReactNode,
  type Ref,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { copyImage, downloadBlob, safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { type DocTool, type ProjectBinary, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  drawPicture,
  type Picture,
  type PictureFinish,
  type PictureFormat,
  pictureBlob,
  type Shape,
} from '@/core/vector';
import { Button, IconButton } from './Button';
import { ExportPanel, type ExportPanelHandle, useWebpSupport } from './ExportPanel';
import { PictureFonts } from './PictureFonts';
import { ProjectMenu } from './ProjectMenu';
import { Stage, type StageProps, useStageScale } from './Stage';
import type { Shortcut } from './shortcuts';
import { withShortcut } from './shortcuts';
import { useToast } from './Toast';
import { type SettingsResize, ToolShell } from './ToolShell';
import { useShownFaces } from './usePictureFaces';

const T = {
  undo: '復原',
  redo: '重做',
  edit: '編輯',
};

export interface DocToolShellProps<D extends object> {
  tool: DocTool<D>;
  settings: ReactNode;
  preview: ReactNode;
  usage: readonly string[];
  shortcuts?: readonly Shortcut[];
  headerActions?: ReactNode;
  /** 專案檔附帶的檔案（圖片、音檔）；給了就存成 ZIP */
  getFiles?: () => Promise<ProjectBinary[]>;
  /** 換掉內容之前（把附帶的檔案放回資產庫等）；丟錯＝不開 */
  beforeLoad?: (next: D, files: Map<string, Uint8Array>) => Promise<void> | void;
  onReset?: () => void;
  /** 設定欄可以拖寬（同 ToolShell；要在設定欄裡寫長文的工具用，例：小說本排版） */
  settingsResize?: SettingsResize;
  /** 預覽下面的「圖上的字型」（預覽用 PictureStage、PictureMotionStage 就會出現）；工具自己有完整的字型選擇時給 false */
  pictureFonts?: boolean;
  /** 整頁內容：給了就取代「設定＋預覽」兩欄，自己排版（同 ToolShell 的 body；era-check 新增，選填） */
  body?: ReactNode;
}

export function DocToolShell<D extends object>({
  tool,
  settings,
  preview,
  usage,
  shortcuts,
  headerActions,
  getFiles,
  beforeLoad,
  onReset,
  settingsResize,
  pictureFonts = true,
  body,
}: DocToolShellProps<D>) {
  const { canUndo, canRedo } = useUndoRedo(tool.store);
  const savedAt = useSaveStatus(tool.id);
  const keys = useMemo<Shortcut[]>(
    () => [
      ...(shortcuts ?? []),
      { keys: 'mod+z', label: T.undo, group: T.edit, handler: () => tool.history('undo') },
      {
        keys: ['shift+mod+z', 'mod+y'],
        label: T.redo,
        group: T.edit,
        handler: () => tool.history('redo'),
      },
    ],
    [shortcuts, tool],
  );
  return (
    <ToolShell
      toolId={tool.id}
      settingsResize={settingsResize}
      body={body}
      usage={
        <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5">
          {usage.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      }
      shortcuts={keys}
      headerActions={
        <>
          {headerActions}
          <IconButton
            label={withShortcut(T.undo, 'mod+z')}
            icon={<Undo2 />}
            onClick={() => tool.history('undo')}
            disabled={!canUndo}
          />
          <IconButton
            label={withShortcut(T.redo, 'shift+mod+z')}
            icon={<Redo2 />}
            onClick={() => tool.history('redo')}
            disabled={!canRedo}
          />
          <ProjectMenu<unknown>
            toolId={tool.id}
            version={tool.version}
            getData={tool.now}
            getFiles={getFiles}
            onLoad={async (data, _file, files) => {
              if (typeof data !== 'object' || data === null || Array.isArray(data)) return false;
              const next = tool.normalize(data);
              await beforeLoad?.(next, files);
              tool.replace(next);
            }}
            onReset={() => {
              tool.replace(tool.initial());
              onReset?.();
            }}
            savedAt={savedAt}
          />
        </>
      }
      settings={<div className="flex min-w-0 flex-col gap-3">{settings}</div>}
      preview={
        pictureFonts ? (
          <>
            {preview}
            <PictureFonts tool={tool} />
          </>
        ) : (
          preview
        )
      }
    />
  );
}

/* ---------- 向量圖的預覽與匯出 ---------- */

/** 預覽畫布的放大倍率（螢幕縮放後仍清楚），畫布單邊不超過 4096 px */
const previewScale = (p: Picture): number =>
  Math.min(2, 4096 / Math.max(1, p.width), 4096 / Math.max(1, p.height));

type PictureStageProps = {
  picture: Picture;
  /** 畫好之後的加工（改像素；要用 useCallback 記住）。有給時預覽不放大，拖滑桿才跟得上 */
  finish?: PictureFinish;
  label: string;
  /** 疊在圖上的操作層（座標是圖的原始尺寸） */
  children?: ReactNode;
  testId?: string;
  /** 照螢幕上看到的大小畫，縮得很小時細字、細線也清楚（整頁都是小字的圖用；規則書職業頁引入） */
  sharp?: boolean;
} & Partial<Omit<StageProps, 'width' | 'height' | 'children'>>;
function PictureCanvas({
  picture,
  finish,
  testId,
  sharp,
}: Pick<PictureStageProps, 'picture' | 'finish' | 'testId' | 'sharp'>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useStageScale();
  const faces = useShownFaces(() => [picture], picture);
  const most = finish ? Math.min(1, previewScale(picture)) : previewScale(picture);
  const k = sharp ? Math.min(most, Math.max(0.1, shown * (window.devicePixelRatio || 1))) : most;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換字型、字載好時要重畫
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d', { willReadFrequently: !!finish });
    if (!ctx) return;
    drawPicture(ctx, picture, k);
    finish?.(ctx, k);
  }, [picture, finish, k, faces]);
  return (
    <canvas
      ref={canvas}
      width={Math.max(1, Math.round(picture.width * k))}
      height={Math.max(1, Math.round(picture.height * k))}
      data-testid={testId}
      className="block size-full"
    />
  );
}
export function PictureStage({
  picture,
  finish,
  label,
  children,
  testId,
  sharp,
  ...stage
}: PictureStageProps) {
  return (
    <Stage {...stage} width={picture.width} height={picture.height} aria-label={label}>
      <PictureCanvas picture={picture} finish={finish} testId={testId} sharp={sharp} />
      {children}
    </Stage>
  );
}

export interface NamedPicture {
  /** 檔名主體（不含副檔名） */
  name: string;
  picture: Picture;
  /** 點陣輸出的加工（改像素）；有給時不能存 SVG */
  finish?: PictureFinish;
  /** 打包時固定用原本的大小，不照「尺寸」放大（平台指定大小的圖：訂閱徽章；直播小物引入） */
  exact?: boolean;
}

const FORMATS: readonly PictureFormat[] = ['png', 'jpeg', 'webp', 'svg'];
const FORMAT_LABEL: Record<PictureFormat, string> = {
  png: 'PNG',
  jpeg: 'JPEG',
  webp: 'WebP',
  svg: 'SVG',
};
const FORMAT_DESC: Record<PictureFormat, string> = {
  png: '最清楚，可以透明。',
  jpeg: '檔案小；透明的地方變成白色。',
  webp: '檔案最小，可以透明；CCFOLIA 可以用。',
  svg: '向量檔，放大不糊；文字用開檔那台電腦的字型。',
};
/** 圖上沒有文字圖元（字已經換成外框）時的說明 */
const SVG_SHAPES = '向量檔，放大不糊；全部是外框，不用裝字型。';
const hasText = (items: readonly Shape[]): boolean =>
  items.some((s) => s.type === 'text' || (s.type === 'group' && hasText(s.items)));
const extOf = (f: PictureFormat) => (f === 'jpeg' ? 'jpg' : f);

export function PictureExport({
  current,
  bundle,
  exact,
  waiting,
  disabled,
  ref,
  children,
}: {
  /** 目前這張 */
  current: NamedPicture;
  /** 大小由工具自己決定，不讓人選幾倍（像素圖放大會糊；2026-12-24） */
  exact?: boolean;
  /** 整組打包成 ZIP（函式：按下時才算） */
  bundle?: {
    label: string;
    name: string;
    build: () => { pictures: NamedPicture[]; files?: ZipEntry[] };
  };
  /** 圖還在算：按了匯出會等到算好再存（2026-12-24） */
  waiting?: boolean;
  /** 不能匯出的原因 */
  disabled?: string | null;
  ref?: Ref<ExportPanelHandle>;
  /** 匯出按鈕上面的其他設定 */
  children?: ReactNode;
}) {
  const webp = useWebpSupport();
  const toast = useToast();
  const [settings, setSettings] = useState({
    format: 'png',
    fps: 30,
    plays: 0,
    scale: exact ? 1 : 2,
    quantize: false,
  });
  const [busy, setBusy] = useState(false);
  const format = settings.format as PictureFormat;
  const guard = useCallback(() => {
    if (disabled) throw new Error(disabled);
  }, [disabled]);
  /* 等圖算好，拿到的是最新的那一張 */
  const live = useRef({ current, bundle, waiting });
  live.current = { current, bundle, waiting };
  const latest = async () => {
    for (let i = 0; live.current.waiting && i < 600; i++)
      await new Promise((done) => setTimeout(done, 100));
    return live.current;
  };
  const zip = async () => {
    if (!bundle) return;
    setBusy(true);
    try {
      guard();
      const { pictures, files = [] } = ((await latest()).bundle ?? bundle).build();
      const entries: ZipEntry[] = [...files];
      for (const p of pictures) {
        const { blob } = await pictureBlob(
          p.picture,
          format,
          p.exact ? 1 : settings.scale,
          p.finish,
        );
        entries.push({
          name: `${safeFileName(p.name)}.${extOf(format)}`,
          data: new Uint8Array(await blob.arrayBuffer()),
          level: format === 'svg' ? 6 : 0,
        });
      }
      const name = `${safeFileName(bundle.name)}.zip`;
      downloadBlob(new Blob([zipFiles(entries)], { type: 'application/zip' }), name);
      toast({ title: `已下載 ${name}`, tone: 'success' });
    } catch (e) {
      toast({
        title: '打包失敗',
        description: e instanceof Error ? e.message : undefined,
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <ExportPanel
        ref={ref}
        formats={FORMATS.filter((id) => id !== 'svg' || !current.finish).map((id) => ({
          id,
          label: FORMAT_LABEL[id],
          description:
            id === 'svg' && !hasText(current.picture.items) ? SVG_SHAPES : FORMAT_DESC[id],
          disabled: id === 'webp' && !webp,
          disabledReason: id === 'webp' && !webp ? '這個瀏覽器不支援輸出 WebP。' : undefined,
        }))}
        baseSize={{ width: current.picture.width, height: current.picture.height }}
        scaleOptions={exact ? [1] : [1, 2, 3, 4]}
        settings={settings}
        onSettingsChange={setSettings}
        resetKey={current.finish ?? current.picture}
        headerShortcut
        copyable={false}
        extra={children}
        onExport={async (s) => {
          guard();
          const f = s.format as PictureFormat;
          const now = (await latest()).current;
          const out = await pictureBlob(now.picture, f, s.scale, now.finish);
          return { ...out, fileName: `${safeFileName(now.name)}.${extOf(f)}` };
        }}
      />
      <div className="flex flex-wrap gap-2">
        {bundle ? (
          <Button loading={busy} disabled={busy} onClick={() => void zip()} wrap>
            {bundle.label}
          </Button>
        ) : null}
        <Button
          wrap
          onClick={async () => {
            if (disabled) {
              toast({ title: disabled, tone: 'warning' });
              return;
            }
            const r = await copyImage(
              latest()
                .then(({ current: c }) => pictureBlob(c.picture, 'png', settings.scale, c.finish))
                .then((o) => o.blob),
            );
            toast(
              r.ok
                ? { title: '已複製圖片', tone: 'success' }
                : { title: '複製失敗，請改用下載', tone: 'warning' },
            );
          }}
        >
          複製圖片
        </Button>
      </div>
    </div>
  );
}
