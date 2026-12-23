/** 館藏圖與程式畫的景的縮圖格（素材庫、拼貼場景組、魔女結界共用；圖在 `core/artlib`） */
import { type ArtKind, artGroups, artThumb } from '@/core/artlib/gallery';
import { parsePlate } from '@/core/artlib/photo';
import { cn } from './cn';

/** 圖庫的小圖（全部拼在一張檔裡） */
export function ArtThumb({ art, className }: { art: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block aspect-square w-full bg-surface-3', className)}
      style={artThumb(art)}
    />
  );
}
/** 同一種景只是長相不同也算同一張 */
const same = (a: string, b: string): boolean => {
  const p = parsePlate(a);
  return p ? parsePlate(b)?.id === p.id : a === b;
};
export function ArtGallery({
  kind,
  now,
  onPick,
}: {
  kind: ArtKind;
  /** 選中的（可以好幾張） */
  now: string | readonly string[];
  onPick: (art: string) => void;
}) {
  const chosen = typeof now === 'string' ? [now] : now;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {artGroups(kind).map((g) => (
        <div key={g.label} className="flex min-w-0 flex-col gap-1.5">
          <h3 className="m-0 text-xs font-semibold text-muted">{g.label}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2">
            {g.items.map((q) => {
              const on = chosen.some((v) => same(q.art, v));
              return (
                <button
                  key={q.art}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPick(q.art)}
                  className={cn(
                    'focus-visible:focus-ring flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent',
                    on ? 'border-accent ring-1 ring-accent' : 'border-border',
                  )}
                >
                  <ArtThumb art={q.art} />
                  <span className="truncate px-1.5 py-1 text-xs">{q.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
