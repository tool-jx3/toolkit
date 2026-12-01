/**
 * 表單上方的奇妙・思念・夢・回憶（規格 F20～F23）：±1、直接改數字（離開時記一筆）、幕間結算（顯示這次會得到多少）。
 */
import { Minus, Plus, Sunset } from 'lucide-react';
import { Button, IconButton, Tooltip, useToast } from '@/ui';
import { bump, settleCurrent } from './actions';
import { ResourceInput } from './controls';
import { type Character, RESOURCE_KEYS, RESOURCE_MAX, type Rules, settlement } from './model';
import { RESOURCE_LABELS, S } from './strings';

export function ResourceBar({ character: c, rules }: { character: Character; rules: Rules }) {
  const toast = useToast();
  const s = settlement(c, rules);
  const w = s.wonder + s.bonus;
  const f = s.feelings + s.bonus;
  return (
    <section
      aria-label={S.resources.aria}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      data-testid="resource-bar"
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RESOURCE_KEYS.map((k) => {
          const label = RESOURCE_LABELS[k];
          return (
            <div key={k} className="flex min-w-0 flex-col gap-1">
              <span className="text-xs font-medium text-muted" id={`res-${k}`}>
                {label}
              </span>
              <div className="flex min-w-0 items-center gap-1">
                <IconButton
                  size="sm"
                  label={S.resources.minus(label)}
                  icon={<Minus />}
                  variant="secondary"
                  disabled={c.resources[k] <= 0}
                  onClick={() => bump(k, -1)}
                />
                <ResourceInput
                  resource={k}
                  value={c.resources[k]}
                  min={0}
                  max={RESOURCE_MAX}
                  size="sm"
                  aria-label={label}
                  className="min-w-0 flex-1 text-center"
                />
                <IconButton
                  size="sm"
                  label={S.resources.plus(label)}
                  icon={<Plus />}
                  variant="secondary"
                  disabled={c.resources[k] >= RESOURCE_MAX}
                  onClick={() => bump(k, 1)}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Tooltip content={S.resources.settleDescription}>
          <Button
            size="sm"
            variant="primary"
            icon={<Sunset />}
            onClick={() => {
              const r = settleCurrent();
              toast({
                title: S.resources.settleDone(r.wonder + r.bonus, r.feelings + r.bonus),
                tone: 'success',
                duration: 2500,
              });
            }}
          >
            {S.resources.settle}
          </Button>
        </Tooltip>
        <span className="text-xs text-muted" data-testid="settle-preview">
          {S.resources.settleHint(w, f)}
          {s.tight ? `（${S.connections.tight(s.tight, rules.tightBonus)}）` : ''}
        </span>
      </div>
    </section>
  );
}
