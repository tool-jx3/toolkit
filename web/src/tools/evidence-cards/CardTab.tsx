/** 卡片分頁：一疊卡的清單、這一張的字、圖、背面、自由文字、貼上一整批 */
import { ClipboardPaste, Copy, Plus, Trash2 } from 'lucide-react';
import { type KeyboardEvent, useMemo, useState } from 'react';
import { fontFamilyCss } from '@/core/fonts';
import { docLength, type RichDoc } from '@/core/richtext';
import { Button, Field, Section, TextArea, useToast } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { PickList } from '@/ui/PickList';
import { RichTextEditor } from '@/ui/RichTextEditor';
import { editCard, F, onCard } from './bind';
import { lookOf, sizeOf } from './look';
import {
  assets,
  BACKS,
  type BackId,
  type Card,
  type CardsDoc,
  cardTitle,
  type Label,
  LIMITS,
  MAX_CARDS,
  MAX_LABELS,
  makeCard,
  markup,
  newId,
  PHOTOS,
  type PhotoId,
  tool,
} from './model';
import { BACK_LABEL, PHOTO_LABEL, S } from './strings';

const SWATCHES = [
  '#1f1f1f',
  '#ffffff',
  '#c0392b',
  '#d98a1f',
  '#2e7d4f',
  '#1f6fb2',
  '#7b4bb3',
  '#d1457e',
];
const MARKERS = ['#fff2a8', '#ffd1dc', '#c9f0d4', '#cfe5ff', '#e4d6ff', '#ffe0bd'];

