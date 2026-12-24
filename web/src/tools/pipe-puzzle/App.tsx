/** 管線機關：轉動格子，把源頭接到每個終點。規格：docs/refactor/specs/pipe-puzzle.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { pipesPicture } from './art';
import { mountPipes } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { FLOW, type PipeDoc, THEMES, tool } from './model';
import { makePipes } from './rules';
import { ENDS, S, THEME_LABEL } from './strings';

const F = createDocFields(tool);

function PuzzleTab() {
  const theme = tool.use((d) => d.theme);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="pipe-puzzle:puzzle">
        <F.Seg
          label="種類"
          get={(d) => d.theme}
          set={(d, v) => {
            if (d.color === FLOW[d.theme]) d.color = FLOW[v];
            d.theme = v;
          }}
          options={THEMES.map((v) => ({ value: v, label: THEME_LABEL[v] }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <F.Num label="橫的幾格" min={3} max={10} {...F.on('cols')} />
          <F.Num label="直的幾格" min={3} max={10} {...F.on('rows')} />
        </div>
        <F.Slide
          label={`幾個${ENDS[theme][1]}`}
          hint="格子太少時會少幾個。"
          min={1}
          max={8}
          {...F.on('sinks')}
        />
        <F.Slide
          label="固定的格子"
          hint="不能轉，越多越簡單。"
          unit="%"
          min={0}
          max={60}
          step={5}
          {...F.on('fixed')}
        />
        <Button
          icon={<Shuffle />}
          variant="primary"
          data-testid="pipe-next"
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
      <Section title="玩法" persistKey="pipe-puzzle:rules">
        <F.Switch
          label="流過的地方變色"
          hint="關掉之後，要按按鈕才知道對不對。"
          {...F.on('show')}
        />
        <F.Num label="限時" hint="0 是不限時。" unit="秒" min={0} max={1800} {...F.on('time')} />
      </Section>
    </div>
  );
}
function TextTab() {
  return (
    <Section title="文字與顏色" persistKey="pipe-puzzle:text">
      <F.Text label="標題" maxLength={40} {...F.on('title')} />
      <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
      <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
      <F.Text label="解開之後" rows={3} maxLength={300} {...F.on('win')} />
      <F.Text label="時間到" rows={2} maxLength={300} {...F.on('lose')} />
      <F.Color label="流過的顏色" {...F.on('color')} />
    </Section>
  );
}

type View = 'play' | 'puzzle' | 'answer';
export function App() {
  const live = tool.use((d) => d);
  const d: PipeDoc = useDeferredValue(live);
  const [view, setView] = useState<View>('play');
  const { cols, rows, sinks, fixed, seed, theme } = d;
  const pipes = useMemo(
    () => makePipes({ cols, rows, sinks, fixed, seed }),
    [cols, rows, sinks, fixed, seed],
  );
  const config = useMemo(() => playConfig(d, pipes), [d, pipes]);
  const css = useMemo(() => playCss({ theme }), [theme]);
  const answer = view === 'answer';
  const picture = useMemo(() => pipesPicture(d, pipes, answer), [d, pipes, answer]);
  const html = useCallback(async () => {
    const n = tool.now();
    return buildHtml(n, makePipes(n));
  }, []);
  const name = d.title.trim() || S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="puzzle"
          items={[
            { value: 'puzzle', label: '題目', content: <PuzzleTab /> },
            { value: 'text', label: '文字', content: <TextTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="給玩家" persistKey="pipe-puzzle:html">
                    <PlayerHtmlButton
                      build={html}
                      fileName={htmlFileName(d)}
                      note="玩家用瀏覽器打開就能玩，手機也可以。"
                      testId="pipe-html"
                    />
                  </Section>
                  <PictureExport
                    current={{ name: `${name}-${answer ? '解答' : '題目'}`, picture }}
                    bundle={{
                      label: '題目和解答（ZIP）',
                      name,
                      build: () => ({
                        pictures: [false, true].map((a) => ({
                          name: `${name}-${a ? '解答' : '題目'}`,
                          picture: pipesPicture(d, pipes, a),
                        })),
                      }),
                    }}
                  />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<View>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'play', label: '試玩' },
              { value: 'puzzle', label: '題目的圖' },
              { value: 'answer', label: '解答' },
            ]}
          />
          {view === 'play' ? (
            <MountedPlay
              id="pipe-play"
              css={css}
              mount={mountPipes}
              config={config}
              testId="pipe-play"
            />
          ) : (
            <PictureStage picture={picture} label="管線機關預覽" testId="pipe-canvas" />
          )}
        </div>
      }
    />
  );
}
