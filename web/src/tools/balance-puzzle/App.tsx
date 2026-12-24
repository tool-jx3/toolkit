/** 天平謎題：一堆裡找出假的那一枚。規格：docs/refactor/specs/balance-puzzle.md */
import { useCallback, useDeferredValue, useMemo } from 'react';
import { withKit } from '@/core/interactive/playerKit';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { TextOutputPanel } from '@/ui/TextOutputPanel';
import { answerPicture, puzzlePicture, timesOf } from './art';
import { mountBalance } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { type BalanceDoc, MODES, THINGS, tool } from './model';
import { FAKES, leastWeighs, MAX_COINS, MIN_COINS, treeLines, weighTree } from './rules';
import { FAKE_LABEL, introText, MODE_LABEL, S, THING_LABEL, UNIT } from './strings';

const F = createDocFields(tool);
const mount = withKit(mountBalance);

function PuzzleTab() {
  const thing = tool.use((d) => d.thing);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="balance-puzzle:puzzle">
        <F.Seg
          label="東西"
          {...F.on('thing')}
          options={THINGS.map((v) => ({ value: v, label: THING_LABEL[v] }))}
        />
        <F.Slide
          label="幾枚"
          min={MIN_COINS}
          max={MAX_COINS}
          unit={UNIT[thing]}
          {...F.on('count')}
        />
        <F.Seg
          label="假的那一枚"
          {...F.on('fake')}
          options={FAKES.map((v) => ({ value: v, label: FAKE_LABEL[v] }))}
        />
        <F.Slide
          label="多給幾次"
          hint="比最少的次數多幾次。"
          min={0}
          max={5}
          unit="次"
          {...F.on('spare')}
        />
        <F.Seg
          label="哪一枚是假的"
          hint="「不能靠運氣」：天平每次都給最不利的結果，矇不到。"
          {...F.on('mode')}
          options={MODES.map((v) => ({ value: v, label: MODE_LABEL[v] }))}
        />
      </Section>
      <Section title="文字" persistKey="balance-puzzle:text">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開場白" rows={4} maxLength={300} testId="balance-intro" {...F.on('intro')} />
        <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
        <Button
          onClick={() =>
            tool.edit((d) => {
              d.intro = introText(d, timesOf(d));
            })
          }
        >
          照設定重寫開場白
        </Button>
        <F.Text label="找對了" rows={2} maxLength={300} {...F.on('win')} />
        <F.Text label="找錯了" rows={2} maxLength={300} {...F.on('lose')} />
      </Section>
    </div>
  );
}
export function App() {
  const d: BalanceDoc = useDeferredValue(tool.use((v) => v));
  const config = useMemo(() => playConfig(d), [d]);
  const views = useMemo(
    () => [
      { value: 'puzzle', label: '題目', picture: () => puzzlePicture(d) },
      { value: 'answer', label: '秤法', picture: () => answerPicture(d) },
    ],
    [d],
  );
  const { count, fake } = d;
  const how = useMemo(
    () =>
      treeLines(weighTree(count, fake), '。')
        .map((l) => `${'　'.repeat(l.depth)}${l.text}`)
        .join('\n'),
    [count, fake],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="balance"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[{ value: 'puzzle', label: '題目', content: <PuzzleTab /> }]}
      play={{
        config,
        css: playCss,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能玩，手機也可以。',
      }}
      views={views}
      below={`最少秤 ${leastWeighs(count, fake)} 次保證找得到；玩家能秤 ${timesOf(d)} 次。`}
      output={<TextOutputPanel title="秤法" text={how} hint="主持人自己留著。" />}
    />
  );
}
