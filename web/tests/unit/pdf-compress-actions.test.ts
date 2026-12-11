/**
 * PDF 壓縮器的清單動作（引擎換成假的）：
 * - 開始後馬上取消（檔案還在讀）：讀完之後不會在新的 Worker 裡繼續壓（L1）
 * - 讀不到的檔案（手機的相簿、雲端硬碟給的、權限過期）：那一列顯示「讀不到，請重新選檔」（L6）
 * - 保留原檔的結果用讀出來的位元組（原本的 File 之後可能讀不到）
 * - 大檔：File 本身交給 Worker（不在主執行緒讀）、沒有變小時結果就是原本的 File；等級與裝置的上限
 * - 全部下載（ZIP）：和改版前（讀成位元組再 zipFiles）逐位元組相同、讀不到時提示（2026-12-10）
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => {
  const state = {
    compressCalls: 0,
    cancelled: 0,
    kept: false,
    memoryError: false,
    sources: [] as { call: string; blob: boolean; big?: boolean }[],
  };
  const client = {
    probe: async (src: Uint8Array | Blob) => {
      state.sources.push({ call: 'probe', blob: src instanceof Blob });
      return {
        info: {
          encrypted: false,
          needsPassword: false,
          restricted: false,
          pages: 2,
          version: '1.7',
        },
        thumb: null,
        missingFonts: [] as string[],
      };
    },
    compress: async (bytes: Uint8Array | Blob, request: { big?: boolean }) => {
      state.compressCalls++;
      if (state.memoryError) throw new Error('[memory] RangeError: Array buffer allocation failed');
      state.sources.push({ call: 'compress', blob: bytes instanceof Blob, big: request.big });
      await new Promise((r) => setTimeout(r, 5));
      const size = bytes instanceof Blob ? bytes.size : bytes.length;
      return {
        bytes: state.kept ? bytes : bytes.slice(0, 10),
        originalBytes: size,
        outputBytes: state.kept ? size : 10,
        strategy: state.kept ? 'original' : 'structural',
        lossy: false,
        kept: state.kept,
        pages: 2,
        images: null,
        imagesError: null,
        dedupe: null,
        raster: null,
        verify: null,
        verifySkipped: null,
        rejectedByVerify: 0,
        restricted: false,
        decrypted: false,
        signed: false,
        missingFonts: [],
        big: !!request.big,
        candidates: [],
        durationMs: 5,
      };
    },
    open: async () => ({ pages: 2 }),
    render: async () => {
      throw new Error('unused');
    },
    close: async () => {},
    info: async () => ({ libraries: [], pdfjs: 'x' }),
    cancel: () => {
      state.cancelled++;
    },
    terminate: () => {},
  };
  return { state, client };
});

const saved = vi.hoisted(() => ({ downloads: [] as { blob: Blob; name: string }[] }));

vi.mock('@/core/files', async (orig) => {
  const real = await orig<typeof import('@/core/files')>();
  return {
    ...real,
    downloadBlob: (blob: Blob, name: string) => {
      saved.downloads.push({ blob, name });
    },
  };
});

vi.mock('@/core/pdf', async (orig) => {
  const real = await orig<typeof import('@/core/pdf')>();
  return {
    ...real,
    missingPdfFeatures: () => [],
    createPdfClient: () => fake.client,
  };
});

import { unzipSync } from 'fflate';
import { readAsBytes, zipFiles } from '@/core/files';
import { BIG_FILE_BYTES, LEVEL_MAX_BYTES } from '@/core/pdf';
import {
  addFiles,
  addLimit,
  cancelAll,
  downloadZip,
  finishedItems,
  levelLimit,
  removeItem,
  startAll,
} from '@/tools/pdf-compress/actions';
import { zipEntryNames } from '@/tools/pdf-compress/logic';
import { useQueue, useSettings } from '@/tools/pdf-compress/store';
import { S } from '@/tools/pdf-compress/strings';

const PDF = new TextEncoder().encode(`%PDF-1.7\n${'x'.repeat(2000)}\n%%EOF\n`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 可以控制「讀整個檔案」的 File（slice 讀檔頭照常） */
function controlledFile(read: () => Promise<ArrayBuffer>): File {
  const f = new File([PDF], 'a.pdf', { type: 'application/pdf' });
  Object.defineProperty(f, 'arrayBuffer', { value: read });
  return f;
}

const item = () => useQueue.getState().items[0];

