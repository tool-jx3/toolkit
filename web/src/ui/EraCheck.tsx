/**
 * 「檢查年代」（2026-12-25）：劇本裡提到的東西，在那個地方、那一年有了沒有（資料與查法在 `tools/era-check`）。
 *
 * - `<EraCheckButton text={() => …} />`：按下才載入、打開對話框；`text` 在打開的當下拿整份文字。
 * - `<EraCheckPanel text={…} />`：放在自己的對話框、分頁裡。
 */
import { Hourglass } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { LazyPick } from './LazyPick';

const Panel = lazy(() =>
  import('@/tools/era-check/CheckPanel').then((m) => ({ default: m.CheckPanel })),
);

export const EraCheckPanel = ({ text }: { text: string }) => (
  <Suspense fallback={<p className="m-0 text-sm text-muted">正在載入年代資料…</p>}>
    <Panel text={text} />
  </Suspense>
);

export function EraCheckButton({ text, disabled }: { text: () => string; disabled?: boolean }) {
  return (
    <LazyPick
      label="檢查年代"
      icon={<Hourglass />}
      disabled={disabled}
      load={() => import('./EraCheckDialog').then((m) => m.EraCheckDialog)}
      pass={{ text }}
    />
  );
}
