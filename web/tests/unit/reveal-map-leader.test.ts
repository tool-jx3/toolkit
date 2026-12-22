/** 地圖揭露台：好幾個 GM 分頁時由誰送畫面給玩家視窗（Web Locks；用一個照規格排隊、可以搶的假的鎖） */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { claimPlayerWindow } from '@/tools/reveal-map/leader';

type Held = () => Promise<void> | undefined;
interface Job {
  tab: string;
  run: Held;
  resolve: () => void;
  reject: (e: Error) => void;
}

/** 一把鎖：排隊、搶（steal）、放開、分頁關掉 */
function fakeLock() {
  let holder: Job | null = null;
  const queue: Job[] = [];
  const grant = (job: Job) => {
    holder = job;
    void Promise.resolve(job.run()).then(() => {
      if (holder !== job) return;
      holder = null;
      job.resolve();
      next();
    });
  };
  const next = () => {
    const job = queue.shift();
    if (job) grant(job);
  };
  return {
    queued: () => queue.length,
    /** 這個分頁關掉：拿著的、排著的都不見了 */
    kill(tab: string) {
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].tab === tab) queue.splice(i, 1);
      if (holder?.tab === tab) {
        holder = null;
        next();
      }
    },
    manager: (tab: string) => ({
      request: (
        _name: string,
        options: { steal?: boolean; signal?: AbortSignal },
        run: Held,
      ): Promise<void> =>
        new Promise((resolve, reject) => {
          const job: Job = { tab, run, resolve, reject };
          options.signal?.addEventListener('abort', () => {
            const i = queue.indexOf(job);
            if (i >= 0) queue.splice(i, 1);
            reject(new Error('AbortError'));
          });
          if (options.steal) {
            const old = holder;
            holder = null;
            old?.reject(new Error('AbortError'));
            grant(job);
          } else if (holder) queue.push(job);
          else grant(job);
        }),
    }),
  };
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('claimPlayerWindow', () => {
  let lock: ReturnType<typeof fakeLock>;
  let state: Record<string, boolean>;
  const focusOf: Record<string, () => void> = {};
  beforeEach(() => {
    lock = fakeLock();
    state = {};
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** 開一個分頁（各自的 navigator.locks 與 focus 事件） */
  function openTab(tab: string, focused: boolean) {
    vi.stubGlobal('navigator', { locks: lock.manager(tab) });
    vi.stubGlobal('document', { hasFocus: () => focused });
    vi.stubGlobal('window', {
      addEventListener: (type: string, fn: () => void) => {
        if (type === 'focus') focusOf[tab] = fn;
      },
      removeEventListener: () => undefined,
    });
    const stop = claimPlayerWindow('t', (on) => {
      state[tab] = on;
    });
    return stop;
  }

  it('新開的、有焦點的搶過去；回到原本的分頁再搶回來；同時只有一個', async () => {
    openTab('A', true);
    await settle();
    expect(state).toEqual({ A: true });
    openTab('B', true);
    await settle();
    expect(state).toEqual({ A: false, B: true });
    focusOf.A();
    await settle();
    expect(state).toEqual({ A: true, B: false });
    /* 來回很多次，排隊的不會越積越多 */
    for (let i = 0; i < 5; i++) {
      focusOf.B();
      await settle();
      focusOf.A();
      await settle();
    }
    expect(state).toEqual({ A: true, B: false });
    expect(lock.queued()).toBeLessThanOrEqual(2);
  });

  it('拿著的分頁關掉：排隊的接手；背景開的分頁不搶', async () => {
    openTab('A', true);
    openTab('B', false);
    await settle();
    expect(state).toEqual({ A: true });
    lock.kill('A');
    await settle();
    expect(state).toEqual({ A: true, B: true });
  });

  it('停止時放開、告訴外面；停止之後不會再拿到', async () => {
    const stop = openTab('A', true);
    openTab('B', false);
    await settle();
    stop();
    await settle();
    expect(state).toEqual({ A: false, B: true });
    lock.kill('B');
    await settle();
    expect(state.A).toBe(false);
  });

  it('沒有 Web Locks：每個分頁都送', () => {
    vi.stubGlobal('navigator', {});
    const seen: boolean[] = [];
    const stop = claimPlayerWindow('t', (on) => seen.push(on));
    stop();
    expect(seen).toEqual([true, false]);
  });
});
