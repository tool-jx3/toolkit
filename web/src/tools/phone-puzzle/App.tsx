/** 電話謎題：撥得通的電話與電話簿。規格：docs/refactor/specs/phone-puzzle.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { bookPicture, hostPicture } from './art';
import { mountPhone } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import {
  KINDS,
  type Line,
  lineProblem,
  MAX_LINES,
  newLine,
  PHONES,
  type PhoneDoc,
  tool,
} from './model';
import { KIND_LABEL, PHONE_LABEL, S } from './strings';

const F = createDocFields(tool);

function LinesTab() {
  const lines = tool.use((d) => d.lines);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(lines, id);
  const l = lines[i];
  const problem = tool.use((d) => (i < 0 ? null : lineProblem(d, i)));
  const on = <K extends keyof Line>(k: K) => ({
    get: (d: PhoneDoc) => (d.lines[i] ?? newLine())[k],
    set: (d: PhoneDoc, v: Line[K]) => {
      const x = d.lines[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="打得通的號碼" persistKey="phone-puzzle:lines">
        <PickList
          aria-label="號碼"
          items={lines}
          selectedId={l?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.lines))}
          create={newLine}
          name={(x, k) => x.name.trim() || `第 ${k + 1} 支`}
          meta={(x) => x.number}
          max={MAX_LINES}
          addLabel="加一支"
          removeLabel="拿掉這支"
          empty="還沒有號碼。"
        />
      </Section>
      {l ? (
        <Section title="這一支" persistKey="phone-puzzle:line">
          <F.Text
            label="號碼"
            maxLength={24}
            error={problem ?? undefined}
            testId="phone-number"
            {...on('number')}
          />
          <F.Text label="誰的電話" maxLength={30} {...on('name')} />
          <F.Switch label="印在玩家的電話簿上" {...on('listed')} />
          <F.Seg
            label="打過去會怎樣"
            columns={2}
            {...on('kind')}
            options={KINDS.map((v) => ({ value: v, label: KIND_LABEL[v] }))}
          />
          {l.kind === 'voice' || l.kind === 'fax' ? (
            <F.Text label="說什麼" hint="一行一句。" rows={4} maxLength={600} {...on('text')} />
          ) : null}
          {l.kind === 'voice' ? (
            <F.Text
              label="語音選單"
              hint="一行一個，寫成「1=說的話」。"
              rows={3}
              maxLength={600}
              {...on('menu')}
            />
          ) : null}
        </Section>
      ) : null}
    </div>
  );
}
function PhoneTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="電話" persistKey="phone-puzzle:phone">
        <F.Seg
          label="哪一種"
          {...F.on('phone')}
          options={PHONES.map((v) => ({ value: v, label: PHONE_LABEL[v] }))}
        />
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開場的說明" rows={2} maxLength={300} {...F.on('intro')} />
        <F.Text label="打錯時說的話" rows={2} maxLength={200} {...F.on('wrong')} />
        <F.Switch label="唸出來" hint="用玩家瀏覽器的中文語音。" {...F.on('speak')} />
      </Section>
      <Section title="電話簿" persistKey="phone-puzzle:book">
        <F.Text label="封面的字" maxLength={30} {...F.on('book')} />
        <F.Slide
          label="湊數的人家"
          hint="和真的號碼混在一起。"
          unit="家"
          min={0}
          max={40}
          {...F.on('filler')}
        />
        <Button
          icon={<Shuffle />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一批人家
        </Button>
      </Section>
    </div>
  );
}

type View = 'play' | 'book' | 'host';
export function App() {
  const live = tool.use((d) => d);
  const d: PhoneDoc = useDeferredValue(live);
  const [view, setView] = useState<View>('play');
  const config = useMemo(() => playConfig(d), [d]);
  const page = view === 'host' ? 'host' : 'book';
  const picture = useMemo(() => (page === 'host' ? hostPicture(d) : bookPicture(d)), [d, page]);
  const html = useCallback(async () => buildHtml(tool.now()), []);
  const name = d.title.trim() || S.name;
  const nameOf = (p: 'book' | 'host') => `${name}-${p === 'host' ? '主持人號碼表' : '電話簿'}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="lines"
          items={[
            { value: 'lines', label: '號碼', content: <LinesTab /> },
            { value: 'phone', label: '電話與電話簿', content: <PhoneTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="給玩家" persistKey="phone-puzzle:html">
                    <PlayerHtmlButton
                      build={html}
                      fileName={htmlFileName(d)}
                      note="玩家用瀏覽器打開就能撥，手機也可以。"
                      testId="phone-html"
                    />
                  </Section>
                  <PictureExport
                    current={{ name: nameOf(page), picture }}
                    bundle={{
                      label: '電話簿和號碼表（ZIP）',
                      name,
                      build: () => ({
                        pictures: [
                          { name: nameOf('book'), picture: bookPicture(d) },
                          { name: nameOf('host'), picture: hostPicture(d) },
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
              { value: 'play', label: '試打' },
              { value: 'book', label: '電話簿' },
              { value: 'host', label: '主持人號碼表' },
            ]}
          />
          {view === 'play' ? (
            <MountedPlay
              id="phone-play"
              css={playCss}
              mount={mountPhone}
              config={config}
              testId="phone-play"
            />
          ) : (
            <PictureStage picture={picture} label="電話簿預覽" testId="phone-canvas" />
          )}
        </div>
      }
    />
  );
}
