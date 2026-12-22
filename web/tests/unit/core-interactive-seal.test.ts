/** core/interactive/seal：用密碼鎖起來的文字（2026-12-22 從 era-map-puzzle 的 lock.ts 搬到共用層，輸出逐字相同） */
import { describe, expect, it } from 'vitest';
import { LOCK_ITERATIONS, openSealed, sealText } from '../../src/core/interactive/seal';
import * as eraLock from '../../src/tools/era-map-puzzle/lock';

const random = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 37 + n) & 255);

/** 用搬之前的 era-map-puzzle/lock.ts（0837c87）算的 */
const VECTOR = {
  salt: 'EDVaf6TJ7hM4XYKnzPEWOw==',
  iv: 'DDFWe6DF6g80WX6j',
  data: 'Z48Vt5PhMioXy2Dt17bSofYOaA0mpp1K5tkorFtd0B2vAuBF5DeZEoJYk3Q/',
  iterations: 120_000,
};

describe('sealText／openSealed', () => {
  it('固定的鹽與 IV：和搬之前的輸出相同', async () => {
    expect(await sealText('472', '門開了。', { random })).toEqual(VECTOR);
    expect(LOCK_ITERATIONS).toBe(120_000);
  });

  it('密碼對才解得開；內容被改過時是 null', async () => {
    const sealed = await sealText('答案', '結局', { iterations: 1000 });
    expect(await openSealed('答案', sealed)).toBe('結局');
    expect(await openSealed('答按', sealed)).toBeNull();
    expect(await openSealed('答案', { ...sealed, data: `AAAA${sealed.data.slice(4)}` })).toBeNull();
    expect(await openSealed('答案', { ...sealed, iv: '!' })).toBeNull();
  });

  it('openSealed 自給自足（用 toString() 放進互動 HTML）；era-map-puzzle 用的是同一份', async () => {
    const alone = new Function(`return (${String(openSealed)})`)() as typeof openSealed;
    expect(await alone('472', VECTOR)).toBe('門開了。');
    expect(eraLock.sealText).toBe(sealText);
    expect(eraLock.openSealed).toBe(openSealed);
  });
});
