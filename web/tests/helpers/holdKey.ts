/**
 * e2e：用 CDP「按住」一個鍵——帶著按鍵的時間（timestamp）送 keydown／keyup，每 every ms 一下、共 n 下。
 * 連按要照按鍵的時間（鍵盤事件的 timeStamp）併成一步，不能看處理的時間（2026-12-09）：
 * - gapMs：每一下送完之後過這麼久才送下一下（按鍵的時間照樣每 every ms 一下）＝按鍵排隊、處理得晚：
 *   處理的間隔超過連按的門檻，停一下才記的計時器也在兩下之間跑完（決定性的重現）；
 * - slowMs：每一下的 keyup 讓主執行緒再忙這麼久（模擬重畫慢）。主執行緒空下來時排隊的按鍵和到期的計時器誰先跑不一定
 *   （Chromium 多半先處理按鍵），所以計時器的寫法不一定重現；看處理時間的寫法照樣重現。
 */
import type { Page } from '@playwright/test';

const CODES: Record<string, number> = {
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  '=': 187,
  '-': 189,
};

export interface HoldKeyOptions {
  /** 幾下（預設 4） */
  n?: number;
  /** 每一下相隔多久（按鍵的時間，毫秒；預設 33＝作業系統的自動重複） */
  every?: number;
  shift?: boolean;
  /** 每一下送完之後過多久才送下一下（毫秒；預設 0） */
  gapMs?: number;
  /** 每一下之後主執行緒忙多久（毫秒；預設 0） */
  slowMs?: number;
}

/** 回傳送了幾下 */
export async function holdKey(page: Page, key: string, opts: HoldKeyOptions = {}): Promise<number> {
  const { n = 4, every = 33, shift = false, gapMs = 0, slowMs = 0 } = opts;
  if (slowMs > 0)
    await page.evaluate((ms) => {
      const w = window as unknown as { __holdKeySlow?: () => void };
      w.__holdKeySlow = () => {
        const t = performance.now();
        while (performance.now() - t < ms) {
          /* 忙等：模擬重畫慢 */
        }
      };
      window.addEventListener('keyup', w.__holdKeySlow, true);
    }, slowMs);
  const cdp = await page.context().newCDPSession(page);
  const t0 = Date.now() / 1000;
  try {
    for (let i = 0; i < n; i++) {
      if (i > 0 && gapMs > 0) await new Promise((r) => setTimeout(r, gapMs));
      for (const type of ['rawKeyDown', 'keyUp'] as const)
        await cdp.send('Input.dispatchKeyEvent', {
          type,
          key,
          code: key.startsWith('Arrow') ? key : undefined,
          windowsVirtualKeyCode: CODES[key],
          modifiers: shift ? 8 : 0,
          timestamp: t0 + (i * every + (type === 'keyUp' ? 10 : 0)) / 1000,
        });
    }
  } finally {
    await cdp.detach();
    if (slowMs > 0)
      await page.evaluate(() => {
        const w = window as unknown as { __holdKeySlow?: () => void };
        if (w.__holdKeySlow) window.removeEventListener('keyup', w.__holdKeySlow, true);
        delete w.__holdKeySlow;
      });
  }
  return n;
}

/**
 * 按復原（預設 Ctrl＋Z）直到 back() 成立，回傳按了幾次（每按一次等它成立最多 wait ms；按了 max 次還不成立回傳 max＋1）。
 * 連按併成一步時是 1；改版前（一下一步）是按的下數。
 */
export async function undoCount(
  page: Page,
  back: () => Promise<boolean>,
  opts: { max?: number; wait?: number; undo?: () => Promise<void> } = {},
): Promise<number> {
  const { max = 16, wait = 1500 } = opts;
  const undo = opts.undo ?? (() => page.keyboard.press('Control+z'));
  for (let i = 1; i <= max; i++) {
    await undo();
    const until = Date.now() + wait;
    do {
      if (await back()) return i;
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    } while (Date.now() < until);
  }
  return max + 1;
}
