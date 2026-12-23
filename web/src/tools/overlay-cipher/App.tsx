/** 疊圖密碼：每張紙都只有雜點，疊起來才看得到。規格：docs/refactor/specs/overlay-cipher.md */
import { Shuffle } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Section, Segmented, Tabs } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { SecretFields } from '@/ui/SecretFields';
import { sharesOf, sheetPicture } from './art';
import { mountOverlay } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import {
  assets,
  countOf,
  imageIds,
  nameOf,
  type OverlayDoc,
  SHAPES,
  type SheetShape,
  tool,
} from './model';
import { S, SHAPE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function SecretTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="藏起來的東西" persistKey="overlay-cipher:secret">
        <SecretFields tool={tool} fields={F} assets={assets} testId="overlay-text" />
      </Section>
      <Section title="紙" persistKey="overlay-cipher:sheets">
        <F.Seg
          label="分成幾張"
          hint="三張時，三張都疊上才看得到，字也比較淡。"
          {...F.on('count')}
          options={[
            { value: '2', label: '兩張' },
            { value: '3', label: '三張' },
          ]}
        />
        <F.Text label="每張下面的字" hint="一行一張。" rows={3} maxLength={80} {...F.on('names')} />
        <Button
          icon={<Shuffle />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一種雜點
        </Button>
      </Section>
    </div>
  );
}
function LookTab() {
  const clear = tool.use((d) => d.clear);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="外觀" persistKey="overlay-cipher:look">
        <F.Seg
          label="紙的形狀"
          {...F.on('shape')}
          options={(Object.keys(SHAPES) as SheetShape[]).map((v) => ({
            value: v,
            label: SHAPE_LABEL[v],
          }))}
        />
        <F.Slide
          label="長邊幾格"
          hint="格子越多字越細緻，但越難對齊。"
          min={40}
          max={200}
          step={5}
          {...F.on('cells')}
        />
        <F.Color label="墨色" {...F.on('ink')} />
        <F.Switch label="第一張也透明" {...F.on('clear')} />
        {clear ? null : <F.Color label="第一張的底" {...F.on('paper')} />}
        <F.Switch label="角落的對齊記號" {...F.on('marks')} />
      </Section>
      <Section title="玩家的 HTML" persistKey="overlay-cipher:story">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開始前" rows={2} maxLength={300} {...F.on('intro')} />
        <F.Text label="對齊之後" rows={2} maxLength={300} {...F.on('done')} />
      </Section>
    </div>
  );
}

type View = 'all' | '0' | '1' | '2' | 'play';
export function App() {
  const live = tool.use((d) => d);
  const d: OverlayDoc = useDeferredValue(live);
  const [chosen, setView] = useState<View>('all');
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const n = countOf(d);
  const view: View = chosen === '2' && n === 2 ? 'all' : chosen;
  const { secret, image, count, shape, cells, seed } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只有這幾項會改變雜點
  const shares = useMemo(
    () => sharesOf(d, bitmaps),
    [secret, image, count, shape, cells, seed, bitmaps],
  );
  const which = view === 'all' || view === 'play' ? 'all' : Number(view);
  const picture = useMemo(() => sheetPicture(d, shares, which), [d, shares, which]);
  const config = useMemo(() => playConfig(d, shares), [d, shares]);
  const css = useMemo(() => playCss(d.paper), [d.paper]);
  const title = (w: number | 'all') =>
    w === 'all' ? `${S.name}-疊起來` : `${S.name}-${w + 1}-${nameOf(d, w)}`;
  const html = useCallback(async () => buildHtml(tool.now(), shares), [shares]);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="secret"
          items={[
            { value: 'secret', label: '藏什麼', content: <SecretTab /> },
            { value: 'look', label: '外觀與文字', content: <LookTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="給玩家" persistKey="overlay-cipher:html">
                    <PlayerHtmlButton
                      build={html}
                      fileName={htmlFileName(d)}
                      note="玩家用瀏覽器打開，拖著紙疊。"
                      testId="overlay-html"
                    />
                  </Section>
                  <PictureExport
                    current={{ name: title(which), picture }}
                    bundle={{
                      label: `${n} 張紙和疊起來的樣子（ZIP）`,
                      name: S.name,
                      build: () => ({
                        pictures: [...Array.from({ length: n }, (_, i) => i), 'all' as const].map(
                          (w) => ({ name: title(w), picture: sheetPicture(d, shares, w) }),
                        ),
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
              { value: 'all', label: '疊起來' },
              ...Array.from({ length: n }, (_, i) => ({
                value: String(i) as View,
                label: `第 ${i + 1} 張`,
              })),
              { value: 'play', label: '試玩' },
            ]}
          />
          {view === 'play' ? (
            <MountedPlay
              id="overlay-play"
              css={css}
              mount={mountOverlay}
              config={config}
              testId="overlay-play"
            />
          ) : (
            <PictureStage picture={picture} label="疊圖密碼預覽" testId="overlay-canvas" />
          )}
        </div>
      }
    />
  );
}
