/** 第一人稱迷宮：玩家在網頁上走出去。規格：docs/refactor/specs/maze-walk.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { withKit } from '@/core/interactive/playerKit';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { mapPicture } from './art';
import { mountMaze } from './engine';
import { buildHtml, htmlFileName, mazeOf, playConfig, playCss } from './exportHtml';
import { MAPS, type MazeDoc, OPENING, TEXT, THEMES, tool } from './model';
import { fullRoute, MAX_NOTES } from './rules';
import { MAP_LABEL, S, THEME_LABEL } from './strings';

const F = createDocFields(tool);
const mount = withKit(mountMaze);

function MazeTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="迷宮" persistKey="maze-walk:maze">
        <F.Seg
          label="場景"
          columns={2}
          get={(d) => d.theme}
          set={(d, v) => {
            /* 還沒改過的文字跟著換 */
            for (const k of ['title', 'intro', 'win', 'lose', 'notes'] as const)
              if (d[k] === TEXT[d.theme][k]) d[k] = TEXT[v][k];
            if (d.opening === OPENING[d.theme]) d.opening = OPENING[v];
            d.theme = v;
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Slide label="寬" min={4} max={14} {...F.on('cols')} />
        <F.Slide label="長" min={4} max={14} {...F.on('rows')} />
        <F.Slide
          label="打通死路"
          hint="越多越好走。"
          unit="%"
          min={0}
          max={100}
          {...F.on('loops')}
        />
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="maze-next"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一座
        </Button>
        <F.Num label="題號" min={1} max={99999} {...F.on('seed')} />
      </Section>
      <Section title="玩法" persistKey="maze-walk:rules">
        <F.Slide label="要找幾把鑰匙" min={0} max={4} {...F.on('keys')} />
        <F.Seg
          label="玩家的地圖"
          {...F.on('map')}
          options={MAPS.map((v) => ({ value: v, label: MAP_LABEL[v] }))}
        />
        <F.Num label="限時" hint="0 是不限時。" unit="秒" min={0} max={3600} {...F.on('time')} />
      </Section>
    </div>
  );
}
function TextTab() {
  return (
    <Section title="文字" persistKey="maze-walk:text">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      <F.Text
        label="撿得到的東西"
        hint={`一行一張，最多 ${MAX_NOTES} 張，前面的離起點近。`}
        rows={6}
        maxLength={1200}
        testId="maze-notes"
        {...F.on('notes')}
      />
      <F.Text label="走出去之後" rows={3} maxLength={300} {...F.on('win')} />
      <F.Text label="時間到" rows={2} maxLength={300} {...F.on('lose')} />
    </Section>
  );
}
export function App() {
  const d: MazeDoc = useDeferredValue(tool.use((v) => v));
  const m = useMemo(() => mazeOf(d), [d]);
  const config = useMemo(() => playConfig(d, m), [d, m]);
  const { theme } = d;
  const css = useMemo(() => playCss(theme), [theme]);
  const views = useMemo(
    () => [
      { value: 'map', label: '主持人的地圖', picture: () => mapPicture(d, m, true) },
      { value: 'blank', label: '空白地圖', picture: () => mapPicture(d, m, false) },
    ],
    [d, m],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="maze"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'maze', label: '迷宮', content: <MazeTab /> },
        { value: 'text', label: '文字', content: <TextTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能走，鍵盤和手機都可以。迷宮的樣子寫在原始碼裡。',
      }}
      views={views}
      below={`${m.keys.length ? '拿完鑰匙再出去，' : ''}最少走 ${fullRoute(m).length - 1} 步。`}
    />
  );
}
