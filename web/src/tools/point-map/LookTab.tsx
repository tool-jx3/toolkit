/** 「外觀」分頁：標題、風格、配色、自己改的顏色、字型、玩家版的編號（規格 F30～F32、F42） */
import { useCallback, useMemo } from 'react';
import {
  Button,
  ColorField,
  Field,
  FieldRow,
  FontPicker,
  GestureScope,
  Section,
  Segmented,
  ThumbChoice,
} from '@/ui';
import { canvasMeasurer, drawPage } from './draw/page';
import { planPage } from './draw/plan';
import { editionOf } from './edition';
import { SliderField, Switch, TextField } from './fields';
import {
  blankDoc,
  COLOR_KEYS,
  type Doc,
  LIMITS,
  type Look,
  NAME_SIZE,
  newPlace,
  newRoute,
  STYLES,
  type StyleId,
} from './model';
import { edit, gesture, useDoc } from './store';
import { S } from './strings';
import { colorsOf, nameFontOf, paletteOf, STYLE_SPECS, textFontOf } from './themes';

const T = S.look;
const patch = (v: Partial<Look>) =>
  edit((d) => {
    Object.assign(d.look, v);
  });

/** 縮圖用的小地圖：兩個地點和一條路 */
const MINI = { w: 440, h: 300 };
function miniDoc(look: Look): Doc {
  const d = blankDoc('');
  const page = d.pages[0];
  Object.assign(page, MINI);
  page.places = [
    newPlace({ id: 'a', name: S.look.thumb[0], x: 36, y: 44, w: 160, h: 96, tone: 1 }),
    newPlace({
      id: 'b',
      name: S.look.thumb[1],
      x: 240,
      y: 160,
      w: 164,
      h: 100,
      shape: 'ellipse',
      tone: 2,
    }),
  ];
  d.routes = [newRoute('a', 'b', { id: 'r', kind: 'door' })];
  d.playerNo = 'none';
  d.look = { ...look, heading: false, nameSize: 32, weight: 1.3 };
  return d;
}

function StyleThumbs({ look }: { look: Look }) {
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, style: StyleId) => {
      const k = ctx.canvas.width / MINI.w;
      const ed = editionOf(miniDoc({ ...look, style, colors: {} }), 'player');
      const plan = planPage(ed, ed.pages[0], canvasMeasurer(ctx, ed.look));
      ctx.scale(k, k);
      drawPage(ctx, ed.look, plan, { k, ground: true, images: new Map() });
    },
    [look],
  );
  return (
    <ThumbChoice
      aria-label={T.style}
      value={look.style}
      onValueChange={(style) => patch({ style, colors: {} })}
      options={STYLES.map((v) => ({ value: v, label: S.styles[v] }))}
      draw={draw}
      thumbWidth={264}
      thumbHeight={180}
      minItemWidth={104}
      frames={1}
    />
  );
}

function Palettes({ look }: { look: Look }) {
  const cur = paletteOf(look).id;
  return (
    <Field label={T.palette}>
      <Segmented
        columns={2}
        value={cur}
        onValueChange={(id) =>
          patch({ palette: { ...look.palette, [look.style]: id }, colors: {} })
        }
        options={STYLE_SPECS[look.style].palettes.map((p) => ({
          value: p.id,
          ariaLabel: p.name,
          label: (
            <span className="inline-flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="inline-flex h-4 w-12 shrink-0 overflow-hidden rounded-sm border border-border-strong"
              >
                {[p.ground, p.fills[1], p.fills[2], p.route, p.accent].map((c, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: 固定五格
                  <span key={i} className="flex-1" style={{ background: c }} />
                ))}
              </span>
              {p.name}
            </span>
          ),
        }))}
      />
    </Field>
  );
}

export function LookTab() {
  const doc = useDoc((s) => s.data);
  const { look } = doc;
  const c = useMemo(() => colorsOf(look), [look]);
  const changed = COLOR_KEYS.filter((k) => look.colors[k]).length;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={T.title} fixed>
        <TextField
          aria-label={T.title}
          value={doc.title}
          max={LIMITS.title}
          placeholder={T.titlePlaceholder}
          onChange={(title) =>
            edit((d) => {
              d.title = title;
            })
          }
          data-testid="map-title"
        />
        <Switch
          label={T.heading}
          checked={look.heading}
          onChange={(heading) => patch({ heading })}
        />
      </Section>
      <Section title={T.style} fixed>
        <StyleThumbs look={look} />
        <Palettes look={look} />
      </Section>
      <Section
        title={T.colors}
        persistKey="point-map:colors"
        defaultOpen={false}
        summary={changed ? T.colorsOn(changed) : undefined}
      >
        <GestureScope gesture={gesture}>
          <FieldRow columns={2}>
            {COLOR_KEYS.map((k) => (
              <Field key={k} label={T.colorKeys[k]}>
                <ColorField
                  value={c[k]}
                  onChange={(v) => patch({ colors: { ...look.colors, [k]: v.slice(0, 7) } })}
                />
              </Field>
            ))}
          </FieldRow>
        </GestureScope>
        <Button
          size="sm"
          className="self-start"
          disabled={!changed}
          onClick={() => patch({ colors: {} })}
        >
          {T.colorsReset}
        </Button>
      </Section>
      <Section title={T.fonts} persistKey="point-map:fonts" defaultOpen={false}>
        <Field label={T.nameFont}>
          <FontPicker
            value={nameFontOf(look)}
            onChange={(nameFont) => patch({ nameFont })}
            previewText={doc.title || S.look.thumb[0]}
          />
        </Field>
        <Field label={T.textFont}>
          <FontPicker
            value={textFontOf(look)}
            onChange={(textFont) => patch({ textFont })}
            previewText={S.look.thumb[1]}
          />
        </Field>
        <Button
          size="sm"
          className="self-start"
          disabled={!look.nameFont && !look.textFont}
          onClick={() => patch({ nameFont: null, textFont: null })}
        >
          {T.fontReset}
        </Button>
        <SliderField
          label={T.nameSize}
          value={look.nameSize}
          min={NAME_SIZE.min}
          max={NAME_SIZE.max}
          unit="px"
          onChange={(nameSize) => patch({ nameSize })}
        />
        <SliderField
          label={T.weight}
          value={Math.round(look.weight * 100)}
          min={50}
          max={200}
          step={10}
          unit="%"
          onChange={(v) => patch({ weight: v / 100 })}
        />
      </Section>
      <Section title={T.player} fixed>
        <Field label={T.playerNo} hint={T.playerNoHint}>
          <Segmented
            value={doc.playerNo}
            onValueChange={(v) =>
              edit((d) => {
                d.playerNo = v;
              })
            }
            options={[
              { value: 'renumber', label: T.renumber },
              { value: 'none', label: T.noneNo },
            ]}
          />
        </Field>
      </Section>
    </div>
  );
}
