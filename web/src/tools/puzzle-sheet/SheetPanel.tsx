/** 設定欄的「紙面」：標題與說明、配色與紙質、字型與線條 */
import { Shuffle } from 'lucide-react';
import { PAPER_TEXTURE_IDS, type PaperTextureId } from '@/core/paperTexture';
import { Button, Field, FontPicker, Section, Select, Show, ThumbChoice, Toggle } from '@/ui';
import { SizeField, TextField } from './fields';
import { TEXT_MAX, THEME_IDS, type ThemeId, TITLE_MAX } from './model';
import { edit, step, useDoc } from './store';
import { S } from './strings';
import { THEMES } from './themes';

/** 配色的縮圖：紙、格子、一個圈起來的字 */
function drawTheme(ctx: CanvasRenderingContext2D, id: ThemeId): void {
  const c = THEMES[id];
  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, 144, 72);
  ctx.fillStyle = c.cell;
  ctx.fillRect(36, 12, 72, 48);
  ctx.beginPath();
  ctx.arc(72, 36, 17, 0, Math.PI * 2);
  ctx.fillStyle = c.tint;
  ctx.fill();
  ctx.beginPath();
  for (const x of [36, 54, 90, 108]) {
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 60);
  }
  for (const y of [12, 60]) {
    ctx.moveTo(36, y);
    ctx.lineTo(108, y);
  }
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '700 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.accent;
  ctx.fillText('7', 72, 38);
}

export function SheetPanel() {
  const d = useDoc((s) => s.data);
  const { look } = d;
  return (
    <>
      <Section title={S.look.textTitle} persistKey="puzzle-sheet:text">
        <Field label={S.look.title}>
          <TextField
            value={d.title}
            max={TITLE_MAX}
            onChange={(v) =>
              edit((x) => {
                x.title = v;
              })
            }
            data-testid="sheet-title"
          />
        </Field>
        <Field label={S.look.note} hint={S.look.noteHint}>
          <TextField
            value={d.note}
            max={TEXT_MAX}
            rows={3}
            onChange={(v) =>
              edit((x) => {
                x.note = v;
              })
            }
          />
        </Field>
        <Field label={S.look.rule} layout="inline">
          <Toggle
            checked={d.rule}
            onCheckedChange={(v) =>
              step((x) => {
                x.rule = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title={S.look.paperTitle} persistKey="puzzle-sheet:paper">
        <Field label={S.look.theme}>
          <ThumbChoice<ThemeId>
            value={look.theme}
            onValueChange={(v) =>
              step((x) => {
                x.look.theme = v;
              })
            }
            options={THEME_IDS.map((v) => ({ value: v, label: S.look.themes[v] }))}
            draw={drawTheme}
            thumbWidth={144}
            thumbHeight={72}
            minItemWidth={74}
          />
        </Field>
        <Field label={S.look.texture}>
          <Select<PaperTextureId>
            value={look.texture}
            onValueChange={(v) =>
              step((x) => {
                x.look.texture = v;
              })
            }
            options={PAPER_TEXTURE_IDS.map((v) => ({ value: v, label: S.look.textures[v] }))}
          />
        </Field>
        <SizeField
          label={S.look.wear}
          value={look.wear}
          min={0}
          max={100}
          onChange={(v) =>
            edit((x) => {
              x.look.wear = v;
            })
          }
        />
        <Show when={look.wear > 0}>
          <Button
            size="sm"
            className="self-start"
            icon={<Shuffle />}
            onClick={() =>
              step((x) => {
                x.look.wearSeed = (x.look.wearSeed % 9999) + 1;
              })
            }
          >
            {S.look.wearNext}
          </Button>
        </Show>
      </Section>
      <Section title={S.look.lineTitle} persistKey="puzzle-sheet:fonts">
        <Field label={S.look.titleFont}>
          <FontPicker
            value={look.titleFont}
            previewText={S.look.fontPreview}
            onChange={(v) =>
              step((x) => {
                x.look.titleFont = { ...v };
              })
            }
          />
        </Field>
        <Field label={S.look.bodyFont}>
          <FontPicker
            value={look.bodyFont}
            previewText={S.look.fontPreview}
            onChange={(v) =>
              step((x) => {
                x.look.bodyFont = { ...v };
              })
            }
          />
        </Field>
        <SizeField
          label={S.look.line}
          value={look.line}
          min={0.5}
          max={2.5}
          step={0.1}
          unit="×"
          onChange={(v) =>
            edit((x) => {
              x.look.line = v;
            })
          }
        />
        <Show when={d.kind === 'words'}>
          <Field label={S.look.grid} layout="inline">
            <Toggle
              checked={look.grid}
              onCheckedChange={(v) =>
                step((x) => {
                  x.look.grid = v;
                })
              }
            />
          </Field>
        </Show>
      </Section>
    </>
  );
}
