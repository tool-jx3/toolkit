/** 圖與音檔的小元件：縮圖、放圖的欄位 */
import { X } from 'lucide-react';
import { useState } from 'react';
import { readableTextColor } from '@/core/color';
import { cn, FileDrop, IconButton, Notice } from '@/ui';
import { addPicture, addSound, useFileUrl } from './files';
import { share } from './session';

export function Avatar({
  image,
  name,
  color,
  size = 36,
  className,
}: {
  image: string;
  name: string;
  color: string;
  size?: number;
  className?: string;
}) {
  const url = useFileUrl(image);
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-sm font-bold',
        className,
      )}
      style={{
        width: size,
        height: size,
        background: url ? 'var(--surface-2)' : color,
        color: readableTextColor(color),
        fontSize: size * 0.46,
      }}
      aria-hidden
    >
      {url ? (
        <img src={url} alt="" className="size-full object-cover object-top" />
      ) : (
        ([...name.trim()][0] ?? '?')
      )}
    </span>
  );
}

/** 放一張圖：直接放進來、貼上，或從素材庫、我的圖選 */
export function PictureField({
  value,
  onChange,
  label,
  maxSide,
}: {
  value: string;
  onChange: (ref: string) => void;
  label: string;
  maxSide?: number;
}) {
  const url = useFileUrl(value);
  const [error, setError] = useState('');
  const take = async (files: File[]) => {
    setError('');
    try {
      const ref = await addPicture(files[0]!, maxSide);
      await share(ref);
      onChange(ref);
    } catch {
      setError('這張圖讀不出來，換一張 PNG、JPG、WebP 或 GIF');
    }
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-stretch gap-2">
        {value ? (
          <span className="relative shrink-0">
            <span className="flex size-16 items-center justify-center overflow-hidden rounded-sm border border-border bg-surface-2">
              {url ? (
                <img src={url} alt={label} className="size-full object-contain" />
              ) : (
                <span className="text-xs text-text-muted">載入中</span>
              )}
            </span>
            <IconButton
              label={`拿掉${label}`}
              icon={<X />}
              size="sm"
              className="absolute -top-2 -right-2 size-6 min-h-0 rounded-full"
              onClick={() => onChange('')}
            />
          </span>
        ) : null}
        <FileDrop
          className="min-w-0 flex-1"
          compact
          accept="image/*"
          filterByAccept
          onReject={() => setError('請選圖片檔')}
          library="item"
          paste="focus"
          label={value ? '換一張' : '放一張圖'}
          aria-label={label}
          onFiles={take}
        />
      </div>
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}

export function SoundField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (ref: string, name: string) => void;
  label: string;
}) {
  const url = useFileUrl(value);
  const [error, setError] = useState('');
  return (
    <div className="flex flex-col gap-1.5">
      {value ? (
        <div className="flex items-center gap-2">
          {/* biome-ignore lint/a11y/useMediaCaption: 使用者自己的音樂、音效 */}
          <audio
            src={url || undefined}
            controls
            className="h-9 min-w-0 flex-1"
            aria-label={label}
          />
          <IconButton
            label={`拿掉${label}`}
            icon={<X />}
            size="sm"
            onClick={() => onChange('', '')}
          />
        </div>
      ) : (
        <FileDrop
          compact
          accept="audio/*"
          paste="off"
          label="放一個音檔"
          hint="MP3、OGG、M4A、WAV，24 MB 以下"
          aria-label={label}
          onFiles={async (files) => {
            setError('');
            try {
              const ref = await addSound(files[0]!);
              await share(ref);
              onChange(ref, files[0]!.name.replace(/\.\w+$/, '').slice(0, 80));
            } catch (e) {
              setError(e instanceof Error ? e.message : '這個音檔讀不出來');
            }
          }}
        />
      )}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}
