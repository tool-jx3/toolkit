/**
 * 整形聊天面板的入口（2026-12-10，規格 F89、D44）：放在輸出區「技能寫進參數」那一列的標籤右邊的連結式按鈕（不另外佔一列，
 * 預覽的高度和以前相同）。對話框、整形的程式與文字（PaletteFormatDialog.tsx、paletteFormat.ts、paletteStrings.ts）
 * 第一次按下時才用 import() 載入，同 floor-plan 的演出。
 */
import { useRef } from 'react';
import { create } from 'zustand';
import { useToast } from '@/ui';
import type { Sheet } from './model';
import { S } from './strings';

type DialogModule = typeof import('./PaletteFormatDialog');

const usePaletteFormat = create<{ open: boolean; loading: boolean; module: DialogModule | null }>(
  () => ({ open: false, loading: false, module: null }),
);

let pending: Promise<DialogModule> | null = null;
/** 載入對話框（只載一次；失敗時下次再試） */
function loadDialog(): Promise<DialogModule> {
  pending ??= import('./PaletteFormatDialog').then(
    (m) => {
      usePaletteFormat.setState({ module: m });
      return m;
    },
    (err: unknown) => {
      pending = null;
      throw err;
    },
  );
  return pending;
}

export function PaletteFormatEntry({ sheet }: { sheet: Sheet }) {
  const toast = useToast();
  const ref = useRef<HTMLButtonElement>(null);
  const { open, loading, module: M } = usePaletteFormat();
  const start = () => {
    if (loading) return;
    if (M) {
      usePaletteFormat.setState({ open: true });
      return;
    }
    usePaletteFormat.setState({ loading: true });
    loadDialog().then(
      () => usePaletteFormat.setState({ loading: false, open: true }),
      (e: unknown) => {
        usePaletteFormat.setState({ loading: false });
        toast({
          title: S.output.paletteFormatFailed,
          description: e instanceof Error ? e.message : String(e),
          tone: 'danger',
        });
      },
    );
  };
  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-busy={loading || undefined}
        onClick={start}
        className="cursor-pointer rounded-sm border-0 bg-transparent p-0 text-xs text-accent underline underline-offset-2 hover:text-accent-hover focus-visible:focus-ring"
      >
        {loading ? S.output.paletteFormatLoading : S.output.paletteFormat}
      </button>
      {M ? (
        <M.PaletteFormatDialog
          sheet={sheet}
          open={open}
          onOpenChange={(o) => usePaletteFormat.setState({ open: o })}
          returnFocus={ref.current}
        />
      ) : null}
    </>
  );
}
