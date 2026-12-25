/** 別的工具送來的地圖（`@/ui/SendMap`）：先記著，開了自己的房間就放上桌，格子照送來的大小排好 */
import { useEffect } from 'react';
import { create } from 'zustand';
import { Button, Notice, useConfirm, useToast } from '@/ui';
import { HandoffInbox } from '@/ui/HandoffInbox';
import { addPicture, assets } from './files';
import { MAX_COLS, MAX_ROWS, TOOL_ID } from './model';
import { act, share, useSession } from './session';
import { fitView } from './ui';

export interface Incoming {
  name: string;
  image: string;
  cols: number;
  rows: number;
}
export const useIncoming = create<{ map: Incoming | null }>(() => ({ map: null }));
const drop = () => useIncoming.setState({ map: null });

/** 圖的大小與一格幾 px → 幾格：沒說一格多大時橫的當 24 格；超過上限就等比例減少 */
export function gridOf(width: number, height: number, gridPx: unknown): [number, number] {
  const cell = typeof gridPx === 'number' && gridPx > 0 ? gridPx : width / 24;
  const [c, r] = [width / cell, height / cell];
  const k = Math.max(1, c / MAX_COLS, r / MAX_ROWS);
  const cells = (v: number, max: number) => Math.min(max, Math.max(3, Math.round(v / k)));
  return [cells(c, MAX_COLS), cells(r, MAX_ROWS)];
}

export function MapInbox() {
  return (
    <HandoffInbox
      tool={TOOL_ID}
      ask="開房間之後會放上桌。"
      onHandoff={async (h) => {
        const size = await createImageBitmap(h.blob);
        const [cols, rows] = gridOf(size.width, size.height, h.meta?.gridPx);
        size.close();
        const image = await addPicture(h.blob, 2600);
        useIncoming.setState({ map: { name: h.name, image, cols, rows } });
        return null;
      }}
    />
  );
}

/** 大廳：等著放上桌的地圖 */
export function IncomingNotice() {
  const map = useIncoming((s) => s.map);
  if (!map) return null;
  return (
    <Notice
      tone="info"
      action={
        <Button size="sm" onClick={drop}>
          不用了
        </Button>
      }
    >
      收到地圖「{map.name}」（{map.cols} × {map.rows}{' '}
      格）。開一個新房間，或打開「我的房間」裡的一間，地圖就會放上桌。
    </Notice>
  );
}

/** 進到自己開的房間：新房間直接放，用過的房間先問要不要換掉 */
export function usePlaceIncoming(): void {
  const ready = useSession((s) => s.phase === 'in' && s.host);
  const map = useIncoming((s) => s.map);
  const confirm = useConfirm();
  const toast = useToast();
  useEffect(() => {
    if (!ready || !map) return;
    drop();
    void (async () => {
      const { tables } = useSession.getState();
      const used = Object.keys(tables.pieces).length > 0 || tables.meta.map.image.startsWith('a:');
      if (
        used &&
        !(await confirm({
          title: `把地圖換成「${map.name}」？`,
          description: '棋子留在原本的格子上。換掉之後可以用「復原」拿回現在的地圖。',
          confirmLabel: '換上',
          cancelLabel: '不要換',
        }))
      )
        return;
      if (!(await assets.get(map.image.slice(2)))) return;
      act({ k: 'meta', id: 'map', v: { image: map.image, cols: map.cols, rows: map.rows } });
      void share(map.image);
      fitView(map.cols, map.rows);
      toast({ title: `「${map.name}」放上桌了`, tone: 'success' });
    })();
  }, [ready, map, confirm, toast]);
}
