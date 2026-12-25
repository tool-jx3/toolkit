/**
 * 效果用的圖（2026-12-05：紙張燃燒用來代替顏色、玻璃粉碎的碎片）。
 * - 圖片存在這個瀏覽器的資產庫（`@/core/assets`，同預覽的背景圖與立繪，同一張只存一份），設定裡只記 id；
 *   選圖、拿掉都記一步復原，自動儲存照常存 id。
 * - 用的時候裁切填滿、置中成畫面大小（預覽 480 × 270、匯出照輸出尺寸），交給 render.ts 取像素；
 *   縮放交給瀏覽器的 canvas（平滑），所以有圖的時候各瀏覽器匯出的像素可能差一點點（沒有圖時照舊逐位元組相同）。
 */
import { ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { addImageFile } from '@/core/assets';
import { pageImageSaves } from '@/core/storage';
import { Button, IconButton } from '@/ui';
import { MyPicsButton } from '@/ui/MyPicsButton';
import { loadEffectImage } from './effectImageData';
import { effectById } from './effects';
import type { PixelSource } from './fxlayer';
import { useAssetUrl } from './Portrait';
import { assets } from './previewStore';
import { setValue, useSt } from './store';
import { S } from './strings';

/** React：設定裡的圖 → 畫面大小的像素（沒有圖、讀取中、讀不到都是 null；missing＝讀不到） */
export function useEffectImage(
  id: string,
  width: number,
  height: number,
): { image: PixelSource | null; missing: boolean } {
  const [state, setState] = useState<{ key: string; image: PixelSource | null } | null>(null);
  const key = id ? `${id}|${width}|${height}` : '';
  useEffect(() => {
    if (!id) return;
    let alive = true;
    loadEffectImage(id, width, height).then(
      (image) => alive && setState({ key: `${id}|${width}|${height}`, image }),
      () => alive && setState({ key: `${id}|${width}|${height}`, image: null }),
    );
    return () => {
      alive = false;
    };
  }, [id, width, height]);
  if (!key || state?.key !== key) return { image: null, missing: false };
  return { image: state.image, missing: !state.image };
}

/** 形狀設定裡的一列：選圖、縮圖、換一張、拿掉 */
export function EffectImageField() {
  const id = useSt((st) => st.data.image);
  const shape = effectById(useSt((st) => st.data.effect)).shape;
  const url = useAssetUrl(id || null);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: 'warning' | 'danger'; text: string } | null>(null);

  const pick = async (file: File) => {
    setBusy(true);
    setNote(null);
    try {
      const { ref, persisted } = await addImageFile(assets, file, { maxSide: 1920 });
      setValue('image', ref.id);
      if (!persisted) setNote({ tone: 'warning', text: S.image.notSaved });
    } catch {
      setNote({ tone: 'danger', text: S.image.unreadable(file.name) });
    } finally {
      setBusy(false);
    }
  };

  /* 存下的圖讀不回來（被瀏覽器清掉）：匯出時用顏色 */
  const problem =
    note ?? (id && url === null ? { tone: 'warning' as const, text: S.image.missing } : null);
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="st-effect-image">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          /* 存圖、換上的這段登記在 pageImageSaves：匯出前會等它（2026-12-10） */
          if (f) void pageImageSaves().track(pick(f));
        }}
      />
      {id ? (
        <div className="flex min-w-0 items-center gap-2">
          {url ? (
            <img
              src={url}
              alt={S.image.alt}
              className="h-10 w-16 shrink-0 rounded-sm border border-border object-cover"
              data-testid="st-effect-image-thumb"
            />
          ) : null}
          <Button
            size="sm"
            icon={<ImagePlus />}
            loading={busy}
            onClick={() => input.current?.click()}
          >
            {S.image.replace}
          </Button>
          <MyPicsButton
            accept="image/*"
            disabled={busy}
            onFile={(f) => void pageImageSaves().track(pick(f))}
          />
          <IconButton
            label={S.image.remove}
            icon={<Trash2 />}
            size="sm"
            variant="ghost"
            onClick={() => {
              setNote(null);
              setValue('image', '');
            }}
          />
        </div>
      ) : (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Button
            size="sm"
            icon={<ImagePlus />}
            loading={busy}
            onClick={() => input.current?.click()}
          >
            {S.image.pick}
          </Button>
          <MyPicsButton
            accept="image/*"
            disabled={busy}
            onFile={(f) => void pageImageSaves().track(pick(f))}
          />
          <span className="text-xs text-muted">{S.image.none}</span>
        </div>
      )}
      <p className="m-0 text-xs text-muted">{S.image.hints[shape]}</p>
      {problem ? (
        <p
          role="status"
          className={
            problem.tone === 'danger' ? 'm-0 text-xs text-danger' : 'm-0 text-xs text-warning'
          }
        >
          {problem.text}
        </p>
      ) : null}
    </div>
  );
}
