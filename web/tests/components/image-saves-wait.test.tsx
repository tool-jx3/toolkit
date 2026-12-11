// @vitest-environment jsdom
/**
 * 沒有對話框的加圖也先等再輸出（2026-12-10，內部改善）：
 * - 共用的 FileDrop／ImageDrop／WindowDrop 把讀檔、解碼和回呼回傳的 promise 登記在這一頁的 `pageImageSaves()`；
 *   回呼沒有回傳 promise 時只登記讀檔那段，readNow={false} 又同步處理時不登記（和以前一樣）。
 * - 共用的 ProjectMenu（不必給 pending）、ExportPanel 輸出前等它，等完用下一次畫面更新的 getFiles／onExport；
 *   沒有在存的圖時和以前一樣（同一輪就輸出）。
 * - 工具自己的輸出鈕用 useAfterImageSaves：沒事時同步呼叫，有事時等完用最新的 handler。
 * - InteractiveHtmlDialog 等完才產生。
 * - 匯出面板等的時候按「取消」立刻回到可以匯出；之後存好（或到上限）也不輸出、不提示，不蓋掉取消後重新開始的那一次。
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pickFiles } from '@/core/files';
import { PENDING_STALLED_NOTICE, pageImageSaves } from '@/core/storage';
import {
  animationFormats,
  type DroppedImage,
  type ExportOutput,
  ExportPanel,
  FileDrop,
  ImageDrop,
  ProjectMenu,
  UiProvider,
  useAfterImageSaves,
  WindowDrop,
} from '@/ui';
import { InteractiveHtmlDialog } from '@/ui/InteractiveHtmlDialog';

const files = vi.hoisted(() => ({
  downloadText: vi.fn(),
  downloadBytes: vi.fn(),
}));

vi.mock('@/core/files', async (orig) => ({
  ...(await orig<typeof import('@/core/files')>()),
  downloadText: files.downloadText,
  downloadBytes: files.downloadBytes,
}));

/* jsdom 沒有 createImageBitmap：ImageDrop 的解碼換成假的 */
vi.mock('@/core/image', async (orig) => ({
  ...(await orig<typeof import('@/core/image')>()),
  loadImage: vi.fn(async () => ({ width: 4, height: 3, close() {} }) as unknown as ImageBitmap),
}));

afterEach(async () => {
  files.downloadText.mockReset();
  files.downloadBytes.mockReset();
  /* 這一頁共用一份：下一個測試開始前不能留著工作 */
  await pageImageSaves().settled();
});

