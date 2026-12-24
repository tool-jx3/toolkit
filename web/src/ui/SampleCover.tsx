/**
 * 還沒有內容的預覽上，先給人看做出來的樣子（2026-12-25）：一張現成的成品圖，加「用這個範例試試」。
 * - 圖是拍好的（`tools/<id>/sample.webp`，`scripts/sample-pictures.mjs` 重拍），只是蓋在上面給人看：
 *   不寫進文件、不匯出。什麼時候顯示由工具決定，只在文件還和剛打開時一樣的時候給，做了任何事就收起來。
 * - `SampleCover` 蓋住整個預覽（給 `Stage` 的 `cover`，或放在 `relative` 的容器裡）；除了按鈕都點得穿，
 *   底下「點一下選照片」照舊可以按、可以拖放。
 * - `SamplePicture` 只有那張圖，放在原本就有說明與按鈕的空白畫面裡。
 */
import { Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton } from './Button';
import { cn } from './cn';
import { useToast } from './Toast';

export interface SamplePictureProps {
  src: string;
  /** 圖裡有什麼（給輔助技術） */
  alt: string;
  className?: string;
}
export function SamplePicture({ src, alt, className }: SamplePictureProps) {
  return (
    <img
      src={src}
      alt={`範例：${alt}`}
      draggable={false}
      data-testid="sample-picture"
      className={cn('min-h-0 min-w-0 max-w-full rounded-md object-contain', className)}
    />
  );
}

/** 「用這個範例試試」 */
export function SampleButton({ onUse }: { onUse: () => unknown }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const run = async () => {
    setBusy(true);
    try {
      await onUse();
    } catch {
      toast({ title: '範例放不進來，請再試一次', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button
      size="sm"
      variant="secondary"
      icon={<Sparkles />}
      loading={busy}
      onClick={() => void run()}
      data-testid="sample-use"
    >
      用這個範例試試
    </Button>
  );
}

export interface SampleCoverProps extends SamplePictureProps {
  /** 圖下面的一句話 */
  note?: string;
  /** 把同樣的範例放進工具；可以復原 */
  onUse: () => unknown;
}
export function SampleCover({ src, alt, note, onUse, className }: SampleCoverProps) {
  const [closed, setClosed] = useState(false);
  if (closed) return null;
  return (
    <div
      data-testid="sample-cover"
      className={cn(
        'pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-surface-2 p-3',
        className,
      )}
    >
      <SamplePicture src={src} alt={alt} className="flex-initial" />
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 text-sm text-muted">
        <span>{note ?? '這是範例，放進你的圖就會換掉。'}</span>
        <span className="pointer-events-auto flex shrink-0 items-center gap-1">
          <SampleButton onUse={onUse} />
          <IconButton size="sm" label="收起範例" icon={<X />} onClick={() => setClosed(true)} />
        </span>
      </div>
    </div>
  );
}
