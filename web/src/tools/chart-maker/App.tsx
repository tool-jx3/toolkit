/** 動態圖表產生器：13 種圖表、進場動畫、公開的數字變成真正的數字。規格：docs/refactor/specs/chart-maker.md */
import { ArrowLeftRight } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { pictureSvg } from '@/core/vector';
import {
  Button,
  Field,
  Section,
  Segmented,
  Select,
  TemplateGallery,
  TextArea,
  TextOutputPanel,
  Toggle,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { chartClip, publicPicture, tableText, truePicture } from './art';
import { DataTable, type Field as TableField } from './DataTable';
import {
  byRow,
  CELLS,
  type ChartDoc,
  canStack,
  FILLS,
  hasAxis,
  hasCurve,
  hasFill,
  KINDS,
  LOOKS,
  MAX_COLS,
  MAX_ROWS,
  oneCol,
  SIZES,
  STACKS,
  setGrid,
  tool,
  transpose,
} from './model';
import { CURVES, ORDERS, parseGrid } from './rules';
import { SAMPLES } from './samples';
import {
  CELL_LABEL,
  CURVE_LABEL,
  FILL_LABEL,
  KIND_HINT,
  KIND_LABEL,
  LOOK_LABEL,
  ORDER_LABEL,
  S,
  SIZE_LABEL,
  STACK_LABEL,
} from './strings';

const F = createDocFields(tool);
const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const nested = <K extends 'limit' | 'mark' | 'twist', P extends keyof ChartDoc[K]>(k: K, p: P) => ({
  get: (d: ChartDoc): ChartDoc[K][P] => d[k][p],
  set: (d: ChartDoc, v: ChartDoc[K][P]) => {
    d[k][p] = v;
  },
});

/** 縮圖：完成圖的 SVG，第一次打開範例時才算 */
let thumbs: { id: string; name: string; description: string; thumbnail: string; data: ChartDoc }[];
const templates = () => {
  thumbs ??= SAMPLES.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.about,
    thumbnail: `data:image/svg+xml,${encodeURIComponent(pictureSvg(publicPicture({ ...s.doc, size: 'wide' })))}`,
    data: s.doc,
  }));
  return thumbs;
};

function KindTab() {
  const d = tool.use((v) => v);
  const { kind } = d;
  const lines = d.cols.filter((c) => c.line).length;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="種類" persistKey="chart-maker:kind">
        <F.Seg
          label="圖表"
          hint={KIND_HINT[kind]}
          columns={3}
          {...F.on('kind')}
          options={options(KINDS, KIND_LABEL)}
        />
        {canStack(kind) && d.cols.length > 1 ? (
          <F.Seg label="好幾欄時" {...F.on('stack')} options={options(STACKS, STACK_LABEL)} />
        ) : null}
        {oneCol(kind) && d.cols.length > 1 ? (
          <Field label="畫哪一欄">
            <Select
              value={d.cols.some((c) => c.id === d.col) ? d.col : d.cols[0]!.id}
              onValueChange={(v) =>
                tool.edit((n) => {
                  n.col = v;
                })
              }
              options={d.cols.map((c, i) => ({ value: c.id, label: c.name || `第 ${i + 1} 欄` }))}
            />
          </Field>
        ) : null}
        {kind === 'combo' ? (
          <>
            {d.cols.map((c, i) => (
              <Field key={c.id} label={`「${c.name || `第 ${i + 1} 欄`}」畫成折線`} layout="inline">
                <Toggle
                  checked={c.line}
                  onCheckedChange={(v) =>
                    tool.edit((n) => {
                      n.cols[i]!.line = v;
                    })
                  }
                />
              </Field>
            ))}
            <F.Switch
              label="折線用右邊的刻度"
              hint="兩邊的數字差很多時打開。"
              disabled={!lines || lines === d.cols.length}
              {...F.on('rightAxis')}
            />
          </>
        ) : null}
        {['bar', 'hbar', 'pie'].includes(kind) ? (
          <F.Switch label="照大小排" {...F.on('sort')} />
        ) : null}
        {kind === 'pie' ? (
          <F.Slide label="中間的洞" unit="%" min={0} max={80} {...F.on('hole')} />
        ) : null}
        {kind === 'radial' ? <F.Switch label="只用上半圈" {...F.on('half')} /> : null}
        {kind === 'waffle' ? (
          <F.Seg label="格子" {...F.on('cell')} options={options(CELLS, CELL_LABEL)} />
        ) : null}
      </Section>
      <Section title="範例" persistKey="chart-maker:samples">
        <TemplateGallery
          size="sm"
          templates={templates()}
          onApply={(t) => tool.replace(structuredClone(t.data))}
          confirm="目前的數字和設定會換成範例的內容（可以復原）。"
        />
      </Section>
    </div>
  );
}

