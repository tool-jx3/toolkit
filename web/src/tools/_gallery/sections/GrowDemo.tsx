/** CellPainter 與 core/wfc 的示範：左邊畫一小塊範例，右邊照著長滿 */
import { useMemo, useState } from 'react';
import { grow, learn } from '@/core/wfc';
import { Button, Section, Segmented } from '@/ui';
import { CellPainter } from '@/ui/CellPainter';

const N = 8;
const M = 20;
const COLORS = ['var(--surface-3)', 'var(--accent)'];
const START = [
  ...[0, 0, 0, 0, 0, 0, 0, 0],
  ...[0, 1, 1, 1, 1, 1, 0, 0],
  ...[0, 1, 0, 0, 0, 1, 0, 0],
  ...[0, 1, 0, 0, 0, 1, 1, 1],
  ...[0, 1, 1, 1, 1, 1, 0, 0],
  ...[0, 0, 0, 1, 0, 0, 0, 0],
  ...[0, 0, 0, 1, 0, 0, 0, 0],
  ...[0, 0, 0, 1, 0, 0, 0, 0],
];
function Cells({ side, cells }: { side: number; cells: ArrayLike<number> }) {
  return (
    <svg viewBox={`0 0 ${side} ${side}`} className="block w-full" aria-hidden>
      {Array.from({ length: side * side }, (_, i) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: 固定的格子
          key={i}
          x={i % side}
          y={Math.floor(i / side)}
          width={1}
          height={1}
          fill={COLORS[cells[i]!] ?? 'transparent'}
          stroke="var(--border)"
          strokeWidth={0.03}
        />
      ))}
    </svg>
  );
}
export function GrowDemo() {
  const [cells, setCells] = useState(START);
  const [value, setValue] = useState<'1' | '0'>('1');
  const [seed, setSeed] = useState(1);
  const made = useMemo(() => {
    const k = learn({ width: N, height: N, cells }, { size: 3, symmetry: 8, wrap: true });
    return typeof k === 'string' ? null : grow(k, { width: M, height: M, seed, tries: 8 });
  }, [cells, seed]);
  return (
    <Section title="照範例長滿（CellPainter、core/wfc）">
      <Segmented
        aria-label="畫什麼"
        value={value}
        onValueChange={setValue}
        options={[
          { value: '1', label: '路' },
          { value: '0', label: '空地' },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <div className="relative self-start" data-testid="grow-demo-sample">
          <Cells side={N} cells={cells} />
          <CellPainter
            width={N}
            height={N}
            label="範例"
            describe={(i) => (cells[i] ? '路' : '空地')}
            onPaint={(at, erase) =>
              setCells((c) => c.map((v, i) => (at.includes(i) ? (erase ? 0 : Number(value)) : v)))
            }
          />
        </div>
        <div data-testid="grow-demo-made">
          <Cells side={M} cells={made?.cells ?? []} />
        </div>
      </div>
      <Button size="sm" onClick={() => setSeed((s) => s + 1)}>
        換一張
      </Button>
      <p className="m-0 text-sm">
        {made?.complete ? '長滿了。' : '有幾格長不出來：範例再畫豐富一點。'}
      </p>
    </Section>
  );
}
