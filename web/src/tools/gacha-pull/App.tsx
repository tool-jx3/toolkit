/** 抽取演出：自訂抽取池的抽卡動畫與機率。規格：docs/refactor/specs/gacha-pull.md */

import { Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, Select, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { oddsPicture, pullClip, schedule, showPicture } from './art';
import { type GachaConfig, mountGacha } from './engine';
import { buildHtml, htmlFileName, libs, playConfig, playCss } from './exportHtml';
import {
  assets,
  type GachaDoc,
  imageIds,
  LOOKS,
  MAX_ITEMS,
  newPrize,
  type Prize,
  pullsOf,
  specOf,
  TIERS,
  type Tier,
  tool,
} from './model';
import { itemOdds, needOdds, percent } from './rules';
import { LOOK_LABEL, needLine, pullLog, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const mount = (root: HTMLElement, config: GachaConfig) => mountGacha(root, config, libs);
const tierOptions = (d: Pick<GachaDoc, 'tiers'>) =>
  TIERS.map((v) => ({ value: v, label: d.tiers[Number(v)]!.name || `第 ${Number(v) + 1} 級` }));

function PoolTab() {
  const d = usePictureDoc(tool);
  const [id, setId] = useState<string | null>(null);
  const { prizes } = d;
  const i = pickedIndex(prizes, id);
  const odds = useMemo(() => itemOdds(specOf(d)), [d]);
  const one = prizes[i];
  const on = <K extends keyof Prize>(k: K) => ({
    get: (v: GachaDoc) => (v.prizes[i] ?? newPrize())[k],
    set: (v: GachaDoc, x: Prize[K]) => {
      const p = v.prizes[i];
      if (p) p[k] = x;
    },
  });
  return (
    <Section title="抽取池" persistKey="gacha-pull:pool">
      <PickList
        aria-label="獎項"
        items={prizes}
        selectedId={one?.id ?? null}
        onSelect={setId}
        onItems={(fn) => tool.edit((v) => fn(v.prizes))}
        create={newPrize}
        name={(p) => p.name.trim() || '沒有名字'}
        meta={(p, k) => `${d.tiers[Number(p.tier)]!.name} ${percent(odds[k] ?? 0)}`}
        max={MAX_ITEMS}
        addLabel="加一個"
        removeLabel="拿掉這個"
        empty="抽取池是空的。"
      />
      {one ? (
        <>
          <F.Text label="名稱" maxLength={24} {...on('name')} />
          <F.Seg label="級別" {...on('tier')} options={tierOptions(d)} />
          <F.Num
            label="比重"
            hint="同一級裡，2 比 1 容易抽到兩倍；0 就抽不到。"
            min={0}
            max={100}
            step={0.5}
            {...on('weight')}
          />
          <F.Text label="說明" hint="抽一張時寫在下面。" maxLength={80} {...on('note')} />
          <DocImage
            cutout
            library="item"
            assets={assets}
            value={one.image}
            onChange={(v) =>
              tool.edit((n) => {
                const p = n.prizes[i];
                if (p) p.image = v;
              })
            }
          />
          <Field label="沒有圖時的紋樣">
            <EmblemPicker
              value={one.emblem}
              onChange={(v) => {
                if (v)
                  tool.edit((n) => {
                    const p = n.prizes[i];
                    if (p) p.emblem = v;
                  });
              }}
            />
          </Field>
        </>
      ) : null}
    </Section>
  );
}
function RatesTab() {
  const d = usePictureDoc(tool);
  const options = tierOptions(d);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {[3, 2, 1, 0].map((t) => {
        const on = <K extends 'name' | 'rate' | 'color'>(k: K) => ({
          get: (v: GachaDoc) => v.tiers[t]![k],
          set: (v: GachaDoc, x: GachaDoc['tiers'][number][K]) => {
            v.tiers[t]![k] = x;
          },
        });
        return (
          <Section key={t} title={`第 ${t + 1} 級`} persistKey={`gacha-pull:tier-${t}`}>
            <F.Text label={`第 ${t + 1} 級叫什麼`} maxLength={8} {...on('name')} />
            <F.Num
              label={`第 ${t + 1} 級的機率`}
              unit="%"
              min={0}
              max={100}
              step={0.1}
              {...on('rate')}
            />
            <F.Color label={`第 ${t + 1} 級的顏色`} {...on('color')} />
          </Section>
        );
      })}
      <Section title="保底" persistKey="gacha-pull:pity">
        <F.Num label="大保底" unit="抽" hint="0 是沒有。" min={0} max={300} {...F.on('pity')} />
        <F.Pick<Tier> label="大保底至少是" {...F.on('pityTier')} options={options} />
        <F.Num label="小保底" unit="抽" hint="0 是沒有。" min={0} max={30} {...F.on('floor')} />
        <F.Pick<Tier> label="小保底至少是" {...F.on('floorTier')} options={options} />
      </Section>
    </div>
  );
}
function ShowTab() {
  const prizes = tool.use((v) => v.prizes);
  const target = tool.use((v) => v.target);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這一次" persistKey="gacha-pull:show">
        <Button
          icon={<Dices />}
          variant="primary"
          data-testid="gacha-again"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
            })
          }
        >
          換一次結果
        </Button>
        <F.Seg
          label="抽幾張"
          {...F.on('count')}
          options={[
            { value: '1', label: '1 張' },
            { value: '10', label: '10 張' },
          ]}
        />
        <Field label="想抽到誰" hint="算平均要幾抽。">
          <Select
            value={prizes.some((p) => p.id === target) ? target : ''}
            placeholder="選一個獎項"
            data-testid="gacha-target"
            options={prizes.map((p) => ({ value: p.id, label: p.name.trim() || '沒有名字' }))}
            onValueChange={(v) =>
              tool.edit((d) => {
                d.target = v;
              })
            }
          />
        </Field>
      </Section>
      <Section title="畫面" persistKey="gacha-pull:look">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="抽之前的話" rows={2} maxLength={300} {...F.on('intro')} />
        <F.Seg
          label="開場"
          {...F.on('look')}
          options={LOOKS.map((v) => ({ value: v, label: LOOK_LABEL[v] }))}
        />
        <F.Slide label="速度" unit="倍" min={0.5} max={2} step={0.1} {...F.on('pace')} />
        <F.Num
          label="玩家最多抽幾次"
          hint="給玩家的 HTML 用；0 是不限。"
          min={0}
          max={999}
          {...F.on('tickets')}
        />
      </Section>
    </div>
  );
}

