/**
 * 「我的隨機表」按鈕（2026-12-25）：別的工具裡的隨機表直接拿來用。
 *
 *   <MyTablesButton tool={TOOL_ID} onPick={(t) => tool.edit((d) => { d.list = toWeightedText(t); })} />
 *
 * 拿到的是 `core/rolltable` 的 `RollTable`，用裡面的 `toDiced`、`toWeightedText`、`toBcdice` 換成自己的寫法。
 */
import { Dices } from 'lucide-react';
import { LazyPick } from './LazyPick';
import type { TablePick } from './MyTables';

export function MyTablesButton({ disabled, ...pass }: TablePick & { disabled?: boolean }) {
  return (
    <LazyPick
      label="我的隨機表"
      icon={<Dices />}
      disabled={disabled}
      load={() => import('./MyTables').then((m) => m.MyTables)}
      pass={pass}
    />
  );
}
