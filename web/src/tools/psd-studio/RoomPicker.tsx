/**
 * 雙層 ZIP 的房間選擇（F120）：外層 ZIP 裡有好幾個房間 ZIP 時列出來，讓使用者選一個讀入。
 * 流程（workflows.ts 的 loadZip）呼叫 `chooseRoom`，等使用者選好（或取消）。
 */
import { create } from 'zustand';
import type { NestedRoomZip } from '@/ccfolia';
import { formatBytes } from '@/core/files';
import { Button, Dialog, DialogClose } from '@/ui';
import { S } from './strings';

interface PickState {
  rooms: NestedRoomZip[];
  outer: string;
  resolve: ((index: number | null) => void) | null;
}

const usePick = create<PickState>(() => ({ rooms: [], outer: '', resolve: null }));

/** 讓使用者選一個房間 ZIP：回傳序號，取消（關閉、Esc）是 null。前一次還沒選完時，前一次當成取消 */
export function chooseRoom(rooms: NestedRoomZip[], outer: string): Promise<number | null> {
  usePick.getState().resolve?.(null);
  return new Promise((resolve) => usePick.setState({ rooms, outer, resolve }));
}

function finish(index: number | null) {
  const { resolve } = usePick.getState();
  usePick.setState({ rooms: [], outer: '', resolve: null });
  resolve?.(index);
}

export function RoomPicker() {
  const { rooms, outer, resolve } = usePick();
  return (
    <Dialog
      open={!!resolve}
      onOpenChange={(open) => {
        if (!open) finish(null);
      }}
      title={S.pickRoomTitle}
      description={S.pickRoomBody(outer, rooms.length)}
      size="lg"
      footer={<DialogClose>{S.cancel}</DialogClose>}
    >
      <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="room-picker">
        {rooms.map((r, i) => (
          <li
            key={r.path}
            className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-surface px-3 py-2"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <strong className="text-sm [overflow-wrap:anywhere]">{r.name}</strong>
              {r.path !== r.name ? (
                <span className="text-xs text-muted [overflow-wrap:anywhere]">{r.path}</span>
              ) : null}
              <span className="text-xs text-muted">
                {formatBytes(r.bytes.length)}・{S.pickRoomMeta(r.counts)}
                {r.counts.saves ? `・${S.pickRoomSaves(r.counts.saves)}` : ''}
              </span>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => finish(i)}
              aria-label={S.pickRoomOkOf(r.name)}
            >
              {S.pickRoomOk}
            </Button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
