/** 滑塊機關：把關鍵的那一塊推出去。規格：docs/refactor/specs/slide-puzzle.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { withKit } from '@/core/interactive/playerKit';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { slidePicture } from './art';
import { mountSlide } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { KEY_COLOR, OPENING, SIZES, type SlideDoc, THEMES, tool } from './model';
import { LEVEL_IDS, makeSlide } from './rules';
import { LEVEL_LABEL, S, THEME_LABEL, THEME_TEXT } from './strings';

const F = createDocFields(tool);
const mount = withKit(mountSlide);
const slideOf = (d: Pick<SlideDoc, 'size' | 'level' | 'stones' | 'seed'>) =>
  makeSlide({ size: Number(d.size), level: d.level, stones: d.stones, seed: d.seed });

function PuzzleTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="slide-puzzle:puzzle">
        <F.Seg
          label="樣子"
          get={(d) => d.theme}
          set={(d, v) => {
            /* 還沒改過的文字、顏色跟著換 */
            const old = THEME_TEXT[d.theme];
            for (const k of ['title', 'intro', 'win', 'lose'] as const)
              if (d[k] === old[k]) d[k] = THEME_TEXT[v][k];
            if (d.color === KEY_COLOR[d.theme]) d.color = KEY_COLOR[v];
            if (d.opening === OPENING[d.theme]) d.opening = OPENING[v];
            d.theme = v;
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Seg
          label="盤面"
          {...F.on('size')}
          options={SIZES.map((v) => ({ value: v, label: `${v} × ${v}` }))}
        />
        <F.Seg
          label="難度"
          hint="簡單 3～5 步、普通 6～8 步、困難 9～12 步、很難 13 步以上（偶爾會少一點）。"
          columns={2}
          {...F.on('level')}
          options={LEVEL_IDS.map((v) => ({ value: v, label: LEVEL_LABEL[v] }))}
        />
        <F.Slide label="不會動的柱子" min={0} max={3} {...F.on('stones')} />
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="slide-next"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一題
        </Button>
        <F.Num label="題號" min={1} max={99999} {...F.on('seed')} />
      </Section>
      <Section title="限制" persistKey="slide-puzzle:rules">
        <F.Num
          label="能多走幾步"
          hint="比最少步數多幾步；0 是不限制。"
          unit="步"
          min={0}
          max={99}
          {...F.on('spare')}
        />
        <F.Num label="限時" hint="0 是不限時。" unit="秒" min={0} max={1800} {...F.on('time')} />
      </Section>
    </div>
  );
}
function TextTab() {
  return (
    <Section title="文字與顏色" persistKey="slide-puzzle:text">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      <F.Text label="解開之後" rows={3} maxLength={300} {...F.on('win')} />
      <F.Text label="步數用完或時間到" rows={2} maxLength={300} {...F.on('lose')} />
      <F.Color label="關鍵那一塊" {...F.on('color')} />
    </Section>
  );
}

export function App() {
  const d: SlideDoc = useDeferredValue(tool.use((v) => v));
  const { size, level, stones, seed, theme } = d;
  const slide = useMemo(() => slideOf({ size, level, stones, seed }), [size, level, stones, seed]);
  const config = useMemo(() => playConfig(d, slide), [d, slide]);
  const css = useMemo(() => playCss({ theme, size }), [theme, size]);
  const views = useMemo(
    () => [
      { value: 'puzzle', label: '題目', picture: () => slidePicture(d, slide, false) },
      { value: 'answer', label: '解答', picture: () => slidePicture(d, slide, true) },
    ],
    [d, slide],
  );
  const build = useCallback(() => {
    const n = tool.now();
    return buildHtml(n, slideOf(n));
  }, []);
  return (
    <PictureToolShell
      tool={tool}
      id="slide"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'puzzle', label: '題目', content: <PuzzleTab /> },
        { value: 'text', label: '文字', content: <TextTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能玩，手機也可以。解答不在裡面。',
      }}
      views={views}
      below={`最少 ${slide.steps.length} 步。`}
    />
  );
}
