/**
 * 表單的小元件：打字一次算一步復原的文字欄、數字欄（focus 開始、blur 結束；historyGesture）。
 */
import { useRef } from 'react';
import { historyGesture } from '@/core/storage';
import {
  NumberInput,
  type NumberInputProps,
  TextArea,
  type TextAreaProps,
  TextInput,
  type TextInputProps,
} from '@/ui';
import { finishResourceEdit, setResourceLive } from './actions';
import type { ResourceKey } from './model';
import { useTable } from './store';

export const typing = historyGesture(useTable);

/** 文字欄：聚焦到離開算一步復原 */
export function Text(props: Omit<TextInputProps, 'onFocus' | 'onBlur'>) {
  return <TextInput {...props} onFocus={typing.begin} onBlur={typing.commit} />;
}

export function Area(props: Omit<TextAreaProps, 'onFocus' | 'onBlur'>) {
  return <TextArea {...props} onFocus={typing.begin} onBlur={typing.commit} />;
}

/** 數字欄：聚焦到離開算一步復原（↑↓ 也併在同一步） */
export function Num(props: NumberInputProps) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 只接住數字欄冒上來的 focus／blur（一次編輯算一步復原）
    <span className="contents" onFocus={typing.begin} onBlur={typing.commit}>
      <NumberInput {...props} />
    </span>
  );
}

/**
 * 奇妙、思念、夢、回憶的數字欄：打字中直接改值（不記紀錄），離開時把這次的增減記成一筆「直接修改」；
 * 整段算一步復原。
 */
export function ResourceInput({
  resource,
  value,
  ...rest
}: { resource: ResourceKey; value: number } & Omit<NumberInputProps, 'value' | 'onChange'>) {
  const start = useRef<number | null>(null);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 只接住數字欄冒上來的 focus／blur（離開時記一筆紀錄）
    <span
      className="contents"
      onFocus={() => {
        if (start.current === null) start.current = value;
        typing.begin();
      }}
      onBlur={() => {
        if (start.current !== null) finishResourceEdit(resource, start.current);
        start.current = null;
        typing.commit();
      }}
    >
      <NumberInput {...rest} value={value} onChange={(v) => setResourceLive(resource, v)} />
    </span>
  );
}
