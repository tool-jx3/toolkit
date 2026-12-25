/**
 * 專案選單：存成專案檔（.json；有附加檔案時 .zip）、開啟專案檔、重設；旁邊顯示自動存檔狀態。
 * 專案檔格式見 core/storage/project.ts（開啟時自動分辨 JSON 或 ZIP）。
 * 檔名、確認與重設的文字可以換；存檔／開啟的結果也可以交給工具（onNotify、onSaved、onLoadError、
 * onLoad 的第四個參數），讓工具寫進自己的狀態列。不是這個工具的專案檔時可以先交給工具（onForeignFile，例如讀原作的檔案）。
 * 版本比 maxVersion（預設＝version）新的專案檔不開、說明原因（讀檔後、確認之前；目前的內容不動）。
 * 剛套用、還在背景存的圖：給 pending 時存檔前先等它（2026-12-09）；這一頁的加圖（`pageImageSaves()`：選檔、拖放、貼上
 * 之後還在存的圖）一律先等（2026-12-10），等完用最新的 getData／getFiles（有圖時才給 getFiles 的工具也存得到圖）。
 */
import { ChevronDown, FolderOpen, Library, RotateCcw, Save } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import {
  type ComponentType,
  type ReactNode,
  type Ref,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { downloadBytes, downloadText, fileNameWithExt, pickFiles, readAsBytes } from '@/core/files';
import { setToolSwaps, toolSwaps } from '@/core/fonts/toolSwaps';
import { passProject, takeProject } from '@/core/parts';
import { useAnySaveError, useSavePaused } from '@/core/storage';
import { PENDING_STALLED_NOTICE, type PendingWork, pageImageSaves } from '@/core/storage/pending';
import {
  type ParsedProject,
  type ProjectBinary,
  type ProjectFile,
  ProjectFileError,
  ProjectForeignError,
  ProjectNewerError,
  parseProjectBytes,
  serializeProject,
  serializeProjectZip,
} from '@/core/storage/project';
import { titleOf, worksAvailable } from '@/core/storage/works';
import { buttonClass } from './Button';
import { cn } from './cn';
import { type ConfirmOptions, useConfirm } from './Dialog';
import { useToast } from './Toast';
import { useNextCommit } from './useNextCommit';
import type { ProjectPack, WorksDialogProps } from './WorksDialog';

/** 專案選單的結果通知（給了 onNotify 時改用它，不跳通知；工具可以寫進自己的狀態列） */
export interface ProjectNotice {
  kind: 'saved' | 'opened' | 'open-failed' | 'reset';
  /** opened 有 warnings 時是 warning */
  tone: 'success' | 'warning' | 'danger' | 'info';
  /** 存檔或開啟的檔名 */
  fileName?: string;
  /** 開啟失敗的原因（可直接顯示） */
  message?: string;
  /** 開啟成功、但有要提醒的事（onLoad 回傳的 warnings；沒有時不帶這個欄位） */
  warnings?: string[];
}

/**
 * onLoad 可以回傳它：開啟成功，但有要提醒的事（例如專案檔的圖片存不進這個瀏覽器、重新整理之後就不見了）。
 * 和「已開啟專案檔」合成一則警告色的通知（給了 onNotify 時放在 notice.warnings）。空字串、null、false 略過。
 */
export interface ProjectLoadResult {
  warnings: readonly (string | null | undefined | false)[];
}

/** onLoad 的回傳值裡的提醒（不是 ProjectLoadResult 時沒有） */
function loadWarnings(r: unknown): string[] {
  if (!r || typeof r !== 'object' || !Array.isArray((r as ProjectLoadResult).warnings)) return [];
  return [
    ...new Set(
      (r as ProjectLoadResult).warnings.filter((w): w is string => typeof w === 'string' && !!w),
    ),
  ];
}

export interface ProjectMenuProps<T> {
  /** 工具 id（寫進專案檔，開啟時檢查） */
  toolId: string;
  /** 專案資料的版本（資料結構改變時加 1） */
  version?: number;
  /**
   * 能開的最新版本（預設＝version）：專案檔的版本比它新時不開，說明「這是較新版本的網站存的專案檔…」
   * （newerMessage 可換）；在讀檔之後、開啟的確認之前，目前的內容不動，也不交給 onForeignFile。
   * null：不檢查，交給 onLoad（工具自己決定，例如 scenario-timeline 開啟並提醒）。2026-12 共用層小修新增。
   */
  maxVersion?: number | null;
  /** 較新版本的專案檔的說明（預設 core/storage 的 PROJECT_NEWER_MESSAGE；工具原本就有自己的說明時用） */
  newerMessage?: string;
  /** 取得要存的資料 */
  getData: () => T;
  /**
   * 開啟專案檔後套用（回傳 false 或丟錯表示資料不合用，會顯示錯誤；可以是 async）。
   * 回傳 `{ warnings }`（ProjectLoadResult）時，提醒和「已開啟專案檔」合成一則警告色的通知。
   * files：ZIP 專案檔附帶的檔案（名稱 → 位元組；JSON 專案檔是空的）；source：使用者選的檔案（顯示檔名用）。
   */
  onLoad: (data: T, file: ProjectFile<T>, files: Map<string, Uint8Array>, source: File) => unknown;
  onReset: () => void;
  /** 最後自動存檔時間（毫秒）；null 表示還沒存過 */
  savedAt?: number | null;
  /** 專案檔名（不含副檔名，預設工具 id）；會接上「_YYYYMMDD」 */
  fileName?: string;
  /** 自訂完整檔名（不含副檔名，例如 `height-board_20261001-1551`）；給了就不用 fileName 的規則 */
  fileNameFor?: (now: Date) => string;
  /** 完整檔名（含副檔名，例：`messagebox.message-box.json`）；給了就照用，不加日期、不改副檔名 */
  exactFileName?: string;
  /** 完整檔名的函式版（含副檔名，例：`chatwindow.chatwindow.json`） */
  saveFileName?: () => string;
  /**
   * 附加的二進位檔（圖片等）：有給時存成 ZIP（project.json＋files/…）。
   * 例：`getFiles={() => assets.exportFiles(ids)}`
   */
  getFiles?: () => ProjectBinary[] | Promise<ProjectBinary[]>;
  /** 存檔前檢查：回傳文字時不存，改顯示這段訊息（例如「還沒有角色」） */
  beforeSave?: () => string | null | undefined;
  /**
   * 開啟前的確認：
   * - 不給或 true：讀檔後詢問「目前的設定會被取代」（原本的行為）
   * - false 或 null：不確認
   * - ConfirmOptions 或函式：**在選檔之前**詢問（取消就不開選檔視窗），函式可以依目前狀態決定
   */
  confirmOpen?: boolean | ConfirmOptions | null | (() => ConfirmOptions | null);
  /** 開啟成功後的通知（預設「已開啟專案檔」） */
  openedMessage?: string;
  /** 結果通知：給了就呼叫它，不顯示 toast（onSaved／onLoadError 仍會呼叫） */
  onNotify?: (notice: ProjectNotice) => void;
  /** 存好專案檔之後（例如寫進工具自己的狀態列） */
  onSaved?: (fileName: string) => void;
  /** 開啟專案檔失敗時（訊息可直接顯示） */
  onLoadError?: (message: string) => void;
  /** 重設的確認對話框（覆寫預設的標題、說明、按鈕文字） */
  resetConfirm?: Partial<ConfirmOptions>;
  /** 選單上重設項目的文字（預設「重設…」） */
  resetLabel?: ReactNode;
  /** 「重設」項目與確認對話框的文字（resetLabel／resetConfirm 的簡寫） */
  resetText?: { label?: string; title?: string; description?: string; confirmLabel?: string };
  /** 額外的選單項目 */
  extraItems?: ReactNode;
  /** 重設項目停用（例如沒有內容可以重設時；height-board 實作時新增，不給時行為不變） */
  resetDisabled?: boolean;
  /**
   * 「開啟專案檔…」停用（例如匯出中不能換掉內容時；music-frame 修正時新增，不給時行為不變）。
   * 停用時不開選檔視窗；選檔視窗開著時才變成不能開啟的情況，由 onLoad 丟出說明原因的錯誤。
   */
  openDisabled?: boolean;
  /**
   * 取代旁邊的自動存檔狀態文字（例如「自動保存無法使用」）；讀取／準備專案檔中仍顯示進度。
   * 不給時，存不進瀏覽器會自己換成「自動儲存失敗」（2026-12-23）；別的分頁改過而暫停時一律是「自動儲存已暫停」。
   * height-board 實作時新增，不給時行為不變。
   */
  statusText?: ReactNode;
  /**
   * 狀態膠囊的點的顏色（2026-12-13 介面質感第二批）：success＝綠（已存好）、warning＝琥珀（存不了）、neutral＝灰。
   * 不給時：讀取／準備專案檔中＝主色、給了 statusText＝warning（各工具的 statusText 幾乎都是「自動儲存失敗」）、
   * 存過（savedAt）＝success、還沒存過＝neutral。statusText 不是失敗訊息的工具（height-board）自己給。
   */
  statusTone?: 'success' | 'warning' | 'neutral';
  /**
   * 開啟時選檔視窗接受的類型（預設：有 getFiles 時 .zip 與 .json，否則 .json）。
   * 只有部分專案檔帶附加檔案（getFiles 依設定給或不給）時，用它讓兩種都能開（loading-maker 移植時新增）。
   */
  openAccept?: string;
  /**
   * 讀到的檔案不是這個工具的專案檔時（JSON 壞掉、不是專案檔、別的工具的專案檔、ZIP 裡沒有 project.json），
   * 先交給工具（例如讀原作存的檔案）：回傳 true＝工具處理了（結果由工具自己通知），ProjectMenu 不再顯示錯誤；
   * false＝照常顯示共用的錯誤；丟出的錯誤照原文顯示。可以 async。讀檔後的確認（confirmOpen 預設）不會問，要問由工具自己問。
   * bytes 是檔案內容，error 是共用讀取的錯誤（訊息可直接顯示）。floor-plan 對等驗證後新增，不給時行為不變。
   */
  onForeignFile?: (
    file: File,
    bytes: Uint8Array,
    error: ProjectFileError,
  ) => boolean | Promise<boolean>;
  /**
   * 存專案檔前要等的背景工作（`@/core/storage` 的 createPendingWork；例如裁切對話框按「套用」就關、圖還在存）：
   * 有還沒結束的工作時先等它（旁邊顯示「準備專案檔中…」），再做 beforeSave、getFiles、getData；沒有時和以前一樣。
   * 等到上限（createPendingWork 的 timeoutMs，預設 30 秒）還沒好時照存，跳一則提示（PENDING_STALLED_NOTICE）。
   * 2026-12-09 新增（套用後馬上存檔拿到套用前的內容），不給時行為不變。
   * 這一頁的加圖（`pageImageSaves()`，共用拖放區自動登記）不必給，一律先等（2026-12-10）；等過之後用下一次畫面更新的
   * getData、getFiles、beforeSave、檔名（工具的閉包換成加圖後的那一份）。
   */
  pending?: PendingWork;
  /**
   * 選單裡的「我的作品…」（同一個工具存好幾份，2026-12-24；`@/core/storage/works`）。
   * 工具已經有自己的存檔格、快照時給 false。
   */
  works?: boolean;
  className?: string;
  /**
   * 從選單以外打開「開啟專案檔…」（例：開頁畫面的「開啟專案檔」按鈕；2026-12-13 介面質感第四批）。
   * 不給時和以前一樣。
   */
  ref?: Ref<ProjectMenuHandle>;
}

/** ProjectMenu 的 ref：從選單以外做選單的事 */
export interface ProjectMenuHandle {
  /** 和選單的「開啟專案檔…」相同（確認、選檔、讀檔、通知都一樣） */
  openFile: () => void;
}

const itemClass =
  'flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-fg outline-none data-highlighted:bg-accent-soft [&_svg]:size-4 [&_svg]:text-muted';

/** 選單項目（給 extraItems 用）；disabled：停用（scenario-timeline 新增，不給時行為不變） */
export function ProjectMenuItem({
  children,
  onSelect,
  icon,
  disabled,
}: {
  children: ReactNode;
  onSelect: () => void;
  icon?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <DropdownMenu.Item
      className={cn(itemClass, 'data-disabled:cursor-not-allowed data-disabled:opacity-50')}
      disabled={disabled}
      onSelect={onSelect}
    >
      {icon}
      {children}
    </DropdownMenu.Item>
  );
}

/** 狀態膠囊的點：存好了綠、存不了琥珀、處理中主色、還沒存灰 */
const STATUS_DOT = {
  success: 'bg-success',
  warning: 'bg-warning',
  neutral: 'bg-muted',
  busy: 'bg-accent',
} as const;

/**
 * 膠囊放不放得下（2026-12-13 介面質感第二批修正輪）：膠囊比一行字寬約 30 px（框、內距、點），頁首剛好放得下一行字時
 * 會讓按鈕換到下一行、頁首變高。所以量兩次頁首的高度——膠囊、一行字（`data-compact`：沒有框、內距、點，和改版前的字一樣）——
 * 膠囊讓頁首變高就用一行字。同一個時間點量完，畫面不會閃；不在頁首裡、或窄畫面不顯示時不量。
 */
function fitStatusPill(el: HTMLElement) {
  const header = el.closest('header');
  if (!header || getComputedStyle(el).display === 'none') {
    el.removeAttribute('data-compact');
    return;
  }
  /*
   * 量的時候頁首的版面會暫時變（例如群組分頁列變寬），瀏覽器會把分頁列的捲動位置夾回範圍內、量完也不會還原；
   * 先記下頁首裡捲動過的元素，量完放回去（GroupTabs 開頁對齊好的位置才不會跑掉）
   */
  const scrolled = [...header.querySelectorAll<HTMLElement>('*')]
    .filter((e) => e.scrollLeft !== 0)
    .map((e) => [e, e.scrollLeft] as const);
  el.removeAttribute('data-compact');
  const pill = header.getBoundingClientRect().height;
  el.setAttribute('data-compact', '');
  const plain = header.getBoundingClientRect().height;
  if (pill <= plain + 0.5) el.removeAttribute('data-compact');
  for (const [e, left] of scrolled) e.scrollLeft = left;
}

/** 膠囊放不下時變回一行字：開頁、字變了、視窗或頁首的大小變了（字型載入、按鈕增減）時再量一次 */
function useStatusPillFit(ref: { current: HTMLElement | null }) {
  const lastText = useRef<string | null>(null);
  /* 每次畫面更新看一下字有沒有變（讀 textContent 不會觸發版面計算），變了才量 */
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const text = el.textContent ?? '';
    if (text === lastText.current) return;
    lastText.current = text;
    fitStatusPill(el);
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    /* 下一格再量：不在 ResizeObserver 的回呼裡改版面（避免「ResizeObserver loop」錯誤） */
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitStatusPill(el));
    };
    window.addEventListener('resize', schedule);
    const header = el.closest('header');
    const ro =
      header && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (header) ro?.observe(header);
    void document.fonts?.ready.then(schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
    };
  }, [ref]);
}

