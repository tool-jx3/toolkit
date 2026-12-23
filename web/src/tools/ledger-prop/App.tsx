/** 登記簿與借書卡：借書卡、旅館登記、訪客登記、出勤卡、船客名單。規格：docs/refactor/specs/ledger-prop.md */
import { useDeferredValue, useMemo } from 'react';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { ledgerPicture, ledgerText } from './art';
import { KINDS, type LedgerDoc, MAX_ROWS, PRESET, tool } from './model';
import { KIND_LABEL, S } from './strings';

const F = createDocFields(tool);

function TextTab() {
  return (
    <Section title="內容" persistKey="ledger-prop:text">
      <F.Pick
        label="種類"
        hint="換一種會換上整份範例。"
        get={(d) => d.kind}
        set={(d, v) => {
          Object.assign(d, PRESET[v], { kind: v });
        }}
        options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        testId="ledger-kind"
      />
      <F.Text label="標題" maxLength={40} testId="ledger-title" {...F.on('title')} />
      <F.Text label="標題下面" rows={2} maxLength={200} {...F.on('sub')} />
      <F.Text label="欄位" hint="用「｜」分開，最多 8 欄。" maxLength={120} {...F.on('columns')} />
      <F.Text
        label="一行一筆"
        hint={`行首「-」劃掉，「*」圈起來；格子開頭「!」是紅字。最多 ${MAX_ROWS} 筆。`}
        rows={10}
        maxLength={4000}
        testId="ledger-rows"
        {...F.on('rows')}
      />
      <F.Text label="後來寫上去的話" maxLength={120} {...F.on('note')} />
      <F.Text label="圓章的字" maxLength={24} {...F.on('stamp')} />
    </Section>
  );
}
function LookTab() {
  return (
    <Section title="紙與墨水" persistKey="ledger-prop:look">
      <F.Color label="紙" {...F.on('paper')} />
      <F.Color label="字" {...F.on('ink')} />
      <F.Color label="格線與印刷" {...F.on('accent')} />
      <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一種歪斜與破損
      </Button>
    </Section>
  );
}
export function App() {
  const d: LedgerDoc = useDeferredValue(usePictureDoc(tool));
  const tick = usePictureFonts([[HAND_FONT, 400]], d.rows + d.note);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(
    () => [{ value: 'paper', label: '登記簿', picture: () => ledgerPicture(d) }],
    [d, tick],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="ledger"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'look', label: '紙', content: <LookTab /> },
      ]}
      views={views}
      output={<TextOutputPanel title="文字版" text={ledgerText(d)} />}
    />
  );
}