function PasteTable() {
  const [raw, setRaw] = useState('');
  const grid = useMemo(() => parseGrid(raw, MAX_ROWS, MAX_COLS), [raw]);
  return (
    <>
      <Field
        label="貼上試算表或 CSV"
        hint={
          raw.trim()
            ? grid
              ? `讀到 ${grid.rows.length} 列、${grid.cols.length} 欄。`
              : '讀不到表格。'
            : '第一列是欄位的名稱，第一欄是每一列的名稱。'
        }
      >
        <TextArea
          rows={4}
          value={raw}
          data-testid="chart-paste"
          onChange={(e) => setRaw(e.target.value)}
        />
      </Field>
      <Button
        disabled={!grid}
        data-testid="chart-paste-apply"
        onClick={() => {
          if (grid) tool.edit((d) => setGrid(d, grid));
          setRaw('');
        }}
      >
        換成這張表
      </Button>
    </>
  );
}
function DataTab() {
  const twist = tool.use((d) => d.twist.on);
  const flips = tool.use((d) => d.rows.length <= MAX_COLS && d.cols.length <= MAX_ROWS);
  const rows = tool.use((d) => d.rows);
  const mark = tool.use((d) => d.mark.row);
  const [chosen, setField] = useState<TableField>('values');
  const field = twist ? chosen : 'values';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="數字" persistKey="chart-maker:data">
        {twist ? (
          <Field
            label="填哪一份"
            hint={field === 'after' ? '只填不一樣的格子，空白就是和公開的一樣。' : undefined}
          >
            <Segmented<TableField>
              fullWidth
              value={field}
              onValueChange={setField}
              options={[
                { value: 'values', label: '公開的' },
                { value: 'after', label: '真正的' },
              ]}
            />
          </Field>
        ) : null}
        <DataTable field={field} />
        <Button
          size="sm"
          icon={<ArrowLeftRight />}
          disabled={!flips}
          onClick={() => tool.edit((d) => void transpose(d))}
        >
          列和欄對調
        </Button>
        <F.Switch
          label="過幾秒換成真正的數字"
          hint="先照公開的數字畫，再變成真正的樣子。"
          {...nested('twist', 'on')}
        />
      </Section>
      <Section title="文字" persistKey="chart-maker:text">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Text label="小字" maxLength={80} {...F.on('sub')} />
        <F.Text label="資料來源" maxLength={60} {...F.on('source')} />
        {twist ? (
          <>
            <F.Text
              label="換了之後的標題"
              hint="空白就不換。"
              maxLength={40}
              {...nested('twist', 'title')}
            />
            <F.Text label="換了之後的小字" maxLength={80} {...nested('twist', 'note')} />
          </>
        ) : null}
        <div className="grid grid-cols-3 gap-3">
          <F.Text label="前面的符號" maxLength={6} placeholder="$" {...F.on('prefix')} />
          <F.Text label="單位" maxLength={6} placeholder="人" {...F.on('unit')} />
          <F.Num label="小數幾位" min={0} max={3} {...F.on('digits')} />
        </div>
      </Section>
      <Section title="特別標出來" persistKey="chart-maker:mark">
        <Field label="哪一列" hint="其他的會變淡。">
          <Select
            value={mark || 'none'}
            data-testid="chart-mark"
            onValueChange={(v) =>
              tool.edit((d) => {
                d.mark.row = v === 'none' ? '' : v;
              })
            }
            options={[
              { value: 'none', label: '不標' },
              ...rows.map((r, i) => ({ value: r.id, label: r.name || `第 ${i + 1} 列` })),
            ]}
          />
        </Field>
        <F.Text label="旁邊的字" maxLength={30} disabled={!mark} {...nested('mark', 'text')} />
      </Section>
      <Section title="從試算表貼上" persistKey="chart-maker:paste" defaultOpen={false}>
        <PasteTable />
      </Section>
    </div>
  );
}

