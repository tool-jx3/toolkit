// @vitest-environment jsdom
/**
 * 還沒有內容時的範例（ui/SampleCover、core/figure/photo、各工具的 sample.ts）：
 * - `isFresh`：剛打開是真的，改了任何一處就不是；
 * - 範例準備的時候（要畫圖）使用者已經開始做了：不蓋掉；
 * - `SampleCover`：按了呼叫 onUse、失敗會說、可以收起來。
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import * as aiFail from '@/tools/ai-fail/model';
import { isFresh as aiFailFresh } from '@/tools/ai-fail/sample';
import * as cardPrint from '@/tools/card-print/model';
import { isFresh as cardPrintFresh } from '@/tools/card-print/sample';
import * as charChart from '@/tools/char-chart/model';
import { isFresh as charChartFresh } from '@/tools/char-chart/sample';
import * as plProfile from '@/tools/pl-profile/model';
import { isFresh as plProfileFresh } from '@/tools/pl-profile/sample';
import * as polaroid from '@/tools/polaroid/model';
import { isFresh as polaroidFresh } from '@/tools/polaroid/sample';
import * as reviewGrid from '@/tools/review-grid/model';
import { loadSample, isFresh as reviewGridFresh } from '@/tools/review-grid/sample';
import { edit, reviewNow } from '@/tools/review-grid/store';
import * as tokenMaker from '@/tools/token-maker/model';
import { isFresh as tokenMakerFresh } from '@/tools/token-maker/sample';
import * as vhsFrame from '@/tools/vhs-frame/model';
import { isFresh as vhsFrameFresh } from '@/tools/vhs-frame/sample';
import { UiProvider } from '@/ui';
import { SampleCover } from '@/ui/SampleCover';

const store = vi.hoisted(() => ({ images: vi.fn() }));
vi.mock('@/core/figure/store', () => ({ storeSampleImages: store.images }));
vi.mock('@/core/figure/photo', () => ({
  samplePhoto: vi.fn(async () => document.createElement('canvas')),
  samplePhotoFile: vi.fn(async (_: unknown, name: string) => new File([], name)),
}));

/** 文件裡每一個能改的值（字、數字、開關）各改一次 */
function* oneChange(value: unknown, path: (string | number)[] = []): Generator<unknown[]> {
  if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value))
      yield* oneChange(v, [...path, Array.isArray(value) ? Number(k) : k]);
  else if (typeof value === 'string') yield [path, `${value}改`];
  else if (typeof value === 'number') yield [path, value + 1];
  else if (typeof value === 'boolean') yield [path, !value];
}
function changed<T>(doc: T, path: (string | number)[], next: unknown): T {
  const copy = structuredClone(doc);
  let at = copy as Record<string | number, unknown>;
  for (const k of path.slice(0, -1)) at = at[k] as typeof at;
  at[path.at(-1) as string] = next;
  return copy;
}
const CASES: [string, () => object, (d: never) => boolean][] = [
  ['ai-fail', aiFail.initialState, aiFailFresh],
  ['card-print', cardPrint.initialDoc, cardPrintFresh],
  ['char-chart', charChart.initialState, charChartFresh],
  ['pl-profile', plProfile.initialData, plProfileFresh],
  ['polaroid', polaroid.initialState, polaroidFresh],
  ['review-grid', reviewGrid.initialState, reviewGridFresh],
  ['token-maker', tokenMaker.initialState, tokenMakerFresh],
  ['vhs-frame', vhsFrame.initialState, vhsFrameFresh],
];
test.each(CASES)('%s：剛打開才給範例，改了任何一處就收起來', (_, initial, fresh) => {
  expect(fresh(initial() as never)).toBe(true);
  let count = 0;
  for (const [path, next] of oneChange(initial())) {
    const d = changed(initial(), path as (string | number)[], next);
    expect(fresh(d as never), (path as string[]).join('.')).toBe(false);
    count++;
  }
  expect(count).toBeGreaterThan(3);
});

test('範例還在準備時已經開始填：不蓋掉填的內容', async () => {
  let finish = (_: unknown[]) => {};
  store.images.mockReturnValueOnce(new Promise<unknown[]>((r) => (finish = r)));
  const done = loadSample();
  edit((d) => {
    d.cells[0]!.title = '我自己的劇本';
  });
  finish([]);
  await done;
  expect(reviewNow().cells[0]!.title).toBe('我自己的劇本');
  expect(reviewNow().cells[1]!.title).toBe('');
});

test('SampleCover：按了放範例、失敗會說、可以收起來', async () => {
  const onUse = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'));
  render(
    <UiProvider>
      <SampleCover src="a.webp" alt="一張圖" onUse={onUse} />
    </UiProvider>,
  );
  expect(screen.getByRole('img', { name: '範例：一張圖' })).toBeTruthy();
  await act(async () => void fireEvent.click(screen.getByTestId('sample-use')));
  expect(onUse).toHaveBeenCalledTimes(1);
  await act(async () => void fireEvent.click(screen.getByTestId('sample-use')));
  await waitFor(() => expect(screen.getByText('範例放不進來，請再試一次')).toBeTruthy());
  fireEvent.click(screen.getByRole('button', { name: '收起範例' }));
  expect(screen.queryByTestId('sample-cover')).toBeNull();
});
