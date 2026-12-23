/** 告示牌：禁止、警告、指示、木牌、路牌、公告。規格：docs/refactor/specs/notice-sign.md */
import { useDeferredValue, useMemo } from 'react';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Field, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { signPicture } from './art';
import { ICONS, PRESET, type SignDoc, STYLES, tool } from './model';
import { ICON_LABEL, S, STYLE_LABEL } from './strings';

const F = createDocFields(tool);

function TextTab() {
  const { style, icon, emblem } = tool.use((d) => d);
  return (
    <Section title="內容" persistKey="notice-sign:text">
      <F.Seg
        label="牌子"
        columns={3}
        hint="換一種會換上整份範例。"
        get={(d) => d.style}
        set={(d, v) => {
          if (v !== d.style) Object.assign(d, PRESET[v], { style: v });
        }}
        options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
      />
      {style !== 'road' && (
        <F.Text label="大字" maxLength={30} testId="sign-title" {...F.on('title')} />
      )}
      <F.Text
        label={style === 'road' ? '地方' : '內容'}
        hint={style === 'road' ? '一行一個：地名｜距離｜箭頭（← ↑ → ↓）。' : undefined}
        rows={5}
        maxLength={400}
        testId="sign-body"
        {...F.on('body')}
      />
      <F.Text label="下面的小字" maxLength={60} {...F.on('foot')} />
      {style !== 'road' && (
        <>
          <F.Pick
            label="圖示"
            {...F.on('icon')}
            options={ICONS.map((v) => ({ value: v, label: ICON_LABEL[v] }))}
            testId="sign-icon"
          />
          {icon === 'arrow' && (
            <F.Slide label="箭頭方向" unit="度" min={-180} max={180} step={45} {...F.on('turn')} />
          )}
          {icon === 'emblem' && (
            <Field label="圖案">
              <EmblemPicker
                value={emblem}
                onChange={(v) =>
                  tool.edit((d) => {
                    if (v) d.emblem = v;
                  })
                }
              />
            </Field>
          )}
        </>
      )}
    </Section>
  );
}
function LookTab() {
  const style = tool.use((d) => d.style);
  return (
    <Section title="顏色與破損" persistKey="notice-sign:look">
      <F.Color label={style === 'wood' ? '木頭' : '主色'} {...F.on('color')} />
      <F.Slide
        label={style === 'wood' || style === 'board' ? '多舊' : '鏽與剝落'}
        unit="%"
        min={0}
        max={100}
        {...F.on('wear')}
      />
      <F.Slide label="彈孔" unit="個" min={0} max={12} {...F.on('holes')} />
      <F.Slide label="歪幾度" unit="度" min={-15} max={15} {...F.on('tilt')} />
      <F.Text label="噴漆的字" maxLength={12} {...F.on('spray')} />
      <F.Color label="噴漆的顏色" {...F.on('sprayColor')} />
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
  const d: SignDoc = useDeferredValue(usePictureDoc(tool));
  const tick = usePictureFonts([[HAND_FONT, 400]], d.spray);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(
    () => [{ value: 'sign', label: '牌子', picture: () => signPicture(d) }],
    [d, tick],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="sign"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
    />
  );
}
