/** 各分頁共用：文字欄（從聚焦到離開算一步復原）、放圖的結果 */
import type { AssetImageRef } from '@/core/assets';
import { TextInput, type TextInputProps, useToast } from '@/ui';
import type { StoreResult } from './images';
import { gesture } from './store';
import { S } from './strings';

export function TextField({
  max,
  onChange,
  ...rest
}: Omit<TextInputProps, 'onChange' | 'maxLength' | 'onFocus' | 'onBlur'> & {
  value: string;
  max: number;
  onChange: (v: string) => void;
}) {
  return (
    <TextInput
      {...rest}
      maxLength={max}
      onFocus={gesture.begin}
      onBlur={gesture.commit}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** 存好的圖交給 put（寫進內容）；讀不了、存不進瀏覽器時提示 */
export function useImageResult() {
  const toast = useToast();
  return (put: (ref: AssetImageRef) => void) => (r: StoreResult) => {
    if (!r.ok) {
      toast({ title: S.images.failed(r.name), tone: 'danger' });
      return;
    }
    put(r.ref);
    if (!r.persisted) toast({ title: S.images.notSaved, tone: 'warning' });
  };
}
