/** 卜卦與擲筊：擲筊、六十四卦、盧恩符文。規格：docs/refactor/specs/divination.md */

import { Dices, RotateCcw } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { Button, Field, Section, Select, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { picture } from './art';
import { type DivinationDoc, MAX_TOSS, RUNE_COUNTS, runeIds, tool } from './model';
import {
  castLines,
  type Drawn,
  drawRunes,
  hexagram,
  isYang,
  type Line,
  linesOf,
  RUNES,
  TOSSES,
  toss,
} from './rules';
import {
  ASK_LABEL,
  hexTitle,
  KIND_LABEL,
  KINDS,
  lineName,
  movingNote,
  RUNE,
  resultText,
  runLength,
  S,
  SPOTS,
  TOSS,
} from './strings';

const F = createDocFields(tool);
const LINE_OPTIONS = [
  { value: '7', label: '陽' },
  { value: '8', label: '陰' },
  { value: '9', label: '陽，會變' },
  { value: '6', label: '陰，會變' },
];
const HEX_OPTIONS = Array.from({ length: 64 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1}　${hexTitle(hexagram(linesOf(i + 1)))}`,
}));
const RUNE_OPTIONS = RUNES.flatMap((r) => {
  const v = RUNE[r.id]!;
  return [
    { value: r.id, label: `${v.name}（${v.sense}）` },
    ...(r.same ? [] : [{ value: `${r.id}/`, label: `${v.name}，倒著` }]),
  ];
});
const next = (d: DivinationDoc) => {
  d.seed = (d.seed % 99999) + 1;
  if (d.kind === 'blocks') d.tosses = [...d.tosses, toss(d.seed, 0)].slice(-MAX_TOSS);
  else if (d.kind === 'iching') d.lines = castLines(d.seed);
  else d.runes = drawRunes(d.seed, d.runes.length);
};

function AskTab() {
  const d = usePictureDoc(tool);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="問" persistKey="divination:ask">
        <F.Seg
          label="用什麼問"
          {...F.on('kind')}
          options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
          testId="fate-kind"
        />
        <F.Text label="問什麼" maxLength={60} testId="fate-question" {...F.on('question')} />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Dices />}
            data-testid="fate-next"
            onClick={() => tool.edit(next)}
          >
            {ASK_LABEL[d.kind]}
          </Button>
          {d.kind === 'blocks' && (
            <Button
              icon={<RotateCcw />}
              disabled={!d.tosses.length}
              onClick={() =>
                tool.edit((v) => {
                  v.tosses = [];
                })
              }
            >
              重新開始
            </Button>
          )}
        </div>
      </Section>
      <Section title="指定結果" persistKey="divination:result">
        {d.kind === 'blocks' && (
          <Field label="最後一次">
            <Select
              value={d.tosses.at(-1) ?? 'yes'}
              onValueChange={(v) =>
                tool.edit((x) => {
                  const t = TOSSES.find((y) => y === v) ?? 'yes';
                  x.tosses = [...x.tosses.slice(0, -1), t];
                })
              }
              options={TOSSES.map((v) => ({ value: v, label: TOSS[v].name }))}
            />
          </Field>
        )}
        {d.kind === 'iching' && (
          <>
            <Field label="哪一卦" hint="換卦會把變爻清掉，下面再一條一條改。">
              <Select
                value={String(hexagram(d.lines.map(isYang)).no)}
                onValueChange={(v) =>
                  tool.edit((x) => {
                    x.lines = linesOf(Number(v)).map((y): Line => (y ? 7 : 8));
                  })
                }
                options={HEX_OPTIONS}
              />
            </Field>
            {[5, 4, 3, 2, 1, 0].map((i) => (
              <Field key={i} label={lineName(d.lines[i]!, i)}>
                <Select
                  value={String(d.lines[i])}
                  onValueChange={(v) =>
                    tool.edit((x) => {
                      x.lines[i] = Number(v) as Line;
                    })
                  }
                  options={LINE_OPTIONS}
                />
              </Field>
            ))}
          </>
        )}
        {d.kind === 'runes' && (
          <>
            <F.Seg
              label="抽幾顆"
              get={(v) => String(v.runes.length)}
              set={(v, n) => {
                const count = Number(n);
                const more = drawRunes(v.seed, runeIds.length).filter(
                  (r) => !v.runes.some((x) => x.id === r.id),
                );
                v.runes = [...v.runes, ...more].slice(0, count);
              }}
              options={RUNE_COUNTS.map((v) => ({ value: String(v), label: `${v} 顆` }))}
            />
            {d.runes.map((r, i) => (
              <Field
                // biome-ignore lint/suspicious/noArrayIndexKey: 位置就是意義（過去、現在…）
                key={i}
                label={SPOTS[d.runes.length as 1 | 3 | 5]?.[i] ?? `第 ${i + 1} 顆`}
              >
                <Select
                  value={`${r.id}${r.turned ? '/' : ''}`}
                  onValueChange={(v) =>
                    tool.edit((x) => {
                      const to: Drawn = { id: v.replace('/', ''), turned: v.endsWith('/') };
                      /* 袋子裡每顆只有一個：抽過的就對調 */
                      const other = x.runes.findIndex((y, k) => k !== i && y.id === to.id);
                      if (other >= 0) x.runes[other] = x.runes[i]!;
                      x.runes[i] = to;
                    })
                  }
                  options={RUNE_OPTIONS}
                />
              </Field>
            ))}
          </>
        )}
      </Section>
      <Section title="樣子" persistKey="divination:look">
        <F.Switch label="把意思寫在圖上" {...F.on('explain')} />
        {d.kind === 'blocks' && <F.Color label="筊的顏色" {...F.on('blockColor')} />}
        {d.kind === 'runes' && (
          <>
            <F.Color label="石頭" {...F.on('stoneColor')} />
            <F.Color label="布" {...F.on('clothColor')} />
          </>
        )}
      </Section>
    </div>
  );
}
export function App() {
  const d: DivinationDoc = useDeferredValue(usePictureDoc(tool));
  const views = useMemo(
    () => [{ value: 'result', label: KIND_LABEL[d.kind], picture: () => picture(d) }],
    [d],
  );
  const last = d.tosses.at(-1);
  const run = runLength(d.tosses);
  const below =
    d.kind === 'blocks'
      ? last && `${TOSS[last].name}，${TOSS[last].say}${run > 1 ? `已經連續 ${run} 次聖筊。` : ''}`
      : d.kind === 'iching'
        ? movingNote(d.lines)
        : d.runes.map((r) => `${RUNE[r.id]!.name}${r.turned ? '（倒著）' : ''}`).join('、');
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="fate"
      name={S.name}
      title={KIND_LABEL[d.kind]}
      usage={S.usage}
      tabs={[{ value: 'ask', label: '問事', content: <AskTab /> }]}
      views={views}
      below={below}
      output={
        <TextOutputPanel
          title="結果的文字"
          text={resultText(d.kind, d.question, d.tosses, d.lines, d.runes)}
        />
      }
    />
  );
}
