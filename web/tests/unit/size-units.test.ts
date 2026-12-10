/**
 * 工具自己寫的大小上限統一成 1 MB＝10⁶ 位元組（2026-12-10 共用層小修第二批，internal/2026-12-shared.md）：
 * 每個上限的位元組數，與檢查用 `>`（剛好在上限照收、多 1 位元組才擋）。以前這些都是「顯示的數字 × 1024²」。
 */
import { describe, expect, it } from 'vitest';
import { CCFOLIA_AUDIO_MAX_BYTES, CCFOLIA_IMAGE_MAX_BYTES } from '@/ccfolia';
import { SIZE_WARNING_BYTES } from '@/core/files';
import { fileToDataUri, ImageInputError } from '@/core/image';
import { VIDEO_MAX_BYTES } from '@/core/video';
import { MAX_FILE_BYTES as AMBIENCE_MAX } from '@/tools/ambience-mixer/model';
import { MAX_FILE_BYTES as PSD_MAX } from '@/tools/anime-rig/params';
import {
  AUTO_LIGHT_BYTES,
  AUTO_MINIMUM_BYTES,
  AUTO_PRESET_BYTES,
  SIZE_LIMIT_BYTES,
} from '@/tools/bg-motion/logic';
import { PDF_LARGE_BYTES, PDF_MAX_BYTES } from '@/tools/card-print/media';
import { MAX_IMAGE_BYTES as BATCH_MAX } from '@/tools/ccfolia-batch/model';
import { KB_BYTES } from '@/tools/log-converter/settings';
import { USER_ASSET_MAX_BYTES } from '@/tools/map-editor/assets';
import { MAX_UPLOAD_BYTES } from '@/tools/obs-tachie/model';
import { ARCHIVE_MAX_BYTES, IMAGE_MAX_BYTES as PAIR_IMAGE_MAX } from '@/tools/pair-maker/model';
import { readImageFile } from '@/tools/pair-maker/render';
import { FONT_MAX_MB, IMAGE_MAX_MB } from '@/tools/prose-card/model';
import { MB as PSD_STUDIO_MB } from '@/tools/psd-studio/compress';
import { PHOTO_MAX_BYTES } from '@/tools/rank-chart/model';
import { LARGE_ANIMATION_BYTES, LARGE_FADE_BYTES } from '@/tools/room-zip/materials';
import {
  assertRoomZipSize,
  ROOM_ZIP_MAX_BYTES,
  ROOM_ZIP_MAX_UNZIPPED_BYTES,
} from '@/tools/room-zip/roomImport';
import { FONT_DATA_MAX, FONT_FILE_MAX } from '@/tools/scenario-editor/fontFiles';
import { BG_WARN_BYTES } from '@/tools/scenario-editor/images';
import { MAX_IMAGE_BYTES as TEXT_MAX } from '@/tools/scenario-text/model';
import { APPEND_MAX_BYTES, APPEND_MAX_UNZIPPED } from '@/tools/table-buttons/room';

/** 只看大小的檢查用的假檔案（檢查大小時還沒讀內容） */
const fake = (size: number, type = 'image/png', name = 'a.png') =>
  ({ size, type, name }) as unknown as File;

