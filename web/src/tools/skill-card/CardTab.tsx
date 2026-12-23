/** 「卡片」分頁（規格 F10～F31）：基本資料、特徵、立繪、角色圖示、數值、消耗與抗性、版面 */
import { Crosshair, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { addImageFile, useAssetImage } from '@/core/assets';
import {
  Button,
  ColorField,
  Field,
  FieldRow,
  GestureScope,
  IconButton,
  ImageDrop,
  ImageFrameDialog,
  Notice,
  Section,
  Segmented,
  Slider,
  TextInput,
  useToast,
} from '@/ui';
import { IconPicker } from './IconPicker';
import {
  ATTACK_TYPES,
  ATTR_IDS,
  CARD_KINDS,
  type Card,
  cleanRatio,
  currentCard,
  GRADE_UI_CLASSES,
  GRADES,
  type Grade,
  LAYOUTS,
  LEN,
  RANGE,
  resistGrade,
  SIZE,
  TRAIT_LIMIT,
} from './model';
import { NumF, TextF } from './parts';
import { PORTRAIT_ASPECT } from './render';
import { assets, gesture, updateCard, useDoc, useUi } from './store';
import { S } from './strings';

/** 倍率：兩位小數（0～9.99） */
const RATIO_DIGITS = 2;

const useCard = (): Card => useDoc((s) => currentCard(s.data));

function TierBadge({ value }: { value: number }) {
  const t = resistGrade(value);
  return <span className={`text-xs font-bold ${GRADE_UI_CLASSES[t]}`}>{S.resist[t]}</span>;
}

function Basics() {
  const c = useCard();
  return (
    <Section title={S.card.basics} persistKey="skill-card:basics">
      <Field label={S.card.kind}>
        <Segmented
          value={c.kind}
          onValueChange={(v) =>
            updateCard((x) => {
              x.kind = v;
            })
          }
          options={CARD_KINDS.map((k) => ({ value: k, label: S.card.kinds[k] }))}
          fullWidth
        />
      </Field>
      <TextF
        label={S.card.name}
        value={c.name}
        max={LEN.cardName}
        onChange={(v) =>
          updateCard((x) => {
            x.name = v;
          })
        }
      />
      <TextF
        label={S.card.title}
        value={c.title}
        max={LEN.title}
        onChange={(v) =>
          updateCard((x) => {
            x.title = v;
          })
        }
      />
      <Field label={S.card.color} hint={S.card.colorHint}>
        <GestureScope gesture={gesture}>
          <ColorField
            value={c.color}
            onChange={(v) =>
              updateCard((x) => {
                x.color = v.slice(0, 7);
              })
            }
          />
        </GestureScope>
      </Field>
      {c.kind === 'character' ? (
        <>
          <Field label={S.card.rarity}>
            <Segmented<string>
              value={String(c.rarity)}
              onValueChange={(v) =>
                updateCard((x) => {
                  x.rarity = Number(v) as 1 | 2 | 3;
                })
              }
              options={['1', '2', '3'].map((v) => ({
                value: v,
                label: '◆'.repeat(Number(v)),
                ariaLabel: v,
              }))}
              fullWidth
            />
          </Field>
          <Traits />
        </>
      ) : (
        <>
          <Field label={S.card.grade}>
            <Segmented<string>
              value={String(c.grade)}
              onValueChange={(v) =>
                updateCard((x) => {
                  x.grade = Number(v) as Grade;
                })
              }
              options={GRADES.map((g) => ({ value: String(g), label: S.card.gradeLabels[g] }))}
              fullWidth
            />
          </Field>
          <NumF
            label={S.card.mindCostField}
            value={c.mindCost}
            range={RANGE.mindCost}
            onChange={(v) =>
              updateCard((x) => {
                x.mindCost = v;
              })
            }
          />
        </>
      )}
    </Section>
  );
}

function Traits() {
  const c = useCard();
  const [text, setText] = useState('');
  const toast = useToast();
  const add = () => {
    const t = text
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, LEN.trait);
    if (!t) return;
    if (c.traits.some((x) => x.text === t)) {
      setText('');
      return;
    }
    if (c.traits.length >= TRAIT_LIMIT) {
      toast({ title: S.card.traitFull(TRAIT_LIMIT), tone: 'warning' });
      return;
    }
    updateCard((x) => void x.traits.push({ text: t, crossed: false }));
    setText('');
  };
  return (
    <Field label={`${S.card.traits}（${c.traits.length}／${TRAIT_LIMIT}）`} hint={S.card.traitHint}>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 gap-1.5">
          <TextInput
            value={text}
            maxLength={LEN.trait}
            placeholder={S.card.traitPlaceholder}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                add();
              }
            }}
            className="min-w-0 flex-1"
          />
          <IconButton label={S.card.traitAdd} icon={<Plus />} variant="secondary" onClick={add} />
        </div>
        {c.traits.length ? (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label={S.card.traits}>
            {c.traits.map((t, i) => (
              <li
                key={t.text}
                className="flex items-center rounded-full border border-border bg-surface-2"
              >
                <button
                  type="button"
                  aria-pressed={t.crossed}
                  aria-label={S.card.traitCross(t.text)}
                  className={`rounded-l-full px-2.5 py-0.5 text-sm focus-visible:focus-ring ${t.crossed ? 'text-muted line-through' : ''}`}
                  onClick={() =>
                    updateCard((x) => {
                      x.traits[i].crossed = !x.traits[i].crossed;
                    })
                  }
                >
                  {t.text}
                </button>
                <IconButton
                  label={S.card.traitRemove(t.text)}
                  icon={<X />}
                  size="sm"
                  variant="ghost"
                  onClick={() => updateCard((x) => void x.traits.splice(i, 1))}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Field>
  );
}

function PortraitSection() {
  const c = useCard();
  const toast = useToast();
  const { bitmap: bmp, status } = useAssetImage(assets, c.portrait.id);
  const open = useUi((u) => u.frameOpen);
  const missing = status === 'missing';
  return (
    <Section title={S.card.portrait} persistKey="skill-card:portrait">
      <ImageDrop
        library="item"
        label={S.card.portraitDrop}
        hint={S.card.portraitHint}
        accept="image/png,image/jpeg,image/webp"
        compact
        paste="off"
        onFiles={async (files) => {
          const f = files[0];
          if (!f) return;
          try {
            const r = await addImageFile(assets, f, { maxSide: 2400 });
            updateCard((x) => {
              x.portrait = { id: r.ref.id, place: null };
            });
          } catch {
            toast({ title: S.assets.errors.unknown, description: f.name, tone: 'danger' });
          }
        }}
      />
      {c.portrait.id ? (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={<Crosshair />}
            disabled={!bmp}
            onClick={() => useUi.setState({ frameOpen: true })}
          >
            {S.card.portraitPlace}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 />}
            onClick={() =>
              updateCard((x) => {
                x.portrait = { id: null, place: null };
              })
            }
          >
            {S.card.portraitRemove}
          </Button>
        </div>
      ) : null}
      {missing ? <Notice tone="warning">{S.card.portraitMissing}</Notice> : null}
      <ImageFrameDialog
        open={open && !!bmp}
        onOpenChange={(o) => useUi.setState({ frameOpen: o })}
        image={bmp}
        aspect={PORTRAIT_ASPECT[c.layout]}
        initialPlacement={c.portrait.place}
        title={S.card.portraitFrameTitle}
        note={S.card.portraitFrameNote}
        onApply={(place) =>
          updateCard((x) => {
            x.portrait.place = place;
          })
        }
      />
    </Section>
  );
}

function IconSection() {
  const c = useCard();
  return (
    <Section title={S.card.icon} persistKey="skill-card:icon">
      <IconPicker
        label={S.card.icon}
        hint={S.card.iconHint}
        value={c.icon}
        color={c.color}
        onChange={(v) =>
          updateCard((x) => {
            x.icon = v;
          })
        }
        sources={['upload', 'mine', 'pack', 'shape']}
        packDirs={['sinner-icon']}
      />
    </Section>
  );
}

function StatsSection() {
  const c = useCard();
  const attrs = useDoc((s) => s.data.attrs);
  if (c.kind === 'ultimate')
    return (
      <Section title={S.card.costs} description={S.card.costsHint} persistKey="skill-card:costs">
        {ATTR_IDS.map((id, i) => (
          <FieldRow key={id} columns={2}>
            <NumF
              label={S.card.costOf(attrs[i].name)}
              value={c.costs[i]}
              range={RANGE.cost}
              onChange={(v) =>
                updateCard((x) => {
                  x.costs[i] = v;
                })
              }
            />
            <NumF
              label={S.card.attrResistOf(attrs[i].name)}
              value={c.attrResist[i]}
              range={RANGE.resist}
              step={0.1}
              precision={RATIO_DIGITS}
              labelSuffix={<TierBadge value={c.attrResist[i]} />}
              onChange={(v) =>
                updateCard((x) => {
                  x.attrResist[i] = cleanRatio(v);
                })
              }
            />
          </FieldRow>
        ))}
      </Section>
    );
  return (
    <Section title={S.card.stats} persistKey="skill-card:stats">
      <FieldRow columns={2}>
        <NumF
          label={S.card.speedMin}
          value={c.speedMin}
          range={RANGE.speed}
          onChange={(v) =>
            updateCard((x) => {
              x.speedMin = v;
            })
          }
        />
        <NumF
          label={S.card.speedMax}
          value={c.speedMax}
          range={RANGE.speed}
          onChange={(v) =>
            updateCard((x) => {
              x.speedMax = v;
            })
          }
        />
      </FieldRow>
      <FieldRow columns={2}>
        <NumF
          label={S.card.hp}
          value={c.hp}
          range={RANGE.hp}
          onChange={(v) =>
            updateCard((x) => {
              x.hp = v;
            })
          }
        />
        <NumF
          label={S.card.defense}
          value={c.defense}
          range={RANGE.defense}
          onChange={(v) =>
            updateCard((x) => {
              x.defense = v;
            })
          }
        />
      </FieldRow>
      <TextF
        label={S.card.stagger}
        hint={S.card.staggerHint}
        value={c.stagger}
        max={LEN.stagger}
        onChange={(v) =>
          updateCard((x) => {
            x.stagger = v;
          })
        }
      />
      <Field label={S.card.resist} hint={S.card.resistHint}>
        <FieldRow columns={3}>
          {ATTACK_TYPES.map((t, i) => (
            <NumF
              key={t}
              label={S.card.attack[t]}
              value={c.resist[i]}
              range={RANGE.resist}
              step={0.1}
              precision={RATIO_DIGITS}
              labelSuffix={<TierBadge value={c.resist[i]} />}
              onChange={(v) =>
                updateCard((x) => {
                  x.resist[i] = cleanRatio(v);
                })
              }
            />
          ))}
        </FieldRow>
      </Field>
    </Section>
  );
}

function LayoutSection() {
  const c = useCard();
  const vertical = c.layout === 'vertical';
  const size = vertical ? SIZE.width : SIZE.height;
  return (
    <Section title={S.card.layout} persistKey="skill-card:layout">
      <Field label={S.card.layoutKind} hint={S.card.layoutHint[c.layout]}>
        <Segmented
          value={c.layout}
          onValueChange={(v) =>
            updateCard((x) => {
              x.layout = v;
            })
          }
          options={LAYOUTS.map((l) => ({ value: l, label: S.card.layouts[l] }))}
          fullWidth
        />
      </Field>
      <Field label={vertical ? S.card.width : S.card.height}>
        <Slider
          value={vertical ? c.width : c.height}
          min={size.min}
          max={size.max}
          step={size.step}
          unit="px"
          onChange={gesture.live((v: number) =>
            updateCard((x) => {
              if (vertical) x.width = v;
              else x.height = v;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
    </Section>
  );
}

export function CardTab() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Basics />
      <PortraitSection />
      <StatsSection />
      <IconSection />
      <LayoutSection />
    </div>
  );
}
