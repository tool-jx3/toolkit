/** 架空星座圖。規格：docs/refactor/specs/constellation.md */

import { Dices } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from 'react';
import { polishFinish } from '@/core/polish';
import { Button, Section, Segmented, Tabs, TextOutputPanel } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { PickList, pickedIndex } from '@/ui/PickList';
import { pictureSample, polishTab, usePictureDoc } from '@/ui/Polish';
import { chartTop, mythText, skyPicture } from './art';
import {
  type Constellation,
  inSky,
  MAX_SETS,
  MAX_STARS,
  randomSky,
  removeStar,
  SKY,
  type SkyDoc,
  toggleLine,
  tool,
  uid,
} from './model';
import { S, SHAPE_LABEL, STYLE_LABEL } from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((v) => ({ value: v, label: m[v] }));

interface Picked {
  set: string | null;
  star: number | null;
}

function SkyTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="隨機" persistKey="constellation:random">
        <F.Slide label="幾個星座" min={1} max={12} {...F.on('count')} />
        <Button
          icon={<Dices />}
          variant="primary"
          data-testid="sky-random"
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 99999) + 1;
              d.sets = randomSky(d.shape, d.count, d.seed);
            })
          }
        >
          隨機一片星空
        </Button>
        <p className="m-0 text-sm text-muted">會換掉現在的星座；不喜歡可以復原。</p>
      </Section>
      <Section title="畫風" persistKey="constellation:look">
        <F.Text label="標題" maxLength={30} {...F.on('title')} />
        <F.Seg label="風格" {...F.on('style')} options={opts(STYLE_LABEL)} />
        <F.Seg
          label="形狀"
          get={(d) => d.shape}
          set={(d, v) => {
            /* 星星照比例搬到新的形狀裡 */
            const [a, b] = [SKY[d.shape], SKY[v]];
            const k = Math.min(b.w / a.w, b.h / a.h) * (v === 'circle' ? 0.9 : 1);
            for (const c of d.sets)
              for (const s of c.stars) {
                s.x = Math.round(b.w / 2 + (s.x - a.w / 2) * k);
                s.y = Math.round(b.h / 2 + (s.y - a.h / 2) * k);
              }
            d.shape = v;
          }}
          options={opts(SHAPE_LABEL)}
        />
        <F.Slide label="背景的星星" unit="%" min={0} max={100} {...F.on('density')} />
        <F.Switch label="銀河" {...F.on('milky')} />
        <F.Switch label="經緯線" {...F.on('grid')} />
        <F.Switch label="星座的名字" {...F.on('names')} />
        <F.Switch label="下面列出傳說" {...F.on('myths')} />
      </Section>
    </div>
  );
}

