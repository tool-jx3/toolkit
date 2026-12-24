/** 拆彈謎題：一個人看炸彈、其他人看手冊。規格：docs/refactor/specs/bomb-puzzle.md */
import { Bomb, BookOpen } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { OPENING_OPTIONS } from '@/core/vector/openingIds';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { answerPicture, manualPicture } from './art';
import { mountBomb } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { type BombDoc, build, MAX_MODULES, pagesOf, tool, uid } from './model';
import { MODULE_KINDS, type ModuleKind } from './rules';
import { KIND_LABEL, S } from './strings';

const F = createDocFields(tool);
const next = (k: 'bomb' | 'manual') =>
  tool.edit((d) => {
    d[k] = (d[k] % 99999) + 1;
  });

function BombTab() {
  const modules = tool.use((d) => d.modules);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(modules, id);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="機關" persistKey="bomb-puzzle:modules">
        <PickList
          aria-label="機關"
          items={modules}
          selectedId={modules[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.modules))}
          create={() => ({ id: uid(), kind: MODULE_KINDS[modules.length % MODULE_KINDS.length]! })}
          name={(m, k) => `${k + 1}. ${KIND_LABEL[m.kind]}`}
          min={1}
          max={MAX_MODULES}
          addLabel="加一個"
          removeLabel="拿掉這個"
        />
        <F.Seg
          label="這個機關的種類"
          columns={2}
          get={(d) => d.modules[i]?.kind ?? 'wires'}
          set={(d, v) => {
            d.modules[i]!.kind = v;
          }}
          options={MODULE_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
        />
      </Section>
      <Section title="編號" persistKey="bomb-puzzle:seed">
        <F.Num
          label="炸彈編號"
          hint="換一顆炸彈，手冊不變。"
          min={1}
          max={99999}
          {...F.on('bomb')}
        />
        <F.Num
          label="手冊編號"
          hint="換一套規則，手冊要重新匯出。"
          min={1}
          max={99999}
          {...F.on('manual')}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Bomb />}
            variant="primary"
            onClick={() => next('bomb')}
            data-testid="bomb-next"
          >
            換一顆炸彈
          </Button>
          <Button icon={<BookOpen />} onClick={() => next('manual')}>
            換一本手冊
          </Button>
        </div>
      </Section>
    </div>
  );
}

function StoryTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="時間與失誤" persistKey="bomb-puzzle:time">
        <div className="grid grid-cols-2 gap-3">
          <F.Num label="分" min={0} max={60} {...F.on('minutes')} />
          <F.Num label="秒" min={0} max={59} {...F.on('seconds')} />
        </div>
        <F.Num label="失誤幾次就爆炸" min={1} max={9} {...F.on('strikes')} />
        <F.Color label="計時器的顏色" {...F.on('accent')} />
      </Section>
      <Section title="文字" persistKey="bomb-puzzle:text">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開始前" rows={3} maxLength={300} {...F.on('intro')} />
        <F.Pick label="開場圖" {...F.on('opening')} options={OPENING_OPTIONS} testId="opening" />
        <F.Text label="拆掉之後" rows={3} maxLength={300} {...F.on('win')} />
        <F.Text label="爆炸之後" rows={3} maxLength={300} {...F.on('lose')} />
      </Section>
    </div>
  );
}

type View = 'play' | 'answer' | ModuleKind;

export function App() {
  const live = tool.use((d) => d);
  const d: BombDoc = useDeferredValue(live);
  const [chosen, setView] = useState<View>('play');
  const pages = pagesOf(d);
  const view: View =
    chosen === 'play' || chosen === 'answer' || pages.includes(chosen) ? chosen : 'play';
  const built = useMemo(() => build(d), [d]);
  const config = useMemo(() => playConfig(d, built), [d, built]);
  const name = d.title.trim() || S.name;
  const page: ModuleKind | 'answer' = view === 'play' ? pages[0]! : view;
  const picture = useMemo(
    () => (page === 'answer' ? answerPicture(d, built) : manualPicture(d, built, page)),
    [d, built, page],
  );
  const nameOf = (v: ModuleKind | 'answer') =>
    v === 'answer' ? `${name}-主持人解答` : `手冊${d.manual}號-${KIND_LABEL[v]}`;
  const html = useCallback(async () => {
    const now = tool.now();
    return buildHtml(now, build(now));
  }, []);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="bomb"
          items={[
            { value: 'bomb', label: '機關', content: <BombTab /> },
            { value: 'story', label: '時間與文字', content: <StoryTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="給看炸彈的人" persistKey="bomb-puzzle:html">
                    <PlayerHtmlButton
                      build={html}
                      fileName={htmlFileName(d)}
                      note="只給看炸彈的那位玩家；手冊的圖給其他人。"
                      testId="bomb-html"
                    />
                  </Section>
                  <PictureExport
                    current={{ name: nameOf(page), picture }}
                    bundle={{
                      label: '整本手冊和解答（ZIP）',
                      name,
                      build: () => ({
                        pictures: [
                          ...pages.map((k) => ({
                            name: nameOf(k),
                            picture: manualPicture(d, built, k),
                          })),
                          { name: nameOf('answer'), picture: answerPicture(d, built) },
                        ],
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
              { value: 'play', label: '炸彈' },
              ...pages.map((k) => ({ value: k, label: `手冊：${KIND_LABEL[k]}` })),
              { value: 'answer', label: '解答' },
            ]}
          />
          {view === 'play' ? (
            <MountedPlay
              id="bomb-play"
              css={playCss}
              mount={mountBomb}
              config={config}
              testId="bomb-play"
            />
          ) : (
            <PictureStage picture={picture} label="手冊預覽" testId="bomb-canvas" />
          )}
        </div>
      }
    />
  );
}
