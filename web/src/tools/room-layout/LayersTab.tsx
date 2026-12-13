/**
 * 「圖層」分頁（規格 F50～F54、F59）：部件清單（堆疊順序由前到後）與選取的部件的屬性。
 */
import { Eye, EyeOff, Lock, Pin } from 'lucide-react';
import { cn, Field, IconButton, Section, Toggle } from '@/ui';
import { toggleActive } from './actions';
import { zOrder } from './draw/scene';
import { Inspector } from './Inspector';
import { select, useDoc, useView, viewNow } from './store';
import { S } from './strings';

function LayerList() {
  const items = useDoc((s) => s.data.items);
  const selected = useView((s) => s.data.selected);
  const ghosts = useView((s) => s.data.ghosts);
  const patch = useView((s) => s.patch);
  const list = zOrder(items).reverse();
  return (
    <Section title={S.layers.title} persistKey="room-layout:layers">
      {list.length ? (
        <ul
          aria-label={S.layers.listAria}
          className="flex max-h-80 flex-col gap-1 overflow-y-auto"
          data-testid="layer-list"
        >
          {list.map((it) => {
            const on = selected.includes(it.id);
            return (
              <li key={it.id} className="flex items-center gap-1" data-layer={it.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={(e) => {
                    const cur = viewNow().selected;
                    if (e.shiftKey || e.ctrlKey || e.metaKey)
                      select(
                        cur.includes(it.id) ? cur.filter((x) => x !== it.id) : [...cur, it.id],
                      );
                    else select([it.id]);
                  }}
                  className={cn(
                    'flex min-w-0 flex-1 items-center gap-2 rounded-sm px-2 py-1 text-left text-sm focus-visible:focus-ring',
                    on ? 'bg-accent-soft text-fg' : 'hover:bg-surface-3',
                    !it.active && 'text-muted',
                  )}
                >
                  <span className="w-10 shrink-0 font-mono text-xs text-muted">
                    {S.layers.zBadge(it.z)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{it.name || S.parts.names.image}</span>
                  {it.lock === 'decor' ? (
                    <Lock
                      className="size-3.5 shrink-0 text-muted"
                      aria-label={S.layers.lockBadge.decor}
                    />
                  ) : it.lock === 'moveOnly' ? (
                    <Pin
                      className="size-3.5 shrink-0 text-muted"
                      aria-label={S.layers.lockBadge.moveOnly}
                    />
                  ) : null}
                  {!it.active ? (
                    <span className="shrink-0 text-xs text-warning">{S.layers.hidden}</span>
                  ) : null}
                </button>
                <IconButton
                  size="sm"
                  variant="ghost"
                  label={it.active ? S.layers.eyeOn(it.name) : S.layers.eyeOff(it.name)}
                  icon={it.active ? <Eye /> : <EyeOff />}
                  onClick={() => toggleActive([it.id])}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">{S.layers.empty}</p>
      )}
      <Field label={S.layers.ghosts} layout="inline">
        <Toggle checked={ghosts} onCheckedChange={(v) => patch({ ghosts: v })} />
      </Field>
    </Section>
  );
}

export function LayersTab() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <LayerList />
      <Inspector />
    </div>
  );
}