function deferred<T = void>() {
  let resolve: (v: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const png = () => new File(['x'], 'a.png', { type: 'image/png' });
const flush = () => new Promise<void>((r) => setTimeout(r, 0));

const htmlStrings = {
  title: '互動 HTML',
  lead: '說明',
  note: '說明',
  generating: '產生中…',
  failed: '失敗',
  code: '程式碼',
  copy: '複製',
  copied: '已複製',
  size: (b: string) => b,
  download: '下載 HTML',
  open: '開新視窗',
  popupBlocked: '被擋',
  popupBlockedHint: '允許彈出視窗',
};

function pickInto(input: HTMLInputElement, list: File[]) {
  Object.defineProperty(input, 'files', { value: list, configurable: true });
  fireEvent.change(input);
}

describe('拖放區登記在 pageImageSaves', () => {
  it('FileDrop：回呼回傳 promise 時一直等到它結束；同步的回呼只登記讀檔那段', async () => {
    const work = deferred();
    const onFiles = vi.fn(() => work.promise);
    const { container, unmount } = render(<FileDrop onFiles={onFiles} accept="image/*" />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    pickInto(input, [png()]);
    /* 讀檔中（還沒呼叫回呼）就已經登記 */
    expect(pageImageSaves().busy()).toBe(true);
    await waitFor(() => expect(onFiles).toHaveBeenCalledTimes(1));
    await flush();
    expect(pageImageSaves().busy()).toBe(true);
    work.resolve();
    expect(await pageImageSaves().settled()).toBe(true);
    expect(pageImageSaves().status()).toBe('idle');
    unmount();

    const sync = vi.fn();
    const r = render(<FileDrop onFiles={sync} accept="image/*" />);
    pickInto(r.container.querySelector('input[type="file"]') as HTMLInputElement, [png()]);
    expect(pageImageSaves().busy()).toBe(true);
    await waitFor(() => expect(sync).toHaveBeenCalledTimes(1));
    await flush();
    expect(pageImageSaves().status()).toBe('idle');
  });

  it('FileDrop readNow={false}：同步處理時不登記、同一輪就交出；回傳 promise 時登記', async () => {
    const sync = vi.fn();
    const r = render(<FileDrop onFiles={sync} accept="image/*" readNow={false} />);
    const input = r.container.querySelector('input[type="file"]') as HTMLInputElement;
    pickInto(input, [png()]);
    expect(sync).toHaveBeenCalledTimes(1);
    expect(pageImageSaves().status()).toBe('idle');
    r.unmount();
    const work = deferred();
    const later = render(
      <FileDrop onFiles={() => work.promise} accept="image/*" readNow={false} />,
    );
    pickInto(later.container.querySelector('input[type="file"]') as HTMLInputElement, [png()]);
    expect(pageImageSaves().busy()).toBe(true);
    work.resolve();
    expect(await pageImageSaves().settled()).toBe(true);
  });

  it('ImageDrop：解碼和 onImages 回傳的工作都等；解碼後交出的圖不變', async () => {
    const work = deferred();
    const onImages = vi.fn((_images: DroppedImage[]) => work.promise);
    const { container } = render(<ImageDrop onImages={onImages} />);
    pickInto(container.querySelector('input[type="file"]') as HTMLInputElement, [png()]);
    await waitFor(() => expect(onImages).toHaveBeenCalledTimes(1));
    expect(onImages.mock.calls[0][0][0]).toMatchObject({ width: 4, height: 3 });
    expect(pageImageSaves().busy()).toBe(true);
    work.resolve();
    expect(await pageImageSaves().settled()).toBe(true);
  });

  it('WindowDrop：放開之後讀檔與 onDrop 回傳的工作都登記', async () => {
    const work = deferred();
    const onDrop = vi.fn(() => work.promise);
    render(<WindowDrop accept="image/*" onDrop={onDrop} />);
    const e = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'dataTransfer', {
      value: { types: ['Files'], files: [png()], dropEffect: 'none' },
    });
    act(() => {
      window.dispatchEvent(e);
    });
    expect(pageImageSaves().busy()).toBe(true);
    await waitFor(() => expect(onDrop).toHaveBeenCalledTimes(1));
    await flush();
    expect(pageImageSaves().busy()).toBe(true);
    work.resolve();
    expect(await pageImageSaves().settled()).toBe(true);
  });
});

describe('輸出前等 pageImageSaves', () => {
  it('ProjectMenu：不給 pending 也等；等完用最新的 getFiles（有圖時才給的工具也存成 ZIP）；沒事時同一輪就存', async () => {
    let setHas: (v: boolean) => void = () => {};
    function Host() {
      const [has, set] = useState(false);
      setHas = set;
      return (
        <ProjectMenu
          toolId="demo"
          getData={() => ({ has })}
          getFiles={has ? async () => [{ name: 'a.png', data: new Uint8Array([1]) }] : undefined}
          onLoad={() => {}}
          onReset={() => {}}
        />
      );
    }
    render(
      <UiProvider>
        <Host />
      </UiProvider>,
    );
    const save = async () => {
      await userEvent.click(screen.getByRole('button', { name: '專案' }));
      await userEvent.click(screen.getByRole('menuitem', { name: /存成專案檔/ }));
    };
    /* 沒有在存的圖：JSON，和以前一樣 */
    await save();
    expect(files.downloadText).toHaveBeenCalledTimes(1);
    expect(JSON.parse(files.downloadText.mock.calls[0][0] as string).data).toEqual({ has: false });
    /* 加圖還在存：等它把圖寫進內容（getFiles 從沒有變成有）再存 */
    const work = deferred();
    void pageImageSaves().track(
      work.promise.then(() => {
        act(() => setHas(true));
      }),
    );
    await save();
    expect(await screen.findByText('準備專案檔中…')).toBeTruthy();
    expect(files.downloadBytes).not.toHaveBeenCalled();
    work.resolve();
    await waitFor(() => expect(files.downloadBytes).toHaveBeenCalledTimes(1));
    expect(files.downloadText).toHaveBeenCalledTimes(1);
    expect(files.downloadBytes.mock.calls[0][1]).toMatch(/\.zip$/);
  });

  it('ExportPanel：等的時候顯示「圖片處理中」，等完呼叫下一次畫面更新的 onExport；沒事時馬上呼叫', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    let setLabel: (v: string) => void = () => {};
    const out = (): Promise<ExportOutput> =>
      Promise.resolve({
        blob: new Blob([new Uint8Array(4)], { type: 'image/png' }),
        fileName: 'a.png',
        width: 1,
        height: 1,
        frames: 1,
        duration: 0,
      });
    function Host() {
      const [label, set] = useState('舊');
      setLabel = set;
      return (
        <ExportPanel
          formats={animationFormats(['png'])}
          onExport={() => {
            calls.push(label);
            return out();
          }}
        />
      );
    }
    render(
      <UiProvider>
        <Host />
      </UiProvider>,
    );
    await user.click(screen.getByRole('button', { name: '匯出 PNG' }));
    expect(calls).toEqual(['舊']);
    const work = deferred();
    void pageImageSaves().track(
      work.promise.then(() => {
        act(() => setLabel('新'));
      }),
    );
    await user.click(await screen.findByRole('button', { name: '匯出 PNG' }));
    expect(await screen.findByRole('progressbar', { name: '圖片處理中' })).toBeTruthy();
    expect(calls).toEqual(['舊']);
    work.resolve();
    await waitFor(() => expect(calls).toEqual(['舊', '新']));
  });

  it('ExportPanel：等的時候按「取消」立刻回到可以匯出；之後存好也不輸出；取消後重新匯出的那一次照常', async () => {
    const user = userEvent.setup();
    const onExport = vi.fn(
      (): Promise<ExportOutput> =>
        Promise.resolve({
          blob: new Blob([new Uint8Array(4)], { type: 'image/png' }),
          fileName: 'a.png',
          width: 1,
          height: 1,
          frames: 1,
          duration: 0,
        }),
    );
    render(
      <UiProvider>
        <ExportPanel formats={animationFormats(['png'])} onExport={onExport} />
      </UiProvider>,
    );
    const work = deferred();
    void pageImageSaves().track(work.promise);
    await user.click(screen.getByRole('button', { name: '匯出 PNG' }));
    expect(await screen.findByRole('progressbar', { name: '圖片處理中' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: '取消' }));
    /* 立刻（不等存圖）回到可以匯出 */
    expect(screen.getByRole('button', { name: '匯出 PNG' })).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(pageImageSaves().status()).toBe('busy');
    /* 還在存的時候再按一次：等的是新的一次 */
    await user.click(screen.getByRole('button', { name: '匯出 PNG' }));
    expect(await screen.findByRole('progressbar', { name: '圖片處理中' })).toBeTruthy();
    work.resolve();
    await waitFor(() => expect(onExport).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
    await flush();
    expect(onExport).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(PENDING_STALLED_NOTICE.title)).toBeNull();
  });

  it('ExportPanel：等的時候取消，之後到上限（30 秒）也不提示、不輸出、不改狀態', async () => {
    vi.useFakeTimers();
    const work = deferred();
    try {
      const onExport = vi.fn();
      render(
        <UiProvider>
          <ExportPanel formats={animationFormats(['png'])} onExport={onExport} />
        </UiProvider>,
      );
      void pageImageSaves().track(work.promise);
      const tick = (ms: number) =>
        act(async () => {
          await vi.advanceTimersByTimeAsync(ms);
        });
      fireEvent.click(screen.getByRole('button', { name: '匯出 PNG' }));
      await tick(0);
      expect(screen.getByRole('progressbar', { name: '圖片處理中' })).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: '取消' }));
      await tick(0);
      expect(screen.getByRole('button', { name: '匯出 PNG' })).toBeTruthy();
      await tick(31_000);
      expect(pageImageSaves().status()).toBe('stalled');
      expect(screen.getByRole('button', { name: '匯出 PNG' })).toBeTruthy();
      expect(screen.queryByRole('progressbar')).toBeNull();
      expect(screen.queryByText(PENDING_STALLED_NOTICE.title)).toBeNull();
      expect(onExport).not.toHaveBeenCalled();
    } finally {
      work.resolve();
      vi.useRealTimers();
    }
    await flush();
    expect(pageImageSaves().status()).toBe('idle');
  });

  it('useAfterImageSaves：沒事時同步呼叫；有事時等完（waiting 為 true）用最新的 handler', async () => {
    const seen: string[] = [];
    let setValue: (v: string) => void = () => {};
    let run: () => unknown = () => {};
    let waitingNow = false;
    function Host() {
      const [value, set] = useState('a');
      setValue = set;
      const [r, waiting] = useAfterImageSaves(() => {
        seen.push(value);
        return value;
      });
      run = r;
      waitingNow = waiting;
      return null;
    }
    render(
      <UiProvider>
        <Host />
      </UiProvider>,
    );
    expect(run()).toBe('a');
    expect(seen).toEqual(['a']);
    const work = deferred();
    void pageImageSaves().track(
      work.promise.then(() => {
        act(() => setValue('b'));
      }),
    );
    let result: unknown;
    act(() => {
      result = run();
    });
    expect(result).toBeInstanceOf(Promise);
    expect(waitingNow).toBe(true);
    expect(seen).toEqual(['a']);
    work.resolve();
    await waitFor(() => expect(seen).toEqual(['a', 'b']));
    expect(await result).toBe('b');
    await waitFor(() => expect(waitingNow).toBe(false));
  });

  it('InteractiveHtmlDialog：有在存的圖時等完才產生', async () => {
    const work = deferred();
    void pageImageSaves().track(work.promise);
    const build = vi.fn(async () => ({ snippet: '<p>x</p>', standalone: '<html></html>' }));
    render(
      <UiProvider>
        <InteractiveHtmlDialog
          open
          onOpenChange={() => {}}
          build={build}
          fileName="a.html"
          strings={htmlStrings}
        />
      </UiProvider>,
    );
    await flush();
    expect(build).not.toHaveBeenCalled();
    work.resolve();
    await waitFor(() => expect(build).toHaveBeenCalledTimes(1));
  });

  it('InteractiveHtmlDialog：等的時候關掉對話框，存好之後不產生', async () => {
    const work = deferred();
    void pageImageSaves().track(work.promise);
    const build = vi.fn(async () => ({ snippet: '<p>x</p>', standalone: '<html></html>' }));
    const view = (open: boolean) => (
      <UiProvider>
        <InteractiveHtmlDialog
          open={open}
          onOpenChange={() => {}}
          build={build}
          fileName="a.html"
          strings={htmlStrings}
        />
      </UiProvider>
    );
    const { rerender } = render(view(true));
    await flush();
    rerender(view(false));
    work.resolve();
    await pageImageSaves().settled();
    await flush();
    expect(build).not.toHaveBeenCalled();
  });
});

