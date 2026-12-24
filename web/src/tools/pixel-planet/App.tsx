/** 像素星球：換個編號就長出一顆新的，會一直自轉。規格：docs/refactor/specs/pixel-planet.md */
import { Dices, RotateCcw, Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Field, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { cardPicture, PlanetSheet, planetClip, sheetDot, sheetPicture } from './art';
import { autoFacts, factsOf, factsText } from './facts';
import { KIND, KINDS, type Kind, RECOLORS } from './kinds';
import {
  BACKS,
  CARDS,
  colorsOf,
  FRAMES,
  hasRing,
  type PlanetDoc,
  setKind,
  shadeOf,
  specOf,
  tool,
} from './model';
import { BACK_LABEL, CARD_LABEL, FRAME_LABEL, S } from './strings';

const F = createDocFields(tool);
const nextSeed = (d: PlanetDoc) => {
  d.seed = ((d.seed * 7919 + 104729) % 99999) + 1;
};
function PlanetTab() {
  const kind = tool.use((d) => d.kind);
  const info = KIND[kind];
  const ring = tool.use((d) => hasRing(d));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="星球" persistKey="pixel-planet:planet">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Shuffle />}
            data-testid="planet-next"
            onClick={() => tool.edit(nextSeed)}
          >
            換一顆
          </Button>
          <Button
            icon={<Dices />}
            data-testid="planet-random"
            onClick={() =>
              tool.edit((d) => {
                nextSeed(d);
                const r = (n: number) => ((d.seed * (n * 97 + 31)) % 1009) / 1009;
                const kind = KINDS[Math.floor(r(1) * KINDS.length)]!;
                setKind(d, kind);
                d.amount = 20 + Math.round(r(2) * 60);
                d.clouds = Math.round(r(3) * 70);
                d.tilt = Math.round(r(4) * 50 - 25);
                d.light = r(5) > 0.5 ? -140 : -40;
                d.ring = r(6) > 0.8 ? 'yes' : 'auto';
                d.moons = Math.floor(r(7) * 2.4);
                const looks = RECOLORS[kind];
                const look = Math.floor(r(8) * (looks.length + 1));
                if (look) d.colors[kind] = [...looks[look - 1]![1]];
                else delete d.colors[kind];
                d.shade = '';
              })
            }
          >
            全部隨機
          </Button>
        </div>
        <F.Seg<Kind>
          label="種類"
          columns={3}
          get={(d) => d.kind}
          set={setKind}
          options={KINDS.map((v) => ({ value: v, label: KIND[v].label }))}
        />
        <F.Num label="編號" hint="同一個編號永遠是同一顆。" min={1} max={99999} {...F.on('seed')} />
        <F.Slide
          label="大小"
          hint="星球有幾格寬。"
          min={16}
          max={200}
          step={2}
          unit="格"
          {...F.on('size')}
        />
      </Section>
      <Section title="地形" persistKey="pixel-planet:land">
        {info.amount ? <F.Slide label={info.amount} min={0} max={100} {...F.on('amount')} /> : null}
        {info.clouds ? (
          <F.Slide label="雲" hint="0 就沒有雲。" min={0} max={100} {...F.on('clouds')} />
        ) : null}
        {kind === 'terran' || kind === 'ocean' ? (
          <F.Switch label="夜晚的燈火" {...F.on('lamps')} />
        ) : null}
        {info.ball ? (
          <>
            <F.Seg
              label="環"
              {...F.on('ring')}
              options={[
                { value: 'auto', label: '照種類' },
                { value: 'yes', label: '有' },
                { value: 'no', label: '沒有' },
              ]}
            />
            {ring ? <F.Color label="環的顏色" {...F.on('ringColor')} /> : null}
            <F.Slide label="衛星" min={0} max={3} unit="顆" {...F.on('moons')} />
          </>
        ) : null}
      </Section>
    </div>
  );
}
function ColorsTab() {
  const kind = tool.use((d) => d.kind);
  const looks: readonly (readonly [string, readonly string[]])[] = [
    ['原本的', KIND[kind].colors.map(([, c]) => c)],
    ...RECOLORS[kind],
  ];
  const now = tool.use((d) => colorsOf(d).join());
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="配色" persistKey="pixel-planet:looks">
        <div className="grid grid-cols-2 gap-2">
          {looks.map(([name, list], i) => (
            <button
              key={name}
              type="button"
              aria-pressed={list.join() === now}
              onClick={() =>
                tool.edit((d) => {
                  if (i) d.colors[kind] = [...list];
                  else delete d.colors[kind];
                })
              }
              className="flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-md border border-border bg-surface p-2 text-left text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent aria-pressed:bg-accent-soft"
            >
              <span className="flex h-5 overflow-hidden rounded-sm" aria-hidden>
                {list.map((c, k) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: 同一組裡顏色可能重複
                  <span key={k} className="flex-1" style={{ background: c }} />
                ))}
              </span>
              {name}
            </button>
          ))}
        </div>
        {KIND[kind].colors.map(([name], i) => (
          <F.Color
            key={`${kind}-${name}`}
            label={name}
            get={(d) => colorsOf(d)[i]!}
            set={(d, v) => {
              const list = [...colorsOf(d)];
              list[i] = v;
              d.colors[kind] = list;
            }}
          />
        ))}
        <F.Color
          label="影子"
          get={shadeOf}
          set={(d, v) => {
            d.shade = v;
          }}
        />
        <Button
          icon={<RotateCcw />}
          onClick={() =>
            tool.edit((d) => {
              delete d.colors[kind];
              d.shade = '';
            })
          }
        >
          還原這一種的顏色
        </Button>
      </Section>
    </div>
  );
}
function ViewTab() {
  const { ball } = KIND[tool.use((d) => d.kind)];
  const kind = tool.use((d) => d.kind);
  const back = tool.use((d) => d.back);
  const lit = ball || kind === 'asteroid';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="角度與光線" persistKey="pixel-planet:light">
        <F.Slide label="往旁邊歪" min={-90} max={90} unit="°" {...F.on('tilt')} />
        <F.Slide
          label="從上面看"
          hint="越大越像從北極看下去，環也越圓。"
          min={0}
          max={80}
          unit="°"
          {...F.on('pitch')}
        />
        {lit ? (
          <>
            <F.Slide
              label="光的方向"
              hint="-90 是上面、0 是右邊。"
              min={-180}
              max={180}
              step={5}
              unit="°"
              {...F.on('light')}
            />
            <F.Slide
              label="影子多大"
              hint="0 是滿月、90 是半圓、再大是眉月。"
              min={0}
              max={150}
              step={2}
              unit="°"
              {...F.on('phase')}
            />
          </>
        ) : null}
        <F.Switch label="明暗交界用小點點" hint="老遊戲的畫法。" {...F.on('dither')} />
        <F.Switch label="描一圈邊" hint="放在亮的地圖上比較清楚。" {...F.on('outline')} />
      </Section>
      <Section title="背景" persistKey="pixel-planet:back">
        <F.Seg
          label="背景"
          columns={4}
          {...F.on('back')}
          options={BACKS.map((v) => ({ value: v, label: BACK_LABEL[v] }))}
        />
        {back === 'clear' ? null : <F.Color label="背景的顏色" {...F.on('backColor')} />}
        <F.Seg
          label="圖的形狀"
          columns={3}
          {...F.on('frame')}
          options={FRAMES.map((v) => ({ value: v, label: FRAME_LABEL[v] }))}
        />
      </Section>
      <Section title="動畫" persistKey="pixel-planet:motion">
        <F.Slide label="轉一圈" min={2} max={20} unit="秒" {...F.on('seconds')} />
        <F.Slide label="一秒幾格" min={6} max={24} unit="格" {...F.on('fps')} />
        <F.Switch label="反過來轉" {...F.on('reverse')} />
        <F.Slide
          label="一格幾個像素"
          hint="只影響存出來的圖多大。"
          min={1}
          max={10}
          {...F.on('dot')}
        />
      </Section>
    </div>
  );
}
function CardTab() {
  const d = tool.use((v) => v);
  const auto = autoFacts(d);
  return (
    <Section title="資料卡" persistKey="pixel-planet:card">
      <F.Seg
        label="樣子"
        {...F.on('card')}
        options={CARDS.map((v) => ({ value: v, label: CARD_LABEL[v] }))}
      />
      <F.Text label="名字" placeholder={auto.name} maxLength={30} {...F.on('name')} />
      <F.Text
        label="資料"
        hint="一行一個，寫成「項目：內容」。空著就自動寫。"
        rows={8}
        maxLength={400}
        placeholder={auto.rows.map(([a, b]) => `${a}：${b}`).join('\n')}
        {...F.on('facts')}
      />
      <F.Text label="最後一句" rows={2} maxLength={300} placeholder={auto.note} {...F.on('note')} />
      <Field label="自動寫的">
        <Button
          onClick={() =>
            tool.edit((n) => {
              const f = autoFacts(n);
              n.name = f.name;
              n.facts = f.rows.map(([a, b]) => `${a}：${b}`).join('\n');
              n.note = f.note;
            })
          }
        >
          放進欄位來改
        </Button>
      </Field>
    </Section>
  );
}

