/** 設定欄的「題目」：四種謎題各自的設定 */
import { Dices, Eraser, Expand, SquareStack, WandSparkles } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  Dialog,
  Field,
  FieldRow,
  ImageDrop,
  Notice,
  NumberInput,
  Section,
  Segmented,
  Select,
  Show,
  Toggle,
  useToast,
} from '@/ui';
import { SizeField, TextField } from './fields';
import { MAZE_GATES, MAZE_MAX, MAZE_MIN, type MazeGates } from './maze';
import {
  type Doc,
  LIST_MAX,
  MARK_MAX,
  MESSAGE_MAX,
  PICTURE_SOURCES,
  type PictureSource,
  SEED_MAX,
  SYMBOLS_MAX,
  WORD_SHOWS,
  type WordShow,
} from './model';
import { type NonogramPuzzle, PICTURE_MAX, PICTURE_MIN } from './nonogram';
import { PictureEditor, type PictureMarks } from './PictureEditor';
import { photoBits, resizeBits } from './picture';
import { photoFromImage, pixelText } from './pictureSource';
import { edit, gesture, nextSeed, step, useDoc } from './store';
import { S } from './strings';
import { type Level4, symbolsOf } from './sudoku';
import { GRID_MAX, GRID_MIN, type Level3, parseWords, WORDS_MAX } from './wordsearch';

const levels3 = ([1, 2, 3] as const).map((v) => ({ value: String(v), label: S.levels3[v] }));

function SeedField() {
  const seed = useDoc((s) => s.data.seed);
  return (
    <Field label={S.seed.label} hint={S.seed.hint}>
      <div className="flex items-center gap-2">
        <NumberInput
          value={seed}
          min={1}
          max={SEED_MAX}
          onChange={gesture.live((v: number) =>
            edit((d) => {
              d.seed = v;
            }),
          )}
          onCommit={gesture.commit}
        />
        <Button size="sm" icon={<Dices />} onClick={() => nextSeed()} data-testid="next-seed">
          {S.seed.next}
        </Button>
      </div>
    </Field>
  );
}

/* ---------- 找字 ---------- */

function WordsPanel() {
  const w = useDoc((s) => s.data.words);
  const rule = useDoc((s) => s.data.rule);
  const set = (recipe: (x: Doc['words']) => void) => step((d) => recipe(d.words));
  const type = (recipe: (x: Doc['words']) => void) => edit((d) => recipe(d.words));
  const { entries, issues } = parseWords(w.list, w.upper);
  const notes = [
    issues.short.length ? S.words.short(issues.short) : '',
    issues.repeated.length ? S.words.repeated(issues.repeated) : '',
    issues.over ? S.words.over(issues.over, WORDS_MAX) : '',
  ].filter(Boolean);
  return (
    <>
      <Section title={S.words.listTitle} persistKey="puzzle-sheet:list">
        <Field
          label={S.words.list}
          hint={S.words.listHint}
          labelSuffix={<span data-testid="word-count">{S.words.count(entries.length)}</span>}
        >
          <TextField
            value={w.list}
            max={LIST_MAX}
            rows={9}
            placeholder={S.words.listPlaceholder}
            onChange={(v) =>
              type((x) => {
                x.list = v;
              })
            }
            data-testid="word-list"
          />
        </Field>
        {notes.length ? (
          <Notice tone="warning">
            {notes.map((n) => (
              <span key={n} className="block break-words">
                {n}
              </span>
            ))}
          </Notice>
        ) : null}
        <Field label={S.words.show}>
          <Select<WordShow>
            value={w.show}
            onValueChange={(v) =>
              set((x) => {
                x.show = v;
              })
            }
            options={WORD_SHOWS.map((v) => ({ value: v, label: S.words.shows[v] }))}
          />
        </Field>
        <Field label={S.words.upper} layout="inline">
          <Toggle
            checked={w.upper}
            onCheckedChange={(v) =>
              set((x) => {
                x.upper = v;
              })
            }
          />
        </Field>
      </Section>
      <Section
        title={S.words.hidden}
        persistKey="puzzle-sheet:words-message"
        summary={w.message.trim()}
      >
        <Field label={S.words.message} hint={S.words.messageHint}>
          <TextField
            value={w.message}
            max={MESSAGE_MAX}
            placeholder={S.words.messagePlaceholder}
            onChange={(v) =>
              type((x) => {
                x.message = v;
              })
            }
            data-testid="words-message"
          />
        </Field>
        <Show when={!!w.message.trim()}>
          <Field
            label={S.words.tail}
            hint={
              w.tail === 'random' ? (rule ? S.words.tailHint : S.words.tailHintNoRule) : undefined
            }
          >
            <Segmented
              value={w.tail}
              onValueChange={(v) =>
                set((x) => {
                  x.tail = v;
                })
              }
              options={(['mark', 'random'] as const).map((v) => ({
                value: v,
                label: S.words.tails[v],
              }))}
            />
          </Field>
          <Show when={w.tail === 'mark'}>
            <Field label={S.words.mark}>
              <TextField
                value={w.mark}
                max={MARK_MAX}
                onChange={(v) =>
                  type((x) => {
                    x.mark = v;
                  })
                }
              />
            </Field>
          </Show>
        </Show>
      </Section>
      <Section title={S.words.layout} persistKey="puzzle-sheet:words-layout">
        <Field label={S.words.level} hint={S.words.levelHint[w.level]}>
          <Segmented
            value={String(w.level)}
            onValueChange={(v) =>
              set((x) => {
                x.level = Number(v) as Level3;
              })
            }
            options={levels3}
          />
        </Field>
        <Field label={S.words.auto} layout="inline">
          <Toggle
            checked={w.auto}
            onCheckedChange={(v) =>
              set((x) => {
                x.auto = v;
              })
            }
          />
        </Field>
        <Show when={!w.auto}>
          <SizeField
            label={S.words.cols}
            value={w.cols}
            min={GRID_MIN}
            max={GRID_MAX}
            onChange={(v) =>
              type((x) => {
                x.cols = v;
              })
            }
          />
          <SizeField
            label={S.words.rows}
            value={w.rows}
            min={GRID_MIN}
            max={GRID_MAX}
            onChange={(v) =>
              type((x) => {
                x.rows = v;
              })
            }
          />
        </Show>
        <Field label={S.words.filler} hint={S.words.fillerHint[w.filler]}>
          <Segmented
            value={w.filler}
            onValueChange={(v) =>
              set((x) => {
                x.filler = v;
              })
            }
            options={(['auto', 'words', 'custom'] as const).map((v) => ({
              value: v,
              label: S.words.fillers[v],
            }))}
          />
        </Field>
        <Show when={w.filler === 'custom'}>
          <Field label={S.words.custom}>
            <TextField
              value={w.custom}
              max={400}
              onChange={(v) =>
                type((x) => {
                  x.custom = v;
                })
              }
            />
          </Field>
        </Show>
        <SeedField />
      </Section>
    </>
  );
}