describe('上限的位元組數（顯示的數字 × 10⁶）', () => {
  it('每個工具', () => {
    expect({
      CCFOLIA_IMAGE_MAX_BYTES,
      BATCH_MAX,
      TEXT_MAX,
      LARGE_ANIMATION_BYTES,
      LARGE_FADE_BYTES,
      ROOM_ZIP_MAX_BYTES,
      ROOM_ZIP_MAX_UNZIPPED_BYTES,
      KB_BYTES,
      SIZE_LIMIT_BYTES,
      AUTO_LIGHT_BYTES,
      AUTO_PRESET_BYTES,
      AUTO_MINIMUM_BYTES,
      FONT_FILE_MAX,
      FONT_DATA_MAX,
      BG_WARN_BYTES,
      PSD_STUDIO_MB,
      PDF_MAX_BYTES,
      PDF_LARGE_BYTES,
      prose: IMAGE_MAX_MB * 1_000_000,
      proseFont: FONT_MAX_MB * 1_000_000,
      MAX_UPLOAD_BYTES,
      AMBIENCE_MAX,
      USER_ASSET_MAX_BYTES,
      PHOTO_MAX_BYTES,
      APPEND_MAX_BYTES,
      APPEND_MAX_UNZIPPED,
      PAIR_IMAGE_MAX,
      ARCHIVE_MAX_BYTES,
      PSD_MAX,
      VIDEO_MAX_BYTES,
    }).toEqual({
      CCFOLIA_IMAGE_MAX_BYTES: 5_000_000,
      BATCH_MAX: 5_000_000,
      TEXT_MAX: 5_000_000,
      LARGE_ANIMATION_BYTES: 2_000_000,
      LARGE_FADE_BYTES: 1_000_000,
      ROOM_ZIP_MAX_BYTES: 400_000_000,
      ROOM_ZIP_MAX_UNZIPPED_BYTES: 1_000_000_000,
      KB_BYTES: 1000,
      SIZE_LIMIT_BYTES: 5_000_000,
      AUTO_LIGHT_BYTES: 1_000_000,
      AUTO_PRESET_BYTES: 3_000_000,
      AUTO_MINIMUM_BYTES: 6_000_000,
      FONT_FILE_MAX: 40_000_000,
      FONT_DATA_MAX: 24_000_000,
      BG_WARN_BYTES: 2_500_000,
      PSD_STUDIO_MB: 1_000_000,
      PDF_MAX_BYTES: 200_000_000,
      PDF_LARGE_BYTES: 50_000_000,
      prose: 40_000_000,
      proseFont: 40_000_000,
      MAX_UPLOAD_BYTES: 8_000_000,
      AMBIENCE_MAX: 60_000_000,
      USER_ASSET_MAX_BYTES: 4_000_000,
      PHOTO_MAX_BYTES: 25_000_000,
      APPEND_MAX_BYTES: 400_000_000,
      APPEND_MAX_UNZIPPED: 1_000_000_000,
      PAIR_IMAGE_MAX: 15_000_000,
      ARCHIVE_MAX_BYTES: 80_000_000,
      PSD_MAX: 128_000_000,
      VIDEO_MAX_BYTES: 1_000_000_000,
    });
    /* CCFOLIA 的圖片（5 MB）與音源（10 MB）同一則官方說明，同樣以較小的位元組數計；和共用的 5 MB 提醒相同 */
    expect(CCFOLIA_AUDIO_MAX_BYTES).toBe(10_000_000);
    expect(CCFOLIA_IMAGE_MAX_BYTES).toBe(SIZE_WARNING_BYTES);
  });
});

describe('邊界：剛好在上限照收，多 1 位元組才擋', () => {
  it('room-zip 讀房間 ZIP（400 MB）', () => {
    expect(() => assertRoomZipSize(400_000_000)).not.toThrow();
    expect(() => assertRoomZipSize(400_000_001)).toThrow('400 MB');
    /* 以前 400 × 1024² 才擋 */
    expect(() => assertRoomZipSize(400 * 1024 * 1024)).toThrow();
  });

  it('obs-tachie 上傳（共用 fileToDataUri 的 maxBytes，8 MB）：說明也是 10⁶ 的寫法', async () => {
    const tooBig = (size: number) =>
      fileToDataUri(new Blob([new Uint8Array(size)], { type: 'image/png' }), {
        maxBytes: MAX_UPLOAD_BYTES,
      }).then(
        () => 'ok',
        (e: unknown) =>
          e instanceof ImageInputError && e.kind === 'too-large' ? e.message : 'other',
      );
    expect(await tooBig(8_000_001)).toBe('圖片太大（8.00 MB），上限是 8.00 MB。');
    /* 剛好 8 MB：大小過關（之後讀不出圖是別的錯） */
    expect(await tooBig(8_000_000)).toBe('other');
    /* 以前 8 × 1024² 還收；現在擋，說明寫「8.39 MB」（以前寫「8.00 MB」） */
    expect(await tooBig(8 * 1024 * 1024)).toBe('圖片太大（8.39 MB），上限是 8.00 MB。');
  });

  it('pair-maker 選圖（15 MB）', async () => {
    const tooBig = (size: number) =>
      readImageFile(fake(size)).then(
        () => false,
        (e: unknown) => e instanceof Error && e.message === '圖片請選 15 MB 以下的。',
      );
    expect(await tooBig(15_000_001)).toBe(true);
    expect(await tooBig(15_000_000)).toBe(false);
  });
});
