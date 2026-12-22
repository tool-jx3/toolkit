/**
 * 別的工具送來的地圖（core/handoff；目前是室內平面圖產生器）：加在作業後面，帶的房間範圍可以一間一間揭開。
 * - 寄件的工具在點擊的當下開的分頁：網址的 # 帶 `handoff=<編號>`，等圖寫好就加入。
 * - 直接開（或重新整理）時還有一天內的交接資料：問要不要加入。
 */
import { useEffect, useState } from 'react';
import {
  type Handoff,
  readHandoffId,
  readHandoffRooms,
  takeHandoff,
  waitHandoff,
} from '@/core/handoff';
import { getTool } from '@/registry';
import { Notice, useConfirm, useToast } from '@/ui';
import { addHandoffMap } from './actions';
import { TOOL_ID } from './model';
import { S } from './strings';

/** 一個分頁只讀一次（StrictMode 的開發模式會跑兩次 effect） */
let started = false;

function clearHash() {
  try {
    history.replaceState(history.state, '', `${location.pathname}${location.search}`);
  } catch {
    /* 拿不掉也沒關係：重新整理時照「直接開」處理 */
  }
}

export function MapHandoff() {
  const confirm = useConfirm();
  const toast = useToast();
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (started) return;
    started = true;
    const receive = async (h: Handoff, ask: boolean) => {
      const rooms = readHandoffRooms(h.meta);
      if (
        ask &&
        !(await confirm({
          title: S.handoff.askTitle(getTool(h.from)?.name ?? h.from),
          description: S.handoff.askDesc(h.name, rooms?.list.length ?? 0),
          confirmLabel: S.handoff.askOk,
          cancelLabel: S.handoff.askNo,
        }))
      )
        return;
      try {
        const grid = h.meta?.gridPx;
        const r = await addHandoffMap(h.blob, h.name, {
          gridPx: typeof grid === 'number' && Number.isFinite(grid) ? grid : undefined,
          rooms,
        });
        const notes = [
          r.rooms ? S.handoff.rooms(r.rooms) : '',
          r.notSaved ? S.images.notSaved : '',
        ].filter(Boolean);
        toast({
          title: S.handoff.done(h.name),
          description: notes.join('') || undefined,
          tone: r.notSaved ? 'warning' : 'success',
        });
      } catch {
        toast({ title: S.images.failed(h.name), tone: 'danger' });
      }
    };
    void (async () => {
      const id = readHandoffId(location.hash);
      if (!id) {
        const h = await takeHandoff(TOOL_ID);
        if (h) await receive(h, true);
        return;
      }
      clearHash();
      setWaiting(true);
      const r = await waitHandoff(TOOL_ID, id);
      setWaiting(false);
      if (r.status === 'ok') {
        await receive(r.handoff, false);
        return;
      }
      toast({
        title: r.status === 'failed' ? S.handoff.failed : S.handoff.timeout,
        description: S.handoff.retry,
        tone: 'warning',
        duration: 10_000,
      });
    })();
  }, [confirm, toast]);
  return waiting ? (
    <div data-testid="handoff-waiting">
      <Notice tone="progress">{S.handoff.waiting}</Notice>
    </div>
  ) : null;
}
