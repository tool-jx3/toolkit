/** 電梯面板：照對的順序按，電梯會到不存在的樓層。規格：docs/refactor/specs/elevator-panel.md */
import { useCallback, useDeferredValue, useMemo } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Section } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { guidePicture, panelPicture } from './art';
import { type ElevatorConfig, mountElevator } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss, problemOf } from './exportHtml';
import { type ElevatorDoc, LOOKS, tool } from './model';
import { MAX_FLOORS, parseFloors, parseOrder } from './rules';
import { LOOK_LABEL, S } from './strings';

const F = createDocFields(tool);
const mount = (root: HTMLElement, config: ElevatorConfig) => mountElevator(root, config, libs);

function FloorsTab() {
  const problem = tool.use(problemOf);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="樓層" persistKey="elevator-panel:floors">
        <F.Text
          label="有哪些樓層"
          hint={`一行一層，由上到下，最多 ${MAX_FLOORS} 層：樓層｜名字｜門打開看到什麼。`}
          rows={12}
          maxLength={3000}
          testId="elevator-floors"
          {...F.on('floors')}
        />
        <F.Text label="一開始停在" maxLength={4} {...F.on('start')} />
      </Section>
      <Section title="隱藏的樓層" persistKey="elevator-panel:secret">
        <F.Text
          label="按的順序"
          hint="用逗號或空白分開，最多 12 次。"
          error={problem ?? undefined}
          maxLength={80}
          testId="elevator-order"
          {...F.on('order')}
        />
        <F.Text label="顯示器上寫" maxLength={4} {...F.on('secret')} />
        <F.Text label="門打開看到" rows={4} maxLength={600} {...F.on('win')} />
      </Section>
    </div>
  );
}
function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="面板" persistKey="elevator-panel:look">
        <F.Seg
          label="材質"
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Slide label="按鈕幾欄" min={1} max={4} {...F.on('columns')} />
        <F.Color label="燈的顏色" {...F.on('glow')} />
        <F.Switch label="多一顆沒有字的按鈕" {...F.on('blank')} />
        <F.Text label="圖上亮著的樓層" hint="用逗號分開。" maxLength={40} {...F.on('lit')} />
        <F.Text label="電梯的牌子" maxLength={16} {...F.on('brand')} />
        <F.Slide label="刮痕與髒污" unit="%" min={0} max={100} {...F.on('wear')} />
      </Section>
      <Section title="玩家的網頁" persistKey="elevator-panel:page">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
        <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      </Section>
    </div>
  );
}
export function App() {
  const d: ElevatorDoc = useDeferredValue(tool.use((v) => v));
  const config = useMemo(() => playConfig(d), [d]);
  const { look, glow } = d;
  const css = useMemo(() => playCss({ look, glow }), [look, glow]);
  const views = useMemo(
    () => [
      { value: 'panel', label: '面板', picture: () => panelPicture(d) },
      { value: 'guide', label: '樓層介紹', picture: () => guidePicture(d) },
    ],
    [d],
  );
  const build = useCallback(() => buildHtml(tool.now()), []);
  const problem = problemOf(d);
  const floors = parseFloors(d.floors);
  return (
    <PictureToolShell
      tool={tool}
      id="elevator"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'floors', label: '樓層', content: <FloorsTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能搭。按的順序和隱藏樓層都鎖著，原始碼裡看不到。',
        disabled: !!problem,
      }}
      views={views}
      below={
        problem ??
        `答案：${parseOrder(d.order, floors)
          .order.map((i) => floors[i]!.label)
          .join(' → ')}。`
      }
    />
  );
}
