/** 畫面上方的工具列：揭開／蓋住、工具、貼齊、縮放。 */
import {
  DoorOpen,
  Grid3x3,
  Hand,
  LocateFixed,
  Magnet,
  MapPin,
  Maximize,
  Paintbrush,
  Pentagon,
  Ruler,
  SquareDashed,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { IconButton, Segmented, withShortcut } from '@/ui';
import { boardHandle, centerParty } from './Board';
import type { MapDoc } from './model';
import { patchView, type ToolId, useView } from './store';
import { S } from './strings';

/** 工具列上的工具與快捷鍵（對齊格子、框範圍從設定欄進去） */
export const TOOL_BUTTONS: readonly { id: ToolId; key: string; icon: ReactNode }[] = [
  { id: 'hand', key: 'h', icon: <Hand /> },
  { id: 'cells', key: 'g', icon: <Grid3x3 /> },
  { id: 'brush', key: 'b', icon: <Paintbrush /> },
  { id: 'rect', key: 'r', icon: <SquareDashed /> },
  { id: 'poly', key: 'p', icon: <Pentagon /> },
  { id: 'rooms', key: 'o', icon: <DoorOpen /> },
  { id: 'party', key: 't', icon: <Users /> },
  { id: 'mark', key: 'l', icon: <MapPin /> },
  { id: 'measure', key: 'm', icon: <Ruler /> },
];

const Divider = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />;

export function Toolbar({ map }: { map: MapDoc }) {
  const tool = useView((s) => s.data.tool);
  const hide = useView((s) => s.data.hide);
  const snap = useView((s) => s.data.snap);
  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-1"
      role="toolbar"
      aria-label={S.tools.aria}
      data-testid="toolbar"
    >
      <Segmented<'show' | 'hide'>
        size="sm"
        aria-label={S.paint.aria}
        value={hide ? 'hide' : 'show'}
        onValueChange={(v) => patchView({ hide: v === 'hide' })}
        options={[
          { value: 'show', label: S.paint.show },
          { value: 'hide', label: S.paint.hide },
        ]}
      />
      <Divider />
      {TOOL_BUTTONS.map((t) =>
        t.id === 'rooms' && !map.rooms.length ? null : (
          <IconButton
            key={t.id}
            size="sm"
            variant="ghost"
            label={withShortcut(S.tools[t.id], t.key)}
            icon={t.icon}
            pressed={tool === t.id}
            onClick={() => patchView({ tool: t.id })}
            data-testid={`tool-${t.id}`}
          />
        ),
      )}
      <Divider />
      <IconButton
        size="sm"
        variant="ghost"
        label={withShortcut(S.board.snap, 's')}
        icon={<Magnet />}
        pressed={snap}
        onClick={() => patchView({ snap: !snap })}
        data-testid="snap"
      />
      <IconButton
        size="sm"
        variant="ghost"
        label={withShortcut(S.board.find, 'f')}
        icon={<LocateFixed />}
        disabled={!map.party}
        onClick={() => centerParty(map)}
      />
      <Divider />
      <IconButton
        size="sm"
        variant="ghost"
        label={withShortcut(S.board.zoomOut, '-')}
        icon={<ZoomOut />}
        onClick={() => boardHandle.current?.zoomBy(0.8)}
      />
      <IconButton
        size="sm"
        variant="ghost"
        label={withShortcut(S.board.zoomIn, '+')}
        icon={<ZoomIn />}
        onClick={() => boardHandle.current?.zoomBy(1.25)}
      />
      <IconButton
        size="sm"
        variant="ghost"
        label={withShortcut(S.board.fit, '0')}
        icon={<Maximize />}
        onClick={() => boardHandle.current?.zoomTo(1)}
      />
    </div>
  );
}
