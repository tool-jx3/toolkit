/** 撲克牌：手牌、發牌、整副牌的圖。規格：docs/refactor/specs/playing-cards.md */
import { Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { Button, Field, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PictureToolShell } from '@/ui/PictureToolShell';
import {
  backPicture,
  deckPicture,
  handPicture,
  printPages,
  singlePicture,
  tablePicture,
} from './art';
import { type CardsDoc, LAYOUTS, MAX_PLAYERS, tool } from './model';
import { cardName, deal, fullDeck, parseCards } from './rules';
import { dealText, handNote, LAYOUT_LABEL, nameOf, S, winners } from './strings';

const F = createDocFields(tool);

function CardsTab() {
  const hand = tool.use((d) => d.hand);
  const { bad } = parseCards(hand);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="手牌" persistKey="playing-cards:hand">
        <F.Text
          label="有哪些牌"
          hint="♠A、紅心10、DK、鬼牌；蓋著的寫「?」。最多 13 張。"
          error={bad.length ? `看不懂：${bad.join('、')}` : undefined}
          rows={2}
          maxLength={200}
          testId="cards-hand"
          {...F.on('hand')}
        />
        <F.Seg
          label="怎麼擺"
          {...F.on('layout')}
          options={LAYOUTS.map((v) => ({ value: v, label: LAYOUT_LABEL[v] }))}
        />
      </Section>
      <Section title="發牌" persistKey="playing-cards:deal">
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="cards-next"
          onClick={() =>
            tool.edit((d) => {
              d.deal = (d.deal % 99999) + 1;
            })
          }
        >
          重新發牌
        </Button>
        <F.Slide label="幾個人" min={1} max={MAX_PLAYERS} {...F.on('players')} />
        <F.Slide label="一人幾張" min={1} max={13} {...F.on('each')} />
        <F.Slide label="桌上共用幾張" min={0} max={7} {...F.on('table')} />
        <F.Text label="名字" hint="一行一個。" rows={4} maxLength={200} {...F.on('names')} />
        <F.Switch label="加兩張鬼牌" {...F.on('jokers')} />
        <F.Switch label="只打開第一個人的牌" {...F.on('hide')} />
        <F.Num label="第幾副" min={1} max={99999} {...F.on('deal')} />
      </Section>
    </div>
  );
}
function LookTab() {
  const emblem = tool.use((d) => d.backEmblem);
  return (
    <Section title="樣子" persistKey="playing-cards:look">
      <Field label="牌背的圖案">
        <EmblemPicker
          value={emblem}
          onChange={(v) =>
            tool.edit((d) => {
              if (v) d.backEmblem = v;
            })
          }
        />
      </Field>
      <F.Color label="牌背" {...F.on('back')} />
      <F.Color label="紅心、方塊" {...F.on('red')} />
      <F.Color label="黑桃、梅花" {...F.on('black')} />
      <F.Color label="牌的紙" {...F.on('paper')} />
      <F.Color label="桌布" {...F.on('felt')} />
      <F.Slide label="多舊" unit="%" min={0} max={100} {...F.on('wear')} />
    </Section>
  );
}
export function App() {
  const d: CardsDoc = useDeferredValue(tool.use((v) => v));
  const dealt = useMemo(
    () => deal(d.deal, d.players, d.each, d.table, d.jokers),
    [d.deal, d.players, d.each, d.table, d.jokers],
  );
  const views = useMemo(
    () => [
      { value: 'hand', label: '手牌', picture: () => handPicture(d) },
      { value: 'table', label: '發牌', picture: () => tablePicture(d, dealt) },
      { value: 'deck', label: '整副', picture: () => deckPicture(d, fullDeck(d.jokers)) },
      { value: 'back', label: '牌背', picture: () => backPicture(d) },
    ],
    [d, dealt],
  );
  const note = handNote(parseCards(d.hand).cards);
  const top = winners(dealt);
  return (
    <PictureToolShell
      tool={tool}
      id="cards"
      name={S.name}
      title=""
      usage={S.usage}
      tabs={[
        { value: 'cards', label: '牌', content: <CardsTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
      below={[
        note && `手牌：${note}。`,
        d.players > 1 &&
          top.length > 0 &&
          `發牌最大的是${top.map((i) => nameOf(d.names, i)).join('、')}。`,
      ]
        .filter(Boolean)
        .join('')}
      bundle={{
        label: '整副牌與牌背，一張一個檔（ZIP）',
        pictures: () => [
          ...fullDeck(d.jokers).map((c, i) => ({
            name: `${String(i + 1).padStart(2, '0')}-${cardName(c)}`,
            picture: singlePicture(d, c),
          })),
          { name: '牌背', picture: backPicture(d) },
        ],
      }}
      output={
        <div className="flex min-w-0 flex-col gap-4">
          <PicturePdfButton
            label="整副印成 A4（PDF，一頁九張）"
            name={`${S.name}-A4`}
            size={{ width: 210, height: 297 }}
            build={() => printPages(d, fullDeck(d.jokers)).map((picture) => ({ picture }))}
            testId="cards-pdf"
          />
          <TextOutputPanel title="發牌的結果" text={dealText(dealt, d.names)} />
        </div>
      }
    />
  );
}