function ColorPick() {
  const d = tool.use((v) => v);
  const rows = byRow(d);
  const list = rows ? d.rows : d.kind === 'heatmap' ? d.cols.slice(0, 1) : d.cols;
  const [id, setId] = useState('');
  const i = Math.max(
    0,
    list.findIndex((x) => x.id === id),
  );
  const one = list[i]!;
  const target = (n: ChartDoc) => (rows ? n.rows : n.cols)[i]!;
  return (
    <Section title="顏色" persistKey="chart-maker:color" defaultOpen={false}>
      {list.length > 1 ? (
        <Field label="改誰的顏色">
          <Select
            value={one.id}
            onValueChange={setId}
            options={list.map((x, k) => ({ value: x.id, label: x.name || `第 ${k + 1} 個` }))}
          />
        </Field>
      ) : null}
      <F.Switch
        label="自己選顏色"
        hint="關掉就用風格的配色。"
        get={() => !!one.color}
        set={(n, v) => {
          target(n).color = v ? '#e5484d' : '';
        }}
      />
      {one.color ? (
        <F.Color
          label="顏色"
          get={() => one.color}
          set={(n, v) => {
            target(n).color = v.slice(0, 7);
          }}
        />
      ) : null}
    </Section>
  );
}
function LookTab() {
  const d = tool.use((v) => v);
  const { kind } = d;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="風格" persistKey="chart-maker:look">
        <F.Seg label="場合" columns={3} {...F.on('look')} options={options(LOOKS, LOOK_LABEL)} />
        <F.Seg label="大小" {...F.on('size')} options={options(SIZES, SIZE_LABEL)} />
        <F.Switch label="不要背景" hint="透明的圖，疊在別的畫面上。" {...F.on('clear')} />
      </Section>
      <Section title="畫法" persistKey="chart-maker:draw">
        {hasFill(kind) ? (
          <F.Seg label="填色" columns={3} {...F.on('fill')} options={options(FILLS, FILL_LABEL)} />
        ) : null}
        {hasCurve(kind) ? (
          <F.Seg label="線的彎法" {...F.on('curve')} options={options(CURVES, CURVE_LABEL)} />
        ) : null}
        {hasCurve(kind) || kind === 'radar' ? (
          <>
            <F.Seg
              label="線上的點"
              {...F.on('dots')}
              options={[
                { value: 'none', label: '沒有' },
                { value: 'dot', label: '實心' },
                { value: 'ring', label: '空心' },
              ]}
            />
            <F.Switch label="虛線" {...F.on('dash')} />
          </>
        ) : null}
        {['bar', 'hbar', 'combo', 'race', 'treemap', 'heatmap'].includes(kind) ? (
          <F.Slide label="圓角" unit="px" min={0} max={30} {...F.on('round')} />
        ) : null}
        {!['waffle', 'heatmap'].includes(kind) ? <F.Switch label="發光" {...F.on('glow')} /> : null}
        <F.Switch label="寫出數字" {...F.on('labels')} />
        {['bar', 'hbar', 'line', 'area', 'combo', 'radar'].includes(kind) ? (
          <F.Switch label="圖例" hint="哪個顏色是哪一欄。" {...F.on('legend')} />
        ) : null}
        {hasAxis(kind) || kind === 'race' || kind === 'radar' ? (
          <F.Seg
            label="格線"
            {...F.on('grid')}
            options={[
              { value: 'lines', label: '實線' },
              { value: 'dots', label: '虛點' },
              { value: 'none', label: '沒有' },
            ]}
          />
        ) : null}
      </Section>
      {hasAxis(kind) || ['radar', 'radial', 'slope', 'heatmap'].includes(kind) ? (
        <Section title="刻度與警戒線" persistKey="chart-maker:scale">
          <F.Switch label="自動決定範圍" {...F.on('auto')} />
          {d.auto ? null : (
            <div className="grid grid-cols-2 gap-3">
              <F.Num
                label="最小"
                min={-1e9}
                max={1e9}
                step={1}
                disabled={kind === 'radial'}
                {...F.on('min')}
              />
              <F.Num label="最大" min={-1e9} max={1e9} step={1} {...F.on('max')} />
            </div>
          )}
          {hasAxis(kind) ? (
            <>
              <F.Switch label="警戒線" {...nested('limit', 'on')} />
              {d.limit.on ? (
                <div className="grid grid-cols-2 gap-3">
                  <F.Num
                    label="在多少"
                    min={-1e9}
                    max={1e9}
                    step={1}
                    {...nested('limit', 'value')}
                  />
                  <F.Text label="線上的字" maxLength={16} {...nested('limit', 'text')} />
                </div>
              ) : null}
            </>
          ) : null}
        </Section>
      ) : null}
      <ColorPick />
    </div>
  );
}
function MotionTab() {
  const twist = tool.use((d) => d.twist.on);
  const kind = tool.use((d) => d.kind);
  return (
    <Section title="動畫" persistKey="chart-maker:motion">
      <F.Slide
        label={kind === 'race' ? '從頭跑到尾' : '長出來'}
        unit="秒"
        min={0.5}
        max={20}
        step={0.5}
        {...F.on('intro')}
      />
      {['race', 'pie'].includes(kind) ? null : (
        <F.Seg label="先後" columns={3} {...F.on('order')} options={options(ORDERS, ORDER_LABEL)} />
      )}
      {twist ? (
        <F.Slide
          label="公開的數字停多久"
          unit="秒"
          min={0}
          max={10}
          step={0.5}
          {...nested('twist', 'wait')}
        />
      ) : null}
      <F.Slide label="最後停多久" unit="秒" min={0.5} max={10} step={0.5} {...F.on('hold')} />
    </Section>
  );
}

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const clip = useMemo(() => chartClip(d), [d]);
  const views = useMemo(
    () => [
      { value: 'public', label: d.twist.on ? '公開的' : '完成圖', picture: () => publicPicture(d) },
      ...(d.twist.on ? [{ value: 'true', label: '真正的', picture: () => truePicture(d) }] : []),
    ],
    [d],
  );
  return (
    <PictureToolShell
      tool={tool}
      id="chart"
      name={S.name}
      title={d.title}
      usage={S.usage}
      start="motion"
      tabs={[
        { value: 'kind', label: '圖表', content: <KindTab /> },
        { value: 'data', label: '資料', content: <DataTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
        { value: 'motion', label: '動畫', content: <MotionTab /> },
      ]}
      motion={{ label: '動畫', clip, fps: 20 }}
      views={views}
      output={
        <Section title="表格的文字" persistKey="chart-maker:table-text" defaultOpen={false}>
          <TextOutputPanel title="貼到試算表" text={tableText(d, 0)} />
          {d.twist.on ? <TextOutputPanel title="真正的數字" text={tableText(d, 1)} /> : null}
        </Section>
      }
    />
  );
}
