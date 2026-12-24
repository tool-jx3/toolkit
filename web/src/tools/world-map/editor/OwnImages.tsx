/** 「配置」分頁的「自己的圖」：放進來、點一張拿在手上、拿掉；素材與自己的圖共用的小圖示（KindIcon） */
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn, IconButton, ImageDrop } from '@/ui';
import { assets } from '../draw/images';
import { assetIconUrl } from '../draw/thumbs';
import { imageIdOf, imageKind, type ThemeId } from '../model/types';
import { S } from '../strings';
import * as act from './actions';
import { useDoc, useEditor } from './store';

function useImageUrl(id: string | null): string | undefined {
  const [got, setGot] = useState<{ id: string; url?: string }>();
  useEffect(() => {
    if (!id) return;
    let alive = true;
    void assets.url(id).then((url) => {
      if (alive) setGot({ id, url });
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return got && got.id === id ? got.url : undefined;
}

export function KindIcon({
  kind,
  theme,
  className,
}: {
  kind: string;
  theme: ThemeId;
  className?: string;
}) {
  const own = imageIdOf(kind);
  const url = useImageUrl(own);
  const src = own === null ? assetIconUrl(kind, theme) : url;
  return src ? <img src={src} alt="" className={className} /> : <span className={className} />;
}

export function OwnImages() {
  const images = useDoc((s) => s.data.images);
  const theme = useDoc((s) => s.data.theme);
  const tool = useEditor((s) => s.tool);
  const armed = useEditor((s) => s.asset);
  return (
    <section aria-label={S.own.title} className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium">{S.own.title}</span>
      {images.length ? (
        <div
          className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-3"
          data-testid="own-grid"
        >
          {images.map((v) => {
            const kind = imageKind(v.id);
            const active = tool === 'asset' && armed === kind;
            const name = v.name || S.own.unnamed;
            return (
              <div key={v.id} className="relative min-w-0">
                <button
                  type="button"
                  aria-pressed={active}
                  title={name}
                  onClick={() => act.armAsset(kind)}
                  className={cn(
                    'flex w-full min-w-0 flex-col items-center gap-0.5 rounded-md border p-1 text-[11px] leading-tight focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none',
                    active
                      ? 'border-accent bg-accent-soft'
                      : 'border-border bg-surface hover:bg-surface-2',
                  )}
                >
                  <KindIcon kind={kind} theme={theme} className="h-10 w-10 object-contain" />
                  <span className="w-full truncate text-center">{name}</span>
                </button>
                <IconButton
                  size="sm"
                  variant="ghost"
                  icon={<X />}
                  label={S.own.remove(name)}
                  className="absolute top-0 right-0"
                  onClick={() => act.removeOwnImage(v.id)}
                />
              </div>
            );
          })}
        </div>
      ) : null}
      <ImageDrop
        compact
        multiple
        library="item"
        label={S.own.drop}
        hint={S.own.hint}
        onFiles={(files) => act.addOwnImages(files)}
      />
    </section>
  );
}
