/**
 * 卡牌與小冊子的 PDF 在背景產生（pdf-lib 只在這裡與按下匯出時載入）；取消＝結束 Worker。
 */
import { exposeApi, transfer } from '@/core/worker';
import { buildBookletPdf } from './bookletPdf';
import { buildCalibrationPdf, type CalibrationInput } from './calibrationPdf';
import { buildCardsPdf, type CardsPdfInput } from './cardsPdf';
import type { BookletSettings } from './model';
import { blobImageSource } from './raster';

const done = (bytes: Uint8Array) => transfer(bytes, [bytes.buffer as ArrayBuffer]);

const api = {
  async cards(
    input: CardsPdfInput,
    blobs: Map<string, Blob>,
    onProgress?: (done: number, total: number) => void,
  ): Promise<Uint8Array> {
    return done(await buildCardsPdf(input, blobImageSource(blobs), { onProgress }));
  },
  async booklet(
    source: Blob,
    settings: BookletSettings,
    title: string,
    onProgress?: (done: number, total: number) => void,
  ): Promise<Uint8Array> {
    const bytes = new Uint8Array(await source.arrayBuffer());
    return done(await buildBookletPdf(bytes, settings, title, { onProgress }));
  },
  async calibration(input: CalibrationInput): Promise<Uint8Array> {
    return done(await buildCalibrationPdf(input));
  },
};

export type CardPrintWorkerApi = typeof api;

exposeApi(api);
