// @vitest-environment jsdom
/**
 * 劇本排版台：狀態列與自動儲存（F010、F020，2026-12-09）。寫完時的「已自動儲存」：
 * - 不蓋掉這次寫的原稿之後才出現的訊息。以前上一個變更的寫入比較慢（機器忙）時，新的操作（例如刪除段落）的結果
 *   零點幾秒就被換成「已自動儲存」，那時新的變更其實還沒存（e2e「段落操作…」「彈出視窗的編輯…」的偶發失敗）；
 * - 操作的結果出現還不到 2 秒時，等到了再換（以前最快幾十毫秒就被換掉）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush, STATUS_MIN_MS, useSession } from '@/tools/scenario-editor/session';
import { edit, say, ui } from '@/tools/scenario-editor/store';
import { S } from '@/tools/scenario-editor/strings';

const text = () => ui().status?.text;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.setSystemTime(1_000_000);
  /* 沒有 IndexedDB 的存法（localStorage）：寫入在 flush 排進佇列之後才做 */
  useSession.setState({ ready: true, id: 'w1', idb: false, error: false, unsaved: false });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('「已自動儲存」與操作的結果（2026-12-09）', () => {
  it('寫入期間出現的新訊息：寫完不蓋掉', async () => {
    edit((d) => {
      d.title = '第一版';
    });
    const saving = flush();
    /* 寫入還沒做完時又刪了一段 */
    vi.advanceTimersByTime(5);
    say('已刪除 1 個段落');
    await saving;
    vi.advanceTimersByTime(STATUS_MIN_MS * 2);
    expect(text()).toBe('已刪除 1 個段落');
  });

  it('寫的原稿包含了那個操作：操作的結果留滿 2 秒才換成「已自動儲存」', async () => {
    say('已移動 1 個段落');
    vi.advanceTimersByTime(5);
    edit((d) => {
      d.title = '第二版';
    });
    await flush();
    expect(text()).toBe('已移動 1 個段落');
    vi.advanceTimersByTime(STATUS_MIN_MS - 10);
    expect(text()).toBe('已移動 1 個段落');
    vi.advanceTimersByTime(10);
    expect(text()).toBe(S.status.saved);
  });

  it('等的期間換成別的訊息：不換；已經超過 2 秒的訊息：寫完馬上換', async () => {
    say('已複製 1 個段落');
    vi.advanceTimersByTime(5);
    await flush();
    vi.advanceTimersByTime(500);
    say('已複製 CCFOLIA 棋子');
    vi.advanceTimersByTime(STATUS_MIN_MS);
    expect(text()).toBe('已複製 CCFOLIA 棋子');
    vi.advanceTimersByTime(10);
    await flush();
    expect(text()).toBe(S.status.saved);
  });

  it('寫入期間別的寫入失敗了：成功的那一次也不蓋掉錯誤', async () => {
    const saving = flush();
    vi.advanceTimersByTime(5);
    say(S.status.saveFailed, 'err');
    await saving;
    vi.advanceTimersByTime(STATUS_MIN_MS * 2);
    expect(text()).toBe(S.status.saveFailed);
  });
});
