/** 開鎖：把鎖針轉到對的角度插進缺口。規格：docs/refactor/specs/lockpick.md */
import { KeyRound } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { answerPicture } from './art';
import { mountLock } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { AUTO, build, type LockDoc, levelFor, METALS, OUTCOMES, tool } from './model';
import { LEVELS } from './rules';
import { LEVEL_LABEL, METAL_LABEL, OUTCOME_LABEL, S } from './strings';

const F = createDocFields(tool);

function LockTab() {
  const level = tool.use((d) => d.level);
  const ask = tool.use((d) => d.ask);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這把鎖" persistKey="lockpick:lock">
        <F.Slide
          label="難度"
          hint={`${LEVEL_LABEL[level - 1]}：${LEVELS[level - 1]!.rings} 圈`}
          min={1}
          max={LEVELS.length}
          {...F.on('level')}
        />
        <Button
          icon={<KeyRound />}
          variant="primary"
          data-testid="lock-next"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一把鎖
        </Button>
        <F.Num label="鎖的編號" min={1} max={99999} {...F.on('seed')} />
      </Section>
      <Section title="擲骰與限制" persistKey="lockpick:rules">
        <F.Switch label="先問擲骰結果" hint="越成功，鎖越簡單。" {...F.on('ask')} />
        {ask ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm text-muted">
            {OUTCOMES.map((o) => {
              const l = levelFor(level, o);
              return (
                <li key={o}>
                  {OUTCOME_LABEL[o]}：{l === AUTO ? '直接打開' : LEVEL_LABEL[l - 1]}
                </li>
              );
            })}
          </ul>
        ) : null}
        <F.Num label="限時" hint="0 是不限時。" unit="秒" min={0} max={1800} {...F.on('time')} />
        <F.Num
          label="插錯幾次就失敗"
          hint="0 是不限。"
          unit="次"
          min={0}
          max={20}
          {...F.on('tries')}
        />
        <F.Switch label="角度對了會變綠" {...F.on('hint')} />
      </Section>
    </div>
  );
}
function StoryTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="文字" persistKey="lockpick:text">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
        <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
        <F.Text label="打開之後" rows={3} maxLength={300} {...F.on('win')} />
        <F.Text label="失敗之後" rows={3} maxLength={300} {...F.on('lose')} />
      </Section>
      <Section title="外觀" persistKey="lockpick:look">
        <F.Seg
          label="鎖的材質"
          {...F.on('metal')}
          options={METALS.map((v) => ({ value: v, label: METAL_LABEL[v] }))}
        />
        <F.Color label="強調色" {...F.on('accent')} />
      </Section>
    </div>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d: LockDoc = useDeferredValue(live);
  const [view, setView] = useState<'play' | 'answer'>('play');
  const [which, setWhich] = useState(0);
  const { ask, level, seed } = d;
  const built = useMemo(() => build({ ask, level, seed }), [ask, level, seed]);
  const config = useMemo(() => playConfig(d, built), [d, built]);
  const b = built[Math.min(which, built.length - 1)]!;
  const picture = useMemo(() => answerPicture(d.title, b), [d.title, b]);
  const name = d.title.trim() || S.name;
  const html = useCallback(async () => {
    const now = tool.now();
    return buildHtml(now, build(now));
  }, []);
  const fileOf = (l: number) => `${name}-解答-${LEVEL_LABEL[l - 1]}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="lock"
          items={[
            { value: 'lock', label: '鎖', content: <LockTab /> },
            { value: 'story', label: '文字與外觀', content: <StoryTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="給玩家" persistKey="lockpick:html">
                    <PlayerHtmlButton
                      build={html}
                      fileName={htmlFileName(d)}
                      note="玩家用瀏覽器打開就能玩，手機也可以。"
                      testId="lock-html"
                    />
                  </Section>
                  <PictureExport
                    current={{ name: fileOf(b.level), picture }}
                    bundle={
                      built.length > 1
                        ? {
                            label: `每一種難度的解答（${built.length} 張，ZIP）`,
                            name: `${name}-解答`,
                            build: () => ({
                              pictures: built.map((x) => ({
                                name: fileOf(x.level),
                                picture: answerPicture(d.title, x),
                              })),
                            }),
                          }
                        : undefined
                    }
                  >
                    <p className="m-0 text-sm text-muted">圖是主持人的解答。</p>
                  </PictureExport>
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'play' | 'answer'>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'play', label: '試玩' },
              { value: 'answer', label: '解答' },
            ]}
          />
          {view === 'play' ? (
            <MountedPlay
              id="lock-play"
              css={playCss}
              mount={mountLock}
              config={config}
              testId="lock-play"
            />
          ) : (
            <>
              {built.length > 1 ? (
                <Segmented
                  aria-label="哪一種難度"
                  value={String(built.indexOf(b))}
                  onValueChange={(v) => setWhich(Number(v))}
                  options={built.map((x, i) => ({
                    value: String(i),
                    label: LEVEL_LABEL[x.level - 1]!,
                  }))}
                />
              ) : null}
              <PictureStage picture={picture} label="解答預覽" testId="lock-canvas" />
            </>
          )}
        </div>
      }
    />
  );
}
