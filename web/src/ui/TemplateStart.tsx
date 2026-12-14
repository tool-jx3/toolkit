/**
 * 開頁的範本畫面（2026-12-13 介面質感第四批）：放在**預覽區**當空狀態（不自動彈出對話框），作業是新的時取代預覽：
 * 小標、問句標題、一句說明、步驟路徑、「上次的作業」（有的時候）、範本卡（TemplateGallery）、空白開始、開啟專案檔。
 * 什麼時候顯示由工具決定，通常用 `@/core/storage` 的 `createStartScreen`（第一次造訪、清空之後；開始了就關掉）。
 * 原本的範本對話框、設定裡的範本區照舊；這個元件不改它們。
 *
 * ```tsx
 * const { open, previous } = start.use();
 * preview={open ? (
 *   <TemplateStart title="要畫什麼樣的魔法陣？" steps={['選範本', '調整', '匯出']} templates={items}
 *     onApply={(t) => apply(t.data)} blank={{ onSelect: blank }} onOpenFile={() => menu.current?.openFile()}
 *     resume={previous ? { savedAt: previous.savedAt, onResume: start.resume } : null} />
 * ) : <Preview />}
 * ```
 */
import { ChevronRight, FolderOpen, History, Plus } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { Button } from './Button';
import { cn, SECTION_TITLE_CLASS } from './cn';
import { Eyebrow } from './Eyebrow';
import { STEP_NUMBER_CLASS, STEP_NUMBER_STATE } from './StepNumber';
import { TemplateGallery, type TemplateGalleryProps, type TemplateItem } from './TemplateGallery';

export interface TemplateStartProps<T> {
  /** 問句標題（例：「要畫什麼樣的魔法陣？」） */
  title: ReactNode;
  /** 標題上面的小標（例：工具名、「開始」） */
  eyebrow?: ReactNode;
  /** 標題下面一句說明（做得出什麼） */
  lead?: ReactNode;
  /** 步驟路徑（例：['選範本', '調整', '匯出']） */
  steps?: readonly ReactNode[];
  templates: readonly TemplateItem<T>[];
  onApply: (template: TemplateItem<T>) => void;
  /** 範本卡的其他設定（size、filter、tagOrder…）；套用前不確認（作業是新的） */
  gallery?: Omit<TemplateGalleryProps<T>, 'templates' | 'onApply'>;
  /** 空白開始（label 預設「空白開始」；不給時沒有這顆按鈕） */
  blank?: { label?: string; onSelect: () => void } | null;
  /** 開啟專案檔（例：ProjectMenu 的 ref 的 openFile；不給時沒有這顆按鈕） */
  onOpenFile?: (() => void) | null;
  /** 上次的作業（清空之前的；不給或 null 時沒有這個入口） */
  resume?: { savedAt: number; onResume: () => void; label?: ReactNode } | null;
  className?: string;
}

const when = (ms: number) => {
  const d = new Date(ms);
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};

export function TemplateStart<T>({
  title,
  eyebrow,
  lead,
  steps,
  templates,
  onApply,
  gallery,
  blank,
  onOpenFile,
  resume,
  className,
}: TemplateStartProps<T>) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      data-template-start=""
      className={cn(
        'flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-surface p-4',
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h2 id={titleId} className="m-0 text-xl font-bold text-fg">
          {title}
        </h2>
        {lead ? <p className="m-0 text-sm text-muted">{lead}</p> : null}
      </div>
      {steps?.length ? (
        /*
         * 分隔的「›」放在每一項左邊的間隔裡（絕對定位），清單 overflow-hidden：換行之後在行首的那一項，它的「›」落在清單左邊外面、
         * 被裁掉，第二行開頭不會掛一個「›」。間隔 26 px＝以前「間隔 6＋箭頭 14＋間隔 6」，一行放得下時位置和以前一樣
         */
        <ol
          aria-label="步驟"
          className="m-0 flex list-none flex-wrap items-center gap-x-[26px] gap-y-1 overflow-hidden p-0"
        >
          {steps.map((label, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 步驟是固定順序的清單
            <li key={i} className="relative inline-flex items-center gap-1.5 text-sm text-fg">
              {i > 0 ? (
                <ChevronRight
                  aria-hidden
                  data-step-separator=""
                  className="-translate-y-1/2 absolute top-1/2 right-full mr-1.5 size-3.5 text-muted"
                />
              ) : null}
              <span
                aria-hidden
                className={cn(
                  STEP_NUMBER_CLASS.sm,
                  STEP_NUMBER_STATE[i === 0 ? 'current' : 'todo'],
                )}
              >
                {i + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
      ) : null}
      {resume ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-border bg-surface-2 px-3 py-2">
          <History aria-hidden className="size-4 shrink-0 text-muted" />
          <p className="m-0 min-w-0 flex-1 text-sm text-fg">
            {resume.label ?? '上次的作業'}
            <span className="ml-1.5 text-xs text-muted tabular-nums">
              （{when(resume.savedAt)} 重設之前）
            </span>
          </p>
          <Button size="sm" onClick={resume.onResume}>
            回到上次的作業
          </Button>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <h3 className={cn('m-0', SECTION_TITLE_CLASS)}>從範本開始</h3>
        <TemplateGallery
          aria-label="範本"
          {...gallery}
          confirm={false}
          templates={templates}
          onApply={onApply}
        />
      </div>
      {blank || onOpenFile ? (
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          {blank ? (
            <Button icon={<Plus />} onClick={blank.onSelect}>
              {blank.label ?? '空白開始'}
            </Button>
          ) : null}
          {onOpenFile ? (
            <Button icon={<FolderOpen />} onClick={onOpenFile}>
              開啟專案檔…
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
