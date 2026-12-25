/**
 * 「對準臉」（2026-12-25）：去過背的立繪一按就把頭放到框裡（`core/image/face`，看輪廓找頭，不用下載模型）。
 * 沒去背的圖找不到輪廓，按鈕不出現。`ImageFrameDialog` 裡本來就有，自己管縮放與位置的工具才需要放這個。
 *
 * ```tsx
 * <FaceButton assets={assets} id={d.image?.id} onFace={(face, size) => tool.edit((d) => { … faceFrame(face, size, box) … })} />
 * ```
 */
import { ScanFace } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AssetStore } from '@/core/assets';
import type { Size } from '@/core/image';
import { type FaceGuess, faceOfBitmap, isCutout } from '@/core/image/face';
import { Button } from './Button';

export function FaceButton({
  assets,
  id,
  onFace,
  label = '對準臉',
}: {
  assets: AssetStore;
  id: string | null | undefined;
  onFace: (face: FaceGuess, size: Size) => void;
  label?: string;
}) {
  const [bmp, setBmp] = useState<ImageBitmap | null>(null);
  useEffect(() => {
    let on = true;
    setBmp(null);
    if (id)
      void assets
        .bitmap(id)
        .then((b) => on && setBmp(b && isCutout(b) ? b : null))
        .catch(() => {});
    return () => {
      on = false;
    };
  }, [assets, id]);
  if (!bmp) return null;
  return (
    <Button
      size="sm"
      icon={<ScanFace />}
      onClick={() => onFace(faceOfBitmap(bmp), { width: bmp.width, height: bmp.height })}
    >
      {label}
    </Button>
  );
}
