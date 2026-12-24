/** 調藥推理：從失敗的紀錄推出配方。規格：docs/refactor/specs/potion-puzzle.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { nameOf, notesPicture } from './art';
import { mountPotion, type PotionConfig } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss, potionOf } from './exportHtml';
import { NAMES, OPENING, type PotionDoc, TEXT, THEMES, tool } from './model';
import { MAX_KINDS, MAX_SLOTS, MIN_KINDS, MIN_SLOTS } from './rules';
import { S, THEME_LABEL } from './strings';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: PotionConfig) => mountPotion(root, config, libs);

function PuzzleTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="potion-puzzle:puzzle">
        <F.Seg
          label="樣子"
          get={(d) => d.theme}
          set={(d, v) => {
            /* 還沒改過的文字、材料跟著換 */
            for (const k of ['title', 'intro', 'win', 'lose'] as const)
              if (d[k] === TEXT[d.theme][k]) d[k] = TEXT[v][k];
            d.names = d.names.map((n, i) => (n === NAMES[d.theme][i] ? NAMES[v][i]! : n));
            if (d.opening === OPENING[d.theme]) d.opening = OPENING[v];
            d.theme = v;
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Slide label="有幾種材料" min={MIN_KINDS} max={MAX_KINDS} {...F.on('kinds')} />
        <F.Slide label="一次放幾樣" min={MIN_SLOTS} max={MAX_SLOTS} {...F.on('slots')} />
        <F.Switch label="同一樣可以放好幾次" {...F.on('repeat')} />
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="potion-next"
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
      <Section title="玩家的網頁" persistKey="potion-puzzle:rules">
        <F.Num
          label="可以調幾次"
          hint="0 是不限制。"
          unit="次"
          min={0}
          max={20}
          {...F.on('tries')}
        />
        <F.Switch label="放前人的紀錄" {...F.on('notes')} />
      </Section>
    </div>
  );
}
function TextTab() {
  return (
    <Section title="文字" persistKey="potion-puzzle:text">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text
        label="材料"
        hint="一行一種，最多 8 種。"
        rows={8}
        maxLength={90}
        testId="potion-names"
        get={(d) => d.names.join('\n')}
        set={(d, v) => {
          const list = v.split('\n');
          d.names = Array.from({ length: MAX_KINDS }, (_, i) => (list[i] ?? '').slice(0, 10));
        }}
      />
      <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      <F.Text label="調對了" rows={3} maxLength={300} {...F.on('win')} />
      <F.Text label="次數用完" rows={2} maxLength={300} {...F.on('lose')} />
    </Section>
  );
}
export function App() {
  const d: PotionDoc = useDeferredValue(tool.use((v) => v));
  const { kinds, slots, repeat, seed, theme } = d;
  const p = useMemo(() => potionOf({ kinds, slots, repeat, seed }), [kinds, slots, repeat, seed]);
  const config = useMemo(() => playConfig(d, p), [d, p]);
  const css = useMemo(() => playCss(theme), [theme]);
  const views = useMemo(
    () => [
      { value: 'notes', label: '紀錄', picture: () => notesPicture(d, p, false) },
      { value: 'answer', label: '解答', picture: () => notesPicture(d, p, true) },
    ],
    [d, p],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="potion"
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
        note: '玩家用瀏覽器打開就能調。每次都要當場比對，所以懂程式的人從原始碼推得出配方。',
      }}
      views={views}
      below={`配方：${p.recipe.map((i) => nameOf(d, i)).join(' → ')}。`}
    />
  );
}
