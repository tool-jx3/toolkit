/**
 * 當場去背（2026-12-25）：放圖的欄位旁邊的「去背」，去好的 PNG 直接換回那個欄位，不用先去立繪去背工具。
 *
 * - `DocImage` 給 `cutout` 就有。
 * - 自己管圖的工具直接放：`<CutoutButton source={async () => (await assets.get(id)) ?? null} name={ref.name} onDone={(file) => …} />`
 *
 * 給 `assets` 與 `id` 時先看圖：本來就去過背的不出現。
 */
import { Scissors } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AssetStore } from '@/core/assets';
import { movingSeconds } from '@/core/assets/moving';
import { isCutout } from '@/core/image/face';
import type { QuickProps } from '@/tools/bg-remover/Quick';
import { LazyPick } from './LazyPick';

export function CutoutButton({ disabled, ...pass }: QuickProps & { disabled?: boolean }) {
  return (
    <LazyPick
      label="去背"
      icon={<Scissors />}
      disabled={disabled}
      load={() => import('@/tools/bg-remover/Quick').then((m) => m.Quick)}
      pass={pass}
    />
  );
}

/** 資產庫裡的一張圖：已經去過背的不出現 */
export function AssetCutout({
  assets,
  image,
  onDone,
}: {
  assets: AssetStore;
  image: { id: string; name: string };
  onDone: (file: File) => void;
}) {
  const [show, setShow] = useState(false);
  const { id } = image;
  useEffect(() => {
    let on = true;
    setShow(false);
    void assets
      .bitmap(id)
      .then((b) => on && setShow(!!b && !movingSeconds(b) && !isCutout(b)))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [assets, id]);
  return show ? (
    <CutoutButton
      source={async () => (await assets.get(id)) ?? null}
      name={image.name}
      onDone={onDone}
    />
  ) : null;
}
