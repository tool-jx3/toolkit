/** 誰在說謊：每個人說一句話，推出是誰做的。規格：docs/refactor/specs/truth-puzzle.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { truthPicture } from './art';
import { mountTruth, type TruthConfig } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss, truthOf } from './exportHtml';
import { LOOKS, type TruthDoc, tool } from './model';
import { LEVEL_IDS, MAX_PEOPLE, MIN_PEOPLE, MODES } from './rules';
import { claimText, LEVEL_LABEL, LOOK_LABEL, MODE_LABEL, nameAt, ruleText, S } from './strings';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: TruthConfig) => mountTruth(root, config, libs);

function PuzzleTab() {
  const { mode, names } = tool.use((d) => d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="truth-puzzle:puzzle">
        <F.Seg
          label="要玩家做什麼"
          columns={1}
          {...F.on('mode')}
          options={MODES.map((v) => ({ value: v, label: MODE_LABEL[v] }))}
        />
        <F.Text
          label="有誰"
          hint={`一行一個名字，${MIN_PEOPLE} 到 ${MAX_PEOPLE} 個。`}
          rows={6}
          maxLength={120}
          testId="truth-names"
          get={(d) => d.names.join('\n')}
          set={(d, v) => {
            const list = v.split('\n').slice(0, MAX_PEOPLE);
            while (list.length < MIN_PEOPLE) list.push('');
            d.names = list.map((x) => x.slice(0, 12));
          }}
        />
        {mode === 'culprit' && (
          <F.Slide
            label="幾個人說謊"
            hint="會告訴玩家。"
            min={1}
            max={names.length - 1}
            get={(d) => Math.min(d.lies, d.names.length - 1)}
            set={(d, v) => {
              d.lies = v;
            }}
          />
        )}
        <F.Seg
          label="難度"
          {...F.on('level')}
          options={LEVEL_IDS.map((v) => ({ value: v, label: LEVEL_LABEL[v] }))}
        />
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="truth-next"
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
    </div>
  );
}
function TextTab() {
  return (
    <Section title="文字與樣子" persistKey="truth-puzzle:text">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      <F.Text label="答對之後" rows={3} maxLength={300} testId="truth-win" {...F.on('win')} />
      <F.Text label="答錯太多次" rows={2} maxLength={300} {...F.on('lose')} />
      <F.Num
        label="可以答錯幾次"
        hint="0 是不限制。"
        unit="次"
        min={0}
        max={9}
        {...F.on('tries')}
      />
      <F.Seg
        label="樣子"
        {...F.on('look')}
        options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
      />
    </Section>
  );
}
export function App() {
  const d: TruthDoc = useDeferredValue(tool.use((v) => v));
  const t = useMemo(() => truthOf(d), [d]);
  const config = useMemo(() => playConfig(d, t), [d, t]);
  const { look } = d;
  const css = useMemo(() => playCss(look), [look]);
  const views = useMemo(
    () => [
      { value: 'puzzle', label: '題目', picture: () => truthPicture(d, t, false) },
      { value: 'answer', label: '解答', picture: () => truthPicture(d, t, true) },
    ],
    [d, t],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  const liars = d.names.flatMap((_, i) => (t.answer.liars[i] ? [nameAt(d.names, i)] : []));
  return (
    <PictureToolShell
      tool={tool}
      id="truth"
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
        note: '玩家用瀏覽器打開就能作答，手機也可以。答案不在裡面。',
      }}
      views={views}
      below={`答案：${t.mode === 'culprit' ? `${nameAt(d.names, t.answer.who)}做的，` : ''}說謊的是${liars.join('、')}。`}
      output={
        <TextOutputPanel
          title="證詞"
          hint="可以直接貼到聊天室，沒有答案。"
          text={[
            ...t.claims.map(
              (c, i) => `${nameAt(d.names, i)}：「${claimText(c, i, d.names, t.mode)}」`,
            ),
            ruleText(t, t.claims.length),
          ].join('\n')}
        />
      }
    />
  );
}
