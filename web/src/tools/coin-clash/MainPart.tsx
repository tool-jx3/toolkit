/** 硬幣拼點：兩邊的勝率（精確計算）與拼點的動畫。規格：docs/refactor/specs/coin-clash.md */

import { ArrowLeftRight, Dices } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Field, Section, Select, TextOutputPanel } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { clashClip, clashPicture, oddsPicture, schedule } from './art';
import {
  assets,
  type CardSkill,
  type ClashDoc,
  type Corner,
  imageIds,
  readSkillCards,
  tool,
} from './model';
import { clashOdds, findClash, MAX_COINS, OPS, percent, type Side } from './rules';
import { clashLog, OP_LABEL, oddsLine, S, SIDE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const stored = (): CardSkill[] => {
  try {
    return readSkillCards(localStorage.getItem('trpg-toolkit:skill-card'));
  } catch {
    return [];
  }
};

function SideTab({ side }: { side: Side }) {
  const c = tool.use((d) => d[side]);
  const [skills] = useState(stored);
  const on = <K extends keyof Corner>(k: K) => ({
    get: (d: ClashDoc) => d[side][k],
    set: (d: ClashDoc, v: Corner[K]) => {
      d[side][k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="威力" persistKey="coin-clash:power">
        <F.Num label="基礎威力" min={0} max={999} {...on('base')} />
        <F.Seg
          label="每一枚正面"
          {...on('op')}
          options={OPS.map((v) => ({ value: v, label: OP_LABEL[v] }))}
        />
        <F.Num label="硬幣威力" min={0} max={99} step={c.op === '×' ? 0.1 : 1} {...on('coin')} />
        <F.Slide label="硬幣" unit="枚" min={1} max={MAX_COINS} {...on('coins')} />
        <F.Slide
          label="理智"
          hint={`正面的機率：${percent(Math.min(95, Math.max(5, 50 + c.sanity)) / 100)}`}
          min={-45}
          max={45}
          {...on('sanity')}
        />
        <F.Num
          label="拼點加成"
          hint="只在拼點時算，例如等級差或狀態。"
          min={-99}
          max={99}
          {...on('bonus')}
        />
      </Section>
      <Section title="是誰" persistKey="coin-clash:who">
        {skills.length ? (
          <Field label="從技能卡帶入" hint="名字、技能與威力會換成那張卡的。">
            <Select
              value=""
              placeholder="選一個技能"
              data-testid="clash-import"
              options={skills.map((s, i) => ({
                value: String(i),
                label: `${s.card ? `${s.card}：` : ''}${s.name}（${s.base}${s.op}${s.coin}，${s.coins} 枚）`,
              }))}
              onValueChange={(v) => {
                const s = skills[Number(v)];
                if (!s) return;
                tool.edit((d) => {
                  Object.assign(d[side], {
                    name: s.card || d[side].name,
                    skill: s.name,
                    base: s.base,
                    op: s.op,
                    coin: s.coin,
                    coins: s.coins,
                  });
                });
              }}
            />
          </Field>
        ) : null}
        <F.Text label="名字" maxLength={20} {...on('name')} />
        <F.Text label="技能" maxLength={24} {...on('skill')} />
        <F.Color label="顏色" {...on('color')} />
        <Field label="紋樣" hint="畫在硬幣的正面；沒放立繪時也放大當背景。">
          <EmblemPicker
            value={c.emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  d[side].emblem = v;
                });
            }}
          />
        </Field>
        <DocImage
          cutout
          assets={assets}
          value={c.image}
          label="拖放或貼上立繪"
          onChange={(v) =>
            tool.edit((d) => {
              d[side].image = v;
            })
          }
        />
      </Section>
    </div>
  );
}
const nextSeed = () =>
  tool.edit((d) => {
    d.seed = (d.seed % 99999) + 1;
  });
function ShowTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="這一次" persistKey="coin-clash:show">
        <Button icon={<Dices />} variant="primary" data-testid="clash-again" onClick={nextSeed}>
          再丟一次
        </Button>
        <F.Seg
          label="要哪邊贏"
          hint="已經擲完骰、只要演出時用；幾乎不可能贏的那邊會找不到。"
          {...F.on('want')}
          options={[
            { value: 'any', label: '看運氣' },
            { value: 'a', label: SIDE_LABEL.a },
            { value: 'b', label: SIDE_LABEL.b },
          ]}
        />
        <F.Switch label="贏了接著打" hint="剩下的硬幣一枚一枚打出傷害。" {...F.on('attack')} />
      </Section>
      <Section title="畫面" persistKey="coin-clash:look">
        <F.Text label="標題" hint="寫在勝率表上，也是檔名。" maxLength={40} {...F.on('title')} />
        <F.Slide label="速度" unit="倍" min={0.5} max={2} step={0.1} {...F.on('pace')} />
        <F.Switch label="透明背景" {...F.on('clear')} />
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
  const d: ClashDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(
    assets,
    imageIds(d).filter((x): x is string => !!x),
  );
  const { a, b, seed, want, attack } = d;
  const odds = useMemo(() => clashOdds(a, b), [a, b]);
  const clash = useMemo(() => findClash(a, b, seed, want), [a, b, seed, want]);
  const show = useMemo(() => schedule(clash, attack), [clash, attack]);
  const clip = useMemo(() => clashClip(d, show, bitmaps), [d, show, bitmaps]);
  const views = useMemo(
    () => [
      { value: 'odds', label: '勝率表', picture: () => oddsPicture(d, odds) },
      {
        value: 'end',
        label: '結果',
        picture: () => clashPicture(d, show, bitmaps, show.duration),
      },
    ],
    [d, odds, show, bitmaps],
  );
  const missed = want !== 'any' && clash.winner !== want;
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="clash"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'a', label: '左邊', content: <SideTab key="a" side="a" /> },
        { value: 'b', label: '右邊', content: <SideTab key="b" side="b" /> },
        { value: 'show', label: '動畫', content: <ShowTab /> },
      ]}
      motion={{ label: '動畫', clip, fps: 24 }}
      views={views}
      files={files}
      below={
        <>
          勝率：{oddsLine(d, odds)}
          {missed ? '丟了三百次都不是你要的那邊贏，先照原本的演。' : null}
        </>
      }
      output={
        <Section title="文字紀錄" persistKey="coin-clash:log">
          <TextOutputPanel title="這一次的經過" text={clashLog(d, clash)} />
        </Section>
      }
    />
  );
}
