/** 有選取時：把框起來的一塊當範例，照著長滿整張地圖（`@/core/wfc`，在 Worker 裡算） */
import { Sprout } from 'lucide-react';
import { useState } from 'react';
import { growAway } from '@/core/wfc/client';
import { Button, Field, Segmented, Toggle } from '@/ui';
import { applyGrow, boxOf, type GrowProblem, planGrow } from '../model/growFrom';
import { editableLayer } from '../model/map';
import { S } from '../strings';
import { notify } from './actions';
import { commitMap, editorNow, mapNow, useEditor, usePrefs } from './store';

async function run(size: 2 | 3, empty: boolean, all: boolean): Promise<GrowProblem | number> {
  const map = mapNow();
  const ed = editorNow();
  const layers = map.layers.flatMap((l, i) =>
    (all || ed.layers.includes(l.id)) && editableLayer(l) ? [i] : [],
  );
  const box = boxOf(ed.selection, map.width);
  if (!box) return 'empty';
  if (!layers.length) return 'layer';
  const plan = planGrow(map, layers, box, empty);
  /*
   * 先照範例原本的樣子長；範例留在原地、四周接不下去時，把範例的左右、上下當成接起來的再長一次
   * （多學到從右邊接回左邊的樣子，一定長得下去），還不行才改成一次看 2 × 2。
   */
  let best: { cells: Int32Array; holes: number } | null = null;
  for (const [n, wrap] of [
    [size, false],
    [size, true],
    [2, true],
  ] as const) {
    const got = await growAway({
      sample: plan.sample,
      learn: { size: n, symmetry: 1, wrap },
      grow: {
        width: map.width,
        height: map.height,
        seed: Math.floor(Math.random() * 1e9),
        fixed: plan.fixed,
        even: 0.2,
        tries: 25,
      },
    });
    if (typeof got === 'string') {
      if (best) break;
      return got;
    }
    const holes = got.cells.reduce((h, k, i) => h + (k < 0 && plan.fixed[i]! < 0 ? 1 : 0), 0);
    if (!best || holes < best.holes) best = { cells: got.cells, holes };
    if (!holes) break;
  }
  if (!best) return 'failed';
  /* 長的時候又改了地圖：不要蓋掉 */
  if (mapNow() !== map) return 'failed';
  const r = applyGrow(map, layers, plan, best.cells);
  commitMap(r.map);
  return r.holes;
}
export function GrowPanel() {
  const { growSize, growEmpty, growAll } = usePrefs((s) => s.data);
  const patch = usePrefs((s) => s.patch);
  const box = useEditor((s) => s.selection.length > 0);
  const [busy, setBusy] = useState(false);
  if (!box) return null;
  const go = async () => {
    setBusy(true);
    const r = await run(growSize, growEmpty, growAll).catch((): GrowProblem => 'failed');
    setBusy(false);
    if (typeof r === 'number') notify(r ? S.grow.holes(r) : S.grow.done, r ? 'warning' : 'success');
    else notify(S.grow.problems[r], 'warning');
  };
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3" data-testid="grow-panel">
      <h3 className="m-0 text-sm font-semibold">{S.grow.title}</h3>
      <p className="m-0 text-xs text-muted">{S.grow.hint}</p>
      <Field label={S.grow.size}>
        <Segmented
          value={String(growSize)}
          onValueChange={(v) => patch({ growSize: v === '2' ? 2 : 3 })}
          options={[
            { value: '2', label: '2 × 2' },
            { value: '3', label: '3 × 3' },
          ]}
        />
      </Field>
      <Toggle label={S.grow.all} checked={growAll} onCheckedChange={(v) => patch({ growAll: v })} />
      <Toggle
        label={S.grow.empty}
        checked={growEmpty}
        onCheckedChange={(v) => patch({ growEmpty: v })}
      />
      <Button
        size="sm"
        variant="primary"
        icon={<Sprout />}
        disabled={busy}
        onClick={() => void go()}
        data-testid="grow-map"
      >
        {busy ? S.grow.busy : S.grow.run}
      </Button>
    </div>
  );
}
