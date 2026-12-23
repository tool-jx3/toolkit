/** 醫療與驗屍文件：病歷、驗屍報告、檢驗報告、藥袋。規格：docs/refactor/specs/medical-file.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { markAt, medicalPicture, toBody } from './art';
import { KINDS, MAX_MARKS, type MedicalDoc, PRESET, tool, WOUNDS } from './model';
import { BODY_HINT, KIND_LABEL, S, WOUND_LABEL } from './strings';

const F = createDocFields(tool);

function TextTab() {
  const kind = tool.use((d) => d.kind);
  return (
    <Section title="內容" persistKey="medical-file:text">
      <F.Seg
        label="種類"
        columns={2}
        hint="換一種會換上整份範例。"
        get={(d) => d.kind}
        set={(d, v) => {
          if (v !== d.kind) Object.assign(d, structuredClone(PRESET[v]), { kind: v });
        }}
        options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
      />
      <F.Text label="單位" maxLength={40} {...F.on('hospital')} />
      <F.Text label="標題" maxLength={24} testId="medical-title" {...F.on('title')} />
      <F.Text label="編號" maxLength={40} {...F.on('number')} />
      <F.Text
        label="欄位"
        hint="一行一格，寫成「欄位｜內容」。"
        rows={6}
        maxLength={400}
        {...F.on('fields')}
      />
      <F.Text label="內容" hint={BODY_HINT[kind]} rows={9} maxLength={1200} {...F.on('body')} />
      <F.Text
        label={kind === 'autopsy' ? '結論' : kind === 'bag' ? '注意事項' : '備註'}
        rows={2}
        maxLength={200}
        {...F.on('result')}
      />
      <F.Text label={kind === 'bag' ? '醫師（章）' : '簽名'} maxLength={24} {...F.on('doctor')} />
      <F.Text label="日期" maxLength={40} {...F.on('date')} />
      <F.Text label="大章" hint="空的就不蓋。" maxLength={8} {...F.on('stamp')} />
    </Section>
  );
}
function MarksTab({
  picked,
  setPicked,
}: {
  picked: string | null;
  setPicked: (id: string) => void;
}) {
  const marks = tool.use((d) => d.marks);
  const kind = tool.use((d) => d.kind);
  const i = pickedIndex(marks, picked);
  if (kind !== 'autopsy') return <p className="m-0 text-sm text-muted">驗屍報告才有人體圖。</p>;
  return (
    <Section title="傷痕" persistKey="medical-file:marks">
      <PickList
        aria-label="傷痕"
        data-testid="medical-marks"
        items={marks}
        selectedId={picked}
        onSelect={setPicked}
        onItems={(fn) => tool.edit((d) => fn(d.marks))}
        create={() => ({ id: crypto.randomUUID(), kind: 'cut' as const, x: 250, y: 300, note: '' })}
        name={(m, k) => `${k + 1}. ${m.note.trim() || WOUND_LABEL[m.kind]}`}
        max={MAX_MARKS}
        addLabel="加一處"
        removeLabel="刪掉這處"
        empty="還沒有傷痕。"
      />
      {i >= 0 && (
        <>
          <F.Pick
            label="種類"
            get={(d) => d.marks[i]?.kind ?? 'cut'}
            set={(d, v) => {
              const m = d.marks[i];
              if (m) m.kind = v;
            }}
            options={WOUNDS.map((v) => ({ value: v, label: WOUND_LABEL[v] }))}
          />
          <F.Text
            label="說明"
            rows={2}
            maxLength={60}
            get={(d) => d.marks[i]?.note ?? ''}
            set={(d, v) => {
              const m = d.marks[i];
              if (m) m.note = v;
            }}
          />
          <p className="m-0 text-sm text-muted">
            在右邊的人體圖上拖到位置；左半是正面、右半是背面。
          </p>
        </>
      )}
    </Section>
  );
}
function LookTab() {
  return (
    <Section title="紙與破損" persistKey="medical-file:look">
      <F.Color label="紙" {...F.on('paper')} />
      <F.Color label="字" {...F.on('ink')} />
      <F.Color label="章與標示" {...F.on('accent')} />
      <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一種破損
      </Button>
    </Section>
  );
}
export function App() {
  const d: MedicalDoc = useDeferredValue(usePictureDoc(tool));
  const [picked, setPicked] = useState<string | null>(null);
  const tick = usePictureFonts(
    [[HAND_FONT, 400]],
    d.fields + d.body + d.result + d.doctor + d.date + d.marks.map((m) => m.note).join(''),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const picture = useMemo(() => medicalPicture(d), [d, tick]);
  const views = useMemo(
    () => [
      {
        value: 'paper',
        label: '文件',
        picture: () => picture,
        overlay:
          d.kind === 'autopsy' ? (
            <PictureHandles
              label="傷痕的位置"
              width={picture.width}
              height={picture.height}
              items={d.marks.map((m, i) => {
                const [x, y] = markAt(d, m);
                return {
                  id: m.id,
                  label: `傷痕 ${i + 1}：${m.note.trim() || WOUND_LABEL[m.kind]}`,
                  x,
                  y,
                  w: 44,
                  h: 44,
                };
              })}
              selectedId={picked}
              onSelect={setPicked}
              onMove={(id, x, y) =>
                tool.edit((v) => {
                  const m = v.marks.find((k) => k.id === id);
                  if (m) [m.x, m.y] = toBody(v, x, y);
                })
              }
              gesture={tool.gesture}
            />
          ) : null,
      },
    ],
    [d, picture, picked],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="medical"
      name={S.name}
      title={`${d.title.trim() || KIND_LABEL[d.kind]}`}
      usage={S.usage}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        {
          value: 'marks',
          label: '傷痕',
          content: <MarksTab picked={picked} setPicked={setPicked} />,
        },
        { value: 'look', label: '紙', content: <LookTab /> },
      ]}
      views={views}
    />
  );
}
