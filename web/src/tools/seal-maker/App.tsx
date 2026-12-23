/**
 * 印章產生器：圓章、方印、長條章、日期章、郵戳、火漆，有缺墨、暈開與歪斜，存成透明 PNG。
 * 規格：docs/refactor/specs/seal-maker.md。
 */
import { Dices } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ensureFont } from '@/core/fonts';
import { Button, Field, FontPicker, Notice, Section, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { sealPicture } from './art';
import { finishSeal } from './finish';
import { BORDERS, KINDS, LIMITS, type SealDoc, type SealKind, switchKind, tool } from './model';
import { BORDER_LABEL, KIND_DESC, KIND_LABEL, S } from './strings';

const F = createDocFields(tool);
const range = (k: keyof typeof LIMITS, step = 1) => ({
  min: LIMITS[k][0],
  max: LIMITS[k][1],
  step,
});
const COPIES = 6;
const sealText = (d: SealDoc) =>
  [d.top, d.bottom, d.main, d.date].join('').replace(/\s/g, '') || '印';

/** 字型載好之後加 1，印面重畫 */
function useSealFont(d: SealDoc): number {
  const [tick, setTick] = useState(0);
  const { family, weight } = d.font;
  const text = [...new Set(sealText(d))].sort().join('');
  useEffect(() => {
    let live = true;
    void ensureFont(family, weight, text)
      .catch(() => false)
      .then(() => {
        if (live) setTick((n) => n + 1);
      });
    return () => {
      live = false;
    };
  }, [family, weight, text]);
  return tick;
}

function FaceTab() {
  const d = tool.use((x) => x);
  const { kind } = d;
  const arcs = kind === 'round' || kind === 'post';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="種類" persistKey="seal-maker:kind">
        <F.Pick<SealKind>
          label="種類"
          hint={KIND_DESC[kind]}
          testId="seal-kind"
          get={(x) => x.kind}
          set={switchKind}
          options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
        />
      </Section>
      <Section title="字" persistKey="seal-maker:text">
        {arcs || kind === 'date' ? (
          <F.Text
            label={arcs ? '上面的弧' : '上面'}
            maxLength={40}
            testId="seal-top"
            {...F.on('top')}
          />
        ) : null}
        {kind === 'date' || kind === 'post' ? (
          <F.Text label="日期" hint="可以換行。" rows={2} maxLength={60} {...F.on('date')} />
        ) : null}
        {kind === 'round' || kind === 'square' || kind === 'rect' || kind === 'wax' ? (
          <F.Text
            label={kind === 'round' ? '中間的字' : '字'}
            hint={
              kind === 'square'
                ? '換行可以自己決定每一行有哪些字；第一行在最右邊。'
                : kind === 'round' || kind === 'wax'
                  ? '可以不寫。'
                  : undefined
            }
            rows={2}
            maxLength={60}
            testId="seal-main"
            {...F.on('main')}
          />
        ) : null}
        {arcs || kind === 'date' ? (
          <F.Text label={arcs ? '下面的弧' : '下面'} maxLength={40} {...F.on('bottom')} />
        ) : null}
        <Field label="字型">
          <FontPicker
            value={d.font}
            previewText="機關印信"
            onChange={(v) =>
              tool.edit((x) => {
                x.font = { ...v };
              })
            }
          />
        </Field>
        <F.Slide label="字的大小" unit="%" {...range('textSize', 5)} {...F.on('textSize')} />
        {arcs || kind === 'rect' ? (
          <F.Slide label="字的間距" unit="%" {...range('spacing', 5)} {...F.on('spacing')} />
        ) : null}
      </Section>
      {kind === 'round' || kind === 'wax' ? (
        <Section title="中間的圖案" persistKey="seal-maker:emblem">
          <Field label="圖案">
            <EmblemPicker
              value={d.emblem}
              none="沒有"
              data-testid="seal-emblem"
              onChange={(v) =>
                tool.edit((x) => {
                  x.emblem = v;
                })
              }
            />
          </Field>
        </Section>
      ) : null}
      {kind !== 'wax' ? (
        <Section title="外框" persistKey="seal-maker:border">
          <F.Pick
            label="外框"
            {...F.on('border')}
            options={BORDERS.map((b) => ({ value: b, label: BORDER_LABEL[b] }))}
          />
          <F.Slide label="線的粗細" unit="px" {...range('borderWidth')} {...F.on('borderWidth')} />
          {kind === 'square' || kind === 'rect' ? (
            <F.Switch label="白字" hint="底是滿的、字是空的（白文）。" {...F.on('white')} />
          ) : null}
          {kind === 'square' ? (
            <F.Slide
              label="分成幾行"
              hint="0 是自動。"
              unit="行"
              {...range('columns')}
              {...F.on('columns')}
            />
          ) : null}
          {kind === 'rect' ? <F.Switch label="直的寫" {...F.on('vertical')} /> : null}
          {kind === 'post' ? (
            <F.Seg
              label="右邊的線"
              {...F.on('lines')}
              options={[
                { value: 'wave', label: '波浪' },
                { value: 'straight', label: '直線' },
                { value: 'none', label: '沒有' },
              ]}
            />
          ) : null}
        </Section>
      ) : null}
    </div>
  );
}

