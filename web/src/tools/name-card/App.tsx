/** 名片：五種樣子、正反面、一次做一整間公司的人。規格：docs/refactor/specs/name-card.md */

import { useDeferredValue, useMemo } from 'react';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Field, Section, Select } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { backPicture, frontPicture, people, personAt, sheetPictures } from './art';
import { type CardDoc, LOOKS, MAX_PEOPLE, PRESET, tool } from './model';
import { LOOK_LABEL, S } from './strings';

const F = createDocFields(tool);

function TextTab() {
  const d = usePictureDoc(tool);
  const list = people(d);
  return (
    <Section title="內容" persistKey="name-card:text">
      <F.Pick
        label="樣子"
        hint="換一種會換上整份範例。"
        get={(v) => v.look}
        set={(v, look) => {
          Object.assign(v, PRESET[look], { look, who: 1 });
        }}
        options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        testId="card-look"
      />
      <F.Text label="公司、組織" maxLength={40} testId="card-org" {...F.on('org')} />
      <F.Text label="名稱旁邊的小字" maxLength={50} {...F.on('slogan')} />
      <F.Text
        label="有誰"
        hint={`一行一個人：「姓名｜職稱｜電話｜信箱」，最多 ${MAX_PEOPLE} 個。`}
        rows={5}
        maxLength={1600}
        testId="card-people"
        {...F.on('people')}
      />
      {list.length > 1 && (
        <Field label="看誰的">
          <Select
            value={String(Math.min(list.length, d.who))}
            onValueChange={(v) =>
              tool.edit((x) => {
                x.who = Number(v);
              })
            }
            options={list.map((p, i) => ({
              value: String(i + 1),
              label: p.name || `第 ${i + 1} 個人`,
            }))}
            data-testid="card-who"
          />
        </Field>
      )}
      <F.Text label="地址" maxLength={80} {...F.on('address')} />
      <F.Text label="背面印的字" maxLength={80} {...F.on('back')} />
      <F.Text label="背面手寫的字" rows={2} maxLength={120} {...F.on('note')} />
    </Section>
  );
}
function LookTab() {
  const emblem = tool.use((d) => d.emblem);
  return (
    <Section title="樣子" persistKey="name-card:look">
      <Field label="標誌">
        <EmblemPicker
          value={emblem}
          none="沒有"
          onChange={(v) =>
            tool.edit((d) => {
              d.emblem = v;
            })
          }
        />
      </Field>
      <F.Color label="紙" {...F.on('paper')} />
      <F.Color label="字" {...F.on('ink')} />
      <F.Color label="配色" {...F.on('accent')} />
      <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
      <Button
        onClick={() =>
          tool.edit((d) => {
            d.seed = (d.seed % 99999) + 1;
          })
        }
      >
        換一種磨損
      </Button>
    </Section>
  );
}
export function App() {
  const d: CardDoc = useDeferredValue(usePictureDoc(tool));
  const tick = usePictureFonts([[HAND_FONT, 400]], d.note);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(
    () => [
      { value: 'front', label: '正面', picture: () => frontPicture(d, personAt(d)) },
      { value: 'back', label: '背面', picture: () => backPicture(d) },
    ],
    [d, tick],
  );
  const list = people(d);
  const base = d.org.trim() || S.name;
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="card"
      name={S.name}
      title={d.org}
      usage={S.usage}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
      bundle={{
        label: `${list.length > 1 ? `${list.length} 個人的正面` : '正面'}、背面（ZIP）`,
        pictures: () => [
          ...list.map((p, i) => ({
            name: `${base}-${p.name || i + 1}`,
            picture: frontPicture(d, p),
          })),
          { name: `${base}-背面`, picture: backPicture(d) },
        ],
      }}
      output={
        <PicturePdfButton
          label="印成 A4（PDF，一頁十張）"
          name={`${base}-A4`}
          size={{ width: 210, height: 297 }}
          build={() => sheetPictures(d).map((picture) => ({ picture }))}
          testId="card-pdf"
        />
      }
    />
  );
}