beforeEach(() => {
  useQueue.setState({
    items: [],
    running: false,
    batch: null,
    note: null,
    announce: '',
    zipping: false,
  });
  saved.downloads = [];
  fake.state.compressCalls = 0;
  fake.state.cancelled = 0;
  fake.state.kept = false;
  fake.state.sources = [];
  fake.state.memoryError = false;
  delete (globalThis as { __pdfCompressTest?: unknown }).__pdfCompressTest;
  useSettings.getState().patch({ level: 'balanced' });
});

describe('取消的競爭（L1）', () => {
  it('開始後馬上取消（還在讀檔）：讀完也不壓，那一列留在等待', async () => {
    let slow = false;
    const file = controlledFile(async () => {
      if (slow) await sleep(60);
      return PDF.slice().buffer;
    });
    await addFiles([file]);
    expect(item().state).toBe('ready');
    slow = true;
    const run = startAll();
    await sleep(10);
    cancelAll();
    await run;
    await sleep(100);
    expect(fake.state.compressCalls).toBe(0);
    expect(item().state).toBe('ready');
    expect(useQueue.getState().running).toBe(false);
  });

  it('取消後馬上再開始：舊的那一輪讀完不碰那一列，新的一輪照常壓完', async () => {
    let slow = false;
    const file = controlledFile(async () => {
      if (slow) await sleep(60);
      return PDF.slice().buffer;
    });
    await addFiles([file]);
    slow = true;
    const first = startAll();
    await sleep(10);
    cancelAll();
    const second = startAll();
    await Promise.all([first, second]);
    await sleep(100);
    expect(fake.state.compressCalls).toBe(1);
    expect(item().state).toBe('done');
    expect(useQueue.getState().running).toBe(false);
  });
});

describe('讀不到的檔案（L6）', () => {
  const notReadable = () =>
    Promise.reject(new DOMException('The file could not be read', 'NotReadableError'));

  it('加入時就讀不到：那一列錯誤「讀不到這個檔案…請重新選檔」，開始壓縮不會再算它', async () => {
    await addFiles([controlledFile(notReadable)]);
    expect(item().state).toBe('error');
    expect(item().error?.kind).toBe('unreadable');
    expect(item().error?.detail).toContain('NotReadableError');
    expect(S.errors.unreadable).toContain('重新選檔');
    await startAll();
    expect(fake.state.compressCalls).toBe(0);
  });

  it('加入時讀得到、壓縮時讀不到（權限過期）：同樣的錯誤', async () => {
    let lost = false;
    const file = controlledFile(() => (lost ? notReadable() : Promise.resolve(PDF.slice().buffer)));
    await addFiles([file]);
    expect(item().state).toBe('ready');
    lost = true;
    await startAll();
    expect(item().state).toBe('error');
    expect(item().error?.kind).toBe('unreadable');
    expect(fake.state.compressCalls).toBe(0);
  });

  it('保留原檔：結果是讀出來的位元組，不是原本的 File', async () => {
    fake.state.kept = true;
    const file = controlledFile(() => Promise.resolve(PDF.slice().buffer));
    await addFiles([file]);
    await startAll();
    expect(item().state).toBe('kept');
    expect(item().result).not.toBe(file);
    expect(item().result?.size).toBe(PDF.length);
  });
});

describe('大檔（省記憶體）', () => {
  /** 大小是假的 File（內容照常是小小的 PDF） */
  function sizedFile(size: number, name = 'big.pdf'): File {
    const f = new File([PDF], name, { type: 'application/pdf' });
    Object.defineProperty(f, 'size', { value: size });
    return f;
  }

  it('門檻以上：File 本身交給 Worker（加入、壓縮都是），沒有變小時結果就是原本的 File', async () => {
    fake.state.kept = true;
    const f = sizedFile(BIG_FILE_BYTES + 1);
    await addFiles([f]);
    await startAll();
    expect(fake.state.sources).toEqual([
      { call: 'probe', blob: true },
      { call: 'compress', blob: true, big: true },
    ]);
    expect(item().state).toBe('kept');
    expect(item().result).toBe(f);
  });

  it('門檻以下：照原本讀成位元組', async () => {
    await addFiles([sizedFile(1000)]);
    await startAll();
    expect(fake.state.sources).toEqual([
      { call: 'probe', blob: false },
      { call: 'compress', blob: false, big: false },
    ]);
  });

  it('測試掛鉤：調低門檻，小檔也走大檔流程', async () => {
    (globalThis as { __pdfCompressTest?: unknown }).__pdfCompressTest = { bigFileBytes: 1 };
    await addFiles([sizedFile(1000)]);
    await startAll();
    expect(fake.state.sources.at(-1)).toEqual({ call: 'compress', blob: true, big: true });
  });

  it('加入時超過所有等級的上限：不加入，寫上限', async () => {
    const limit = addLimit();
    expect(limit).toBe(LEVEL_MAX_BYTES.lossless);
    await addFiles([sizedFile(limit + 1)]);
    expect(useQueue.getState().items).toHaveLength(0);
    expect(useQueue.getState().note?.text).toContain('檔案太大');
  });

  it('超過這個等級的上限：那一列錯誤（寫出等級的上限），換成上限比較高的等級就可以重壓', async () => {
    useSettings.getState().patch({ level: 'raster' });
    const size = LEVEL_MAX_BYTES.raster + 1;
    expect(size).toBeLessThan(LEVEL_MAX_BYTES.lossless);
    await addFiles([sizedFile(size)]);
    expect(item().state).toBe('ready');
    await startAll();
    expect(fake.state.compressCalls).toBe(0);
    expect(item().state).toBe('error');
    expect(item().error).toEqual({ kind: 'too-large', detail: String(levelLimit('raster')) });
    useSettings.getState().patch({ level: 'lossless' });
    await startAll();
    expect(fake.state.compressCalls).toBe(1);
    expect(item().state).toBe('done');
  });
});

