/** 倒水謎題：用沒有刻度的容器量出剛好的份量。規格：docs/refactor/specs/jug-puzzle.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { jugPicture } from './art';
import { type JugConfig, mountJugs } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss, puzzleOf } from './exportHtml';
import { type JugDoc, OPENING, TEXT, THEMES, tool } from './model';
import { KINDS, LEVEL_IDS, MAX_SIZE } from './rules';
import { KIND_LABEL, LEVEL_LABEL, S, THEME_LABEL } from './strings';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: JugConfig) => mountJugs(root, config, libs);

function PuzzleTab({ problem }: { problem: string | null }) {
  const from = tool.use((d) => d.from);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="jug-puzzle:puzzle">
        <F.Seg
          label="容器"
          get={(d) => d.theme}
          set={(d, v) => {
            /* 還沒改過的文字跟著換 */
            for (const k of ['title', 'intro', 'win', 'lose', 'unit'] as const)
              if (d[k] === TEXT[d.theme][k]) d[k] = TEXT[v][k];
            if (d.opening === OPENING[d.theme]) d.opening = OPENING[v];
            d.theme = v;
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Seg
          label="怎麼倒"
          columns={1}
          {...F.on('kind')}
          options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
        />
        <F.Seg
          label="題目"
          {...F.on('from')}
          options={[
            { value: 'auto', label: '自動出題' },
            { value: 'own', label: '自己寫' },
          ]}
        />
        {from === 'auto' ? (
          <>
            <F.Slide label="幾個容器" min={2} max={4} {...F.on('count')} />
            <F.Seg
              label="難度"
              hint="最少 3～5、6～9、10 步以上；容器少時不一定出得到困難。"
              {...F.on('level')}
              options={LEVEL_IDS.map((v) => ({ value: v, label: LEVEL_LABEL[v] }))}
            />
            <Button
              icon={<Shuffle />}
              variant="primary"
              data-testid="jug-next"
              onClick={() =>
                tool.edit((d) => {
                  d.seed = (d.seed % 99999) + 1;
                })
              }
            >
              換一題
            </Button>
            <F.Num label="題號" min={1} max={99999} {...F.on('seed')} />
          </>
        ) : (
          <>
            <F.Text
              label="容器的大小"
              hint={`2 到 4 個，每個最多 ${MAX_SIZE}，用逗號分開。`}
              error={problem ?? undefined}
              maxLength={40}
              testId="jug-sizes"
              {...F.on('sizes')}
            />
            <F.Num label="要量出" min={1} max={MAX_SIZE} {...F.on('target')} />
          </>
        )}
        <F.Text label="單位" maxLength={4} {...F.on('unit')} />
        <F.Num
          label="能多倒幾次"
          hint="比最少的步數多幾次；0 是不限制。"
          unit="次"
          min={0}
          max={99}
          {...F.on('spare')}
        />
      </Section>
    </div>
  );
}
function TextTab() {
  return (
    <Section title="文字" persistKey="jug-puzzle:text">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      <F.Text label="量對了" rows={3} maxLength={300} {...F.on('win')} />
      <F.Text label="次數用完" rows={2} maxLength={300} {...F.on('lose')} />
    </Section>
  );
}
export function App() {
  const d: JugDoc = useDeferredValue(tool.use((v) => v));
  const p = useMemo(() => puzzleOf(d), [d]);
  const config = useMemo(() => playConfig(d, p), [d, p]);
  const { theme } = d;
  const css = useMemo(() => playCss(theme), [theme]);
  const views = useMemo(
    () => [
      { value: 'puzzle', label: '題目', picture: () => jugPicture(d, p, null) },
      { value: 'answer', label: '解答', picture: () => jugPicture(d, p, p.steps ?? []) },
    ],
    [d, p],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="jug"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'puzzle', label: '題目', content: <PuzzleTab problem={p.problem} /> },
        { value: 'text', label: '文字', content: <TextTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能倒，手機也可以。解答不在裡面。',
        disabled: !!p.problem,
      }}
      views={views}
      below={p.problem ?? `最少 ${p.steps!.length} 步。`}
    />
  );
}
