/**
 * 圖在三個部分之間傳：放一次就好。
 * - 直接切過去：那邊還沒有圖時，把這邊放的原圖一起帶過去；
 * - 「接著統一尺寸／命名與打包」：把處理好的圖交過去，取代那邊的清單。
 * 只留在這一頁的記憶體裡（規格：圖片不保留）。
 */
import { useEffect, useRef } from 'react';
import { openPart } from '@/core/parts';

export type Step = 'portrait-size' | 'ccfolia-cropper' | 'variant-manager';

/** 最後一次放進來的原圖 */
let latest: readonly File[] = [];
let given: { to: Step; files: readonly File[] } | null = null;

export const shareImages = (files: readonly File[]): void => {
  latest = files;
};

/** 把處理好的圖交給另一個部分，切過去 */
export function giveImages(to: Step, files: readonly File[]): void {
  given = { to, files };
  openPart(to);
}

/** 副檔名以前的檔名：處理過的圖和原圖用它對起來 */
export const baseName = (name: string): string => name.replace(/(?<=.)\.[^.]*$/, '');

/** 每次切到這個部分時看有沒有帶圖過來；`given` 為 true 時要取代現在的清單 */
export function useCarriedImages(
  step: Step,
  /** 這個部分收的圖片類型：帶原圖過來時，收不了的不帶 */
  accept: RegExp,
  isEmpty: () => boolean,
  load: (files: File[], given: boolean) => void,
): void {
  const run = useRef({ isEmpty, load });
  run.current = { isEmpty, load };
  useEffect(() => {
    if (given?.to === step) {
      const { files } = given;
      given = null;
      run.current.load([...files], true);
      return;
    }
    const files = latest.filter((f) => accept.test(f.type));
    if (files.length && run.current.isEmpty()) run.current.load(files, false);
  }, [step, accept]);
}
