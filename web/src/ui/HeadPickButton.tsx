/** 扁平風頭像、全身立繪互相拿臉的按鈕（2026-12-25）；資料在 `@/core/flat/share` */
import { ScanFace } from 'lucide-react';
import type { HeadPick } from './HeadPicker';
import { LazyPick } from './LazyPick';

export const HeadPickButton = <T extends object>({
  label,
  ...pass
}: HeadPick<T> & { label: string }) => (
  <LazyPick
    label={label}
    icon={<ScanFace />}
    load={() => import('./HeadPicker').then((m) => m.HeadPicker<T>)}
    pass={pass}
  />
);
