/**
 * 檔案拖放區（FileDrop）與圖片拖放區（ImageDrop）：拖放、貼上（Ctrl+V）、選檔，可多檔。
 * ImageDrop 會把圖片解碼成 ImageBitmap 再交給 onImages。
 *
 * 收到檔案之後的背景工作（讀進記憶體、解碼，和 onFiles／onImages 回傳的 promise：存進圖片庫、寫進內容）
 * 自動登記在這一頁的 `pageImageSaves()`（`@/core/storage`，2026-12-10）：共用的專案選單、匯出面板輸出前會等它。
 * 工具的回呼要回傳「存好、寫進內容」的 promise（`onFiles={(files) => addFiles(files)}`，不要 `void`）；
 * 不要把等使用者回答（確認、裁切對話框）的時間算進去。登記時帶上檔案的種類（`fileKinds`：圖片、字型、音檔、其他），
 * 等到上限時的提示照它寫（只有圖片時「有圖片還沒存好」，和以前相同）。
 */
import { ImagePlus, Upload } from 'lucide-react';
import { type DragEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { filesInMemory, matchesAccept } from '@/core/files';
import { loadImage } from '@/core/image';
import { type FileKind, keepFiles, keepPics } from '@/core/mine/shelf';
import { fileKinds, isPromiseLike, trackDropWork } from '@/core/storage/pending';
import { ArtLibraryButton, type LibraryTab } from './ArtLibraryButton';
import { buttonClass } from './Button';
import { cn } from './cn';
import { MyFilesButton } from './MyFilesButton';
import { MyPicsButton } from './MyPicsButton';
import { SoundLibraryButton, type SoundTab } from './SoundLibraryButton';
import { isEditableTarget } from './shortcuts';

export interface FileDropProps {
  /**
   * 收到檔案。回傳 promise 時（例如存進圖片庫再寫進內容），這段工作登記在 `pageImageSaves()`：
   * 專案選單、匯出面板與工具自己的輸出會等它做完（2026-12-10）。
   */
  onFiles: (files: File[]) => unknown;
  /** 同 <input accept>，例如 'image/*'、'.json' */
  accept?: string;
  multiple?: boolean;
  /**
   * 貼上：'document'（整頁都接收，頁面上只有一個拖放區時用；預設）、
   * 'focus'（拖放區或其按鈕有焦點時才接收）、'off'
   */
  paste?: 'document' | 'focus' | 'off';
  /** 主要文字 */
  label?: ReactNode;
  /** 選檔按鈕文字（預設「選擇檔案」） */
  buttonLabel?: string;
  /** 補充說明（格式、大小） */
  hint?: ReactNode;
  /** 不符合 accept 的檔案 */
  onReject?: (files: File[]) => void;
  /**
   * 是否依 accept 過濾收到的檔案（預設 true）。
   * false：accept 只用在選檔視窗，所有檔案都交給 onFiles，由工具自己判斷（例如讀檔頭辨認沒有副檔名的圖片）。
   */
  filterByAccept?: boolean;
  icon?: ReactNode;
  /** 精簡樣式（一行） */
  compact?: boolean;
  /**
   * 整個拖放區都可以點（點空白處也開啟選檔視窗；預設 false：只有選檔按鈕可以點）。
   * 鍵盤操作仍用裡面的選檔按鈕。
   */
  clickable?: boolean;
  disabled?: boolean;
  /**
   * 交給 onFiles 前先把檔案讀進記憶體（預設 true，見 `@/core/files` 的 filesInMemory：Android 的相片挑選器給的檔案，
   * 讀取權限之後會失效）。onFiles 因此晚一點（讀完）才呼叫。false：直接交出原本的 File（例如要自己邊讀邊處理的大檔）。
   */
  readNow?: boolean;
  /**
   * 多一顆「從素材庫選」（館藏物品、老照片、剪紙、小圖案；`ArtLibraryButton`）。值是先開哪一類。
   * 選好的圖當成一個檔案交給 onFiles，和自己上傳的一樣用（2026-12-23）。
   */
  library?: LibraryTab;
  /** 素材庫選完不關、接著選下一張（預設同 multiple；收好幾個檔案卻只用一張的欄位給 false） */
  libraryMultiple?: boolean;
  /**
   * 收圖片時多一顆「我的圖」（在別的工具放過、做好的圖；還沒有收過圖時不出現），放進來的圖也會收進去
   * （2026-12-24；`@/core/mine`）。預設：accept 收圖片就有。false：不要（例如放的是要保密的圖）。
   */
  mine?: boolean;
  /**
   * 多一顆「我的聲音」「剛才的日誌」「我的動作」「我的 3D 模型」（還沒有收過時不出現），放進來的也收進去（2026-12-25）。
   * 預設看 accept：收聲音、動作（.bvh、.vrma）、3D 模型（.vrm、.glb）就有；日誌是一般的 HTML，要自己給 `"log"`。
   * false：不要（放的是要保密的檔）。
   */
  mineFiles?: FileKind | false;
  /** 收聲音時多一顆「從聲音庫選」，值是先開哪一類（預設配樂）；false：不要（只收人聲的欄位）（2026-12-25） */
  sounds?: SoundTab | false;
  className?: string;
  'aria-label'?: string;
}

/** 用來看 accept 收不收圖片 */
const ANY_IMAGE = { name: 'a.png', type: 'image/png' };
const ANY_SOUND = { name: 'a.mp3', type: 'audio/mpeg' };
/** accept 收哪一種「我的檔案」；圖片另外算 */
function kindOfAccept(accept: string | undefined): FileKind | false {
  if (!accept) return false;
  if (matchesAccept(ANY_SOUND, accept)) return 'sound';
  if (matchesAccept({ name: 'a.bvh', type: '' }, accept)) return 'motion';
  if (matchesAccept({ name: 'a.vrm', type: '' }, accept)) return 'model';
  return false;
}

export function FileDrop({
  onFiles,
  accept,
  multiple = false,
  paste = 'document',
  label = '把檔案拖到這裡',
  buttonLabel = '選擇檔案',
  hint,
  onReject,
  filterByAccept = true,
  icon = <Upload />,
  compact,
  clickable = false,
  disabled,
  readNow = true,
  library,
  libraryMultiple = multiple,
  mine = !!accept && matchesAccept(ANY_IMAGE, accept),
  mineFiles = kindOfAccept(accept),
  sounds = !!accept && matchesAccept(ANY_SOUND, accept) && 'bgm',
  className,
  ...rest
}: FileDropProps) {
  const inputId = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const handlers = useRef({ onFiles, onReject, readNow });
  handlers.current = { onFiles, onReject, readNow };

  /** known：從素材庫、「我的圖」選的，不用再收一次 */
  const deliver = (list: File[], known = false) => {
    if (disabled || !list.length) return;
    const pass = (f: File) => !filterByAccept || matchesAccept(f, accept);
    const ok = list.filter(pass);
    const bad = list.filter((f) => !pass(f));
    if (bad.length) handlers.current.onReject?.(bad);
    if (!ok.length) return;
    const picked = multiple ? ok : ok.slice(0, 1);
    /*
     * 讀檔與回呼回傳的工作登記在這一頁的 pageImageSaves：匯出、存專案檔前會等它（2026-12-10）。
     * 帶上檔案的種類（圖片、字型、音檔…）：等到上限時的提示照它寫
     */
    const kinds = fileKinds(picked, accept);
    const remember = (files: File[]) => {
      if (known) return;
      const items = files.map((blob) => ({ blob, name: blob.name }));
      if (mine) keepPics(items, false);
      /* 日誌、動作（可以是 GLB、FBX）看名字分不出來，照欄位說的；其他照檔案自己是哪一種 */
      if (mineFiles)
        keepFiles(
          items,
          false,
          mineFiles === 'log' || mineFiles === 'motion' ? mineFiles : undefined,
        );
    };
    if (!handlers.current.readNow) {
      const work = handlers.current.onFiles(picked);
      if (isPromiseLike(work)) trackDropWork(Promise.resolve(work), kinds);
      return;
    }
    /* 在拖放、貼上、選檔的當下就開始讀（filesInMemory 同步開始每個檔案的讀取） */
    trackDropWork(
      filesInMemory(picked).then((files) => {
        remember(files);
        return handlers.current.onFiles(files);
      }),
      kinds,
    );
  };
  const deliverRef = useRef(deliver);
  deliverRef.current = deliver;

  useEffect(() => {
    if (paste === 'off' || disabled) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (!files.length) return;
      if (paste === 'focus' && !root.current?.contains(document.activeElement)) return;
      if (paste === 'document' && isEditableTarget(e.target)) return;
      e.preventDefault();
      deliverRef.current(files);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [paste, disabled]);

  const onDrag = (e: DragEvent<HTMLDivElement>) => {
    if (disabled || !Array.from(e.dataTransfer.types).includes('Files')) return;
    e.preventDefault();
    if (e.type === 'dragenter') depth.current++;
    if (e.type === 'dragleave') depth.current--;
    if (e.type === 'dragover') e.dataTransfer.dropEffect = 'copy';
    setOver(depth.current > 0);
  };

  const more = !!library || mine || !!mineFiles || !!sounds;
  const choose = (
    <label
      htmlFor={inputId}
      className={cn(
        buttonClass('secondary', 'sm'),
        more && 'justify-center',
        disabled ? 'pointer-events-none' : 'cursor-pointer',
        'focus-within:focus-ring',
      )}
    >
      {buttonLabel}
      <input
        ref={input}
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          deliver(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
    </label>
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: 拖放區是一組控制項（拖放＋選檔按鈕），不是表單分組
    // biome-ignore lint/a11y/useKeyWithClickEvents: clickable 只是讓滑鼠點空白處也能選檔；鍵盤用裡面的選檔按鈕
    <div
      ref={root}
      role="group"
      aria-label={rest['aria-label'] ?? (typeof label === 'string' ? label : '檔案拖放區')}
      aria-disabled={disabled || undefined}
      onDragEnter={onDrag}
      onDragOver={onDrag}
      onDragLeave={onDrag}
      onDrop={(e) => {
        if (disabled) return;
        e.preventDefault();
        depth.current = 0;
        setOver(false);
        deliver(Array.from(e.dataTransfer.files));
      }}
      onClick={
        clickable
          ? (e) => {
              if (disabled) return;
              /* 點在選檔按鈕（label）上時由按鈕自己開啟，不重複 */
              if ((e.target as Element).closest?.('label,input,button,a')) return;
              input.current?.click();
            }
          : undefined
      }
      data-over={over || undefined}
      data-clickable={(clickable && !disabled) || undefined}
      className={cn(
        'flex rounded-lg border-2 border-dashed border-border-strong bg-surface-2 text-center transition-colors',
        'data-over:border-accent data-over:bg-accent-soft',
        compact
          ? 'flex-row items-center gap-3 px-3 py-2 text-left'
          : 'flex-col items-center gap-2 px-4 py-6',
        clickable && !disabled && 'cursor-pointer hover:border-accent',
        disabled && 'opacity-50',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn('text-accent', compact ? '[&_svg]:size-5' : '[&_svg]:size-7')}
      >
        {icon}
      </span>
      <div className={cn('flex min-w-0 flex-col gap-0.5', compact && 'flex-1')}>
        <span className="text-sm font-medium text-fg">{label}</span>
        <span className="text-xs text-muted">
          {paste !== 'off' ? '也可以直接貼上（Ctrl+V）' : null}
          {hint ? (
            <>
              {paste !== 'off' ? '；' : null}
              {hint}
            </>
          ) : null}
        </span>
      </div>
      {more ? (
        <div className={cn('flex gap-1.5', compact ? 'flex-col items-stretch' : 'flex-wrap')}>
          {choose}
          {library ? (
            <ArtLibraryButton
              first={library}
              multiple={libraryMultiple}
              disabled={disabled}
              onFile={(f) => deliver([f], true)}
            />
          ) : null}
          {mine ? (
            <MyPicsButton
              accept={accept}
              multiple={libraryMultiple}
              disabled={disabled}
              onFile={(f) => deliver([f], true)}
            />
          ) : null}
          {sounds ? (
            <SoundLibraryButton
              first={sounds}
              multiple={multiple}
              disabled={disabled}
              onFile={(f) => deliver([f], true)}
            />
          ) : null}
          {mineFiles ? (
            <MyFilesButton
              kind={mineFiles}
              accept={accept}
              multiple={multiple && mineFiles !== 'log'}
              disabled={disabled}
              onFiles={(files) => deliver(files, true)}
            />
          ) : null}
        </div>
      ) : (
        choose
      )}
    </div>
  );
}

export interface DroppedImage {
  file: File;
  bitmap: ImageBitmap;
  width: number;
  height: number;
}

export interface ImageDropProps extends Omit<FileDropProps, 'onFiles'> {
  /** 收到原始檔案（不解碼）；回傳 promise 時同 FileDrop 的 onFiles（輸出前會等它） */
  onFiles?: (files: File[]) => unknown;
  /** 收到解碼後的圖片；回傳 promise 時（存進圖片庫、寫進內容）輸出前會等它 */
  onImages?: (images: DroppedImage[]) => unknown;
  /** 解碼失敗時（例如損壞的檔案） */
  onError?: (message: string, file: File) => void;
}

export function ImageDrop({
  onFiles,
  onImages,
  onError,
  accept = 'image/*',
  label = '把圖片拖到這裡',
  icon = <ImagePlus />,
  ...rest
}: ImageDropProps) {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1">
      <FileDrop
        {...rest}
        accept={accept}
        label={label}
        icon={icon}
        onReject={(files) => {
          const msg = `不支援的檔案：${files.map((f) => f.name).join('、')}`;
          setError(msg);
          rest.onReject?.(files);
        }}
        onFiles={async (files) => {
          setError(null);
          /* 回傳的工作（含 onFiles、onImages 回傳的 promise）由 FileDrop 登記在 pageImageSaves */
          const raw = onFiles?.(files);
          if (!onImages) {
            await raw;
            return;
          }
          const out: DroppedImage[] = [];
          for (const file of files) {
            try {
              const bitmap = await loadImage(file);
              out.push({ file, bitmap, width: bitmap.width, height: bitmap.height });
            } catch {
              const msg = `無法讀取「${file.name}」，檔案可能已損壞。`;
              setError(msg);
              onError?.(msg, file);
            }
          }
          const work = out.length ? onImages(out) : undefined;
          await Promise.all([raw, work]);
        }}
      />
      {error ? (
        <p role="alert" className="m-0 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