function SetTab({ picked, setPicked }: { picked: Picked; setPicked: (p: Picked) => void }) {
  const sets = tool.use((d) => d.sets);
  const i = pickedIndex(sets, picked.set);
  const c = sets[i];
  const star = picked.star !== null ? c?.stars[picked.star] : undefined;
  const on = (k: 'name' | 'latin' | 'myth') => ({
    get: (d: SkyDoc) => d.sets[i]?.[k] ?? '',
    set: (d: SkyDoc, v: string) => {
      d.sets[i]![k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="星座" persistKey="constellation:sets">
        <PickList
          aria-label="星座"
          items={sets}
          selectedId={c?.id ?? null}
          onSelect={(set) => setPicked({ set, star: null })}
          onItems={(fn) => tool.edit((d) => fn(d.sets))}
          create={(): Constellation => ({
            id: uid(),
            name: '',
            latin: '',
            myth: '',
            stars: [],
            lines: [],
          })}
          name={(x, k) => x.name.trim() || `星座 ${k + 1}`}
          meta={(x) => `${x.stars.length} 顆`}
          max={MAX_SETS}
          addLabel="加一個"
          removeLabel="拿掉這個"
          empty="還沒有星座。"
        />
      </Section>
      {c ? (
        <Section title="這個星座" persistKey="constellation:set">
          <F.Text label="名字" maxLength={16} {...on('name')} />
          <F.Text
            label="外文名"
            hint="寫在名字下面的小字，可以不寫。"
            maxLength={30}
            {...on('latin')}
          />
          <F.Text label="傳說" rows={3} maxLength={120} {...on('myth')} />
          {star && picked.star !== null ? (
            <>
              <F.Slide
                label={`第 ${picked.star + 1} 顆的亮度`}
                min={1}
                max={5}
                get={(d) => d.sets[i]?.stars[picked.star ?? 0]?.mag ?? 3}
                set={(d, v) => {
                  const s = d.sets[i]?.stars[picked.star ?? 0];
                  if (s) s.mag = v;
                }}
              />
              <Button
                onClick={() => {
                  const k = picked.star!;
                  tool.edit((d) => removeStar(d.sets[i]!, k));
                  setPicked({ set: c.id, star: null });
                }}
              >
                拿掉這顆星
              </Button>
            </>
          ) : (
            <p className="m-0 text-sm text-muted">在圖上點一下放星星；點星星可以改亮度。</p>
          )}
        </Section>
      ) : null}
    </div>
  );
}

/** 圖上的操作層：放星星、連線、拖曳 */
function Overlay({
  d,
  height,
  picked,
  setPicked,
}: {
  d: SkyDoc;
  height: number;
  picked: Picked;
  setPicked: (p: Picked) => void;
}) {
  const { w } = SKY[d.shape];
  const top = chartTop(d);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{
    i: number;
    moved: boolean;
    from: number | null;
    x: number;
    y: number;
  } | null>(null);
  const si = pickedIndex(d.sets, picked.set);
  const cur = d.sets[si];
  const at = (e: PointerEvent): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) * w) / r.width),
      Math.round(((e.clientY - r.top) * height) / r.height - top),
    ];
  };
  const moveTo = (i: number, x: number, y: number) => {
    if (inSky(d.shape, x, y, 6))
      tool.edit((n) => {
        const s = n.sets[si]?.stars[i];
        if (s) Object.assign(s, { x: Math.round(x), y: Math.round(y) });
      });
  };
  const onKey = (e: KeyboardEvent, i: number) => {
    if (!cur) return;
    const s = cur.stars[i]!;
    const by = e.shiftKey ? 30 : 6;
    const go = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[
      e.key
    ];
    if (go) moveTo(i, s.x + go[0]!, s.y + go[1]!);
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      tool.edit((n) => removeStar(n.sets[si]!, i));
      setPicked({ set: cur.id, star: null });
    } else if (e.key === 'Enter' || e.key === ' ') choose(i, picked.star);
    else return;
    e.preventDefault();
  };
  const choose = (i: number, from: number | null) => {
    if (!cur) return;
    if (from !== null && from !== i) tool.edit((n) => toggleLine(n.sets[si]!, from, i));
    setPicked({ set: cur.id, star: from === i ? null : i });
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${w} ${height}`}
      className="absolute inset-0 size-full touch-none"
      aria-label="星空：點一下放星星"
      data-testid="sky-overlay"
      onPointerDown={(e) => {
        if (e.button || !cur) return;
        const [x, y] = at(e);
        if (!inSky(d.shape, x, y, 6)) return;
        /* 點到別的星座的星星：選那個星座 */
        for (const [k, c] of d.sets.entries()) {
          const j = c.stars.findIndex((s) => Math.hypot(s.x - x, s.y - y) < 22);
          if (j >= 0 && k !== si) {
            setPicked({ set: c.id, star: null });
            return;
          }
        }
        if (cur.stars.length >= MAX_STARS) return;
        const n = cur.stars.length;
        const from = picked.star ?? (n ? n - 1 : null);
        tool.edit((v) => {
          const c = v.sets[si]!;
          c.stars.push({ x, y, mag: 3 });
          if (from !== null) c.lines.push([from, n]);
        });
        setPicked({ set: cur.id, star: n });
      }}
    >
      <title>星空</title>
      {cur?.stars.map((s, i) => (
        // biome-ignore lint/a11y/useSemanticElements: SVG 裡沒有 button
        <circle
          // biome-ignore lint/suspicious/noArrayIndexKey: 星星沒有自己的編號
          key={i}
          cx={s.x}
          cy={s.y + top}
          r={i === picked.star ? 25 : 20}
          fill="transparent"
          stroke="var(--accent)"
          strokeWidth={i === picked.star ? 6 : 2}
          strokeOpacity={i === picked.star ? 1 : 0.6}
          className="cursor-pointer outline-none focus-visible:stroke-focus"
          role="button"
          tabIndex={0}
          aria-label={`第 ${i + 1} 顆星`}
          aria-pressed={i === picked.star}
          onKeyDown={(e) => onKey(e, i)}
          onPointerDown={(e) => {
            if (e.button) return;
            e.stopPropagation();
            const [x, y] = at(e);
            drag.current = { i, moved: false, from: picked.star, x, y };
            e.currentTarget.setPointerCapture(e.pointerId);
            tool.gesture.begin();
          }}
          onPointerMove={(e) => {
            const g = drag.current;
            if (!g || g.i !== i) return;
            const [x, y] = at(e);
            if (!g.moved && Math.hypot(x - g.x, y - g.y) < 8) return;
            g.moved = true;
            moveTo(i, x, y);
          }}
          onPointerUp={() => {
            const g = drag.current;
            drag.current = null;
            tool.gesture.commit();
            if (g && !g.moved) choose(i, g.from);
          }}
          onPointerCancel={() => {
            drag.current = null;
            tool.gesture.commit();
          }}
        />
      ))}
    </svg>
  );
}

export function App() {
  const live = usePictureDoc(tool);
  const d = useDeferredValue(live);
  const [side, setSide] = useState<'full' | 'player'>('full');
  const [tab, setTab] = useState('sky');
  const [picked, setPicked] = useState<Picked>({ set: null, star: null });
  const picture = useMemo(() => skyPicture(d, side === 'player'), [d, side]);
  const look = tool.use((v) => v.polish);
  const finish = useMemo(() => polishFinish(look), [look]);
  const sample = useMemo(() => pictureSample(picture), [picture]);
  const name = d.title.trim() || S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'sky', label: '星空', content: <SkyTab /> },
            {
              value: 'sets',
              label: '星座',
              content: <SetTab picked={picked} setPicked={setPicked} />,
            },
            polishTab(tool, sample),
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PictureExport
                    current={{ name: side === 'player' ? `${name}-玩家版` : name, picture, finish }}
                    bundle={{
                      label: '完整版和玩家版（ZIP）',
                      name,
                      build: () => ({
                        pictures: [
                          { name, picture: skyPicture(tool.now(), false), finish },
                          { name: `${name}-玩家版`, picture: skyPicture(tool.now(), true), finish },
                        ],
                      }),
                    }}
                  />
                  <TextOutputPanel title="傳說" text={mythText(d)} />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'full' | 'player'>
            aria-label="預覽"
            value={side}
            onValueChange={setSide}
            options={[
              { value: 'full', label: '完整版' },
              { value: 'player', label: '玩家版（只有星星）' },
            ]}
          />
          <PictureStage picture={picture} finish={finish} label="星空預覽" testId="sky-canvas">
            {tab === 'sets' && side === 'full' ? (
              <Overlay d={live} height={picture.height} picked={picked} setPicked={setPicked} />
            ) : null}
          </PictureStage>
          <p className="m-0 px-1 text-xs text-muted">
            {tab === 'sets' && side === 'full'
              ? '點空的地方放星星，會和上一顆連起來；點星星接著連或拆線，拖曳可以移動。'
              : '到「星座」就能在圖上放星星、連線。'}
          </p>
        </div>
      }
    />
  );
}