describe('字型、音檔的拖放：等的時候與等到上限時的字照檔案的種類（2026-12-10，第三批）', () => {
  const font = () => new File(['x'], 'a.ttf', { type: 'font/ttf' });
  const audio = () => new File(['x'], 'b.mp3', { type: 'audio/mpeg' });

  it('FileDrop 收字型：匯出面板等的時候寫「字型處理中」，到上限時提示「有字型還沒處理好」後照常匯出', async () => {
    vi.useFakeTimers();
    const work = deferred();
    try {
      const onExport = vi.fn(
        (): Promise<ExportOutput> =>
          Promise.resolve({
            blob: new Blob([new Uint8Array(4)], { type: 'image/png' }),
            fileName: 'a.png',
            width: 1,
            height: 1,
            frames: 1,
            duration: 0,
          }),
      );
      const { container } = render(
        <UiProvider>
          <FileDrop onFiles={() => work.promise} accept=".ttf,.otf,font/ttf" />
          <ExportPanel formats={animationFormats(['png'])} onExport={onExport} />
        </UiProvider>,
      );
      const tick = (ms: number) =>
        act(async () => {
          await vi.advanceTimersByTimeAsync(ms);
        });
      pickInto(container.querySelector('input[type="file"]') as HTMLInputElement, [font()]);
      expect(pageImageSaves().busyKinds()).toEqual(['font']);
      fireEvent.click(screen.getByRole('button', { name: '匯出 PNG' }));
      await tick(0);
      expect(screen.getByRole('progressbar', { name: '字型處理中' })).toBeTruthy();
      await tick(31_000);
      expect(screen.getByText('有字型還沒處理好')).toBeTruthy();
      expect(
        screen.getByText('等了 30 秒還沒處理好，這次輸出的內容可能不含剛加入的字型。'),
      ).toBeTruthy();
      expect(screen.queryByText('有圖片還沒存好')).toBeNull();
      expect(onExport).toHaveBeenCalledTimes(1);
    } finally {
      work.resolve();
      vi.useRealTimers();
    }
    await flush();
    expect(pageImageSaves().status()).toBe('idle');
  });

  it('WindowDrop 收音檔：專案選單等到上限時提示「有音檔還沒處理好」；只有圖片時照舊是「有圖片還沒存好」', async () => {
    const work = deferred();
    render(
      <UiProvider>
        <WindowDrop accept="audio/*" onDrop={() => work.promise} />
        <ProjectMenu toolId="demo" getData={() => ({})} onLoad={() => {}} onReset={() => {}} />
      </UiProvider>,
    );
    /* 選單先打開（真的計時器），之後的拖放與上限用假的計時器 */
    await userEvent.click(screen.getByRole('button', { name: '專案' }));
    const item = await screen.findByRole('menuitem', { name: /存成專案檔/ });
    vi.useFakeTimers();
    try {
      const tick = (ms: number) =>
        act(async () => {
          await vi.advanceTimersByTimeAsync(ms);
        });
      const e = new Event('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(e, 'dataTransfer', {
        value: { types: ['Files'], files: [audio()], dropEffect: 'none' },
      });
      act(() => {
        window.dispatchEvent(e);
      });
      expect(pageImageSaves().busyKinds()).toEqual(['audio']);
      fireEvent.click(item);
      await tick(31_000);
      expect(screen.getByText('有音檔還沒處理好')).toBeTruthy();
      expect(files.downloadText).toHaveBeenCalledTimes(1);
    } finally {
      work.resolve();
      vi.useRealTimers();
    }
    await flush();
    /* 之後只有圖片等到上限：字和以前完全相同 */
    vi.useFakeTimers();
    const img = deferred();
    try {
      void pageImageSaves().track(img.promise);
      const wait = pageImageSaves().settled();
      await vi.advanceTimersByTimeAsync(31_000);
      expect(await wait).toBe(false);
      expect({ ...PENDING_STALLED_NOTICE }).toEqual({
        title: '有圖片還沒存好',
        description: '等了 30 秒還沒存好，這次輸出的內容可能不含剛加入或剛套用的圖。',
      });
    } finally {
      img.resolve();
      vi.useRealTimers();
    }
    await flush();
  });
});

