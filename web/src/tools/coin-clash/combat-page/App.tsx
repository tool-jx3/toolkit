/** 戰鬥書頁：好幾顆骰子的卡片與逐骰拼點。規格：docs/refactor/specs/combat-page.md */

import { ArrowLeftRight, Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { duelClip, oddsPicture, pagePicture } from './art';
import { assets, imageIds, newDie, type Page, type PageDie, type PageDoc, tool } from './model';
import { findDuel, KINDS, type Kind, MAX_DICE, MAX_FACE, pageOdds, type Side } from './rules';
import { duelLog, KIND_LABEL, oddsLine, pageText, rangeText, S, SIDE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);

function SideTab({ side }: { side: Side }) {
  const p = tool.use((d) => d[side]);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(p.dice, id);
  const on = <K extends keyof Page>(k: K) => ({
    get: (d: PageDoc) => d[side][k],
    set: (d: PageDoc, v: Page[K]) => {
      d[side][k] = v;
    },
  });
  const die = <K extends keyof PageDie>(k: K) => ({
    get: (d: PageDoc) => (d[side].dice[i] ?? newDie())[k],
    set: (d: PageDoc, v: PageDie[K]) => {
      const x = d[side].dice[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="骰子" persistKey="combat-page:dice">
        <PickList
          aria-label="骰子"
          items={p.dice}
          selectedId={p.dice[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d[side].dice))}
          create={newDie}
          name={(x) => `${KIND_LABEL[x.kind]} ${rangeText(x)}`}
          meta={(x) => x.note.trim()}
          max={MAX_DICE}
          addLabel="加一顆"
          removeLabel="拿掉這顆"
          empty="沒有骰子。"
        />
        {i >= 0 ? (
          <>
            <F.Pick<Kind>
              label="種類"
              {...die('kind')}
              testId="page-kind"
              options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
            />
            <F.Num label="最小" min={0} max={MAX_FACE} {...die('min')} />
            <F.Num label="最大" min={0} max={MAX_FACE} {...die('max')} />
            <F.Text
              label="骰子的效果"
              hint="只寫在卡上，不算進機率。"
              maxLength={40}
              {...die('note')}
            />
          </>
        ) : null}
      </Section>
      <Section title="書頁" persistKey="combat-page:page">
        <F.Text label="書頁的名稱" maxLength={20} {...on('name')} />
        <F.Text label="誰用的" maxLength={16} {...on('who')} />
        <F.Num label="費用" min={0} max={9} {...on('cost')} />
        <F.Text label="稀有度" maxLength={6} {...on('rank')} />
        <F.Text label="書頁的效果" rows={2} maxLength={80} {...on('text')} />
        <F.Color label="顏色" {...on('color')} />
        <DocImage
          cutout
          library="item"
          assets={assets}
          value={p.image}
          onChange={(v) =>
            tool.edit((d) => {
              d[side].image = v;
            })
          }
        />
        <Field label="沒有圖時的紋樣">
          <EmblemPicker
            value={p.emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  d[side].emblem = v;
                });
            }}
          />
        </Field>
      </Section>
    </div>
  );
}
function ShowTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這一次" persistKey="combat-page:show">
        <Button
          icon={<Dices />}
          variant="primary"
          data-testid="page-again"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          再打一次
        </Button>
        <F.Seg
          label="要哪邊打得多"
          {...F.on('want')}
          options={[
            { value: 'any', label: '看運氣' },
            { value: 'a', label: SIDE_LABEL.a },
            { value: 'b', label: SIDE_LABEL.b },
          ]}
        />
        <F.Slide label="速度" unit="倍" min={0.5} max={2} step={0.1} {...F.on('pace')} />
        <F.Text label="標題" hint="寫在勝負表上，也是檔名。" maxLength={40} {...F.on('title')} />
        <Button
          icon={<ArrowLeftRight />}
          onClick={() =>
            tool.edit((d) => {
              const a = d.a;
              d.a = d.b;
              d.b = a;
            })
          }
        >
          左右對調
        </Button>
      </Section>
    </div>
  );
}

export function App() {
  const d: PageDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const [da, db] = [d.a.dice, d.b.dice];
  const { seed, want } = d;
  const odds = useMemo(() => pageOdds(da, db), [da, db]);
  const duel = useMemo(() => findDuel(da, db, seed, want), [da, db, seed, want]);
  const clip = useMemo(() => duelClip(d, duel, bitmaps), [d, duel, bitmaps]);
  const views = useMemo(
    () => [
      { value: 'a', label: '左邊的書頁', picture: () => pagePicture(d, 'a', bitmaps) },
      { value: 'b', label: '右邊的書頁', picture: () => pagePicture(d, 'b', bitmaps) },
      { value: 'odds', label: '勝負表', picture: () => oddsPicture(d, odds) },
    ],
    [d, odds, bitmaps],
  );
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="page"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="a"
      tabs={[
        { value: 'a', label: '左邊', content: <SideTab key="a" side="a" /> },
        { value: 'b', label: '右邊', content: <SideTab key="b" side="b" /> },
        { value: 'show', label: '對打', content: <ShowTab /> },
      ]}
      motion={{ label: '動畫', clip, fps: 24 }}
      views={views}
      files={files}
      below={oddsLine(d, odds)}
      output={
        <Section title="文字" persistKey="combat-page:log">
          <TextOutputPanel title="這一次的經過" text={duelLog(d, duel)} />
          <TextOutputPanel title="兩張書頁" text={`${pageText(d, 'a')}\n\n${pageText(d, 'b')}`} />
        </Section>
      }
    />
  );
}
