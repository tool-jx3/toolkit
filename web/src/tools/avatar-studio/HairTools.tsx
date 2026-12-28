/** 弄頭髮的工具列：在預覽下面，手機上也按得到。 */
import { Trash2, Undo } from 'lucide-react';
import { Button, Chips, Field, Segmented, Slider, Toggle } from '@/ui';
import { ColorField } from '@/ui/ColorField';
import { GestureScope } from '@/ui/GestureScope';
import { createBarber, editLock, pluck } from './barber';
import type { LockEdit } from './hair';
import { tool } from './model';
import { TieTool, TrinketTool } from './SalonTools';
import {
  getStudio,
  HAIR_TOOLS,
  type HairTool,
  hasRing,
  isHold,
  patchView,
  useView,
  viewNow,
} from './session';
import { TOOL_HINT, TOOL_LABEL } from './strings';

const chosen = (): string[] => {
  const { lock, twin } = viewNow();
  const s = getStudio();
  if (!lock || !s) return [];
  return twin ? [lock, createBarber(s, () => tool.now().now).twinOf(lock)].filter(Boolean) : [lock];
};
const change = (v: LockEdit) => {
  const ids = chosen();
  tool.edit((d) => editLock(d.now, ids, v));
};

function Picked({ id }: { id: string }) {
  const edit = tool.use((d) => d.now.edits[id]);
  const hair = tool.use((d) => d.now.hue.hair);
  const slide = (label: string, key: 'cut' | 'width', min: number, max: number) => (
    <Field label={label} className="min-w-56 flex-1">
      <Slider
        min={min}
        max={max}
        unit="%"
        value={Math.round((edit?.[key] ?? 1) * 100)}
        onChange={tool.gesture.live((v: number) => change({ [key]: v / 100 }))}
        onCommit={tool.gesture.commit}
      />
    </Field>
  );
  return (
    <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2" data-testid="hair-picked">
      {slide('長度', 'cut', 6, 250)}
      {slide('粗細', 'width', 20, 300)}
      <Field label="顏色" layout="inline">
        <GestureScope gesture={tool.gesture}>
          <ColorField value={edit?.color ?? hair} onChange={(color) => change({ color })} />
        </GestureScope>
      </Field>
      <Button
        size="sm"
        icon={<Undo />}
        disabled={!edit}
        onClick={() => {
          const ids = chosen();
          tool.edit((d) => {
            for (const v of ids) delete d.now.edits[v];
          });
        }}
      >
        變回原本
      </Button>
      <Button
        size="sm"
        icon={<Trash2 />}
        onClick={() => {
          const ids = chosen().sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
          tool.edit((d) => {
            for (const v of ids) pluck(d.now, v);
          });
          patchView({ lock: '' });
        }}
      >
        拿掉
      </Button>
    </div>
  );
}

export function HairTools() {
  const v = useView((s) => s.data);
  const touched = tool.use(
    ({ now }) =>
      Object.keys(now.edits).length + now.extra.length + now.ties.length + now.trinkets.length > 0,
  );
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Chips
          aria-label="弄頭髮的工具"
          items={HAIR_TOOLS.map((value) => ({ value, label: TOOL_LABEL[value] }))}
          value={v.tool}
          onPick={(t) => patchView({ tool: t as HairTool, flip: false, grab: [] })}
        />
        <Field label="左右一起" layout="inline">
          <Toggle checked={v.twin} onCheckedChange={(twin) => patchView({ twin })} />
        </Field>
        {v.tool === 'puff' || v.tool === 'length' ? (
          <Segmented
            aria-label="往哪邊改"
            size="sm"
            value={v.flip ? 'less' : 'more'}
            onValueChange={(t) => patchView({ flip: t === 'less' })}
            options={
              v.tool === 'puff'
                ? [
                    { value: 'more', label: '蓬起來' },
                    { value: 'less', label: '壓平' },
                  ]
                : [
                    { value: 'more', label: '變長' },
                    { value: 'less', label: '變短' },
                  ]
            }
          />
        ) : null}
        {isHold(v.tool) ? (
          <Field label="力道" className="min-w-56 flex-1">
            <Slider
              min={10}
              max={100}
              unit="%"
              value={v.force}
              onChange={(force) => patchView({ force })}
            />
          </Field>
        ) : null}
        {hasRing(v.tool) ? (
          <Field label="筆刷大小" className="min-w-56 flex-1">
            <Slider
              min={20}
              max={160}
              unit="px"
              value={v.brush}
              onChange={(brush) => patchView({ brush })}
            />
          </Field>
        ) : null}
        {v.tool === 'dye' ? (
          <Field label="顏色" layout="inline">
            <ColorField value={v.dye} onChange={(dye) => patchView({ dye })} />
          </Field>
        ) : null}
        {touched ? (
          <Button
            size="sm"
            icon={<Undo />}
            onClick={() => {
              tool.edit((d) => {
                d.now.edits = {};
                d.now.extra = [];
                d.now.ties = [];
                d.now.trinkets = [];
              });
              patchView({ lock: '', grab: [], knot: '', trinket: '' });
            }}
          >
            全部變回原本
          </Button>
        ) : null}
      </div>
      <p className="m-0 text-xs text-muted">{TOOL_HINT[v.tool]}</p>
      {v.tool === 'pick' && v.lock ? <Picked id={v.lock} /> : null}
      {v.tool === 'tie' || v.tool === 'trinket' ? (
        /* 選項很多：自己捲，畫面上的頭髮才不會被擠出去 */
        <div className="max-h-56 w-full overflow-y-auto overscroll-contain">
          {v.tool === 'tie' ? <TieTool /> : <TrinketTool />}
        </div>
      ) : null}
    </div>
  );
}