describe('pickFiles：選好之後的讀檔登記在 pageImageSaves（2026-12-10，第三批）', () => {
  /** 選檔視窗：click 時直接「選好」這些檔案（null＝取消） */
  function chooser(list: File[] | null) {
    return vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
      this: HTMLInputElement,
    ) {
      if (!list) {
        this.dispatchEvent(new Event('cancel'));
        return;
      }
      Object.defineProperty(this, 'files', { value: list, configurable: true });
      this.dispatchEvent(new Event('change'));
    });
  }

  it('讀的期間 busy（種類照檔案），讀完才交出；交出的時候讀檔那段已經結束（只登記讀檔）', async () => {
    const slow = deferred<ArrayBuffer>();
    const f = new File(['x'], 'a.png', { type: 'image/png' });
    f.arrayBuffer = () => slow.promise;
    const spy = chooser([f]);
    try {
      let statusAtHandOff: string | null = null;
      const p = pickFiles({ accept: 'image/*' }).then((files) => {
        statusAtHandOff = pageImageSaves().status();
        return files;
      });
      expect(pageImageSaves().status()).toBe('busy');
      expect(pageImageSaves().busyKinds()).toEqual(['image']);
      await flush();
      expect(statusAtHandOff).toBeNull();
      expect(pageImageSaves().busy()).toBe(true);
      slow.resolve(new Uint8Array([7]).buffer);
      const files = await p;
      expect(files.map((x) => x.name)).toEqual(['a.png']);
      expect(files[0]).not.toBe(f);
      expect(statusAtHandOff).toBe('idle');
    } finally {
      spy.mockRestore();
    }
  });

  it('讀不了的檔不會卡住：照原樣交出、回到 idle；字型的種類是字型；取消時不登記', async () => {
    const bad = new File(['x'], 'b.ttf', { type: 'font/ttf' });
    bad.arrayBuffer = () => Promise.reject(new DOMException('gone', 'NotReadableError'));
    let spy = chooser([bad]);
    try {
      const p = pickFiles({ accept: '.ttf,.otf' });
      expect(pageImageSaves().busyKinds()).toEqual(['font']);
      expect(await p).toEqual([bad]);
      expect(pageImageSaves().status()).toBe('idle');
    } finally {
      spy.mockRestore();
    }
    spy = chooser(null);
    try {
      const p = pickFiles({ accept: 'image/*' });
      expect(pageImageSaves().status()).toBe('idle');
      expect(await p).toEqual([]);
    } finally {
      spy.mockRestore();
    }
  });

  it('readNow: false：不讀、不登記，同一輪交出原本的檔', async () => {
    const f = new File(['x'], 'big.zip', { type: 'application/zip' });
    const spy = chooser([f]);
    try {
      const p = pickFiles({ accept: '.zip', readNow: false });
      expect(pageImageSaves().status()).toBe('idle');
      expect(await p).toEqual([f]);
    } finally {
      spy.mockRestore();
    }
  });
});
