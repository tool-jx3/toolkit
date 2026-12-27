/** 自訂移動的路線：在小地圖上拖終點與轉折點，加點、拿掉點，選走法與圖的方向 */
import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button, Field } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureHandles } from '@/ui/PictureHandles';
import { MAX_BENDS, tool } from './model';
import { PATH_FACES, PATH_WAYS, pathPoints } from './rules';
import { FACE_LABEL, WAY_LABEL } from './strings';

const F = createDocFields(tool);
/** 小地圖從 -150% 到 150% */
const HALF = 150;
const SIDE = HALF * 2;
const END = 'end';

export function PathField() {
  const d = tool.use((v) => v);
  const [chosen, setChosen] = useState<string>(END);
  const { pathBends: bends, pathX, pathY } = d;
  const index = chosen === END ? -1 : Number(chosen);
  const selected = index >= 0 && index < bends.length ? chosen : END;
  const line = pathPoints(d)
    .map(([x, y]) => `${x * 100 + HALF},${y * 100 + HALF}`)
    .join(' ');
  const add = () => {
    /* 加在最後一段的中間，往旁邊偏一點，看得出來有彎 */
    const [x0, y0] = bends.at(-1) ?? [0, 0];
    const [dx, dy] = [pathX - x0, pathY - y0];
    const cap = (v: number) => Math.round(Math.min(HALF, Math.max(-HALF, v)));
    const far = Math.hypot(dx, dy);
    const side = (bends.length % 2 ? -1 : 1) * Math.max(0.35, far ? 40 / far : 0);
    tool.edit((v) => {
      v.pathBends.push([cap(x0 + dx / 2 + dy * side), cap(y0 + dy / 2 - (far ? dx * side : 40))]);
    });
    setChosen(String(bends.length));
  };
  const drop = () => {
    tool.edit((v) => {
      v.pathBends.splice(Number(selected), 1);
    });
    setChosen(END);
  };
  const handle = (id: string, label: string, x: number, y: number) => ({
    id,
    label,
    x: x + HALF,
    y: y + HALF,
    w: 26,
    h: 26,
  });
  return (
    <>
      <Field label="路線" hint="從中間出發。拖綠點改終點，拖藍點改彎的地方；也能用方向鍵。">
        <div className="relative aspect-square w-full max-w-72 overflow-hidden rounded-md border border-border bg-surface">
          <svg viewBox={`0 0 ${SIDE} ${SIDE}`} aria-hidden="true" className="block size-full">
            <path
              d="M50 0V300M100 0V300M150 0V300M200 0V300M250 0V300M0 50H300M0 100H300M0 150H300M0 200H300M0 250H300"
              className="fill-none stroke-border"
              strokeWidth={1}
            />
            <rect
              x={HALF - 50}
              y={HALF - 50}
              width={100}
              height={100}
              rx={6}
              className="fill-none stroke-border-strong"
              strokeDasharray="5 5"
              strokeWidth={1.5}
            />
            <polyline
              points={line}
              className="fill-none stroke-accent"
              strokeWidth={3}
              strokeLinejoin="round"
            />
            <circle cx={HALF} cy={HALF} r={5} className="fill-fg" />
            {bends.map(([x, y], i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 點只有順序，沒有編號
              <circle key={i} cx={x + HALF} cy={y + HALF} r={7} className="fill-accent" />
            ))}
            <circle cx={pathX + HALF} cy={pathY + HALF} r={8} className="fill-success" />
          </svg>
          <PictureHandles
            width={SIDE}
            height={SIDE}
            label="路線上的點"
            items={[
              ...bends.map(([x, y], i) => handle(String(i), `第 ${i + 1} 個轉折點`, x, y)),
              handle(END, '終點', pathX, pathY),
            ]}
            selectedId={selected}
            onSelect={setChosen}
            onMove={(id, x, y) =>
              tool.edit((v) => {
                if (id === END) {
                  v.pathX = x - HALF;
                  v.pathY = y - HALF;
                } else v.pathBends[Number(id)] = [x - HALF, y - HALF];
              })
            }
            gesture={tool.gesture}
          />
        </div>
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" icon={<Plus />} disabled={bends.length >= MAX_BENDS} onClick={add}>
          加轉折點
        </Button>
        <Button size="sm" icon={<Minus />} disabled={selected === END} onClick={drop}>
          拿掉選到的點
        </Button>
      </div>
      <F.Slide label="終點往右" min={-HALF} max={HALF} unit="%" {...F.on('pathX')} />
      <F.Slide label="終點往下" min={-HALF} max={HALF} unit="%" {...F.on('pathY')} />
      {(bends.length > 0 || d.pathWay === 'round') && (
        <F.Switch label="彎得圓滑" {...F.on('pathCurve')} />
      )}
      <F.Seg
        label="怎麼走"
        {...F.on('pathWay')}
        options={PATH_WAYS.map((value) => ({ value, label: WAY_LABEL[value] }))}
      />
      <F.Seg
        label="圖的方向"
        {...F.on('pathFace')}
        options={PATH_FACES.map((value) => ({ value, label: FACE_LABEL[value] }))}
      />
    </>
  );
}
