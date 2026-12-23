/** 證書與契約：獎狀、畢業證書、西式證書、契約書、惡魔的契約。規格：docs/refactor/specs/certificate.md */
import { useDeferredValue, useMemo } from 'react';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Field, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { certPicture } from './art';
import { type CertDoc, PRESET, STYLES, tool } from './model';
import { S, STYLE_LABEL } from './strings';

const F = createDocFields(tool);

function TextTab() {
  const emblem = tool.use((d) => d.emblem);
  return (
    <Section title="內容" persistKey="certificate:text">
      <F.Pick
        label="樣子"
        hint="換一種會換上整份範例。"
        get={(d) => d.style}
        set={(d, v) => {
          Object.assign(d, PRESET[v], { style: v });
        }}
        options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        testId="certificate-style"
      />
      <F.Text label="標題" maxLength={40} testId="certificate-title" {...F.on('title')} />
      <F.Text label="編號" maxLength={40} {...F.on('number')} />
      <F.Text label="給誰" maxLength={40} {...F.on('to')} />
      <F.Text label="內容" rows={7} maxLength={600} {...F.on('body')} />
      <F.Text label="單位" maxLength={50} {...F.on('issuer')} />
      <F.Text label="日期" maxLength={40} {...F.on('date')} />
      <F.Text
        label="簽名"
        hint="一行一位，寫成「職稱｜姓名」。"
        rows={3}
        maxLength={160}
        {...F.on('signs')}
      />
      <F.Text label="印章的字" maxLength={16} {...F.on('seal')} />
      <Field label="徽章">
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
    </Section>
  );
}
function LookTab() {
  const style = tool.use((d) => d.style);
  return (
    <Section title="紙與破損" persistKey="certificate:look">
      <F.Color label="紙" {...F.on('paper')} />
      <F.Color label="字" {...F.on('ink')} />
      <F.Color label="花邊與印章" {...F.on('accent')} />
      {(style === 'contract' || style === 'demon') && (
        <F.Switch label={style === 'demon' ? '血手印' : '按指印'} {...F.on('print')} />
      )}
      <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
      <F.Switch label="摺過的痕跡" {...F.on('folds')} />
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
  const d: CertDoc = useDeferredValue(usePictureDoc(tool));
  const tick = usePictureFonts([[HAND_FONT, 400]], d.signs + d.to + d.body);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(
    () => [{ value: 'paper', label: '證書', picture: () => certPicture(d) }],
    [d, tick],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="certificate"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'look', label: '紙', content: <LookTab /> },
      ]}
      views={views}
    />
  );
}