describe('記憶體不足', () => {
  it('那一列錯誤（可以移除），結束壓縮的 Worker 放掉記憶體，下一個檔案照常', async () => {
    fake.state.memoryError = true;
    const f = new File([PDF], 'huge.pdf', { type: 'application/pdf' });
    await addFiles([f]);
    await startAll();
    expect(item().state).toBe('error');
    expect(item().error?.kind).toBe('memory');
    expect(fake.state.cancelled).toBe(1);
    expect(useQueue.getState().running).toBe(false);
  });
});

describe('全部下載（ZIP）', () => {
  const pdfNamed = (name: string, extra: string) =>
    new File([PDF, extra], name, { type: 'application/pdf' });

  it('和改版前（每個結果讀成位元組、zipFiles 不壓縮）逐位元組相同：檔名、內容、順序', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 10, 10, 20, 30) });
    try {
      await addFiles([pdfNamed('a.pdf', 'a'), pdfNamed('劇本.pdf', 'b'), pdfNamed('a.pdf', 'c')]);
      await startAll();
      fake.state.kept = true;
      await addFiles([pdfNamed('原檔.PDF', 'd')]);
      await startAll();
      const list = finishedItems(useQueue.getState().items);
      expect(list.map((it) => it.state)).toEqual(['done', 'done', 'done', 'kept']);
      await downloadZip();
      expect(saved.downloads).toHaveLength(1);
      const { blob, name } = saved.downloads[0];
      expect(name).toBe(S.zipName);
      expect(blob.type).toBe('application/zip');
      /* 改版前的寫法 */
      const names = zipEntryNames(list.map((it) => ({ name: it.name, kept: it.state === 'kept' })));
      const before = zipFiles(
        await Promise.all(
          list.map(async (it, i) => ({
            name: names[i],
            data: await readAsBytes(it.result!),
            level: 0 as const,
          })),
        ),
        { level: 0 },
      );
      const after = await readAsBytes(blob);
      expect(after.length).toBe(before.length);
      expect(after.every((b, i) => b === before[i])).toBe(true);
      expect(Object.keys(unzipSync(after))).toEqual([
        'a_壓縮.pdf',
        '劇本_壓縮.pdf',
        'a_壓縮_2.pdf',
        '原檔.PDF',
      ]);
      expect(useQueue.getState().zipping).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('打包中再按一次不會打包兩份', async () => {
    await addFiles([pdfNamed('a.pdf', 'a')]);
    await startAll();
    const first = downloadZip();
    expect(useQueue.getState().zipping).toBe(true);
    await downloadZip();
    await first;
    expect(saved.downloads).toHaveLength(1);
    expect(useQueue.getState().zipping).toBe(false);
  });

  /** 保留原檔的大檔（結果就是這個 File）；`state.broken` 時讀不到（手機的檔案權限過期） */
  function flakyBig(name: string) {
    const f = new File([PDF], name, { type: 'application/pdf' });
    Object.defineProperty(f, 'size', { value: BIG_FILE_BYTES + 1 });
    const state = { broken: false };
    const gone = () => new DOMException('gone', 'NotReadableError');
    const stream = f.stream.bind(f);
    const slice = f.slice.bind(f);
    Object.defineProperty(f, 'stream', {
      configurable: true,
      value: () =>
        state.broken ? new ReadableStream({ start: (c) => c.error(gone()) }) : stream(),
    });
    Object.defineProperty(f, 'slice', {
      value: (...args: Parameters<Blob['slice']>) =>
        state.broken ? { arrayBuffer: () => Promise.reject(gone()) } : slice(...args),
    });
    return { f, state };
  }

  it('結果讀不到：不下載，提示寫出是哪幾列（最多 3 個，多的寫「等共 N 個」），讀得到的不列', async () => {
    await addFiles([pdfNamed('ok.pdf', 'a')]);
    await startAll();
    fake.state.kept = true;
    const big = ['b1.pdf', 'b2.pdf', 'b3.pdf', 'b4.pdf'].map(flakyBig);
    await addFiles(big.map((b) => b.f));
    await startAll();
    expect(
      useQueue
        .getState()
        .items.slice(1)
        .map((it) => it.result),
    ).toEqual(big.map((b) => b.f));
    for (const b of big) b.state.broken = true;
    await downloadZip();
    expect(saved.downloads).toHaveLength(0);
    const note = useQueue.getState().note;
    expect(note?.tone).toBe('danger');
    expect(note?.text).toBe(
      S.zipUnreadable(S.zipUnreadableNames(['b1.pdf', 'b2.pdf', 'b3.pdf'], 4)),
    );
    expect(note?.text).toContain('讀不到「b1.pdf」、「b2.pdf」、「b3.pdf」等共 4 個（');
    expect(note?.text).not.toContain('ok.pdf');
    expect(useQueue.getState().zipping).toBe(false);
  });

  it('批次的結果 → 打包失敗（紅色提示蓋過去）→ 恢復後打包成功：失敗的提示拿掉、批次的結果回來（只有一列時不寫「等」）', async () => {
    fake.state.kept = true;
    const b = flakyBig('big.pdf');
    await addFiles([b.f]);
    await startAll();
    const batch = useQueue.getState().note;
    expect(batch).toEqual({ tone: 'success', text: S.finished(0, 1, 0) });
    b.state.broken = true;
    await downloadZip();
    expect(useQueue.getState().note).toEqual({
      tone: 'danger',
      text: S.zipUnreadable('「big.pdf」'),
    });
    /* 還是讀不到：再按一次，提示換成新的一次，批次的結果仍留著等之後換回來 */
    await downloadZip();
    expect(useQueue.getState().note?.tone).toBe('danger');
    b.state.broken = false;
    await downloadZip();
    expect(saved.downloads).toHaveLength(1);
    expect(useQueue.getState().note).toBe(batch);
  });

  it('打包失敗之後有別的動作改過狀態列：下一次打包不動它', async () => {
    fake.state.kept = true;
    const b = flakyBig('big.pdf');
    await addFiles([b.f]);
    await startAll();
    b.state.broken = true;
    await downloadZip();
    useQueue.setState({ note: { tone: 'info', text: '別的' } });
    b.state.broken = false;
    await downloadZip();
    expect(useQueue.getState().note).toEqual({ tone: 'info', text: '別的' });
  });

  it('打包成功時不動別的狀態列（批次的結果）；每一列都讀得到但打包失敗時是一般的提示', async () => {
    fake.state.kept = true;
    const b = flakyBig('big.pdf');
    await addFiles([b.f]);
    await startAll();
    const batch = useQueue.getState().note;
    expect(batch?.text).toContain('保留原檔');
    await downloadZip();
    expect(useQueue.getState().note).toBe(batch);
    Object.defineProperty(b.f, 'stream', {
      value: () => new ReadableStream({ start: (c) => c.error(new Error('boom')) }),
    });
    await downloadZip();
    expect(useQueue.getState().note).toEqual({ tone: 'danger', text: S.zipFailed });
  });

  it('要打包的列在按下時就定下來：打包中移除的列仍在這一份 ZIP 裡', async () => {
    await addFiles([pdfNamed('a.pdf', 'a'), pdfNamed('b.pdf', 'b')]);
    await startAll();
    const run = downloadZip();
    expect(useQueue.getState().zipping).toBe(true);
    removeItem(useQueue.getState().items[0].id);
    await run;
    expect(useQueue.getState().items.map((it) => it.name)).toEqual(['b.pdf']);
    const zip = unzipSync(await readAsBytes(saved.downloads[0].blob));
    expect(Object.keys(zip)).toEqual(['a_壓縮.pdf', 'b_壓縮.pdf']);
  });
});