/** 內文：選起來的字可以加粗、換顏色、加底線 */
export function BodyField({ card, side }: { card: Card; side: 'body' | 'backBody' }) {
  const toast = useToast();
  const look = useMemo(() => lookOf(card.design), [card.design]);
  const value = card[side];
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    e.preventDefault();
    e.stopPropagation();
    tool.history(key === 'z' && !e.shiftKey ? 'undo' : 'redo');
  };
  return (
    <Field
      label="內文"
      hint="選起來的字可以加粗、換顏色。加底線的字會用重點色，另外選了顏色就照選的。"
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 只接住編輯區冒上來的復原快捷鍵 */}
      <div
        data-testid={`evidence-${side}`}
        onKeyDown={onKeyDown}
        onFocus={tool.gesture.begin}
        onBlur={tool.gesture.commit}
      >
        <RichTextEditor
          key={`${card.id}-${side}`}
          aria-label={side === 'body' ? '內文' : '背面的內文'}
          value={value}
          onChange={(doc: RichDoc) =>
            editCard(card.id, (c) => {
              c[side] = doc;
            })
          }
          fontFamily={fontFamilyCss(look.body.family)}
          displaySize={16}
          lineHeight={1.6}
          color={look.tones.ink}
          background={look.tones.ground}
          align={card.design.align}
          maxLength={Math.max(LIMITS.body, docLength(value))}
          placeholder="寫這張卡的內容"
          minHeight="6rem"
          maxHeight="18rem"
          onHistory={(k) => tool.history(k)}
          onNotice={(title, tone) =>
            toast({ title, tone: tone === 'warning' ? 'warning' : 'info', replace: true })
          }
          toolbar={{
            underline: true,
            pageBreak: false,
            textSwatches: [
              ...new Set([look.tones.accent, look.tones.metal, look.tones.ink, ...SWATCHES]),
            ],
            highlightSwatches: MARKERS,
          }}
        />
      </div>
    </Field>
  );
}
function Labels({ card }: { card: Card }) {
  const at =
    (id: string) =>
    (d: CardsDoc): Label =>
      (d.cards.find((c) => c.id === card.id) ?? d.cards[0]!).labels.find((l) => l.id === id) ?? {
        id,
        text: '',
        x: 0.5,
        y: 0.5,
        size: 5,
        rotate: 0,
        color: '',
      };
  const on = <K extends keyof Label>(id: string, k: K) => ({
    get: (d: CardsDoc) => at(id)(d)[k],
    set: (d: CardsDoc, v: Label[K]) => {
      at(id)(d)[k] = v;
    },
  });
  return (
    <Section
      title={`自由文字${card.labels.length ? `（${card.labels.length}）` : ''}`}
      description="編號、蓋章、署名這種要放在特定位置的字，在預覽上直接拖。"
      defaultOpen={false}
      persistKey="evidence-cards:labels"
    >
      {card.labels.map((l, i) => (
        <div
          key={l.id}
          className="flex min-w-0 flex-col gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0"
        >
          <F.Text
            label={`第 ${i + 1} 段`}
            maxLength={LIMITS.label}
            testId={`evidence-label-${i}`}
            {...on(l.id, 'text')}
          />
          <F.Slide label="大小" min={2} max={30} step={0.5} {...on(l.id, 'size')} />
          <F.Slide label="角度" unit="°" min={-180} max={180} {...on(l.id, 'rotate')} />
          <F.Color
            label="顏色"
            get={(d) => at(l.id)(d).color || lookOf(card.design).tones.ink}
            set={(d, v) => {
              at(l.id)(d).color = v;
            }}
          />
          <Button
            size="sm"
            icon={<Trash2 />}
            onClick={() =>
              editCard(card.id, (c) => {
                c.labels = c.labels.filter((x) => x.id !== l.id);
              })
            }
          >
            拿掉這一段
          </Button>
        </div>
      ))}
      <Button
        icon={<Plus />}
        disabled={card.labels.length >= MAX_LABELS}
        onClick={() =>
          editCard(card.id, (c) => {
            c.labels.push({
              id: newId(),
              text: 'No. 13',
              x: 0.82,
              y: 0.86,
              size: 5,
              rotate: -8,
              color: '',
            });
          })
        }
      >
        加一段文字
      </Button>
    </Section>
  );
}
/** 試算表貼過來的：標題、內文、小標、下面的小字 */
export function parseBatch(raw: string, room: number): Partial<Card>[] {
  return raw
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .slice(0, Math.max(0, room))
    .map((l) => {
      const [name = '', body = '', tag = '', foot = ''] = l.split('\t').map((v) => v.trim());
      return {
        name: name.slice(0, LIMITS.name),
        body: markup(body.replace(/\\n|／／/g, '\n').slice(0, LIMITS.body)),
        tag: tag.slice(0, LIMITS.tag),
        foot: foot.slice(0, LIMITS.foot),
      };
    });
}
export function CardTab({ card, setId }: { card: Card; setId: (id: string) => void }) {
  const cards = tool.use((d) => d.cards);
  const [paste, setPaste] = useState('');
  const list = parseBatch(paste, MAX_CARDS - cards.length);
  const { id } = card;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`${cards.length} 張卡片`} persistKey="evidence-cards:list">
        <F.Text label="這一疊的名字" hint="檔名用" maxLength={60} {...F.on('title')} />
        <PickList
          aria-label="卡片"
          data-testid="evidence-list"
          items={cards}
          selectedId={id}
          onSelect={setId}
          onItems={(fn) =>
            tool.edit((d) => {
              fn(d.cards);
              const left = new Set(d.cards.map((c) => c.id));
              d.board.items = d.board.items.filter((i) => i.kind !== 'card' || left.has(i.card));
            })
          }
          create={() =>
            makeCard({
              name: '新的線索',
              design: structuredClone(
                tool.now().cards.find((c) => c.id === id)?.design ?? card.design,
              ),
            })
          }
          name={cardTitle}
          meta={(c) => c.tag}
          max={MAX_CARDS}
          min={1}
          addLabel="加一張"
          removeLabel="拿掉"
        />
        <Button
          icon={<Copy />}
          disabled={cards.length >= MAX_CARDS}
          onClick={() => {
            const copy = { ...structuredClone(card), id: newId() };
            tool.edit((d) => {
              d.cards.splice(d.cards.findIndex((c) => c.id === id) + 1, 0, copy);
            });
            setId(copy.id);
          }}
        >
          複製這一張
        </Button>
      </Section>
      <Section title="正面的字" persistKey="evidence-cards:text">
        <F.Text
          label="標題上面的小字"
          maxLength={LIMITS.tag}
          placeholder="線索 01"
          {...onCard(id, 'tag')}
        />
        <F.Text
          label="標題"
          hint="可以換行。"
          rows={2}
          maxLength={LIMITS.name}
          testId="evidence-name"
          {...onCard(id, 'name')}
        />
        <BodyField card={card} side="body" />
        <F.Text
          label="最下面的小字"
          maxLength={LIMITS.foot}
          placeholder="在哪裡找到、誰的牌"
          {...onCard(id, 'foot')}
        />
      </Section>
      <Section title="放自己的圖" persistKey="evidence-cards:photo">
        <DocImage
          assets={assets}
          library="item"
          value={card.photo}
          maxSide={1600}
          onChange={(v) =>
            editCard(id, (c) => {
              /* 橫的卡，標題下面只剩一長條，第一次放圖時先放左邊 */
              const [w, h] = sizeOf(c.design);
              if (!c.photo && v && c.photoAt === 'top' && w > h) c.photoAt = 'left';
              c.photo = v;
            })
          }
        />
        {card.photo ? (
          <>
            <F.Pick<PhotoId>
              label="放在哪裡"
              options={PHOTOS.map((value) => ({ value, label: PHOTO_LABEL[value] }))}
              {...onCard(id, 'photoAt')}
            />
            {card.photoAt === 'top' || card.photoAt === 'left' || card.photoAt === 'right' ? (
              <F.Slide label="圖佔多大" unit="%" min={15} max={75} {...onCard(id, 'photoSize')} />
            ) : null}
          </>
        ) : null}
      </Section>
      <Section title="背面" persistKey="evidence-cards:back">
        <F.Pick<BackId>
          label="背面放什麼"
          testId="evidence-back"
          options={BACKS.map((value) => ({ value, label: BACK_LABEL[value] }))}
          {...onCard(id, 'back')}
        />
        {card.back === 'emblem' || card.back === 'text' ? (
          <F.Text
            label="背面的標題"
            hint="例如地點，還沒翻開時看得到的字。"
            rows={2}
            maxLength={LIMITS.name}
            testId="evidence-back-name"
            {...onCard(id, 'backName')}
          />
        ) : null}
        {card.back === 'text' ? <BodyField card={card} side="backBody" /> : null}
        {card.back === 'image' ? (
          <DocImage
            assets={assets}
            library="item"
            value={card.backPhoto}
            maxSide={1600}
            onChange={(v) =>
              editCard(id, (c) => {
                c.backPhoto = v;
              })
            }
          />
        ) : null}
        <Button
          wrap
          disabled={cards.length < 2}
          onClick={() =>
            tool.edit((d) => {
              for (const c of d.cards) {
                c.back = card.back;
                c.backPhoto = card.backPhoto;
                if (c.id !== id) c.backName = card.backName;
              }
            })
          }
        >
          每一張都用這種背面
        </Button>
      </Section>
      <Labels card={card} />
      <Section title="貼上一整批" defaultOpen={false} persistKey="evidence-cards:batch">
        <Field
          label="從試算表貼過來"
          hint="一行一張，欄位依序是標題、內文、標題上面的小字、最下面的小字。內文換行打「／／」，重點打「*重點*」。新的卡用目前這張的外觀。"
        >
          <TextArea
            rows={4}
            value={paste}
            data-testid="evidence-paste"
            onChange={(e) => setPaste(e.target.value)}
          />
        </Field>
        <Button
          icon={<ClipboardPaste />}
          disabled={!list.length}
          onClick={() => {
            tool.edit((d) => {
              d.cards.push(
                ...list.map((c) =>
                  makeCard({
                    ...c,
                    back: card.back,
                    backPhoto: card.backPhoto,
                    design: structuredClone(card.design),
                  }),
                ),
              );
            });
            setPaste('');
          }}
        >
          {list.length ? `加 ${list.length} 張` : '加進來'}
        </Button>
      </Section>
      <p className="m-0 text-sm text-muted">{S.localNote}</p>
    </div>
  );
}
