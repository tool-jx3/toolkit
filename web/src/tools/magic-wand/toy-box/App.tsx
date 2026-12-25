/** 變身玩具包裝：把變身道具裝進玩具盒。規格：docs/refactor/specs/toy-box.md */
import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { charmOptions, METAL_LABEL, METALS } from '@/core/vector/charms';
import { DRESS_OPTIONS, HAIR_LABEL, HAIRS } from '@/core/vector/heroine';
import {
  ITEM_FRAME_LABEL,
  ITEM_FRAMES,
  ITEM_KINDS,
  ITEM_LABEL,
  ITEM_WING_LABEL,
  ITEM_WINGS,
} from '@/core/vector/magicItems';
import { Button, Field, Section, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { backPicture, frontPicture, ROUND_FONT, TITLE_FONT } from './art';
import { assets, FORMS, HEROES, imageIds, SOURCES, shuffle, tool } from './model';
import { FORM_LABEL, HERO_LABEL, S, SOURCE_LABEL, toyText } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const opts = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

function ItemTab() {
  const source = tool.use((d) => d.source);
  const image = tool.use((d) => d.itemImage);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="包裝" persistKey="toy-box:form">
        <F.Seg label="種類" {...F.on('form')} options={opts(FORMS, FORM_LABEL)} />
        <F.Color label="主色" {...F.on('main')} />
        <F.Color label="配色" {...F.on('sub')} />
        <F.Switch label="盒子裡是空的" hint="只剩下底座的凹痕。" {...F.on('empty')} />
      </Section>
      <Section title="裡面的道具" persistKey="toy-box:item">
        <F.Seg label="放什麼" {...F.on('source')} options={opts(SOURCES, SOURCE_LABEL)} />
        {source === 'image' ? (
          <Field label="去背的道具圖">
            <DocImage
              cutout
              library="item"
              assets={assets}
              value={image}
              onChange={(v) =>
                tool.edit((d) => {
                  d.itemImage = v;
                })
              }
            />
          </Field>
        ) : (
          <>
            <F.Pick label="道具" {...F.on('kind')} options={opts(ITEM_KINDS, ITEM_LABEL)} />
            <F.Pick label="外框" {...F.on('frame')} options={opts(ITEM_FRAMES, ITEM_FRAME_LABEL)} />
            <F.Pick label="翅膀" {...F.on('wings')} options={opts(ITEM_WINGS, ITEM_WING_LABEL)} />
            <F.Color label="寶石" {...F.on('gem')} />
            <F.Seg label="金屬" {...F.on('metal')} options={opts(METALS, METAL_LABEL)} />
            <F.Switch label="皇冠" {...F.on('crown')} />
            <F.Switch label="蝴蝶結" {...F.on('ribbon')} />
          </>
        )}
        <F.Pick label="象徵" hint="底紋也會用到。" {...F.on('charm')} options={charmOptions()} />
        <Button icon={<Dices />} data-testid="toy-shuffle" onClick={() => tool.edit(shuffle)}>
          隨機配一個
        </Button>
      </Section>
    </div>
  );
}
function HeroTab() {
  const hero = tool.use((d) => d.hero);
  const image = tool.use((d) => d.heroImage);
  return (
    <Section title="盒子上的人物" persistKey="toy-box:hero">
      <F.Seg label="放誰" {...F.on('hero')} options={opts(HEROES, HERO_LABEL)} />
      {hero === 'image' && (
        <Field label="去背的立繪">
          <DocImage
            cutout
            assets={assets}
            value={image}
            onChange={(v) =>
              tool.edit((d) => {
                d.heroImage = v;
              })
            }
          />
        </Field>
      )}
      {hero === 'builtin' && (
        <>
          <F.Pick label="髮型" {...F.on('hair')} options={opts(HAIRS, HAIR_LABEL)} />
          <F.Color label="髮色" {...F.on('hairColor')} />
          <F.Pick label="服裝" {...F.on('dress')} options={DRESS_OPTIONS} />
        </>
      )}
    </Section>
  );
}
function TextTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="品名" persistKey="toy-box:name">
        <F.Text label="品名" maxLength={12} testId="toy-name" {...F.on('name')} />
        <F.Text label="作品名" maxLength={18} {...F.on('series')} />
        <F.Text label="廠商" hint="請用虛構的名字。" maxLength={12} {...F.on('brand')} />
      </Section>
      <Section title="宣傳字" persistKey="toy-box:ad">
        <F.Text label="爆炸框" hint="空著就不畫。" maxLength={8} {...F.on('burst')} />
        <F.Text label="標語" maxLength={24} {...F.on('slogan')} />
        <F.Text
          label="特色"
          hint="一行一個，最多 3 個。"
          rows={3}
          maxLength={60}
          {...F.on('points')}
        />
      </Section>
      <Section title="標示" persistKey="toy-box:label">
        <F.Text label="適用年齡" maxLength={8} {...F.on('age')} />
        <F.Text label="附註" maxLength={16} {...F.on('note')} />
        <F.Text label="價格貼紙" maxLength={10} {...F.on('price')} />
        <F.Text label="內容物" maxLength={60} {...F.on('contents')} />
      </Section>
    </div>
  );
}
function BackTab() {
  return (
    <Section title="背面" persistKey="toy-box:back">
      <F.Text
        label="玩法"
        hint="一行一步，最多 4 步。"
        rows={4}
        maxLength={160}
        {...F.on('steps')}
      />
      <F.Text
        label="注意事項"
        hint="一行一則，最多 5 則。"
        rows={5}
        maxLength={200}
        {...F.on('warns')}
      />
    </Section>
  );
}
export function App() {
  const d = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const fonts = usePictureFonts(
    [
      [TITLE_FONT, 400],
      [ROUND_FONT, 400],
    ],
    `0123456789？特價玩法內容物注意事項放一張圖・${d.name}${d.series}${d.brand}${d.burst}${d.slogan}${d.points}${d.age}${d.note}${d.price}${d.steps}`,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（fonts 變了）要重畫
  const pics = useMemo(() => {
    const of = (id: string | undefined) => {
      const b = id ? bitmaps.get(id) : undefined;
      return b ? { source: b, width: b.width, height: b.height } : null;
    };
    return { item: of(d.itemImage?.id), hero: of(d.heroImage?.id) };
  }, [d, bitmaps, fonts]);
  const views = useMemo(
    () => [
      { value: 'front', label: '正面', picture: () => frontPicture(d, pics) },
      { value: 'back', label: '背面', picture: () => backPicture(d, pics) },
    ],
    [d, pics],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="toy"
      name={S.name}
      title={d.name}
      usage={S.usage}
      {...files}
      tabs={[
        { value: 'item', label: '道具', content: <ItemTab /> },
        { value: 'hero', label: '人物', content: <HeroTab /> },
        { value: 'text', label: '文字', content: <TextTab /> },
        { value: 'back', label: '背面', content: <BackTab /> },
      ]}
      views={views}
      bundle={{
        label: '正面、空的正面、背面（ZIP）',
        pictures: () => [
          { name: '正面', picture: frontPicture(d, pics, false) },
          { name: '正面-空的', picture: frontPicture(d, pics, true) },
          { name: '背面', picture: backPicture(d, pics) },
        ],
      }}
      output={<TextOutputPanel title="包裝上的文字" text={toyText(d)} />}
    />
  );
}
