/**
 * 室內平面圖產生器送來的圖（規格 F117；floor-plan F344）：照地圖演出產生器的收法（map-fx 的 handoff.tsx，共用的 core/handoff）。
 *
 * - 平面圖在點擊的當下開的分頁：網址的 # 帶 `handoff=<id>`，顯示「正在接收」等圖寫好（`waitHandoff`），# 讀到就拿掉；
 *   直接開（或重新整理）時有一天內的交接資料就問（`takeHandoff`）。讀過一次就刪掉。
 * - 事件前後兩張（`meta.pair`）：第一張（事件後）當地圖 A、第二張（事件前）當地圖 B；只有一張時兩邊共用。
 * - 有房間的範圍（`meta.rooms`）時三選一：換上圖並照房間擺牌／只換圖／取消；沒有時只問要不要換上圖。
 *   換圖與擺牌是同一步復原（actions.ts 的 applyPlanHandoff）。目前的圖、房間名、牌的位置會換掉（說明裡寫）。
 */
import { useEffect, useState } from 'react';
import { addImageFile } from '@/core/assets';
import {
  type Handoff,
  readHandoffId,
  readHandoffPair,
  readHandoffRooms,
  takeHandoff,
  waitHandoff,
} from '@/core/handoff';
import { pageImageSaves } from '@/core/storage';
import { Notice, useChoice, useConfirm, useToast } from '@/ui';
import { applyPlanHandoff } from './actions';
import { type PlanRoom, planRooms } from './fromPlan';
import { mapAssets } from './images';
import { IMAGE_MAX_SIDE, type MapImage, TOOL_ID } from './model';
import { S } from './strings';

export const HANDOFF_FROM = 'floor-plan';

/** StrictMode 的開發模式會把 effect 跑兩次：一個分頁只讀一次 */
let started = false;

function clearHash() {
  try {
    history.replaceState(history.state, '', `${location.pathname}${location.search}`);
  } catch {
    /* 拿不掉也沒關係：重新整理時照「直接開」處理 */
  }
}

/** 存進圖片庫（同自己放的圖：長邊超過上限時縮小） */
async function storeBlob(blob: Blob, name: string): Promise<{ ref: MapImage; persisted: boolean }> {
  const file = new File([blob], `${name || 'map'}.png`, { type: blob.type || 'image/png' });
  const r = await addImageFile(mapAssets, file, { maxSide: IMAGE_MAX_SIDE });
  return { ref: r.ref, persisted: r.persisted };
}

export function PlanHandoff() {
  const confirm = useConfirm();
  const ask = useChoice();
  const toast = useToast();
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (started) return;
    started = true;
    const apply = async (h: Handoff) => {
      const pair = readHandoffPair(h.meta);
      const roomsA = readHandoffRooms(h.meta);
      const roomsB = pair ? (pair.rooms ?? roomsA) : roomsA;
      const usable = (roomsA?.list ?? []).filter((r) => !r.gm).length;
      const n = Math.min(6, usable);
      let withRooms = false;
      if (n > 0) {
        const how = await ask({
          title: S.handoff.title,
          description: S.handoff.descRooms(h.name, !!pair, usable, n),
          choices: [
            { value: 'image', label: S.handoff.imageOnly, variant: 'secondary' },
            { value: 'rooms', label: S.handoff.withRooms(n), variant: 'primary' },
          ],
        });
        if (!how) return;
        withRooms = how === 'rooms';
      } else {
        const ok = await confirm({
          title: S.handoff.title,
          description: S.handoff.desc(h.name, !!pair),
          confirmLabel: S.handoff.load,
        });
        if (!ok) return;
      }
      let a: { ref: MapImage; persisted: boolean };
      let b: { ref: MapImage; persisted: boolean } | null = null;
      try {
        const stored = await pageImageSaves().track(
          (async () => [
            await storeBlob(h.blob, h.name),
            pair ? await storeBlob(pair.blob, pair.name) : null,
          ])(),
        );
        a = stored[0] as { ref: MapImage; persisted: boolean };
        b = stored[1];
      } catch {
        toast({ title: S.images.failed, tone: 'danger' });
        return;
      }
      let lists: [PlanRoom[], PlanRoom[]] | null = null;
      if (withRooms && roomsA) {
        const la = planRooms(roomsA, a.ref);
        lists = [la, roomsB ? planRooms(roomsB, (b ?? a).ref) : la];
      }
      const result = applyPlanHandoff(a.ref, b?.ref ?? null, lists);
      const persisted = a.persisted && (b?.persisted ?? true);
      const crowded = result?.overlapping.length ? result.overlapping : null;
      toast({
        title: S.handoff.loaded(!!pair),
        description:
          [
            result ? S.handoff.placed(result.placed, result.swapped) : '',
            crowded ? S.handoff.crowded(crowded.join('、')) : '',
            persisted ? '' : S.images.notSaved,
          ].join('') || undefined,
        tone: persisted && !crowded ? 'success' : 'warning',
        ...(crowded ? { duration: 12_000 } : {}),
      });
    };
    void (async () => {
      const id = readHandoffId(location.hash);
      if (!id) {
        const h = await takeHandoff(TOOL_ID);
        if (h && h.from === HANDOFF_FROM) await apply(h);
        return;
      }
      clearHash();
      setWaiting(true);
      const r = await waitHandoff(TOOL_ID, id);
      setWaiting(false);
      if (r.status === 'ok') {
        if (r.handoff.from === HANDOFF_FROM) await apply(r.handoff);
        return;
      }
      toast({
        title: r.status === 'failed' ? S.handoff.failedTitle : S.handoff.timeoutTitle,
        description: S.handoff.retry,
        tone: 'warning',
        duration: 10_000,
      });
    })();
  }, [confirm, ask, toast]);
  return waiting ? (
    <div data-testid="handoff-waiting">
      <Notice tone="progress">{S.handoff.waiting}</Notice>
    </div>
  ) : null;
}
