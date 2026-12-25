/** 範圍與狀態標記：照格子的法術範圍、狀態的小圖。規格：docs/refactor/specs/area-marker.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { emblemName } from '@/core/vector/emblems';
import { Field, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { A4, areaPicture, markPages, markPicture, marksPicture } from './art';
import { extent, hitCells } from './geometry';
import { AREA_KINDS, type AreaDoc, LOOKS, MAX_MARKS, type Mark, THEMES, tool, uid } from './model';
import { KIND_LABEL, LOOK_LABEL, S, THEME_COLOR, THEME_LABEL } from './strings';

const F = createDocFields(tool);

function AreaTab() {
  const { kind, per, unit, size } = tool.use((d) => d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="形狀" persistKey="area-marker:shape">
        <F.Seg
          label="形狀"
          {...F.on('kind')}
          columns={3}
          options={AREA_KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        />
        <F.Slide
          label={
            kind === 'circle' || kind === 'ring' ? '半徑' : kind === 'square' ? '邊長' : '長度'
          }
          hint={`${size * per} ${unit}`}
          min={1}
          max={24}
          unit="格"
          {...F.on('size')}
        />
        {(kind === 'line' || kind === 'ring') && (
          <F.Slide
            label={kind === 'line' ? '寬度' : '中間空的半徑'}
            min={1}
            max={12}
            unit="格"
            {...F.on('width')}
          />
        )}
        {kind === 'cone' && (
          <F.Slide
            label="張開的角度"
            hint="53 度時，最遠那邊和長度一樣寬。"
            min={15}
            max={180}
            unit="°"
            {...F.on('angle')}
          />
        )}
        {(kind === 'cone' || kind === 'line') && (
          <F.Slide
            label="朝哪裡"
            hint="0 朝右，90 朝下。"
            min={0}
            max={345}
            step={15}
            unit="°"
            {...F.on('turn')}
          />
        )}
        <F.Seg
          label="起點"
          {...F.on('origin')}
          options={[
            { value: 'corner', label: '格子的角' },
            { value: 'cell', label: '格子中間' },
          ]}
        />
      </Section>
      <Section title="格子" persistKey="area-marker:grid">
        <F.Num label="格子的大小" min={20} max={150} unit="px" {...F.on('cell')} />
        <div className="grid grid-cols-2 gap-2">
          <F.Num label="一格代表" min={1} max={100} {...F.on('per')} />
          <F.Text label="單位" maxLength={6} {...F.on('unit')} />
        </div>
        <F.Switch label="標出算到的格子" {...F.on('cells')} />
        <F.Switch label="畫格線" {...F.on('grid')} />
      </Section>
      <Section title="樣子" persistKey="area-marker:look">
        <F.Pick
          label="效果"
          get={(d) => d.theme}
          set={(d, v) => {
            d.theme = v;
            d.color = THEME_COLOR[v];
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
          testId="area-theme"
        />
        <F.Color label="顏色" {...F.on('color')} />
        <F.Slide label="濃淡" min={0} max={100} unit="%" {...F.on('alpha')} />
        <F.Text label="名稱" maxLength={20} {...F.on('label')} testId="area-label" />
        <F.Switch label="寫出大小" {...F.on('showSize')} />
      </Section>
    </div>
  );
}
function MarksTab() {
  const marks = tool.use((d) => d.marks);
  const [id, setId] = useState<string | null>(null);
  const m = marks[pickedIndex(marks, id)];
  const on = <K extends keyof Mark>(k: K, empty: Mark[K]) => ({
    get: () => m?.[k] ?? empty,
    set: (d: AreaDoc, v: Mark[K]) => {
      const x = d.marks.find((y) => y.id === m?.id);
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="樣式" persistKey="area-marker:marks-look">
        <F.Seg
          label="樣式"
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
      </Section>
      {m && (
        <Section title={m.name || '沒有名字'} persistKey="area-marker:mark">
          <F.Text label="名字" maxLength={8} {...on('name', '')} testId="area-mark-name" />
          <Field label="圖案">
            <EmblemPicker
              value={m.emblem}
              onChange={(v) =>
                tool.edit((d) => {
                  const x = d.marks.find((y) => y.id === m.id);
                  if (x && v) x.emblem = v;
                })
              }
            />
          </Field>
          <F.Color label="顏色" {...on('color', '#4a5361')} />
        </Section>
      )}
      <Section title={`清單（${marks.length}）`} persistKey="area-marker:marks">
        <PickList
          aria-label="狀態"
          items={marks}
          selectedId={m?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.marks))}
          create={() => ({
            id: uid(),
            name: '新狀態',
            emblem: 'star5' as const,
            color: '#4a5361',
          })}
          name={(x) => x.name || '沒有名字'}
          meta={(x) => emblemName(x.emblem)}
          max={MAX_MARKS}
          min={1}
          addLabel="加一個"
          removeLabel="拿掉"
        />
      </Section>
    </div>
  );
}
export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const views = useMemo(
    () => [
      {
        value: 'area',
        label: '範圍',
        name: d.label.trim() || KIND_LABEL[d.kind],
        picture: () => areaPicture(d),
      },
      { value: 'marks', label: '狀態標記', name: '狀態標記', picture: () => marksPicture(d) },
    ],
    [d],
  );
  const n = extent(d);
  return (
    <PictureToolShell
      tool={tool}
      id="area"
      name={S.name}
      title={S.name}
      usage={S.usage}
      tabs={[
        { value: 'area', label: '範圍', content: <AreaTab /> },
        { value: 'marks', label: '狀態標記', content: <MarksTab /> },
      ]}
      views={views}
      below={`範圍算到 ${hitCells(d).length} 格；圖是 ${n} × ${n} 格，${n * d.cell} × ${n * d.cell} px。狀態標記 ${d.marks.length} 種。`}
      bundle={{
        label: '狀態標記一張一張（ZIP）',
        pictures: () =>
          d.marks.map((m, i) => ({
            name: m.name.trim() || `標記 ${i + 1}`,
            picture: markPicture(m, d.look),
          })),
      }}
      output={
        <Section title="印出來" persistKey="area-marker:print">
          <F.Slide label="標記的直徑" min={12} max={60} unit="公釐" {...F.on('mm')} />
          <F.Slide label="每種幾個" min={1} max={12} {...F.on('copies')} />
          <PicturePdfButton
            label="狀態標記（A4 PDF）"
            name={`${S.name}-A4`}
            size={A4}
            build={() => markPages(d).map((picture) => ({ picture }))}
          />
        </Section>
      }
    />
  );
}