function InkTab() {
  const wax = tool.use((d) => d.kind === 'wax');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={wax ? '蠟' : '印泥'} persistKey="seal-maker:ink">
        <F.Color label="顏色" {...F.on('color')} />
        <F.Slide label="歪斜" unit="°" {...range('angle')} {...F.on('angle')} />
        {wax ? (
          <>
            <F.Slide label="邊緣不規則" {...range('waxEdge')} {...F.on('waxEdge')} />
            <F.Slide label="光澤" {...range('waxGloss')} {...F.on('waxGloss')} />
            <F.Switch label="圖案凹下去" hint="關掉是突起來的。" {...F.on('waxSunk')} />
            <F.Switch label="影子" {...F.on('waxShadow')} />
          </>
        ) : (
          <>
            <F.Slide label="缺墨" hint="印泥沒沾好的斑點。" {...range('lack')} {...F.on('lack')} />
            <F.Slide label="蓋歪了" hint="有一邊比較淡。" {...range('press')} {...F.on('press')} />
            <F.Slide label="暈開" {...range('spread')} {...F.on('spread')} />
            <F.Slide label="邊緣毛糙" {...range('rough')} {...F.on('rough')} />
            <F.Slide label="濃淡" unit="%" {...range('density')} {...F.on('density')} />
          </>
        )}
        <Button
          icon={<Dices />}
          data-testid="seal-again"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 9999) + 1;
            })
          }
        >
          {wax ? '換一種形狀' : '換一種痕跡'}
        </Button>
      </Section>
    </div>
  );
}

export function App() {
  const d = tool.use((x) => x);
  const tick = useSealFont(d);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick）之後要重畫
  const picture = useMemo(() => sealPicture(d), [d, tick]);
  const finish = useMemo(() => finishSeal(d), [d]);
  const name = `${KIND_LABEL[d.kind]}-${(d.main || d.top || S.name).split('\n')[0]}`;
  const bundle = useCallback(
    () => ({
      pictures: Array.from({ length: COPIES }, (_, i) => ({
        name: `${name}-${i + 1}`,
        /* 每次蓋的角度也差一點 */
        picture: sealPicture({
          ...d,
          angle: d.angle + (i ? ((d.seed * 7 + i * 5) % 9) - 4 : 0),
        }),
        finish: finishSeal(d, d.seed + i * 131),
      })),
    }),
    [d, name],
  );
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="face"
          items={[
            { value: 'face', label: '印面', content: <FaceTab /> },
            { value: 'ink', label: '痕跡', content: <InkTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PictureExport
                    current={{ name, picture, finish }}
                    bundle={{ label: `蓋 ${COPIES} 次（ZIP）`, name, build: bundle }}
                  />
                  <Notice tone="info">只拿來做遊戲道具，不要做真實機關或個人的印章。</Notice>
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <PictureStage
          picture={picture}
          finish={finish}
          label="印章預覽"
          testId="seal-canvas"
          defaultBackground={{ kind: 'color', color: '#f3ead6' }}
        />
      }
    />
  );
}