/* ---------- 迷宮 ---------- */

function MazePanel() {
  const m = useDoc((s) => s.data.maze);
  const set = (recipe: (x: Doc['maze']) => void) => step((d) => recipe(d.maze));
  const type = (recipe: (x: Doc['maze']) => void) => edit((d) => recipe(d.maze));
  return (
    <>
      <Section title={S.maze.hidden} persistKey="puzzle-sheet:maze-message">
        <Field label={S.maze.message} hint={S.maze.messageHint}>
          <TextField
            value={m.message}
            max={MESSAGE_MAX}
            placeholder={S.maze.messagePlaceholder}
            onChange={(v) =>
              type((x) => {
                x.message = v;
              })
            }
            data-testid="maze-message"
          />
        </Field>
      </Section>
      <Section title={S.maze.title} persistKey="puzzle-sheet:maze">
        <SizeField
          label={S.maze.cols}
          value={m.cols}
          min={MAZE_MIN}
          max={MAZE_MAX}
          unit={S.maze.unit}
          onChange={(v) =>
            type((x) => {
              x.cols = v;
            })
          }
        />
        <SizeField
          label={S.maze.rows}
          value={m.rows}
          min={MAZE_MIN}
          max={MAZE_MAX}
          unit={S.maze.unit}
          onChange={(v) =>
            type((x) => {
              x.rows = v;
            })
          }
        />
        <Field label={S.maze.level} hint={S.maze.levelHint}>
          <Segmented
            value={String(m.level)}
            onValueChange={(v) =>
              set((x) => {
                x.level = Number(v) as Level3;
              })
            }
            options={levels3}
          />
        </Field>
        <Field label={S.maze.gates}>
          <Select<MazeGates>
            value={m.gates}
            onValueChange={(v) =>
              set((x) => {
                x.gates = v;
              })
            }
            options={MAZE_GATES.map((v) => ({ value: v, label: S.maze.gateNames[v] }))}
          />
        </Field>
        <FieldRow columns={2}>
          <Field label={S.maze.startLabel}>
            <TextField
              value={m.startLabel}
              max={12}
              onChange={(v) =>
                type((x) => {
                  x.startLabel = v;
                })
              }
            />
          </Field>
          <Field label={S.maze.goalLabel}>
            <TextField
              value={m.goalLabel}
              max={12}
              onChange={(v) =>
                type((x) => {
                  x.goalLabel = v;
                })
              }
            />
          </Field>
        </FieldRow>
        <SeedField />
      </Section>
    </>
  );
}

