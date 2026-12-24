/** 石板機關：按一塊，旁邊的跟著亮或暗。規格：docs/refactor/specs/tile-lights.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo } from 'react';
import { withKit } from '@/core/interactive/playerKit';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { lightsPicture } from './art';
import { mountLights } from './engine';
import { buildHtml, htmlFileName, lightsOf, playConfig, playCss } from './exportHtml';
import { GLOW, type LightsDoc, OPENING, THEMES, tool } from './model';
import { LEVEL_IDS, LINKS } from './rules';
import { LEVEL_LABEL, LINK_LABEL, S, THEME_LABEL, THEME_TEXT } from './strings';

const F = createDocFields(tool);
const mount = withKit(mountLights);

function PuzzleTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="tile-lights:puzzle">
        <F.Seg
          label="樣子"
          get={(d) => d.theme}
          set={(d, v) => {
            /* 還沒改過的文字、顏色跟著換 */
            const old = THEME_TEXT[d.theme];
            for (const k of ['title', 'intro', 'win', 'lose'] as const)
              if (d[k] === old[k]) d[k] = THEME_TEXT[v][k];
            if (d.glow === GLOW[d.theme]) d.glow = GLOW[v];
            if (d.opening === OPENING[d.theme]) d.opening = OPENING[v];
            d.theme = v;
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <F.Slide label="欄" min={3} max={7} {...F.on('cols')} />
        <F.Slide label="列" min={3} max={7} {...F.on('rows')} />
        <F.Slide label="缺幾格" min={0} max={6} {...F.on('holes')} />
        <F.Pick
          label="連動"
          {...F.on('link')}
          options={LINKS.map((v) => ({ value: v, label: LINK_LABEL[v] }))}
          testId="tile-link"
        />
        <F.Seg
          label="目標"
          get={(d) => (d.lit ? 'on' : 'off')}
          set={(d, v) => {
            d.lit = v === 'on';
          }}
          options={[
            { value: 'on', label: '全部亮' },
            { value: 'off', label: '全部暗' },
          ]}
        />
        <F.Seg
          label="難度"
          hint="最少按 2～4、5～7、8 次以上。盤面小的時候，不一定出得到困難。"
          {...F.on('level')}
          options={LEVEL_IDS.map((v) => ({ value: v, label: LEVEL_LABEL[v] }))}
        />
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="tile-next"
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
      <Section title="限制" persistKey="tile-lights:rules">
        <F.Num
          label="能多按幾次"
          hint="比最少的次數多幾次；0 是不限制。"
          unit="次"
          min={0}
          max={99}
          {...F.on('spare')}
        />
        <F.Num label="限時" hint="0 是不限時。" unit="秒" min={0} max={1800} {...F.on('time')} />
        <F.Switch label="寫出連動的規則" {...F.on('rule')} />
      </Section>
    </div>
  );
}
function TextTab() {
  return (
    <Section title="文字與顏色" persistKey="tile-lights:text">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      <F.Text label="解開之後" rows={3} maxLength={300} {...F.on('win')} />
      <F.Text label="次數用完或時間到" rows={2} maxLength={300} {...F.on('lose')} />
      <F.Color label="亮起來的顏色" {...F.on('glow')} />
    </Section>
  );
}
export function App() {
  const d: LightsDoc = useDeferredValue(tool.use((v) => v));
  const s = useMemo(() => lightsOf(d), [d]);
  const config = useMemo(() => playConfig(d, s), [d, s]);
  const { theme, cols } = d;
  const css = useMemo(() => playCss({ theme, cols }), [theme, cols]);
  const views = useMemo(
    () => [
      { value: 'puzzle', label: '題目', picture: () => lightsPicture(d, s, false) },
      { value: 'answer', label: '解答', picture: () => lightsPicture(d, s, true) },
    ],
    [d, s],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  return (
    <PictureToolShell
      tool={tool}
      id="tile"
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
      below={`最少按 ${s.press.length} 次。`}
    />
  );
}
