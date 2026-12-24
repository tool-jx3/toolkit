/** 菜單與價目表：酒館、餐廳、黑板、昭和喫茶店、短冊、商店。規格：docs/refactor/specs/menu-prop.md */
import { useDeferredValue, useMemo } from 'react';
import { HAND_FONT } from '@/core/vector/paper';
import { Button, Field, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { useLettering } from '@/ui/useLettering';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { menuPicture, menuText } from './art';
import { LETTERINGS, LOOKS, MAX_ITEMS, type MenuDoc, PRESET, tool } from './model';
import { LETTERING_LABEL, LOOK_LABEL, parseMenu, S } from './strings';

const F = createDocFields(tool);

function TextTab() {
  const strips = tool.use((d) => d.look === 'strips');
  return (
    <Section title="內容" persistKey="menu-prop:text">
      <F.Pick
        label="樣子"
        hint="換一種會換上整份範例。"
        get={(d) => d.look}
        set={(d, v) => {
          Object.assign(d, PRESET[v], { look: v });
        }}
        options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        testId="menu-look"
      />
      <F.Text label="店名" maxLength={30} testId="menu-title" {...F.on('title')} />
      {!strips && <F.Text label="店名下面" maxLength={50} {...F.on('sub')} />}
      <F.Text
        label="有什麼"
        hint={`「名字｜價錢｜說明」，「# 分類」自己一行；行首「*」推薦、「-」賣完。最多 ${MAX_ITEMS} 樣。`}
        rows={14}
        maxLength={4000}
        testId="menu-items"
        {...F.on('items')}
      />
      <F.Text label="價錢的寫法" hint="@ 是數字的位置。" maxLength={10} {...F.on('money')} />
      {!strips && (
        <>
          <F.Text label="最下面" maxLength={80} {...F.on('footer')} />
          <F.Text label="旁邊手寫的字" maxLength={40} {...F.on('note')} />
        </>
      )}
    </Section>
  );
}
function LookTab() {
  const { emblem, look } = tool.use((d) => d);
  return (
    <Section title="樣子" persistKey="menu-prop:look">
      <F.Seg
        label={look === 'strips' ? '幾排' : '幾欄'}
        get={(d) => String(d.columns)}
        set={(d, v) => {
          d.columns = Number(v);
        }}
        options={['1', '2', '3'].map((v) => ({ value: v, label: v }))}
      />
      <F.Seg
        label="店名的寫法"
        get={(d) => d.lettering}
        set={(d, v) => {
          d.lettering = v;
        }}
        options={LETTERINGS.map((v) => ({ value: v, label: LETTERING_LABEL[v] }))}
      />
      {look !== 'strips' && (
        <Field label="店徽">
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
      )}
      <F.Color label={look === 'cafe' ? '黑板' : '紙'} {...F.on('paper')} />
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
        換一種破損
      </Button>
    </Section>
  );
}
export function App() {
  const d: MenuDoc = useDeferredValue(usePictureDoc(tool));
  const tick = usePictureFonts(
    [[HAND_FONT, 400]],
    d.look === 'cafe' || d.look === 'strips'
      ? d.title + d.sub + d.items + d.footer + d.note + d.money
      : d.note,
  );
  const pen = useLettering(
    (d.lettering === 'font' ? '' : d.title.trim() || S.name) +
      (d.look === 'kissa'
        ? parseMenu(d.items, d.money, MAX_ITEMS)
            .map((g) => g.title)
            .join('')
        : ''),
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型讀好了要重畫
  const views = useMemo(
    () => [{ value: 'menu', label: '菜單', picture: () => menuPicture(d, pen) }],
    [d, pen, tick],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="menu"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
      output={<TextOutputPanel title="文字版" text={menuText(d)} />}
    />
  );
}
