/**
 * 預覽與輸出用的 CSS：
 * - 輸出（第 3 步）：實際的人、實際的圖片與量到的尺寸。
 * - 預覽：沒有圖片時用佔位立繪；寬度原尺寸又還量不到尺寸時暫用 384px（F49）；
 *   第 2 步的名字用第 3 步選中的人（沒選就第一個人），沒有人或名字空白時用暫定的「名字」（F50）。
 */
import { useMemo } from 'react';
import {
  buildSeatCss,
  buildTachieCss,
  cssAlignLost,
  cssMouthLost,
  type SeatCandidateInput,
} from './css';
import { cssBytes, cssFileName, nameText, type Size, seatFileName } from './logic';
import {
  effectiveCombo,
  memoOf,
  PROVISIONAL_WIDTH,
  type Preset,
  presetInSeat,
  type Seat,
  type TachieUser,
} from './model';
import { PLACEHOLDER_IMAGE, PLACEHOLDER_SIZE } from './placeholder';
import { type SizeState, useImages, useTachie } from './store';
import { S } from './strings';

/** 第 2 步沒有使用者時，預覽用的假 ID */
export const PREVIEW_USER_ID = '100000000000000001';

interface PresetImage {
  src: string | null;
  natural: Size | null;
  /** 張嘴的圖（沒有設定或讀不到時 null） */
  mouth: string | null;
  loading: boolean;
  missing: boolean;
}

function imageState(
  key: string | null,
  src: string | null,
  size: SizeState | null,
  mouthKey: string | null,
  mouth: string | null,
  mouthSize: SizeState | null,
  ready: boolean,
): PresetImage {
  const pending = (k: string | null, v: string | null, z: SizeState | null) =>
    !!k && (v ? !z || z.status === 'loading' : !ready);
  return {
    src,
    natural: size?.status === 'ok' ? size.size : null,
    mouth,
    loading: pending(key, src, size) || pending(mouthKey, mouth, mouthSize),
    missing: !!key && ready && !src,
  };
}

/** 從圖片存放處取出一個預設集的立繪與張嘴的圖 */
function presetImageOf(
  preset: Preset,
  map: Record<string, string>,
  sizes: Record<string, SizeState>,
  ready: boolean,
): PresetImage {
  const key = preset.image;
  const mouthKey = preset.mouth ?? null;
  return imageState(
    key,
    key ? (map[key] ?? null) : null,
    key ? (sizes[key] ?? null) : null,
    mouthKey,
    mouthKey ? (map[mouthKey] ?? null) : null,
    mouthKey ? (sizes[mouthKey] ?? null) : null,
    ready,
  );
}

function usePresetImage(preset: Preset | null): PresetImage {
  const key = preset?.image ?? null;
  const mouthKey = preset?.mouth ?? null;
  const src = useImages((s) => (key ? (s.map[key] ?? null) : null));
  const size = useImages((s) => (key ? (s.sizes[key] ?? null) : null));
  const mouth = useImages((s) => (mouthKey ? (s.map[mouthKey] ?? null) : null));
  const mouthSize = useImages((s) => (mouthKey ? (s.sizes[mouthKey] ?? null) : null));
  const ready = useImages((s) => s.ready);
  return useMemo(
    () => imageState(key, src, size, mouthKey, mouth, mouthSize, ready),
    [key, src, size, mouthKey, mouth, mouthSize, ready],
  );
}

/** 預覽用的輸入（佔位立繪、暫定寬度）：沒有圖片時用佔位立繪（不換嘴型），量不到尺寸又是原尺寸時暫用 384px */
function previewInput(preset: Preset, img: Pick<PresetImage, 'src' | 'natural' | 'mouth'>) {
  const hasImage = !!img.src;
  const usePreset =
    hasImage && !img.natural && preset.width === null
      ? { ...preset, width: PROVISIONAL_WIDTH }
      : preset;
  return {
    preset: usePreset,
    image: hasImage ? img.src : PLACEHOLDER_IMAGE,
    natural: hasImage ? img.natural : PLACEHOLDER_SIZE,
    mouth: hasImage ? img.mouth : null,
  };
}

/** 預覽的 CSS（佔位立繪、暫定寬度、暫定名字） */
function previewCss(
  user: TachieUser,
  preset: Preset,
  img: Pick<PresetImage, 'src' | 'natural' | 'mouth'>,
  nameOverride: string | null,
): string {
  return buildTachieCss({ user, ...previewInput(preset, img), nameOverride });
}

