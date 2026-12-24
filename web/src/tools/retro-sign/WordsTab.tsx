/** 「文字」分頁：店名、副標、小字、圖案、字型（字型沒有的字在這裡提醒）。 */
import {
  Field,
  FontPicker,
  Notice,
  Section,
  Segmented,
  Slider,
  TextArea,
  TextInput,
  ThumbChoice,
} from '@/ui';
import { glyphNote, latinFrom } from './fonts';
import { ICON_IDS, ICONS, type IconId } from './icons';
import { lampKeeper } from './lamps';
import {
  type Doc,
  type FontRef,
  type LetteringStyle,
  NAME_MAX,
  NOTE_ROWS,
  SUB_MAX,
  tidyNotes,
  WIDE,
} from './model';
import { docNow, type FontNote, gesture, step, tweak, useDoc, useSession } from './store';
import { S } from './strings';

const T = S.words;

function FontNotes({ note, testId }: { note: FontNote | null; testId: string }) {
  if (!note) return null;
  return (
    <Notice tone="warning">
      <div data-testid={testId}>
        {note.failed ? <p className="m-0">{T.failed(note.family)}</p> : null}
        {note.redrawn ? <p className="m-0">{T.redrawn(note.redrawn)}</p> : null}
        {note.bent ? <p className="m-0">{T.bent(note.bent)}</p> : null}
        {note.absent ? <p className="m-0">{T.absent(note.family)}</p> : null}
        {note.swapped.map((g) => (
          <p key={g.stand} className="m-0">
            {T.swapped(g.chars, g.stand)}
          </p>
        ))}
        {note.lost ? <p className="m-0">{T.lost(note.lost)}</p> : null}
      </div>
    </Notice>
  );
}

const TILE = '#efe6cf';
const INK = '#28405c';

/** 圖案的格子：白瓷底、藍色的圖（和琺瑯招牌同一種畫法） */
function drawTile(ctx: CanvasRenderingContext2D, id: IconId | 'none'): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = TILE;
  ctx.fillRect(0, 0, w, h);
  if (id === 'none') {
    ctx.strokeStyle = '#a99f88';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.7);
    ctx.lineTo(w * 0.7, h * 0.3);
    ctx.stroke();
    return;
  }
  ctx.translate(w * 0.14, h * 0.14);
  ctx.scale((w * 0.72) / 100, (h * 0.72) / 100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const m of ICONS[id].solid as readonly {
    f?: string;
    s?: string;
    w?: number;
    x?: boolean;
  }[]) {
    const c = m.x ? TILE : INK;
    if (m.f) {
      ctx.fillStyle = c;
      ctx.fill(new Path2D(m.f));
    }
    if (m.s) {
      ctx.strokeStyle = c;
      ctx.lineWidth = m.w ?? 6;
      ctx.stroke(new Path2D(m.s));
    }
  }
}

const ICON_OPTIONS: { value: IconId | 'none'; label: string }[] = [
  { value: 'none', label: T.noIcon },
  ...ICON_IDS.map((id) => ({ value: id, label: ICONS[id].name })),
];

const typed = (recipe: (d: Doc, v: string) => void) => ({
  onFocus: gesture.begin,
  onBlur: gesture.commit,
  onChange: (e: { target: { value: string } }) => {
    const v = e.target.value;
    tweak((d) => recipe(d, v));
  },
});

/** 改店名時，壞掉的燈跟著字走 */
const keeper = lampKeeper();

/** 字型欄位下面的說明：霓虹適合哪種字型、英數另外用哪個字型、字的寫法 */
function fontHint(font: FontRef, neon = false): string | undefined {
  const latin = latinFrom(font);
  const glyphs = glyphNote(font);
  return (
    [neon ? T.neonFont : '', latin ? T.latinFont(latin) : '', glyphs ? T.glyphs[glyphs] : ''].join(
      '',
    ) || undefined
  );
}

export function WordsTab() {
  const d = useDoc((s) => s.data);
  const notes = useSession((s) => s.notes);
  const look = d.looks[d.kind];
  const { font } = look;
  const neon = d.kind === 'neon';
  const each = d.kind === 'lantern' && d.looks.lantern.each;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Section title={T.title} fixed>
        <Field label={T.name} hint={T.nameHint}>
          <TextArea
            rows={2}
            value={d.name}
            maxLength={NAME_MAX}
            data-testid="sign-name"
            {...typed(keeper.rename)}
            onFocus={() => {
              gesture.begin();
              keeper.begin(docNow());
            }}
          />
        </Field>
        <Field label={T.sub} hint={each ? T.onlyName : undefined}>
          <TextInput
            value={d.sub}
            maxLength={SUB_MAX}
            placeholder={T.subHolder}
            disabled={each}
            {...typed((x, v) => {
              x.sub = v;
            })}
          />
        </Field>
        <Field label={T.notes} hint={d.kind === 'lantern' ? T.noNotes : T.notesHint}>
          <TextArea
            rows={NOTE_ROWS}
            value={d.notes}
            disabled={d.kind === 'lantern'}
            {...typed((x, v) => {
              x.notes = tidyNotes(v);
            })}
          />
        </Field>
      </Section>
      <Section title={T.fonts} fixed>
        <Field label={T.font} hint={fontHint(font, neon)}>
          <FontPicker
            value={font}
            previewText={d.name || undefined}
            onChange={(v) =>
              step((x) => {
                x.looks[x.kind].font = { source: v.source, family: v.family, weight: v.weight };
              })
            }
          />
        </Field>
        <FontNotes note={notes.name} testId="font-note" />
        <Field label={T.lettering} hint={neon ? T.letteringNeonHint : T.letteringHint}>
          <Segmented<LetteringStyle>
            value={look.lettering}
            onValueChange={(v) =>
              step((x) => {
                x.looks[x.kind].lettering = v;
              })
            }
            options={Object.entries(neon ? T.letteringsNeon : T.letterings).map(([v, label]) => ({
              value: v as LetteringStyle,
              label,
            }))}
          />
        </Field>
        {look.lettering !== 'font' ? (
          <Field label={T.bold} hint={T.boldHint}>
            <Slider
              value={look.bold}
              min={0}
              max={100}
              onChange={(v) =>
                tweak((x) => {
                  x.looks[x.kind].bold = v;
                })
              }
            />
          </Field>
        ) : null}
        <Field label={T.wide}>
          <Slider
            value={look.wide}
            min={WIDE.min}
            max={WIDE.max}
            step={5}
            valueText={(v) => `${v}%`}
            onChange={(v) =>
              tweak((x) => {
                x.looks[x.kind].wide = v;
              })
            }
          />
        </Field>
        <Field label={T.smallFont} hint={fontHint(d.smallFont)}>
          <FontPicker
            value={d.smallFont}
            previewText={d.sub || undefined}
            onChange={(v) =>
              step((x) => {
                x.smallFont = { source: v.source, family: v.family, weight: v.weight };
              })
            }
          />
        </Field>
        <FontNotes note={notes.small} testId="small-font-note" />
      </Section>
      <Section
        title={T.icon}
        persistKey="retro-sign:icon"
        summary={d.icon === 'none' ? T.noIcon : ICONS[d.icon].name}
      >
        <ThumbChoice<IconId | 'none'>
          aria-label={T.icon}
          options={ICON_OPTIONS}
          value={d.icon}
          onValueChange={(v) =>
            step((x) => {
              x.icon = v;
            })
          }
          draw={drawTile}
          thumbWidth={112}
          thumbHeight={112}
          minItemWidth={68}
        />
      </Section>
    </div>
  );
}
