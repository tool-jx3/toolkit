/** 檔名的日期照使用者的時區（core/localDate）：台灣早上 8 點以前 UTC 還是前一天 */
import { afterEach, expect, it } from 'vitest';
import { localFileStamp, localIsoDate } from '@/core/localDate';
import { trackerJsonName } from '@/tools/5e-calc/model';
import { originalJsonName } from '@/tools/combat-tracker/model';

const zone = process.env.TZ;
afterEach(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

it('台灣 12/24 早上 7 點：不會寫成 12/23', () => {
  process.env.TZ = 'Asia/Taipei';
  const now = new Date('2026-12-23T23:05:06Z');
  expect(localIsoDate(now)).toBe('2026-12-24');
  expect(localFileStamp(now)).toBe('2026-12-24T07-05-06');
  expect(originalJsonName(now)).toBe('combat_2026-12-24T07-05-06.json');
  expect(trackerJsonName(now)).toBe('encounter_for_combat_tracker_2026-12-24T07-05-06.json');
});
