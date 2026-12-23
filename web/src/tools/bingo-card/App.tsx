/** 賓果卡產生器。規格：docs/refactor/specs/bingo-card.md */
import { ChevronLeft, ChevronRight, Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { cardPicture, PAGE, pages } from './art';
import { mountBingo } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { type BingoDoc, itemsOf, MAX_CARDS, makeCards, needed, POOL_IDS, tool } from './model';
import { linesOf, POOLS } from './pools';
import { POOL_LABEL, S, STYLE_LABEL } from './strings';

const F = createDocFields(tool);

function ItemsTab() {
  const d = tool.use((v) => v);
  const items = itemsOf(d);
  const enough = items.length >= needed(d);
  const preset = d.pool === 'own' ? null : d.pool;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="題目" persistKey="bingo-card:items">
        <F.Pick
          label="題庫"
          {...F.on('pool')}
          options={POOL_IDS.map((v) => ({
            value: v,
            label: v === 'own' ? POOL_LABEL[v] : `${POOL_LABEL[v]}・${linesOf(POOLS[v]).length} 題`,
          }))}
        />
        {preset ? (
          <Button
            onClick={() =>
              tool.edit((x) => {
                x.own = POOLS[preset];
                x.pool = 'own';
              })
            }
          >
            拿這組來改
          </Button>
        ) : (
          <F.Text
            label="自己的題目"
            hint={`一行一題，重複的只算一次。現在有 ${items.length} 題，至少要 ${needed(d)} 題。`}
            error={enough ? undefined : `還差 ${needed(d) - items.length} 題。`}
            rows={12}
            maxLength={6000}
            testId="bingo-own"
            {...F.on('own')}
          />
        )}
      </Section>
      <Section title="卡片" persistKey="bingo-card:card">
        <F.Seg
          label="大小"
          get={(x) => String(x.size)}
          set={(x, v) => {
            x.size = Number(v) as BingoDoc['size'];
          }}
          options={['3', '4', '5'].map((v) => ({ value: v, label: `${v} × ${v}` }))}
        />
        {d.size % 2 ? (
          <>
            <F.Switch label="中間是免費格" {...F.on('free')} />
            {d.free ? <F.Text label="免費格的字" maxLength={12} {...F.on('freeText')} /> : null}
          </>
        ) : null}
        <F.Num label="幾張" min={1} max={MAX_CARDS} {...F.on('count')} />
        <Button
          icon={<Dices />}
          data-testid="bingo-again"
          onClick={() =>
            tool.edit((x) => {
              x.seed = 1 + Math.floor(Math.random() * 1_999_999_999);
            })
          }
        >
          換一批
        </Button>
      </Section>
    </div>
  );
}
function LookTab() {
  const style = tool.use((d) => d.style);
  return (
    <Section title="畫面" persistKey="bingo-card:look">
      <F.Text label="標題" maxLength={30} {...F.on('title')} />
      <F.Text label="副標題" maxLength={50} {...F.on('subtitle')} />
      <F.Seg
        label="風格"
        columns={2}
        {...F.on('style')}
        options={(['fresh', 'horror', 'parchment', 'mono'] as const).map((v) => ({
          value: v,
          label: STYLE_LABEL[v],
        }))}
      />
      {style === 'mono' ? null : <F.Color label="主色" {...F.on('accent')} />}
      <F.Switch label="印編號" {...F.on('numbered')} />
    </Section>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const { cards, problem } = useMemo(() => makeCards(d), [d]);
  const [at, setAt] = useState(0);
  const [view, setView] = useState<'print' | 'play'>('print');
  const i = Math.min(at, Math.max(0, cards.length - 1));
  const picture = useMemo(() => cardPicture(d, cards[i] ?? [], i + 1), [d, cards, i]);
  const config = useMemo(() => playConfig(d, true), [d]);
  const css = useMemo(() => playCss(d), [d]);
  const html = useCallback(async () => buildHtml(d), [d]);
  const name = d.title.trim() || S.name;
  const nameOf = (k: number) => `${name}-${String(k + 1).padStart(2, '0')}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="items"
          items={[
            { value: 'items', label: '題目', content: <ItemsTab /> },
            { value: 'look', label: '畫面', content: <LookTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="印出來" persistKey="bingo-card:pdf">
                    <F.Seg
                      label="一頁幾張"
                      hint="A4 的紙。"
                      get={(x) => String(x.perPage)}
                      set={(x, v) => {
                        x.perPage = v === '2' ? 2 : 1;
                      }}
                      options={[
                        { value: '1', label: '一張' },
                        { value: '2', label: '兩張' },
                      ]}
                    />
                    <PicturePdfButton
                      label={`存成 PDF（${cards.length} 張）`}
                      name={name}
                      size={PAGE[d.perPage]}
                      build={() => pages(d, cards).map((p) => ({ picture: p }))}
                      disabled={problem}
                      testId="bingo-pdf"
                    />
                  </Section>
                  <Section title="線上玩" persistKey="bingo-card:html">
                    <PlayerHtmlButton
                      build={html}
                      fileName={htmlFileName(d)}
                      note="同一個檔案給所有玩家，每個人打開會抽到不同的卡。"
                      disabled={!!problem}
                      testId="bingo-html"
                    />
                  </Section>
                  <PictureExport
                    current={{ name: nameOf(i), picture }}
                    bundle={{
                      label: `全部 ${cards.length} 張（ZIP）`,
                      name,
                      build: () => ({
                        pictures: cards.map((c, k) => ({
                          name: nameOf(k),
                          picture: cardPicture(d, c, k + 1),
                        })),
                      }),
                    }}
                    disabled={problem}
                  />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented<'print' | 'play'>
              aria-label="預覽"
              value={view}
              onValueChange={setView}
              options={[
                { value: 'print', label: '印的卡' },
                { value: 'play', label: '玩家的網頁' },
              ]}
            />
            {view === 'print' && cards.length > 1 ? (
              <div className="flex items-center gap-2 text-sm">
                <Button
                  size="sm"
                  icon={<ChevronLeft />}
                  aria-label="上一張"
                  disabled={i <= 0}
                  onClick={() => setAt(i - 1)}
                />
                <span className="tabular-nums" data-testid="bingo-at">
                  {i + 1} / {cards.length}
                </span>
                <Button
                  size="sm"
                  icon={<ChevronRight />}
                  aria-label="下一張"
                  disabled={i >= cards.length - 1}
                  onClick={() => setAt(i + 1)}
                />
              </div>
            ) : null}
          </div>
          {problem ? (
            <p role="alert" className="m-0 rounded-md border border-border bg-surface p-4">
              {problem}
            </p>
          ) : view === 'play' ? (
            <MountedPlay
              id="bingo-play"
              css={css}
              mount={mountBingo}
              config={config}
              testId="bingo-play"
            />
          ) : (
            <PictureStage picture={picture} label="賓果卡預覽" testId="bingo-canvas" />
          )}
        </div>
      }
    />
  );
}
