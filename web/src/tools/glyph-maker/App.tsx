/** 架空文字：一整套不重複的字形、銘文與對照表。規格：docs/refactor/specs/glyph-maker.md */
import { Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Notice, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { inscription, keyTable, knownSet, wrapText } from './art';
import { makeAlphabet } from './glyphs';
import { type GlyphDoc, INKS, isWitch, STYLES, tool } from './model';
import { FLOW_LABEL, PAPER_LABEL, S, SET_LABEL, STYLE_LABEL } from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((v) => ({ value: v, label: m[v] }));

function LetterTab({ missing }: { missing: string[] }) {
  const style = tool.use((d) => d.style);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這套文字" persistKey="glyph-maker:set">
        <F.Seg
          label="筆觸"
          columns={3}
          {...F.on('style')}
          options={STYLES.map((v) => ({ value: v, label: STYLE_LABEL[v] }))}
        />
        {isWitch(style) ? (
          <Notice>
            {S.witch}
            {style === 'witchModern' ? S.witchModern : null}
          </Notice>
        ) : (
          <>
            <F.Seg label="對應" hint="數字也有字形。" {...F.on('set')} options={opts(SET_LABEL)} />
            <F.Num label="文字編號" min={1} max={99999} {...F.on('seed')} />
            <Button
              icon={<Dices />}
              variant="primary"
              data-testid="glyph-again"
              onClick={() =>
                tool.edit((d) => {
                  d.seed = (d.seed % 99999) + 1;
                })
              }
            >
              換一套文字
            </Button>
          </>
        )}
      </Section>
      <Section title="銘文" persistKey="glyph-maker:text">
        <F.Text label="要寫的話" rows={4} maxLength={300} testId="glyph-text" {...F.on('text')} />
        {missing.length ? (
          <Notice tone="warning">
            沒有這些字的字形，會跳過：{missing.slice(0, 12).join('、')}
          </Notice>
        ) : null}
        <F.Seg label="方向" {...F.on('flow')} options={opts(FLOW_LABEL)} />
        <F.Slide label="一行幾個字" min={4} max={30} {...F.on('wrap')} />
      </Section>
    </div>
  );
}

function LookTab() {
  const style = tool.use((d) => d.style);
  return (
    <Section title="外觀" persistKey="glyph-maker:look">
      <F.Seg
        label="底"
        columns={2}
        get={(d) => d.paper}
        set={(d, v) => {
          if (d.ink === INKS[d.paper]) d.ink = INKS[v];
          d.paper = v;
        }}
        options={opts(PAPER_LABEL)}
      />
      <F.Color label="墨色" {...F.on('ink')} />
      {isWitch(style) ? null : (
        <F.Slide label="粗細" unit="%" min={50} max={180} step={5} {...F.on('weight')} />
      )}
      <F.Switch label="銘文的外框" {...F.on('frame')} />
      <F.Slide label="殘缺的對照表給幾成" unit="%" min={0} max={100} step={5} {...F.on('known')} />
    </Section>
  );
}

type View = 'text' | 'key' | 'part';
const VIEW: Record<View, string> = { text: '銘文', key: '對照表', part: '殘缺的對照表' };

export function App() {
  const live = tool.use((d) => d);
  const d: GlyphDoc = useDeferredValue(live);
  const [view, setView] = useState<View>('text');
  const { style, set, seed } = d;
  const letters = useMemo(() => makeAlphabet({ style, set, seed }), [style, set, seed]);
  const make = (v: View) =>
    v === 'text'
      ? inscription(d, letters)
      : keyTable(d, letters, v === 'part' ? knownSet(d) : null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: make 只用到 d 與 letters
  const picture = useMemo(() => make(view), [d, letters, view]);
  const title = isWitch(style) ? `${S.name}-${STYLE_LABEL[style]}` : `${S.name}${d.seed}`;
  const nameOf = (v: View) => `${title}-${VIEW[v]}`;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="letters"
          items={[
            {
              value: 'letters',
              label: '文字',
              content: <LetterTab missing={wrapText(d).missing} />,
            },
            { value: 'look', label: '外觀', content: <LookTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={{ name: nameOf(view), picture }}
                  bundle={{
                    label: '銘文和兩種對照表（ZIP）',
                    name: title,
                    build: () => ({
                      pictures: (['text', 'key', 'part'] as const).map((v) => ({
                        name: nameOf(v),
                        picture: make(v),
                      })),
                    }),
                  }}
                />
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
            options={(Object.keys(VIEW) as View[]).map((v) => ({ value: v, label: VIEW[v] }))}
          />
          <PictureStage picture={picture} label={`${VIEW[view]}預覽`} testId="glyph-canvas" />
        </div>
      }
    />
  );
}
