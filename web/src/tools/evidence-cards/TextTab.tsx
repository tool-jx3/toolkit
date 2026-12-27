/** 文字分頁：排法、字型、大小、標題的裝飾 */
import { RotateCcw } from 'lucide-react';
import { Button, Field, FontPicker, Section } from '@/ui';
import { editCard, F, onDesign } from './bind';
import { ALIGNS, LAYOUTS, lookOf, SLIDES, TITLE_FX, VALIGNS } from './look';
import { type Card, cardText } from './model';
import { ALIGN_LABEL, FX_LABEL, LAYOUT_LABEL, SLIDE_LABEL, VALIGN_LABEL } from './strings';

function Font({ card, which }: { card: Card; which: 'titleFont' | 'bodyFont' }) {
  const own = card.design[which];
  const look = lookOf(card.design);
  return (
    <Field
      label={which === 'titleFont' ? '標題的字型' : '內文的字型'}
      hint={own ? undefined : '目前用主題的字型，換主題會跟著換。'}
    >
      <div className="flex min-w-0 flex-col gap-2">
        <FontPicker
          value={own ?? (which === 'titleFont' ? look.title : look.body)}
          previewText={cardText(card).slice(0, 8) || '線索'}
          onChange={(v) =>
            editCard(card.id, (c) => {
              c.design[which] = { ...v };
            })
          }
        />
        {own ? (
          <Button
            size="sm"
            icon={<RotateCcw />}
            onClick={() =>
              editCard(card.id, (c) => {
                c.design[which] = null;
              })
            }
          >
            回到主題的字型
          </Button>
        ) : null}
      </div>
    </Field>
  );
}
export function TextTab({ card }: { card: Card }) {
  const { id, design } = card;
  const look = lookOf(design);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="標題" persistKey="evidence-cards:title-style">
        <Font card={card} which="titleFont" />
        <F.Slide
          label={SLIDE_LABEL.titleSize}
          unit="%"
          min={SLIDES.titleSize[1]}
          max={SLIDES.titleSize[2]}
          {...onDesign(id, 'titleSize')}
        />
        <F.Pick
          label="裝飾"
          options={TITLE_FX.map((value) => ({ value, label: FX_LABEL[value] }))}
          {...onDesign(id, 'titleFx')}
        />
        <F.Switch label="字距拉開" {...onDesign(id, 'spaced')} />
        <F.Color
          label="標題的顏色"
          hint={design.titleInk ? undefined : '目前照底色自動挑看得清楚的。'}
          get={() => design.titleInk || look.tones.ink}
          set={(d, v) => {
            onDesign(id, 'titleInk').set(d, v);
          }}
        />
        {design.titleInk ? (
          <Button
            size="sm"
            icon={<RotateCcw />}
            onClick={() =>
              editCard(id, (c) => {
                c.design.titleInk = '';
              })
            }
          >
            回到自動
          </Button>
        ) : null}
      </Section>
      <Section title="內文" persistKey="evidence-cards:body-style">
        <Font card={card} which="bodyFont" />
        <F.Slide
          label={SLIDE_LABEL.bodySize}
          hint="放不下時會自動縮小。"
          unit="%"
          min={SLIDES.bodySize[1]}
          max={SLIDES.bodySize[2]}
          {...onDesign(id, 'bodySize')}
        />
        <F.Slide
          label={SLIDE_LABEL.leading}
          unit="%"
          min={SLIDES.leading[1]}
          max={SLIDES.leading[2]}
          {...onDesign(id, 'leading')}
        />
        <F.Pick
          label="對齊"
          options={ALIGNS.map((value) => ({ value, label: ALIGN_LABEL[value] }))}
          {...onDesign(id, 'align')}
        />
        <F.Seg
          label="上下位置"
          options={VALIGNS.map((value) => ({ value, label: VALIGN_LABEL[value] }))}
          {...onDesign(id, 'valign')}
        />
        <F.Seg
          label="排法"
          options={LAYOUTS.map((value) => ({ value, label: LAYOUT_LABEL[value] }))}
          {...onDesign(id, 'layout')}
        />
      </Section>
    </div>
  );
}