export function App() {
  const d: PlanetDoc = useDeferredValue(tool.use((v) => v));
  const [view, setView] = useState('motion');
  /* 只有畫得出不同樣子的設定換了才重新算星球 */
  const key = JSON.stringify(specOf(d));
  const sheet = useMemo(() => new PlanetSheet(JSON.parse(key)), [key]);
  const { seconds, fps, reverse, dot } = d;
  const motion = useMemo(
    () => ({
      label: '會動的',
      clip: planetClip(sheet, { seconds, fps, reverse, dot }),
      fps,
      fpsOptions: [fps],
      scaleOptions: [1, 2],
    }),
    [sheet, seconds, fps, reverse, dot],
  );
  const views = useMemo(
    () => [
      { value: 'sheet', label: '連續圖', picture: () => sheetPicture(sheet, d) },
      { value: 'card', label: '資料卡', picture: () => cardPicture(d) },
    ],
    [sheet, d],
  );
  const { width, height } = sheet.planet;
  const small = sheetDot(sheet.planet, d);
  return (
    <PictureToolShell
      tool={tool}
      id="planet"
      name={S.name}
      title={factsOf(d).name}
      usage={S.usage}
      start="motion"
      view={view}
      onView={setView}
      onTab={(t) => {
        if (t === 'card') setView('card');
      }}
      tabs={[
        { value: 'planet', label: '星球', content: <PlanetTab /> },
        { value: 'colors', label: '顏色', content: <ColorsTab /> },
        { value: 'view', label: '樣子', content: <ViewTab /> },
        { value: 'card', label: '資料卡', content: <CardTab /> },
      ]}
      motion={motion}
      views={views}
      below={
        view === 'sheet'
          ? `${d.shots} 格，每格 ${width * small} × ${height * small}，一排 ${Math.min(d.columns, d.shots)} 格${small < d.dot ? `（太大了，一格改成 ${small} 個像素）` : ''}`
          : view === 'card'
            ? null
            : `${width} × ${height} 格，存成 ${width * dot} × ${height * dot}`
      }
      output={
        <>
          <Section title="連續圖" persistKey="pixel-planet:sheet">
            <F.Slide label="一圈幾格" min={4} max={60} {...F.on('shots')} />
            <F.Slide label="一排幾格" min={1} max={12} {...F.on('columns')} />
          </Section>
          <Section title="文字" persistKey="pixel-planet:text">
            <TextOutputPanel title="這顆星球的資料" text={factsText(factsOf(d))} />
          </Section>
        </>
      }
    />
  );
}
