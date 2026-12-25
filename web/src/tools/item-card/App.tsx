/** 道具與怪物卡：做一疊卡片，印成 A4 或一張一張的圖。規格：docs/refactor/specs/item-card.md */

import { ClipboardPaste } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, TextArea } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { backPicture, cardPicture, type Images, overviewPicture, printPages } from './art';
import {
  assets,
  type Card,
  type CardDoc,
  FRAMES,
  imageIds,
  KIND,
  KINDS,
  type Kind,
  MAX_CARDS,
  makeCard,
  tool,
} from './model';
import { FRAME_LABEL, KIND_LABEL, parseBatch, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function CardTab({ card, setId }: { card: Card; setId: (id: string) => void }) {
  const cards = tool.use((d) => d.cards);
  const change = (fn: (c: Card) => void) => (d: CardDoc) => {
    const c = d.cards.find((x) => x.id === card.id);
    if (c) fn(c);
  };
  const on = <K extends keyof Card>(k: K) => ({
    get: () => card[k],
    set: (d: CardDoc, v: Card[K]) =>
      change((c) => {
        c[k] = v;
      })(d),
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`${cards.length} 張卡片`} persistKey="item-card:list">
        <PickList
          aria-label="卡片"
          data-testid="item-list"
          items={cards}
          selectedId={card.id}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.cards))}
          create={() => makeCard(card.kind, { name: `新的${KIND_LABEL[card.kind]}` })}
          name={(c) => c.name || '（沒有名字）'}
          meta={(c) => (c.copies > 1 ? `${KIND_LABEL[c.kind]} × ${c.copies}` : KIND_LABEL[c.kind])}
          max={MAX_CARDS}
          min={1}
          addLabel="加一張"
          removeLabel="拿掉"
        />
      </Section>
      <Section title="這一張" persistKey="item-card:one">
        <F.Pick<Kind>
          label="種類"
          get={() => card.kind}
          set={(d, v) =>
            change((c) => {
              if (c.color === KIND[c.kind].color) c.color = KIND[v].color;
              if (c.icon === KIND[c.kind].icon) c.icon = KIND[v].icon;
              c.kind = v;
            })(d)
          }
          options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
          testId="item-kind"
        />
        <F.Text label="名字" maxLength={30} testId="item-name" {...on('name')} />
        <F.Text label="類型" hint="稀有度、環數、在哪裡找到…" maxLength={40} {...on('type')} />
        <F.Text
          label="數值"
          hint="一行一個：「名稱｜數值」，最多 8 行。"
          rows={4}
          maxLength={300}
          testId="item-stats"
          {...on('stats')}
        />
        <F.Text label="說明" rows={6} maxLength={800} {...on('body')} />
        <F.Text label="最下面的一句話" maxLength={120} {...on('flavor')} />
        <F.Num label="可以打勾的格子" unit="格" min={0} max={20} {...on('boxes')} />
        {card.boxes > 0 && <F.Text label="格子前面的字" maxLength={12} {...on('boxLabel')} />}
        <Field label="圖示">
          <EmblemPicker
            value={card.icon}
            onChange={(v) =>
              tool.edit(
                change((c) => {
                  if (v) c.icon = v;
                }),
              )
            }
          />
        </Field>
        <F.Color label="顏色" {...on('color')} />
        <Field
          label="圖片"
          hint="放了會在標題下面，字的空間會變小。沒放時可以在「整疊」那一頁選要不要畫插圖。"
        >
          <DocImage
            cutout
            library="item"
            assets={assets}
            value={card.image}
            maxSide={1000}
            onChange={(v) =>
              tool.edit(
                change((c) => {
                  c.image = v;
                }),
              )
            }
          />
        </Field>
        <F.Num label="印幾張" unit="張" min={1} max={20} {...on('copies')} />
      </Section>
    </div>
  );
}
function DeckTab({ kind }: { kind: Kind }) {
  const backIcon = tool.use((d) => d.backIcon);
  const count = tool.use((d) => d.cards.length);
  const [paste, setPaste] = useState('');
  const list = parseBatch(paste, MAX_CARDS - count);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="整疊的樣子" persistKey="item-card:deck">
        <F.Seg
          label="外框"
          {...F.on('frame')}
          options={FRAMES.map((v) => ({ value: v, label: FRAME_LABEL[v] }))}
        />
        <F.Switch
          label="沒放圖片時畫一張插圖"
          hint="背景照卡片的種類換，中間是這張卡的圖案；字太多的卡不畫。"
          {...F.on('plate')}
        />
        <F.Text label="卡背的字" maxLength={20} {...F.on('back')} />
        <Field label="卡背的圖案">
          <EmblemPicker
            value={backIcon}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.backIcon = v;
              })
            }
          />
        </Field>
        <F.Color label="卡背的顏色" {...F.on('backColor')} />
      </Section>
      <Section title="貼上一整批" persistKey="item-card:batch">
        <Field
          label="從試算表貼過來"
          hint="一行一張，欄位依序是名字、類型、數值（用「；」分開）、說明、小字。"
        >
          <TextArea
            rows={4}
            value={paste}
            data-testid="item-paste"
            onChange={(e) => setPaste(e.target.value)}
          />
        </Field>
        <Button
          icon={<ClipboardPaste />}
          disabled={!list.length}
          onClick={() => {
            tool.edit((d) => {
              d.cards.push(...list.map((c) => makeCard(kind, c)));
            });
            setPaste('');
          }}
        >
          {list.length ? `加 ${list.length} 張${KIND_LABEL[kind]}卡` : '加進來'}
        </Button>
      </Section>
    </div>
  );
}
export function App() {
  const d: CardDoc = useDeferredValue(usePictureDoc(tool));
  const [id, setId] = useState<string | null>(null);
  const card = d.cards[pickedIndex(d.cards, id)]!;
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const img = useMemo<Images>(
    () => (c) => {
      const b = c.image ? bitmaps.get(c.image.id) : undefined;
      return b ? { source: b, width: b.width, height: b.height } : null;
    },
    [bitmaps],
  );
  const views = useMemo(
    () => [
      {
        value: 'card',
        label: '這一張',
        name: card.name.trim() || S.name,
        picture: () => cardPicture(d, card, img),
      },
      { value: 'all', label: '整疊', picture: () => overviewPicture(d, img) },
      { value: 'back', label: '卡背', picture: () => backPicture(d) },
    ],
    [d, card, img],
  );
  const total = d.cards.reduce((a, c) => a + c.copies, 0);
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="item"
      name={S.name}
      title={d.back}
      usage={S.usage}
      files={files}
      tabs={[
        { value: 'card', label: '卡片', content: <CardTab card={card} setId={setId} /> },
        { value: 'deck', label: '整疊', content: <DeckTab kind={card.kind} /> },
      ]}
      views={views}
      bundle={{
        label: '每一張與卡背（ZIP）',
        pictures: () => [
          ...d.cards.map((c, i) => ({
            name: `${String(i + 1).padStart(2, '0')}-${c.name.trim() || KIND_LABEL[c.kind]}`,
            picture: cardPicture(d, c, img),
          })),
          { name: '卡背', picture: backPicture(d) },
        ],
      }}
      output={
        <PicturePdfButton
          label={`印成 A4（PDF，共 ${total} 張卡）`}
          name={`${d.back.trim() || S.name}-A4`}
          size={{ width: 210, height: 297 }}
          build={() => printPages(d, img).map((picture) => ({ picture }))}
          testId="item-pdf"
        />
      }
    />
  );
}