export function App() {
  const d: GachaDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const got = useMemo(() => pullsOf(d), [d]);
  const show = useMemo(() => schedule(got), [got]);
  const clip = useMemo(() => pullClip(d, show, bitmaps), [d, show, bitmaps]);
  const goal = d.prizes.findIndex((p) => p.id === d.target);
  const { tiers, prizes, pity, pityTier, floor, floorTier } = d;
  const need = useMemo(
    () => needOdds(specOf({ tiers, prizes, pity, pityTier, floor, floorTier }), goal),
    [tiers, prizes, pity, pityTier, floor, floorTier, goal],
  );
  const config = useMemo(() => playConfig(d, bitmaps), [d, bitmaps]);
  const { look } = d;
  const css = useMemo(() => playCss({ look }), [look]);
  const views = useMemo(
    () => [
      {
        value: 'result',
        label: '結果',
        picture: () => showPicture(d, show, bitmaps, show.duration),
      },
      { value: 'odds', label: '機率表', picture: () => oddsPicture(d, need, d.prizes[goal]) },
    ],
    [d, show, bitmaps, need, goal],
  );
  const build = useCallback(() => buildHtml(tool.now(), bitmaps), [bitmaps]);
  const target = d.prizes[goal];
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="gacha"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="motion"
      tabs={[
        { value: 'show', label: '抽取', content: <ShowTab /> },
        { value: 'pool', label: '抽取池', content: <PoolTab /> },
        { value: 'rates', label: '機率', content: <RatesTab /> },
      ]}
      motion={{ label: '動畫', clip, fps: 24 }}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能抽；機率寫在原始碼裡，看得到。',
      }}
      views={views}
      files={files}
      below={target ? needLine(target.name.trim() || '沒有名字', need) : null}
      output={
        <Section title="文字紀錄" persistKey="gacha-pull:log">
          <TextOutputPanel title="抽到了什麼" text={pullLog(d, got)} />
        </Section>
      }
    />
  );
}
