/** 讀 TsubuNova 存的專案檔 */
import { useState } from 'react';
import { splitExtension } from '@/core/files';
import { Notice, Section, useToast } from '@/ui';
import { FileDrop } from '@/ui/ImageDrop';
import { patternOfCode } from './catalog';
import { fromFile, tool, wear } from './model';
import type { Focus } from './shared';
import { LOST_LABEL } from './strings';
import { fromTsubu, type Imported } from './tsubu';

export function OpenFile({ focus }: { focus: Focus }) {
  const toast = useToast();
  const [lost, setLost] = useState<Imported['lost']>([]);
  return (
    <Section title="開啟 TsubuNova 的專案檔" persistKey="skill-fx:open" defaultOpen={false}>
      <FileDrop
        compact
        paste="focus"
        accept=".json,application/json"
        label="拖放檔案"
        hint="檔名是 .tsubunova.json。"
        onReject={() => toast({ title: '請選 .tsubunova.json 檔', tone: 'warning' })}
        onFiles={async ([file]) => {
          if (!file) return;
          let found: Imported | null = null;
          try {
            found = fromTsubu(JSON.parse(await file.text()), patternOfCode);
          } catch {
            /* 不是 JSON，下面一起說 */
          }
          if (!found) {
            toast({ title: `「${file.name}」不是 TsubuNova 的專案檔`, tone: 'danger' });
            return;
          }
          const name = splitExtension(file.name).base.replace(/\.tsubunova$/, '');
          const next = fromFile(found, name);
          tool.edit((d) => wear(d, next));
          focus.set(next.spell.layers[0]!.id);
          setLost(found.lost);
          toast({ title: `已開啟「${next.title}」`, tone: 'success' });
        }}
      />
      {lost.length > 0 && (
        <Notice tone="warning">
          檔案裡有這裡做不到的東西，沒有帶過來：{lost.map((k) => LOST_LABEL[k]).join('、')}。
        </Notice>
      )}
    </Section>
  );
}