const time = (ms: number) =>
  new Date(ms).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });

const pad2 = (n: number) => String(n).padStart(2, '0');

export function ProjectMenu<T>({
  toolId,
  version = 1,
  maxVersion,
  newerMessage,
  getData,
  onLoad,
  onReset,
  savedAt,
  fileName,
  fileNameFor,
  getFiles,
  beforeSave,
  exactFileName,
  saveFileName,
  confirmOpen,
  openedMessage = '已開啟專案檔',
  onNotify,
  onSaved,
  onLoadError,
  resetConfirm,
  resetLabel,
  resetText,
  extraItems,
  resetDisabled,
  openDisabled,
  statusText: ownStatus,
  statusTone: ownTone,
  openAccept,
  onForeignFile,
  pending,
  works = true,
  className,
  ref,
}: ProjectMenuProps<T>) {
  const confirm = useConfirm();
  const toast = useToast();
  const [busy, setBusy] = useState<'save' | 'open' | null>(null);
  /* 存檔用的工具回呼：等過背景工作之後讀最新的一份（下一次畫面更新傳下來的） */
  const live = useRef({ getData, getFiles, beforeSave, exactFileName, saveFileName, fileNameFor });
  live.current = { getData, getFiles, beforeSave, exactFileName, saveFileName, fileNameFor };
  const nextCommit = useNextCommit();

  /**
   * 現在的內容 → 專案檔（「存成專案檔」與「我的作品」共用）。工具說不能存（beforeSave）時說明原因、回傳 null；
   * 做不出來時丟錯。
   */
  const pack = async (): Promise<ProjectPack | null> => {
    /*
     * 剛套用、剛加進來還在背景存的圖先寫進內容（沒有時不等，和以前一樣在同一輪存檔）；
     * 等到上限還沒好就照存、提示可能不含它
     */
    const works = [...new Set([pending, pageImageSaves()])].filter(
      (w): w is PendingWork => !!w && w.status() !== 'idle',
    );
    if (works.length) {
      setBusy('save');
      try {
        const done = await Promise.all(works.map((w) => w.settled()));
        if (done.includes(false)) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
        await nextCommit();
      } finally {
        setBusy(null);
      }
    }
    const { getData, getFiles, beforeSave, exactFileName, saveFileName, fileNameFor } =
      live.current;
    const blocked = beforeSave?.();
    if (blocked) {
      toast({ title: blocked, tone: 'warning' });
      return null;
    }
    const stamp = new Date();
    const exact = exactFileName ?? saveFileName?.();
    const base =
      fileNameFor?.(stamp) ??
      `${fileName ?? toolId}_${stamp.getFullYear()}${pad2(stamp.getMonth() + 1)}${pad2(stamp.getDate())}`;
    try {
      if (getFiles) {
        setBusy('save');
        const files = await getFiles();
        const data = getData();
        return {
          name: exact ?? fileNameWithExt(base, 'zip'),
          content: serializeProjectZip(toolId, version, data, files, stamp, toolSwaps(toolId)),
          title: titleOf(data),
        };
      }
      const data = getData();
      return {
        name: exact ?? fileNameWithExt(base, 'json'),
        content: serializeProject(toolId, version, data, stamp, toolSwaps(toolId)),
        title: titleOf(data),
      };
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    try {
      const p = await pack();
      if (!p) return;
      if (typeof p.content === 'string') downloadText(p.content, p.name, 'application/json');
      else downloadBytes(p.content, p.name, 'application/zip');
      if (onNotify) onNotify({ kind: 'saved', tone: 'success', fileName: p.name });
      else toast({ title: '已存成專案檔', description: p.name, tone: 'success' });
      onSaved?.(p.name);
    } catch (e) {
      toast({
        title: '無法存成專案檔',
        description: e instanceof Error ? e.message : String(e),
        tone: 'danger',
      });
    }
  };

  const open = async () => {
    const pre =
      typeof confirmOpen === 'function'
        ? confirmOpen()
        : typeof confirmOpen === 'object'
          ? confirmOpen
          : null;
    if (pre && !(await confirm(pre))) return;
    const [file] = await pickFiles({
      accept:
        openAccept ??
        (getFiles ? '.zip,.json,application/zip,application/json' : '.json,application/json'),
    });
    if (!file) return;
    await openFile(file, confirmOpen === undefined || confirmOpen === true);
  };

  /** 讀專案檔、（要問就）問過之後換上；回傳有沒有換成 */
  const openFile = async (file: File, ask: boolean, opened = openedMessage): Promise<boolean> => {
    setBusy('open');
    try {
      const bytes = await readAsBytes(file);
      let project: ParsedProject<T>;
      try {
        project = parseProjectBytes<T>(bytes, toolId, {
          maxVersion: maxVersion === undefined ? version : maxVersion,
          newerMessage,
        });
      } catch (e) {
        /* 合併的工具：是另一個部分的專案檔，切過去打開 */
        if (e instanceof ProjectForeignError && passProject(toolId, e.tool, file)) return false;
        /* 不是這個工具的專案檔：先交給工具（例如原作的檔案），工具處理了就到此為止（較新版本的是自己的檔案，不交） */
        if (
          onForeignFile &&
          e instanceof ProjectFileError &&
          !(e instanceof ProjectNewerError) &&
          (await onForeignFile(file, bytes, e))
        )
          return true;
        throw e;
      }
      if (ask) {
        const ok = await confirm({
          title: '開啟專案檔？',
          description: `目前的設定會被「${file.name}」取代。`,
          confirmLabel: '開啟',
        });
        if (!ok) return false;
      }
      const loaded = await onLoad(project.data, project, project.files, file);
      if (loaded === false) throw new ProjectFileError('專案檔的內容無法使用。');
      setToolSwaps(toolId, project.pictureFonts);
      /* 開啟成功但有要提醒的事：同一則通知，警告色 */
      const warnings = loadWarnings(loaded);
      if (onNotify)
        onNotify(
          warnings.length
            ? { kind: 'opened', tone: 'warning', fileName: file.name, warnings }
            : { kind: 'opened', tone: 'success', fileName: file.name },
        );
      else
        toast({
          title: opened,
          description: warnings.length ? (
            <>
              {file.name}
              {warnings.map((w) => (
                <span key={w} className="block">
                  {w}
                </span>
              ))}
            </>
          ) : (
            file.name
          ),
          tone: warnings.length ? 'warning' : 'success',
        });
      return true;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (onNotify) onNotify({ kind: 'open-failed', tone: 'danger', fileName: file.name, message });
      else toast({ title: '無法開啟專案檔', description: message, tone: 'danger' });
      onLoadError?.(message);
      return false;
    } finally {
      setBusy(null);
    }
  };

  /* 合併的工具：另一個部分交過來的專案檔 */
  const openPassed = useRef(openFile);
  openPassed.current = openFile;
  useEffect(() => {
    const file = takeProject(toolId);
    if (file) void openPassed.current(file, true);
  }, [toolId]);

  const reset = async () => {
    const ok = await confirm({
      title: resetText?.title ?? '重設所有設定？',
      description: resetText?.description ?? '會回到預設值（可以用「復原」回來）。',
      confirmLabel: resetText?.confirmLabel ?? '重設',
      danger: true,
      ...resetConfirm,
    });
    if (ok) {
      onReset();
      setToolSwaps(toolId, undefined);
      if (onNotify) onNotify({ kind: 'reset', tone: 'info' });
      else toast({ title: '已重設' });
    }
  };

  useImperativeHandle(ref, () => ({ openFile: () => void open() }));

  /* 「我的作品」：對話框按了才載入 */
  const trigger = useRef<HTMLButtonElement>(null);
  const [Works, setWorks] = useState<ComponentType<WorksDialogProps> | null>(null);
  const [worksOpen, setWorksOpen] = useState(false);
  const showWorks = async () => {
    if (!Works) {
      try {
        const m = await import('./WorksDialog');
        setWorks(() => m.WorksDialog);
      } catch {
        toast({ title: '沒有打開「我的作品」', tone: 'danger' });
        return;
      }
    }
    setWorksOpen(true);
  };

  /* 存不進去、因為別的分頁改過而暫停時，不可以還寫著「自動儲存」（ToolShell 另外有一條說明與按鈕） */
  const failed = useAnySaveError(toolId);
  const paused = useSavePaused(toolId);
  const statusText = paused
    ? '自動儲存已暫停'
    : (ownStatus ?? (failed ? '自動儲存失敗' : undefined));
  const statusTone = paused || failed ? 'warning' : ownTone;
  const statusRef = useRef<HTMLSpanElement>(null);
  useStatusPillFit(statusRef);
  const tone =
    busy !== null
      ? 'busy'
      : statusText !== undefined
        ? (statusTone ?? 'warning')
        : (statusTone ?? (savedAt ? 'success' : 'neutral'));
  return (
    <div className={cn('flex items-center gap-2', className)}>
      {/* 等寬數字：時間變了寬度也不變，左邊的復原／重做不會跟著左右移（網站用的 Noto Sans TC 數字本來就等寬，
          Inter 這類數字不等寬的後備字型才看得出差別；2026-12-10）。
          「點＋短字」的小膠囊（2026-12-13 介面質感第二批）：字照舊，點的顏色是狀態；窄畫面（< 640 px）照舊不顯示。
          膠囊會讓頁首變高時是一行字（data-compact，fitStatusPill；和改版前的字一樣大） */}
      <span
        ref={statusRef}
        role="status"
        data-tone={tone}
        className={cn(
          'hidden items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs text-muted tabular-nums sm:inline-flex',
          'data-compact:gap-0 data-compact:rounded-none data-compact:border-0 data-compact:bg-transparent data-compact:p-0',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'size-1.5 shrink-0 rounded-full [[data-compact]>&]:hidden',
            STATUS_DOT[tone],
          )}
        />
        {busy === 'open'
          ? '讀取專案檔中…'
          : busy === 'save'
            ? '準備專案檔中…'
            : statusText !== undefined
              ? statusText
              : savedAt
                ? `已自動儲存（${time(savedAt)}）`
                : '設定會自動儲存'}
      </span>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          ref={trigger}
          className={buttonClass('secondary', 'sm')}
          disabled={busy !== null}
          aria-busy={busy !== null || undefined}
        >
          專案
          <ChevronDown aria-hidden className="size-3.5" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-48 rounded-md border border-border bg-surface p-1 shadow-2"
          >
            {works && worksAvailable() ? (
              <>
                <DropdownMenu.Item className={itemClass} onSelect={() => void showWorks()}>
                  <Library aria-hidden />
                  我的作品…
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-border" />
              </>
            ) : null}
            <DropdownMenu.Item className={itemClass} onSelect={save}>
              <Save aria-hidden />
              存成專案檔…
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={cn(itemClass, 'data-disabled:cursor-not-allowed data-disabled:opacity-50')}
              disabled={openDisabled}
              onSelect={open}
            >
              <FolderOpen aria-hidden />
              開啟專案檔…
            </DropdownMenu.Item>
            {extraItems}
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <DropdownMenu.Item
              className={cn(
                itemClass,
                'text-danger data-disabled:cursor-not-allowed data-disabled:opacity-50 [&_svg]:text-danger',
              )}
              disabled={resetDisabled}
              onSelect={reset}
            >
              <RotateCcw aria-hidden />
              {resetLabel ?? resetText?.label ?? '重設…'}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {Works && worksOpen ? (
        <Works
          toolId={toolId}
          pack={pack}
          openDisabled={openDisabled}
          open={(file, name) => openFile(file, false, `已換成「${name}」`)}
          onClose={() => setWorksOpen(false)}
          returnFocus={trigger.current}
        />
      ) : null}
    </div>
  );
}
