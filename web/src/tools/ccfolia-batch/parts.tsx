/**
 * 小元件：圖片的顯示網址（資產庫的物件網址）、縮圖、圖片選單、拖放目標、各區塊的狀態訊息、小標籤。
 */
import { ImagePlus } from 'lucide-react';
import { type DragEvent, type ReactNode, useEffect, useState } from 'react';
import { filesInMemory, pickFiles } from '@/core/files';
import { pageImageSaves } from '@/core/storage';
import { Button, cn, Notice, Select, ThumbnailImage } from '@/ui';
import { addShelfFiles } from './actions';
import type { ShelfImage } from './model';
import { assets, markMissing, type StatusArea, useUi } from './store';
import { S } from './strings';

/** 圖片庫接受的檔案（選檔視窗用；實際依檔頭判斷） */
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp';

/** 圖片的顯示網址：資產庫的物件網址（讀取中 null）；找不到內容時 missing */
export function useImageSrc(im: ShelfImage | null | undefined): {
  src: string | null;
  missing: boolean;
} {
  const asset = im?.asset ?? null;
  const missing = useUi((s) => (asset ? s.missing.has(asset) : false));
  const [src, setSrc] = useState<{ asset: string; url: string } | null>(null);
  useEffect(() => {
    if (!asset || missing) return;
    let alive = true;
    assets
      .url(asset)
      .then((u) => {
        if (!alive) return;
        if (u) setSrc({ asset, url: u });
        else markMissing([asset], true);
      })
      .catch(() => alive && markMissing([asset], true));
    return () => {
      alive = false;
    };
  }, [asset, missing]);
  if (!asset) return { src: null, missing: false };
  return { src: src?.asset === asset ? src.url : null, missing };
}

/** 縮圖（透明處棋盤格）；沒有圖時文字，找不到內容時警告色文字 */
export function Thumb({
  image,
  className,
  emptyText = S.noImage,
}: {
  image: ShelfImage | null | undefined;
  className?: string;
  emptyText?: string;
}) {
  const { src, missing } = useImageSrc(image);
  return (
    <div
      className={cn(
        'flex items-end justify-center overflow-hidden rounded-md border border-dashed border-border-strong bg-surface-2 text-center text-xs text-muted',
        className,
      )}
    >
      {!image ? (
        <span className="self-center px-1">{emptyText}</span>
      ) : missing ? (
        <span className="self-center px-1 text-warning">{S.imageMissing}</span>
      ) : (
        <ThumbnailImage source={src} />
      )}
    </div>
  );
}

const carriesFiles = (e: DragEvent): boolean => Array.from(e.dataTransfer.types).includes('Files');

/** 拖放目標：放開的圖片先加進圖片庫，再把第一張的 id 交給 onImage */
export function useImageDrop(onImage: (id: string) => void, area: StatusArea) {
  const [over, setOver] = useState(false);
  return {
    over,
    handlers: {
      onDragOver: (e: DragEvent) => {
        if (!carriesFiles(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        setOver(true);
      },
      onDragLeave: () => setOver(false),
      onDrop: (e: DragEvent) => {
        if (!carriesFiles(e)) return;
        e.preventDefault();
        setOver(false);
        const files = Array.from(e.dataTransfer.files);
        /* 讀檔、存進圖片庫、放上棋子的這段登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10） */
        void pageImageSaves().track(
          filesInMemory(files)
            .then((list) => addShelfFiles(list, area))
            .then((ids) => {
              if (ids[0]) onImage(ids[0]);
            }),
        );
      },
    },
  };
}

/**
 * 選一個檔案加進圖片庫，交給 apply（取消、格式不符時不呼叫）。選好之後存圖、apply 的這段登記在 pageImageSaves
 * （選檔視窗開著的時間不算；2026-12-10）。
 */
export async function pickOneImage(area: StatusArea, apply: (id: string) => void): Promise<void> {
  const files = await pickFiles({ accept: IMAGE_ACCEPT });
  if (!files.length) return;
  await pageImageSaves().track(
    addShelfFiles(files, area).then(([id]) => {
      if (id) apply(id);
    }),
  );
}

/** 圖片庫的圖片選單（前置選項＋每張圖）＋「加圖片」 */
export function ImageSelect({
  images,
  value,
  onChange,
  label,
  area,
  lead,
  className,
}: {
  images: readonly ShelfImage[];
  value: string;
  onChange: (value: string) => void;
  /** 選單與按鈕的無障礙名稱 */
  label: string;
  area: StatusArea;
  /** 前置選項（例如「自動」「沒有圖」）；值不在選項裡時選第一個 */
  lead: { value: string; label: string }[];
  className?: string;
}) {
  const current =
    images.some((im) => im.id === value) || lead.some((o) => o.value === value)
      ? value
      : lead[lead.length - 1].value;
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-1.5', className)}>
      <Select
        aria-label={label}
        size="sm"
        className="min-w-0 flex-1 basis-32"
        value={current}
        onValueChange={onChange}
        options={[
          ...lead,
          ...images.map((im) => ({ value: im.id, label: im.name || S.noNameRow })),
        ]}
      />
      <Button
        size="sm"
        icon={<ImagePlus />}
        aria-label={S.addImageFor(label)}
        onClick={() => void pickOneImage(area, onChange)}
      >
        {S.addImage}
      </Button>
    </div>
  );
}

/** 一個區塊的狀態訊息（沒有訊息時不顯示） */
export function StatusLine({ area, className }: { area: StatusArea; className?: string }) {
  const st = useUi((s) => s.status[area]);
  if (!st?.text) return null;
  return (
    <Notice tone={st.tone} className={className}>
      <span data-testid={`status-${area}`} data-tone={st.tone} key={st.seq}>
        {st.text}
      </span>
    </Notice>
  );
}

/** 小標籤（清單的標記） */
export function Badge({
  children,
  tone = 'muted',
}: {
  children: ReactNode;
  tone?: 'muted' | 'warn' | 'accent';
}) {
  return (
    <span
      className={cn(
        'ml-1 inline-block rounded-sm border px-1 text-xs leading-4 whitespace-nowrap',
        tone === 'warn' && 'border-warning text-warning',
        tone === 'accent' && 'border-accent text-accent',
        tone === 'muted' && 'border-border-strong text-muted',
      )}
    >
      {children}
    </span>
  );
}
