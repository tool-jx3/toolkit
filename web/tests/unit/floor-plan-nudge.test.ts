// @vitest-environment jsdom
/**
 * 室內平面圖：方向鍵連按看按鍵的時間併成一步復原（2026-12-09）。
 * 以前停 0.7 秒才記（計時器）：重畫慢時按鍵處理得晚，計時器先跑就一下變成一步。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as act from '@/tools/floor-plan/editor/actions';
import { setEditor, useProject } from '@/tools/floor-plan/editor/store';
import { emptyFloor } from '@/tools/floor-plan/model/geometry';
import type { Project, Room } from '@/tools/floor-plan/model/types';

const project = (): Project => ({
  name: '測試',
  theme: 'clean',
  showSize: 'none',
  showNames: true,
  active: 0,
  floors: [
    {
      ...emptyFloor('1F'),
      rooms: [
        { id: 'a', x: 0, y: 0, w: 10, h: 8, name: 'a', cat: 'living' },
        { id: 'b', x: 40, y: 0, w: 10, h: 8, name: 'b', cat: 'living' },
      ],
    },
  ],
});
const room = (id: string) => useProject.getState().data.floors[0].rooms.find((r) => r.id === id);
const steps = () => useProject.temporal.getState().pastStates.length;

beforeEach(() => {
  useProject.getState().replace(project());
  useProject.temporal.getState().clear();
  setEditor({ sel: [{ type: 'room', id: 'a' }], tool: 'select' });
  act.bindUi(() => {}, null, (async () => null) as never);
  /* 重畫慢：每一下之間計時器都先跑完（改版前＝一下一步） */
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => vi.useRealTimers());

describe('方向鍵連按看按鍵的時間', () => {
  it('按住 12 下（每 33 ms 一下、每一下處理 0.8 秒）：一步；0.7 秒的邊界', () => {
    for (let i = 0; i < 12; i++) {
      expect(act.nudge(1, 0, false, 1000 + i * 33)).toBe(true);
      vi.advanceTimersByTime(800);
    }
    expect(room('a')?.x).toBe(12);
    expect(steps()).toBe(1);
    act.nudge(0, 1, false, 1363 + 700);
    expect(steps()).toBe(1);
    act.nudge(0, 1, false, 2063 + 701);
    expect(steps()).toBe(2);
    act.undo();
    act.undo();
    expect(room('a')).toMatchObject({ x: 0, y: 0 });
  });

  it('換選取、中間有別的變更另算一步；別的變更也不併進方向鍵那一步', () => {
    act.nudge(1, 0, false, 1000);
    setEditor({ sel: [{ type: 'room', id: 'b' }] });
    act.nudge(1, 0, false, 1033);
    expect(steps()).toBe(2);
    act.editObj<Room>({ type: 'room', id: 'b' }, (o) => {
      o.name = 'bb';
    });
    act.nudge(1, 0, false, 1066);
    expect(steps()).toBe(4);
    act.undo();
    expect(room('b')).toMatchObject({ x: 41, name: 'bb' });
    act.undo();
    expect(room('b')).toMatchObject({ x: 41, name: 'b' });
    act.undo();
    act.undo();
    expect([room('a')?.x, room('b')?.x]).toEqual([0, 40]);
  });
});
