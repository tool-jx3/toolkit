/** 架空租屋網：編一間房子，做成物件頁、搜尋結果、格局圖與傳單。規格：docs/refactor/specs/house-listing.md */
import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Checkbox, Field, Section, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { floorPicture, flyerPicture, outsidePicture, pagePicture, searchPicture } from './art';
import { BUILDING_LABEL, BUILDINGS, type Building, LIGHTS } from './buildings';
import { assets, generate, type HouseDoc, imageIds, MOODS, tool } from './model';
import { LAYOUT_LABEL, LAYOUTS, type Layout, ODDS } from './plan';
import { houseText, LIGHT_LABEL, MOOD_LABEL, ODD_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const buildings = BUILDINGS.map((value) => ({ value, label: BUILDING_LABEL[value] }));
const layouts = LAYOUTS.map((value) => ({ value, label: LAYOUT_LABEL[value] }));

function DrawTab() {
  return (
    <Section title="編一間" persistKey="house-listing:draw">
      <F.Seg
        label="想要什麼"
        columns={2}
        {...F.on('mood')}
        options={MOODS.map((v) => ({ value: v, label: MOOD_LABEL[v] }))}
      />
      <F.Pick<Building | 'any'>
        label="建築"
        {...F.on('wantBuilding')}
        options={[{ value: 'any', label: '都可以' }, ...buildings]}
      />
      <F.Pick<Layout | 'any'>
        label="格局"
        {...F.on('wantLayout')}
        options={[{ value: 'any', label: '都可以' }, ...layouts]}
      />
      <Button
        variant="primary"
        icon={<Dices />}
        data-testid="house-draw"
        onClick={() =>
          tool.edit((d) => {
            Object.assign(
              d,
              generate(1 + Math.floor(Math.random() * 99999), {
                mood: d.mood,
                building: d.wantBuilding,
                layout: d.wantLayout,
              }),
            );
          })
        }
      >
        換一間
      </Button>
      <p className="m-0 text-sm text-muted">
        會換掉名稱、價格、外觀、格局與說明；網站名稱、連絡方式和自己放的照片留著。
      </p>
    </Section>
  );
}
function TextTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="物件" persistKey="house-listing:text">
        <F.Text label="名稱" maxLength={30} {...F.on('name')} />
        <F.Text label="地址" maxLength={60} {...F.on('address')} />
        <F.Text label="交通" maxLength={60} {...F.on('access')} />
        <F.Text label="樓層" maxLength={40} {...F.on('floor')} />
        <F.Num label="屋齡" unit="年" min={0} max={999} {...F.on('age')} />
        <F.Text
          label="設備與條件"
          hint="用「、」隔開。"
          rows={3}
          maxLength={300}
          {...F.on('tags')}
        />
        <F.Text label="服務人員的話" rows={4} maxLength={400} {...F.on('agent')} />
        <F.Text
          label="告知事項"
          hint="一行一條；空的就不寫。"
          rows={3}
          maxLength={400}
          {...F.on('notice')}
        />
      </Section>
      <Section title="價格" persistKey="house-listing:price">
        <F.Num label="月租" min={0} max={99999999} step={100} {...F.on('rent')} />
        <F.Num label="管理費" hint="0 是不用。" min={0} max={9999999} step={100} {...F.on('fee')} />
        <F.Num label="押金" unit="個月" min={0} max={12} {...F.on('deposit')} />
        <F.Text label="貨幣" maxLength={6} {...F.on('unit')} />
      </Section>
      <Section title="網站" persistKey="house-listing:site">
        <F.Text label="網站名稱" maxLength={20} {...F.on('site')} />
        <F.Text label="連絡方式" maxLength={60} {...F.on('contact')} />
        <F.Color label="主色" {...F.on('accent')} />
      </Section>
    </div>
  );
}
function HouseTab() {
  const image = tool.use((d) => d.image);
  const odd = tool.use((d) => d.odd);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="外觀" persistKey="house-listing:outside">
        <F.Pick<Building>
          label="建築"
          {...F.on('building')}
          options={buildings}
          disabled={!!image}
        />
        <F.Seg
          label="光線"
          {...F.on('light')}
          options={LIGHTS.map((v) => ({ value: v, label: LIGHT_LABEL[v] }))}
          disabled={!!image}
        />
        <F.Color label="牆的顏色" {...F.on('wall')} disabled={!!image} />
        <F.Switch label="窗戶裡站著人" {...F.on('figure')} disabled={!!image} />
        <Field label="用自己的照片">
          <DocImage
            library="photo"
            assets={assets}
            value={image}
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title="格局" persistKey="house-listing:plan">
        <F.Pick<Layout> label="格局" {...F.on('layout')} options={layouts} />
        <F.Num label="坪數" unit="坪" min={1} max={500} step={0.1} {...F.on('area')} />
        <F.Switch label="左右相反" {...F.on('flipX')} />
        <F.Switch label="上下相反" {...F.on('flipY')} />
        <Field label="不對勁的地方">
          <div className="flex flex-col gap-1">
            {ODDS.map((v) => (
              <Checkbox
                key={v}
                checked={odd.includes(v)}
                onCheckedChange={(on) =>
                  tool.edit((d) => {
                    d.odd = ODDS.filter((o) => (o === v ? on : d.odd.includes(o)));
                  })
                }
                label={ODD_LABEL[v]}
              />
            ))}
          </div>
        </Field>
      </Section>
    </div>
  );
}
export function App() {
  const d: HouseDoc = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const raw = d.image ? bitmaps.get(d.image.id) : undefined;
  const views = useMemo(() => {
    const img = raw ? { source: raw, width: raw.width, height: raw.height } : null;
    return [
      { value: 'page', label: '物件頁', picture: () => pagePicture(d, img) },
      { value: 'search', label: '搜尋結果', picture: () => searchPicture(d, img) },
      { value: 'flyer', label: '傳單', picture: () => flyerPicture(d, img) },
      { value: 'plan', label: '格局圖', picture: () => floorPicture(d) },
      { value: 'outside', label: '外觀', picture: () => outsidePicture(d, img) },
    ];
  }, [d, raw]);
  return (
    <PictureToolShell
      tool={tool}
      id="house"
      name={S.name}
      title={d.name}
      usage={S.usage}
      tabs={[
        { value: 'draw', label: '編一間', content: <DrawTab /> },
        { value: 'text', label: '內容', content: <TextTab /> },
        { value: 'house', label: '房子', content: <HouseTab /> },
      ]}
      views={views}
      files={files}
      output={<TextOutputPanel title="文字版" text={houseText(d)} />}
    />
  );
}