/* ---------- 數織 ---------- */

/** 大小或照片的設定變了：照片重算、手繪與文字留在中間 */
function resizePicture(n: Doc['nonogram'], cols: number, rows: number): void {
  n.bits =
    n.source === 'image' && n.photo
      ? photoBits(n.photo, cols, rows, n.threshold, n.invert)
      : resizeBits(n.bits, n.cols, n.rows, cols, rows);
  n.cols = cols;
  n.rows = rows;
}

function TextSource() {
  const text = useDoc((s) => s.data.nonogram.text);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const r = await pixelText(text);
      if (!r.ok) {
        const why = {
          empty: S.nonogram.textEmpty,
          long: S.nonogram.textLong,
          font: S.nonogram.textFont,
        };
        toast({ title: why[r.reason], tone: 'warning', replace: true });
        return;
      }
      step((d) => {
        Object.assign(d.nonogram, { cols: r.cols, rows: r.rows, bits: r.bits });
      });
      toast({ title: S.nonogram.textDone, tone: 'success', replace: true });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Field label={S.nonogram.text} hint={S.nonogram.textHint}>
      <div className="flex min-w-0 flex-col gap-2">
        <TextField
          value={text}
          max={40}
          rows={2}
          onChange={(v) =>
            edit((d) => {
              d.nonogram.text = v;
            })
          }
          data-testid="picture-text"
        />
        <Button
          size="sm"
          className="self-start"
          icon={<WandSparkles />}
          loading={busy}
          onClick={() => void make()}
          data-testid="picture-text-make"
        >
          {S.nonogram.textMake}
        </Button>
      </div>
    </Field>
  );
}

function ImageSource() {
  const n = useDoc((s) => s.data.nonogram);
  const toast = useToast();
  const redraw = (x: Doc['nonogram']) => {
    if (x.photo) x.bits = photoBits(x.photo, x.cols, x.rows, x.threshold, x.invert);
  };
  return (
    <>
      <Field label={S.nonogram.image} hint={n.photo?.name || S.nonogram.imageHint}>
        <ImageDrop
          library="item"
          compact
          label={S.nonogram.imageDrop}
          onError={() => toast({ title: S.nonogram.imageBad, tone: 'danger' })}
          onImages={([im]) => {
            if (!im) return;
            const photo = photoFromImage(im.bitmap, im.width, im.height, im.file.name);
            im.bitmap.close();
            step((d) => {
              d.nonogram.source = 'image';
              d.nonogram.photo = photo;
              redraw(d.nonogram);
            });
          }}
        />
      </Field>
      <Show when={!!n.photo}>
        <SizeField
          label={S.nonogram.threshold}
          hint={S.nonogram.thresholdHint}
          value={n.threshold}
          min={0}
          max={100}
          onChange={(v) =>
            edit((d) => {
              d.nonogram.threshold = v;
              redraw(d.nonogram);
            })
          }
        />
        <Field label={S.nonogram.invert} layout="inline">
          <Toggle
            checked={n.invert}
            onCheckedChange={(v) =>
              step((d) => {
                d.nonogram.invert = v;
                redraw(d.nonogram);
              })
            }
          />
        </Field>
      </Show>
    </>
  );
}

const NO_MARKS: PictureMarks = { unsure: [], edits: [] };

