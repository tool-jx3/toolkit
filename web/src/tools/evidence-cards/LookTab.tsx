/** 外觀分頁：主題、每一種零件（都可以交給主題）、顏色、強弱、大小、存起來重複用 */
import { Bookmark, Images, Layers, RotateCcw, Shuffle, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { kmeansPalette, loadImage, regionPixels } from '@/core/image';
import {
  Button,
  Dialog,
  Field,
  ImageDrop,
  Section,
  Segmented,
  Select,
  TextInput,
  useToast,
} from '@/ui';
import { TONE_KEYS, type Tones } from './art/pen';
import { editCard, F, fitItems, onDesign } from './bind';
import type { Photos } from './face';
import {
  AUTO,
  type Design,
  lookOf,
  nearThemes,
  PART_KEYS,
  type PartKey,
  SIDE_MAX,
  SIDE_MIN,
  SIZE_IDS,
  SIZES,
  SLIDES,
  type SlideKey,
  sizeOf,
  tonesFromPalette,
  tonesOf,
} from './look';
import { type Card, type CardsDoc, MAX_SAVED, newId, tool } from './model';
import { PART_OPTIONS, partName } from './options';
import { PART_LABEL, SLIDE_LABEL, TONE_LABEL } from './strings';
import { type DesignChoice, DesignChoices } from './Thumb';
import { THEME_GROUPS, THEMES, themeOf } from './themes';

const setDesign = (id: string, fn: (d: Design) => void): void => editCard(id, (c) => fn(c.design));
const blank = { ground: '', panel: '', metal: '', second: '', ink: '', accent: '' };

function ThemePicker({ card, photos }: { card: Card; photos: Photos }) {
  const d = card.design;
  const [group, setGroup] = useState(themeOf(d.theme).group);
  const choices = useMemo<DesignChoice[]>(
    () =>
      THEMES.filter((t) => t.group === group).map((t) => ({
        value: t.id,
        label: t.name,
        design: { ...d, theme: t.id },
      })),
    [d, group],
  );
  return (
    <Section title={`主題：${themeOf(d.theme).name}`} persistKey="evidence-cards:theme">
      <Field label="種類">
        <Select
          value={`${group}`}
          onValueChange={(v) => setGroup(Number(v))}
          options={THEME_GROUPS.map((label, i) => ({ value: `${i}`, label }))}
          data-testid="evidence-theme-group"
        />
      </Field>
      <DesignChoices
        card={card}
        choices={choices}
        value={d.theme}
        photos={photos}
        label="主題"
        testId="evidence-themes"
        onPick={(c) =>
          setDesign(card.id, (q) => {
            q.theme = c.value;
          })
        }
      />
      <div className="flex min-w-0 flex-wrap items-end gap-2">
        <div className="min-w-32 flex-1">
          <F.Num label="花樣編號" min={0} max={999999} {...onDesign(card.id, 'seed')} />
        </div>
        <Button
          icon={<Shuffle />}
          data-testid="evidence-shuffle"
          onClick={() =>
            setDesign(card.id, (q) => {
              q.seed = 1 + Math.floor(Math.random() * 99999);
            })
          }
        >
          換一種花樣
        </Button>
      </div>
      <p className="m-0 text-sm text-muted">
        編號 0 是主題的標準樣子。換編號只會換掉下面還沒指定的零件。
      </p>
    </Section>
  );
}
function PartRow({ card, part, photos }: { card: Card; part: PartKey; photos: Photos }) {
  const d = card.design;
  const [open, setOpen] = useState(false);
  const look = useMemo(() => lookOf({ ...d, [part]: AUTO }), [d, part]);
  const auto = `交給主題（${partName(part, look[part])}）`;
  const options = [{ value: AUTO as string, label: auto }, ...PART_OPTIONS[part]];
  const put = (v: string) =>
    setDesign(card.id, (q) => {
      (q as unknown as Record<string, unknown>)[part] = v;
    });
  const choices = useMemo<DesignChoice[]>(
    () =>
      open
        ? [{ value: AUTO, label: '交給主題' }, ...PART_OPTIONS[part]].map((o) => ({
            ...o,
            design: { ...d, [part]: o.value } as Design,
          }))
        : [],
    [open, d, part],
  );
  return (
    <Field label={PART_LABEL[part]}>
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1">
          <Select
            value={d[part] as string}
            onValueChange={put}
            options={options}
            aria-label={PART_LABEL[part]}
            data-testid={`evidence-part-${part}`}
          />
        </div>
        <Dialog
          open={open}
          onOpenChange={setOpen}
          size="xl"
          title={`比較${PART_LABEL[part]}`}
          description="用這張卡把每一種都畫出來，按一下就換上。"
          trigger={
            <Button
              size="sm"
              aria-label={`比較${PART_LABEL[part]}`}
              data-testid={`evidence-compare-${part}`}
            >
              比較
            </Button>
          }
        >
          <DesignChoices
            card={card}
            choices={choices}
            value={d[part] as string}
            photos={photos}
            label={PART_LABEL[part]}
            min={150}
            testId="evidence-compare"
            onPick={(c) => {
              put(c.value);
              setOpen(false);
            }}
          />
        </Dialog>
      </div>
    </Field>
  );
}
function Colors({ card, photos }: { card: Card; photos: Photos }) {
  const d = card.design;
  const toast = useToast();
  const [near, setNear] = useState<Tones | null>(null);
  const fromImage = async (img: { source: CanvasImageSource; width: number; height: number }) => {
    const colors = kmeansPalette(
      regionPixels(img.source, img, { x: 0, y: 0, width: img.width, height: img.height }),
      6,
    );
    const list = colors
      .map((c) => ({ hex: c.color, share: c.share }))
      .sort((a, b) => b.share - a.share);
    const tones = tonesFromPalette(list);
    if (!tones) return toast({ title: '這張圖沒有可以用的顏色', tone: 'warning' });
    setNear(tones);
    setDesign(card.id, (q) => {
      q.main = '';
      q.tones = { ...tones };
    });
  };
  const photo = photos(card.photo?.id);
  const choices = useMemo<DesignChoice[]>(
    () =>
      near
        ? nearThemes(near, 6).flatMap((t) => [
            { value: t.id, label: t.name, design: { ...d, theme: t.id } },
          ])
        : [],
    [near, d],
  );
  const custom = !!d.main || TONE_KEYS.some((k) => d.tones[k]);
  return (
    <Section title="顏色" persistKey="evidence-cards:colors">
      <F.Color
        label="主色"
        hint="改了主色，整組顏色會跟著轉過去。"
        get={(q: CardsDoc) => {
          const v = q.cards.find((c) => c.id === card.id)?.design ?? d;
          return v.main || themeOf(v.theme).tones.metal;
        }}
        set={(q, v) => {
          onDesign(card.id, 'main').set(q, v);
          onDesign(card.id, 'tones').set(q, { ...blank });
        }}
      />
      <details className="min-w-0">
        <summary className="cursor-pointer text-sm">一個一個改</summary>
        <div className="mt-3 flex min-w-0 flex-col gap-3">
          {TONE_KEYS.map((k) => (
            <F.Color
              key={k}
              label={TONE_LABEL[k]}
              get={(q: CardsDoc) => tonesOf(q.cards.find((c) => c.id === card.id)?.design ?? d)[k]}
              set={(q, v) => {
                onDesign(card.id, 'tones').get(q)[k] = v;
              }}
            />
          ))}
        </div>
      </details>
      <Button
        icon={<RotateCcw />}
        disabled={!custom}
        onClick={() =>
          setDesign(card.id, (q) => {
            q.main = '';
            q.tones = { ...blank };
          })
        }
      >
        回到主題的顏色
      </Button>
      <Field label="照一張圖配色" hint="從圖裡抓主要的顏色，並找出顏色接近的主題。圖不會存進卡片。">
        <div className="flex min-w-0 flex-col gap-2">
          {photo ? (
            <Button icon={<Images />} onClick={() => void fromImage(photo)}>
              用這張卡的圖配色
            </Button>
          ) : null}
          <ImageDrop
            compact
            paste="focus"
            library="photo"
            label="拖放圖片"
            onFiles={async (files) => {
              const file = files[0];
              if (!file) return;
              try {
                const b = await loadImage(file);
                await fromImage({ source: b, width: b.width, height: b.height });
              } catch {
                toast({ title: `讀不了「${file.name}」`, tone: 'danger' });
              }
            }}
          />
        </div>
      </Field>
      {choices.length ? (
        <DesignChoices
          card={card}
          choices={choices}
          value={d.theme}
          photos={photos}
          label="顏色接近的主題"
          testId="evidence-near"
          onPick={(c) =>
            setDesign(card.id, (q) => {
              q.theme = c.value;
            })
          }
        />
      ) : null}
    </Section>
  );
}
const SLIDE_GROUPS: readonly SlideKey[] = [
  'fine',
  'rich',
  'orn',
  'band',
  'groundPower',
  'groundSize',
  'centrePower',
  'centreSize',
  'scenePower',
  'texturePower',
  'gradientPower',
  'scatterPower',
  'vignette',
];
function Saves({ card, photos }: { card: Card; photos: Photos }) {
  const saved = tool.use((d) => d.saved);
  const count = tool.use((d) => d.cards.length);
  const [name, setName] = useState('');
  const [keep, setKeep] = useState<'all' | 'size'>('all');
  const choices = useMemo<DesignChoice[]>(
    () => saved.map((s) => ({ value: s.id, label: s.name || '沒有名字', design: s.design })),
    [saved],
  );
  const onto = (c: Card, d: CardsDoc, next: Design) => {
    const { size, w, h } = c.design;
    c.design = { ...structuredClone(next), ...(keep === 'size' ? { size, w, h } : {}) };
    fitItems(d, c, sizeOf(c.design));
  };
  return (
    <Section title="一次套用、存起來" persistKey="evidence-cards:saves">
      <Segmented<'all' | 'size'>
        aria-label="套用的範圍"
        fullWidth
        value={keep}
        onValueChange={setKeep}
        options={[
          { value: 'all', label: '連大小一起' },
          { value: 'size', label: '各自的大小不變' },
        ]}
      />
      <Button
        icon={<Layers />}
        wrap
        disabled={count < 2}
        data-testid="evidence-apply-all"
        onClick={() =>
          tool.edit((d) => {
            for (const c of d.cards) if (c.id !== card.id) onto(c, d, card.design);
          })
        }
      >
        這張的外觀套用到全部 {count} 張
      </Button>
      <Field label="存成我的外觀" hint="和這份專案一起存。">
        <div className="flex min-w-0 gap-2">
          <TextInput
            value={name}
            maxLength={30}
            placeholder="名字"
            aria-label="外觀的名字"
            onChange={(e) => setName(e.target.value)}
          />
          <Button
            icon={<Bookmark />}
            disabled={saved.length >= MAX_SAVED}
            data-testid="evidence-save"
            onClick={() => {
              tool.edit((d) => {
                d.saved.push({
                  id: newId(),
                  name: name.trim() || themeOf(card.design.theme).name,
                  design: structuredClone(card.design),
                });
              });
              setName('');
            }}
          >
            存
          </Button>
        </div>
      </Field>
      {choices.length ? (
        <DesignChoices
          card={card}
          choices={choices}
          value={null}
          photos={photos}
          label="我的外觀"
          testId="evidence-saved"
          onPick={(s) =>
            tool.edit((d) => {
              const c = d.cards.find((v) => v.id === card.id);
              if (c) onto(c, d, s.design);
            })
          }
          after={(s) => (
            <Button
              size="sm"
              icon={<Trash2 />}
              aria-label={`刪掉${s.label}`}
              onClick={() =>
                tool.edit((d) => {
                  d.saved = d.saved.filter((v) => v.id !== s.value);
                })
              }
            >
              刪掉
            </Button>
          )}
        />
      ) : null}
    </Section>
  );
}
export function LookTab({ card, photos }: { card: Card; photos: Photos }) {
  const { id, design } = card;
  const fixed = PART_KEYS.filter((k) => design[k] !== AUTO).length;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ThemePicker card={card} photos={photos} />
      <Section
        title="零件"
        description="每一項都可以交給主題，也可以自己指定。"
        persistKey="evidence-cards:parts"
        actions={
          <Button
            size="sm"
            icon={<RotateCcw />}
            disabled={!fixed}
            onClick={() =>
              setDesign(id, (q) => {
                for (const k of PART_KEYS) (q as unknown as Record<string, unknown>)[k] = AUTO;
              })
            }
          >
            全部交給主題
          </Button>
        }
      >
        {PART_KEYS.map((k) => (
          <PartRow key={k} card={card} part={k} photos={photos} />
        ))}
      </Section>
      <Section title="強弱" defaultOpen={false} persistKey="evidence-cards:power">
        {SLIDE_GROUPS.map((k) => (
          <F.Slide
            key={k}
            label={SLIDE_LABEL[k]}
            unit="%"
            min={SLIDES[k][1]}
            max={SLIDES[k][2]}
            {...onDesign(id, k)}
          />
        ))}
      </Section>
      <Colors card={card} photos={photos} />
      <Section title="大小" persistKey="evidence-cards:size">
        <F.Pick
          label="卡片大小"
          testId="evidence-size"
          get={onDesign(id, 'size').get}
          set={(d, v) => {
            onDesign(id, 'size').set(d, v);
            fitItems(
              d,
              card,
              sizeOf(
                onDesign(id, 'size').get(d) === 'custom'
                  ? { ...card.design, size: 'custom' }
                  : { ...card.design, size: v },
              ),
            );
          }}
          options={SIZE_IDS.map((value) => ({
            value,
            label: SIZES[value][0],
            description:
              value === 'custom'
                ? '自己填寬高'
                : `${SIZES[value][1]} × ${SIZES[value][2]} px，印出來 ${SIZES[value][3]} × ${SIZES[value][4]} mm`,
          }))}
        />
        {design.size === 'custom' ? (
          <>
            <F.Num
              label="寬"
              unit="px"
              min={SIDE_MIN}
              max={SIDE_MAX}
              get={onDesign(id, 'w').get}
              set={(d, v) => {
                onDesign(id, 'w').set(d, v);
                fitItems(d, card, [v, design.h]);
              }}
            />
            <F.Num
              label="高"
              unit="px"
              min={SIDE_MIN}
              max={SIDE_MAX}
              get={onDesign(id, 'h').get}
              set={(d, v) => {
                onDesign(id, 'h').set(d, v);
                fitItems(d, card, [design.w, v]);
              }}
            />
          </>
        ) : null}
        <F.Slide label="圓角" min={0} max={120} {...onDesign(id, 'radius')} />
      </Section>
      <Saves card={card} photos={photos} />
    </div>
  );
}
