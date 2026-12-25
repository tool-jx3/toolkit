/** 格子揭圖：把一張圖切成好幾塊蓋住，再一塊一塊打開。規格：docs/refactor/specs/panel-reveal.md */

import { Dices } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { withKit } from '@/core/interactive/playerKit';
import { polygon } from '@/core/vector/kit';
import { Button, Field, NumberInput, Section } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { PickList } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { type Art, keyPicture, linesPicture, openOrder, revealClip, stagePicture } from './art';
import { CUTS, type Cut, type Panel } from './cuts';
import { mountPanels } from './engine';
import { buildHtml, htmlFileName, playConfig, playCss } from './exportHtml';
import { alphaGrid, coverBitmap } from './images';
import {
  assets,
  COVERS,
  type Cover,
  type CutLine,
  FX,
  imageIds,
  MARKS,
  MAX_LINES,
  newLine,
  newSlip,
  ORDERS,
  type Order,
  type PanelDoc,
  panels,
  type Slip,
  sizeOf,
  tool,
} from './model';
import { COVER_LABEL, CUT_LABEL, FX_LABEL, MARK_LABEL, ORDER_LABEL, S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const mount = withKit(mountPanels);
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));

function CutTab() {
  const cut = tool.use((d) => d.cut);
  const image = tool.use((d) => d.image);
  const lines = tool.use((d) => d.lines);
  const [id, setId] = useState<string | null>(null);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="圖" persistKey="panel-reveal:image">
        <DocImage
          cutout
          library="photo"
          assets={assets}
          value={image}
          onChange={(v) =>
            tool.edit((d) => {
              d.image = v;
            })
          }
        />
        <F.Switch
          label="只切有圖的部分"
          hint="去背的立繪用。"
          {...F.on('alpha')}
          disabled={!image}
        />
      </Section>
      <Section title="切法" persistKey="panel-reveal:cut">
        <F.Pick<Cut> label="切成" {...F.on('cut')} options={options(CUTS, CUT_LABEL)} />
        {['grid', 'brick', 'triangle', 'hex'].includes(cut) ? (
          <F.Slide label="一排幾塊" min={1} max={10} {...F.on('cols')} />
        ) : null}
        {['grid', 'brick', 'triangle'].includes(cut) ? (
          <F.Slide label="幾排" min={1} max={10} {...F.on('rows')} />
        ) : null}
        {['shard', 'strip', 'radial'].includes(cut) ? (
          <F.Slide label="幾塊" min={cut === 'radial' ? 3 : 2} max={60} {...F.on('count')} />
        ) : null}
        {['strip', 'radial'].includes(cut) ? (
          <F.Slide label="角度" unit="°" min={0} max={180} {...F.on('angle')} />
        ) : null}
        {cut === 'shard' ? (
          <Button
            icon={<Dices />}
            onClick={() =>
              tool.edit((d) => {
                d.seed = (d.seed % 99999) + 1;
              })
            }
          >
            換一種碎法
          </Button>
        ) : null}
        {cut === 'custom' ? (
          <>
            <p className="m-0 text-sm text-muted">右邊選「切線」，拖曳每條線的兩端。</p>
            <PickList
              aria-label="切線"
              items={lines}
              selectedId={id}
              onSelect={setId}
              onItems={(fn) => tool.edit((d) => fn(d.lines))}
              create={newLine}
              name={(_, i) => `第 ${i + 1} 條`}
              max={MAX_LINES}
              addLabel="加一條"
              removeLabel="拿掉這條"
              empty="還沒有切線。"
            />
          </>
        ) : null}
      </Section>
    </div>
  );
}
function LidTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="蓋子" persistKey="panel-reveal:lid">
        <F.Pick<Cover> label="樣子" {...F.on('cover')} options={options(COVERS, COVER_LABEL)} />
        <F.Color label="蓋子的顏色" {...F.on('color')} />
        <F.Color label="邊線的顏色" {...F.on('edge')} />
        <F.Slide label="邊線粗細" unit="px" min={1} max={30} {...F.on('edgeWidth')} />
        <F.Seg label="上面寫" {...F.on('mark')} options={options(MARKS, MARK_LABEL)} />
      </Section>
      <Section title="動畫" persistKey="panel-reveal:motion">
        <F.Seg label="怎麼打開" columns={3} {...F.on('fx')} options={options(FX, FX_LABEL)} />
        <F.Pick<Order> label="順序" {...F.on('order')} options={options(ORDERS, ORDER_LABEL)} />
        <F.Slide label="每塊隔多久" unit="秒" min={0.05} max={2} step={0.05} {...F.on('pace')} />
        <F.Slide label="最後停多久" unit="秒" min={0.2} max={10} step={0.1} {...F.on('hold')} />
      </Section>
    </div>
  );
}
function SlipTab({ list }: { list: readonly Panel[] }) {
  const [at, setAt] = useState(1);
  const i = Math.min(at, Math.max(1, list.length)) - 1;
  const on = (k: keyof Slip) => ({
    get: (d: PanelDoc) => d.slips[i]?.[k] ?? '',
    set: (d: PanelDoc, v: string) => {
      while (d.slips.length <= i) d.slips.push(newSlip());
      d.slips[i]![k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="標題" persistKey="panel-reveal:title">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="開頭的話" rows={2} maxLength={300} {...F.on('intro')} />
      </Section>
      <Section title="每一塊" persistKey="panel-reveal:slips">
        <Field label={`第幾塊（共 ${list.length} 塊）`}>
          <NumberInput value={i + 1} min={1} max={Math.max(1, list.length)} onChange={setAt} />
        </Field>
        <F.Text
          label="打開的條件"
          hint="蓋住的時候玩家看得到。"
          placeholder="【偵查】成功、付 1 點情報"
          maxLength={60}
          {...on('cond')}
        />
        <F.Text label="打開後的話" rows={3} maxLength={300} {...on('note')} />
      </Section>
    </div>
  );
}
/** 「現在」的圖：點一塊開或關 */
function OpenLayer({ d, list }: { d: PanelDoc; list: readonly Panel[] }) {
  const { w, h } = sizeOf(d);
  const flip = (i: number) =>
    tool.edit((v) => {
      v.opened = v.opened.includes(i) ? v.opened.filter((x) => x !== i) : [...v.opened, i];
    });
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="absolute inset-0 size-full"
      data-testid="panel-toggle"
      aria-label="點一塊打開或蓋回去"
    >
      {list.map((p, i) => (
        // biome-ignore lint/a11y/useSemanticElements: SVG 裡的形狀不能用 <button>
        <path
          key={polygon(p.poly)}
          d={polygon(p.poly)}
          role="button"
          tabIndex={0}
          aria-label={`第 ${i + 1} 塊`}
          aria-pressed={d.opened.includes(i)}
          className="cursor-pointer fill-white opacity-0 outline-none hover:opacity-15 focus-visible:opacity-35"
          onClick={() => flip(i)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            flip(i);
          }}
        />
      ))}
    </svg>
  );
}
function LineLayer({ d }: { d: PanelDoc }) {
  const { w, h } = sizeOf(d);
  const [id, setId] = useState<string | null>(null);
  const ends = (l: CutLine, i: number) =>
    ([1, 2] as const).map((n) => ({
      id: `${l.id}/${n}`,
      label: `第 ${i + 1} 條的${n === 1 ? '起點' : '終點'}`,
      x: (l[`x${n}`] * w) / 1000,
      y: (l[`y${n}`] * h) / 1000,
      w: 56,
      h: 56,
    }));
  return (
    <PictureHandles
      width={w}
      height={h}
      items={d.lines.flatMap(ends)}
      selectedId={id}
      onSelect={setId}
      gesture={tool.gesture}
      label="切線的兩端"
      onMove={(key, x, y) => {
        const [lid, n] = key.split('/') as [string, '1' | '2'];
        tool.edit((v) => {
          const l = v.lines.find((q) => q.id === lid);
          if (!l) return;
          l[`x${n}`] = Math.round((x * 1000) / w);
          l[`y${n}`] = Math.round((y * 1000) / h);
        });
      }}
    />
  );
}

export function App() {
  const d: PanelDoc = useDeferredValue(usePictureDoc(tool));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, d.image ? [d.image.id] : []);
  const raw = d.image ? bitmaps.get(d.image.id) : undefined;
  const image = useMemo(
    () => (raw ? { source: raw, width: raw.width, height: raw.height } : null),
    [raw],
  );
  const grid = useMemo(() => (image ? alphaGrid(image) : null), [image]);
  const list = useMemo(() => panels(d, grid), [d, grid]);
  const art: Art = useMemo(
    () => ({ list, image, cover: coverBitmap(d, image, list) }),
    [d, image, list],
  );
  const clip = useMemo(() => revealClip(d, art), [d, art]);
  const config = useMemo(() => playConfig(d, art), [d, art]);
  const { fx } = d;
  const css = useMemo(() => playCss({ fx }), [fx]);
  const build = useCallback(() => buildHtml(tool.now(), art), [art]);
  const { w, h } = sizeOf(d);
  const views = useMemo(
    () => [
      { value: 'shut', label: '全部蓋住', picture: () => stagePicture(d, art, () => 0) },
      {
        value: 'now',
        label: '現在',
        picture: () => stagePicture(d, art, (i) => (d.opened.includes(i) ? 1 : 0)),
        overlay: <OpenLayer d={d} list={list} />,
      },
      ...(d.cut === 'custom'
        ? [
            {
              value: 'lines',
              label: '切線',
              picture: () => linesPicture(d, art),
              overlay: <LineLayer d={d} />,
            },
          ]
        : []),
      { value: 'key', label: '主持人的對照', picture: () => keyPicture(d, art) },
    ],
    [d, art, list],
  );
  const closed = list.map((_, i) => i).filter((i) => !d.opened.includes(i));
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="panel"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="now"
      tabs={[
        { value: 'cut', label: '圖與切法', content: <CutTab /> },
        { value: 'lid', label: '蓋子', content: <LidTab /> },
        { value: 'slips', label: '每一塊', content: <SlipTab list={list} /> },
      ]}
      play={{
        config,
        css,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '玩家用瀏覽器打開就能點。完整的圖在檔案裡，懂電腦的人找得到。',
      }}
      motion={{ label: '動畫', clip, fps: 24 }}
      views={views}
      files={files}
      below={
        <span className="flex flex-wrap items-center gap-2">
          {`共 ${list.length} 塊，還蓋著 ${closed.length} 塊。圖 ${w} × ${h}。`}
          <Button
            size="sm"
            disabled={!closed.length}
            onClick={() =>
              tool.edit((v) => {
                const left = openOrder(list.length, 'random', list, Date.now()).filter(
                  (i) => !v.opened.includes(i),
                );
                if (left[0] !== undefined) v.opened.push(left[0]);
              })
            }
          >
            隨機打開一塊
          </Button>
          <Button
            size="sm"
            disabled={closed.length === list.length}
            onClick={() =>
              tool.edit((v) => {
                v.opened = [];
              })
            }
          >
            全部蓋回去
          </Button>
        </span>
      }
    />
  );
}