function NonogramPanel({ puzzle }: { puzzle: NonogramPuzzle | null }) {
  const n = useDoc((s) => s.data.nonogram);
  const [big, setBig] = useState(false);
  const fresh = puzzle && puzzle.bits === n.bits && puzzle.cols === n.cols;
  const marks = fresh ? { unsure: puzzle.plain.unsure, edits: puzzle.edits } : NO_MARKS;
  const size = (axis: 'cols' | 'rows') => (v: number) =>
    edit((d) => {
      const x = d.nonogram;
      resizePicture(x, axis === 'cols' ? v : x.cols, axis === 'rows' ? v : x.rows);
    });
  const legend = marks.unsure.length ? (
    <p className="m-0 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-3 rounded-sm" style={{ background: '#e89614' }} aria-hidden />
        {S.nonogram.legend.unsure}
      </span>
      {marks.edits.length ? (
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-3 rounded-sm border-2"
            style={{ borderColor: '#1d8a55' }}
            aria-hidden
          />
          {S.nonogram.legend.edit}
        </span>
      ) : null}
    </p>
  ) : null;
  return (
    <>
      <Section
        title={S.nonogram.title}
        persistKey="puzzle-sheet:picture"
        summary={`${n.cols} × ${n.rows}`}
      >
        <Field label={S.nonogram.source}>
          <Segmented<PictureSource>
            value={n.source}
            onValueChange={(v) =>
              step((d) => {
                d.nonogram.source = v;
              })
            }
            options={PICTURE_SOURCES.map((v) => ({ value: v, label: S.nonogram.sources[v] }))}
          />
        </Field>
        {n.source === 'text' ? <TextSource /> : null}
        {n.source === 'image' ? <ImageSource /> : null}
        <SizeField
          label={S.nonogram.cols}
          value={n.cols}
          min={PICTURE_MIN}
          max={PICTURE_MAX}
          unit={S.nonogram.unit}
          onChange={size('cols')}
        />
        <SizeField
          label={S.nonogram.rows}
          value={n.rows}
          min={PICTURE_MIN}
          max={PICTURE_MAX}
          unit={S.nonogram.unit}
          onChange={size('rows')}
        />
      </Section>
      <Section
        title={S.nonogram.paint}
        description={S.nonogram.paintHint}
        persistKey="puzzle-sheet:paint"
      >
        {big ? null : <PictureEditor marks={marks} testId="picture-editor" />}
        {legend}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<Expand />} onClick={() => setBig(true)}>
            {S.nonogram.big}
          </Button>
          <Button
            size="sm"
            icon={<SquareStack />}
            onClick={() =>
              step((d) => {
                d.nonogram.bits = d.nonogram.bits.replace(/[01]/g, (b) => (b === '1' ? '0' : '1'));
              })
            }
          >
            {S.nonogram.flip}
          </Button>
          <Button
            size="sm"
            icon={<Eraser />}
            onClick={() =>
              step((d) => {
                d.nonogram.bits = '0'.repeat(d.nonogram.bits.length);
              })
            }
          >
            {S.nonogram.clear}
          </Button>
        </div>
        <Field label={S.nonogram.help} hint={S.nonogram.helpHint} layout="inline">
          <Toggle
            checked={n.help}
            onCheckedChange={(v) =>
              step((d) => {
                d.nonogram.help = v;
              })
            }
          />
        </Field>
        <Dialog
          open={big}
          onOpenChange={setBig}
          title={S.nonogram.paint}
          description={S.nonogram.paintHint}
          size="xl"
        >
          <PictureEditor marks={marks} testId="picture-editor-big" large />
          {legend}
        </Dialog>
      </Section>
    </>
  );
}

/* ---------- 數獨 ---------- */

function SudokuPanel() {
  const s = useDoc((x) => x.data.sudoku);
  const custom = !!s.symbols.trim();
  const symbols = symbolsOf(s.symbols);
  return (
    <>
      <Section title={S.sudoku.hidden} persistKey="puzzle-sheet:sudoku-code">
        <Field
          label={S.sudoku.code}
          hint={custom && symbols.ok ? S.sudoku.codeHintSymbols : S.sudoku.codeHint}
        >
          <TextField
            value={s.code}
            max={SYMBOLS_MAX}
            placeholder={S.sudoku.codePlaceholder}
            autoComplete="off"
            onChange={(v) =>
              edit((d) => {
                d.sudoku.code = v;
              })
            }
            data-testid="sudoku-code"
          />
        </Field>
        <Field
          label={S.sudoku.symbols}
          hint={S.sudoku.symbolsHint}
          error={custom && !symbols.ok ? S.sudoku.problems.symbols : undefined}
        >
          <TextField
            value={s.symbols}
            max={SYMBOLS_MAX}
            placeholder={S.sudoku.symbolsPlaceholder}
            onChange={(v) =>
              edit((d) => {
                d.sudoku.symbols = v;
              })
            }
            data-testid="sudoku-symbols"
          />
        </Field>
      </Section>
      <Section title={S.sudoku.title} persistKey="puzzle-sheet:sudoku">
        <Field label={S.sudoku.level} hint={S.sudoku.levelHint[s.level]}>
          <Segmented
            value={String(s.level)}
            onValueChange={(v) =>
              step((d) => {
                d.sudoku.level = Number(v) as Level4;
              })
            }
            options={([1, 2, 3, 4] as const).map((v) => ({
              value: String(v),
              label: S.levels4[v],
            }))}
          />
        </Field>
        <SeedField />
      </Section>
    </>
  );
}

export function PuzzlePanel({ nonogram }: { nonogram: NonogramPuzzle | null }) {
  const kind = useDoc((s) => s.data.kind);
  if (kind === 'words') return <WordsPanel />;
  if (kind === 'maze') return <MazePanel />;
  if (kind === 'nonogram') return <NonogramPanel puzzle={nonogram} />;
  return <SudokuPanel />;
}