/** 第 2 步：編輯中的預設集的預覽 */
export function usePresetPreview(preset: Preset | null) {
  const data = useTachie((s) => s.data);
  const img = usePresetImage(preset);
  return useMemo(() => {
    if (!preset) return null;
    const { user: chosen } = effectiveCombo(data);
    const text = nameText(chosen);
    const provisional = !text;
    const user: TachieUser = chosen ?? { id: PREVIEW_USER_ID, memo: '', name: '' };
    return {
      css: previewCss(user, preset, img, provisional ? S.preview.provisionalName : null),
      userId: user.id,
      userName: text || S.preview.provisionalName,
      provisional: provisional && preset.label.show,
    };
  }, [data, preset, img]);
}

/** 第 3 步：目前的組合的預覽與輸出 */
export function useComboOutput() {
  const data = useTachie((s) => s.data);
  const { user, preset } = effectiveCombo(data);
  const img = usePresetImage(preset);
  return useMemo(() => {
    if (!user || !preset) return null;
    const text = nameText(user);
    const css = buildTachieCss({
      user,
      preset,
      image: img.src,
      natural: img.natural,
      mouth: img.mouth,
    });
    return {
      user,
      preset,
      css,
      bytes: cssBytes(css),
      previewCss: previewCss(user, preset, img, null),
      fileName: cssFileName(user, preset.name),
      alignLost: cssAlignLost(preset, img.src, img.natural),
      mouthLost: !img.loading && cssMouthLost(preset, img.src, img.mouth, img.natural),
      emptyName: preset.label.show && !text,
      noImage: !preset.image || img.missing,
      loading: img.loading,
      userName: text,
    };
  }, [user, preset, img]);
}

/* ---------- 第 3 步的席位（2026-12-06） ---------- */

export interface SeatRow {
  /** 在席位裡的順序（0 起算） */
  index: number;
  user: TachieUser;
  preset: Preset;
  /** 「備忘名稱 × 預設集」 */
  label: string;
  /** Streamkit 上的名字（預覽的模擬頁用） */
  userName: string;
  noImage: boolean;
  mouthLost: boolean;
  alignLost: boolean;
}

/** 一個席位的輸出、預覽與每位候選人的警告 */
export function useSeatOutput(seat: Seat | null) {
  const data = useTachie((s) => s.data);
  const map = useImages((s) => s.map);
  const sizes = useImages((s) => s.sizes);
  const ready = useImages((s) => s.ready);
  return useMemo(() => {
    if (!seat) return null;
    const rows: SeatRow[] = [];
    const out: SeatCandidateInput[] = [];
    const preview: SeatCandidateInput[] = [];
    let loading = false;
    seat.candidates.forEach((c, index) => {
      const user = data.users.find((u) => u.id === c.userId);
      const base = data.presets.find((p) => p.id === c.presetId);
      if (!user || !base) return;
      const preset = presetInSeat(base, seat);
      const img = presetImageOf(base, map, sizes, ready);
      loading ||= img.loading;
      const label = base.name.trim() || '未命名';
      out.push({
        user,
        preset,
        image: img.src,
        natural: img.natural,
        mouth: img.mouth,
        presetLabel: label,
      });
      preview.push({ user, presetLabel: label, ...previewInput(preset, img) });
      rows.push({
        index,
        user,
        preset: base,
        label: `${memoOf(user) ?? user.id} × ${label}`,
        userName: nameText(user) || user.id,
        noImage: !base.image || img.missing,
        mouthLost: !img.loading && cssMouthLost(preset, img.src, img.mouth, img.natural),
        alignLost: cssAlignLost(preset, img.src, img.natural),
      });
    });
    const css = buildSeatCss({ name: seat.name, candidates: out });
    return {
      rows,
      /** 席位預覽的模擬頁用 */
      previewRows: rows.map((r) => ({ userId: r.user.id, userName: r.userName, label: r.label })),
      css,
      bytes: cssBytes(css),
      previewCss: buildSeatCss({ name: seat.name, candidates: preview }),
      fileName: seatFileName(seat.name),
      loading,
    };
  }, [seat, data, map, sizes, ready]);
}
