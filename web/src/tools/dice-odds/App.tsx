/** 骰子機率：精確的機率分布與 CoC 7 版的成功率。規格：docs/refactor/specs/dice-odds.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { levelOdds } from '@/core/coc';
import { Button, Section, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  BONUS_LABEL,
  cocPicture,
  LEVEL_ORDER,
  oddsPicture,
  PLOT,
  SERIES,
  type Series,
  SIZE,
  scaleOf,
  valueAt,
  xOf,
} from './art';
import { opposed } from './coc';
import { EXAMPLES, fromExample, type OddsDoc, tool } from './model';
import { atLeast, atMost, OddsError, parseOdds, percent, stats } from './odds';
import { LEVEL_LABEL, S, VIEW_LABEL } from './strings';

const F = createDocFields(tool);
const SLOTS = [0, 1, 2, 3] as const;
const BONUS = [-2, -1, 0, 1, 2];

type Parsed = { series: Series | null; error: string | null };
/** 每一格讀一次；打字時只重算變了的那一格 */
const cache = new Map<string, Parsed['series'] | string>();
function parseRow(row: OddsDoc['rows'][number], slot: number): Parsed {
  const expr = row.expr.trim();
  if (!expr) return { series: null, error: null };
  let v = cache.get(expr);
  if (v === undefined) {
    try {
      const dist = parseOdds(expr);
      v = { slot, name: '', expr, dist, stats: stats(dist) };
    } catch (e) {
      v = e instanceof OddsError ? e.message : '看不懂這個算式。';
    }
    if (cache.size > 60) cache.clear();
    cache.set(expr, v);
  }
  if (typeof v === 'string' || !v) return { series: null, error: v };
  return { series: { ...v, slot, name: row.name.trim() || expr }, error: null };
}

function DiceTab({ parsed }: { parsed: readonly Parsed[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="算式" persistKey="dice-odds:rows">
        {SLOTS.map((i) => (
          <div key={i} className="flex min-w-0 items-start gap-2">
            <span
              aria-hidden
              className="mt-9 size-3 shrink-0 rounded-full"
              style={{ background: SERIES[i] }}
            />
            <div className="min-w-0 flex-[3]">
              <F.Text
                label={`算式 ${i + 1}`}
                error={parsed[i]?.error ?? undefined}
                maxLength={60}
                testId={`odds-expr-${i}`}
                get={(d) => d.rows[i]?.expr ?? ''}
                set={(d, v) => {
                  d.rows[i]!.expr = v;
                }}
              />
            </div>
            <div className="min-w-0 flex-[2]">
              <F.Text
                label="名稱"
                maxLength={16}
                get={(d) => d.rows[i]?.name ?? ''}
                set={(d, v) => {
                  d.rows[i]!.name = v;
                }}
              />
            </div>
          </div>
        ))}
        <F.Num
          label="目標"
          hint="圖上的虛線，下面算達標的機率。"
          min={-9999}
          max={99999}
          {...F.on('target')}
        />
      </Section>
      <Section title="例子" persistKey="dice-odds:examples">
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map(([name, list, target]) => (
            <Button
              key={name}
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.rows = fromExample(list);
                  d.target = target;
                })
              }
            >
              {name}
            </Button>
          ))}
        </div>
      </Section>
    </div>
  );
}

function CocTab() {
  const bonus = (get: (d: OddsDoc) => number, set: (d: OddsDoc, v: number) => void) => (
    <F.Pick
      label="獎勵骰、懲罰骰"
      get={(d) => String(get(d))}
      set={(d, v) => set(d, Number(v))}
      options={BONUS.map((v) => ({ value: String(v), label: BONUS_LABEL[v]! }))}
    />
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="自己" persistKey="dice-odds:coc">
        <F.Num label="技能值" min={1} max={150} {...F.on('skill')} />
        {bonus(
          (d) => d.bonus,
          (d, v) => {
            d.bonus = v;
          },
        )}
      </Section>
      <Section title="對抗的對手" persistKey="dice-odds:coc-b">
        <F.Num label="對手的技能值" min={1} max={150} {...F.on('skillB')} />
        {bonus(
          (d) => d.bonusB,
          (d, v) => {
            d.bonusB = v;
          },
        )}
      </Section>
    </div>
  );
}

const th = 'px-3 py-2 text-left font-medium text-muted';
const td = 'px-3 py-1.5 tabular-nums';

function DicePreview({ list, d }: { list: readonly Series[]; d: OddsDoc }) {
  /* 滑過圖看數字；鍵盤與報讀的人看下面的數值表 */
  const [at, setAt] = useState<number | null>(null);
  const picture = useMemo(() => oddsPicture(list, d.view, d.target), [list, d.view, d.target]);
  const k = list.length ? scaleOf(list, d.view) : null;
  const hover = k && at !== null ? Math.min(k.max, Math.max(k.min, at)) : null;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <F.Seg
        label="看法"
        {...F.on('view')}
        options={(['each', 'least', 'most'] as const).map((v) => ({
          value: v,
          label: VIEW_LABEL[v],
        }))}
      />
      <PictureStage picture={picture} label="機率分布圖" testId="odds-canvas">
        {k ? (
          <div
            className="absolute"
            style={{
              left: `${(PLOT.x / SIZE.w) * 100}%`,
              top: `${(PLOT.y / SIZE.h) * 100}%`,
              width: `${(PLOT.w / SIZE.w) * 100}%`,
              height: `${(PLOT.h / SIZE.h) * 100}%`,
            }}
            data-testid="odds-hover"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setAt(k.min + Math.floor(((e.clientX - r.left) / r.width) * (k.max - k.min + 1)));
            }}
            onPointerLeave={() => setAt(null)}
          >
            {hover !== null ? (
              <>
                <span
                  className="pointer-events-none absolute inset-y-0 w-px bg-border-strong"
                  style={{ left: `${((xOf(k, hover) - PLOT.x) / PLOT.w) * 100}%` }}
                />
                <div
                  className="pointer-events-none absolute top-2 z-10 rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-md"
                  style={
                    hover > (k.min + k.max) / 2
                      ? { right: `${100 - ((xOf(k, hover) - PLOT.x) / PLOT.w) * 100 + 1}%` }
                      : { left: `${((xOf(k, hover) - PLOT.x) / PLOT.w) * 100 + 1}%` }
                  }
                >
                  <strong>
                    {hover}
                    {d.view === 'least' ? ' 以上' : d.view === 'most' ? ' 以下' : ''}
                  </strong>
                  {list.map((s) => (
                    <span key={s.slot} className="flex items-center gap-2 whitespace-nowrap">
                      <span
                        aria-hidden
                        className="size-2 rounded-full"
                        style={{ background: SERIES[s.slot] }}
                      />
                      <span className="flex-1">{s.name}</span>
                      <span className="tabular-nums">{percent(valueAt(s, hover, d.view))}</span>
                    </span>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </PictureStage>
      {list.length ? (
        <div className="min-w-0 overflow-x-auto rounded-md border border-border bg-surface">
          <table className="w-full border-collapse text-sm" data-testid="odds-stats">
            <thead>
              <tr className="border-b border-border">
                {[
                  '算式',
                  '平均',
                  '標準差',
                  '範圍',
                  '最常見',
                  '25 / 50 / 75%',
                  `${d.target} 以上`,
                  `${d.target} 以下`,
                ].map((h) => (
                  <th key={h} scope="col" className={`${th} whitespace-nowrap`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.slot}>
                  <th scope="row" className="px-3 py-1.5 text-left font-medium">
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ background: SERIES[s.slot] }}
                      />
                      {s.name}
                    </span>
                  </th>
                  <td className={td}>{s.stats.mean.toFixed(2)}</td>
                  <td className={td}>{s.stats.sd.toFixed(2)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    {s.stats.min}～{s.expr.includes('!') ? '沒有上限' : s.stats.max}
                  </td>
                  <td className={td}>{s.stats.mode}</td>
                  <td className={`${td} whitespace-nowrap`}>{s.stats.q.join(' / ')}</td>
                  <td className={td}>{percent(atLeast(s.dist, d.target))}</td>
                  <td className={td}>{percent(atMost(s.dist, d.target))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {k ? (
        <Section title="每個結果的數字" defaultOpen={false} persistKey="dice-odds:table">
          <div className="max-h-96 overflow-auto">
            <table className="w-full border-collapse text-sm" data-testid="odds-table">
              <thead>
                <tr>
                  <th scope="col" className={th}>
                    結果
                  </th>
                  {list.map((s) => (
                    <th key={s.slot} scope="col" className={th}>
                      {s.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.min(400, k.max - k.min + 1) }, (_, i) => k.min + i).map(
                  (v) => (
                    <tr key={v} className="border-t border-border">
                      <th scope="row" className={`${td} text-left font-medium`}>
                        {v}
                      </th>
                      {list.map((s) => (
                        <td key={s.slot} className={td}>
                          {percent(valueAt(s, v, d.view))}
                        </td>
                      ))}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </Section>
      ) : null}
    </div>
  );
}

function useCoc(d: OddsDoc) {
  const rows = useMemo(
    () => [2, 1, 0, -1, -2].map((bonus) => ({ bonus, levels: levelOdds(d.skill, bonus) })),
    [d.skill],
  );
  const picture = useMemo(() => cocPicture(d.skill, rows, d.bonus), [d.skill, rows, d.bonus]);
  return { rows, picture };
}

function CocPreview({ d, coc }: { d: OddsDoc; coc: ReturnType<typeof useCoc> }) {
  const mine = coc.rows.find((r) => r.bonus === d.bonus)!.levels;
  const other = useMemo(() => levelOdds(d.skillB, d.bonusB), [d.skillB, d.bonusB]);
  const [win, tie, lose] = opposed(mine, other, d.skill, d.skillB);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <PictureStage picture={coc.picture} label="CoC 檢定的成功率" testId="coc-canvas" />
      <section className="rounded-md border border-border bg-surface p-4" aria-label="對抗檢定">
        <h2 className="m-0 mb-1 text-base font-bold">
          對抗：{d.skill}（{BONUS_LABEL[d.bonus]}）對 {d.skillB}（{BONUS_LABEL[d.bonusB]}）
        </h2>
        <p className="m-0 mb-3 text-sm text-muted">
          成功程度高的贏，一樣時技能值高的贏；都失敗算平手。
        </p>
        <dl className="m-0 grid grid-cols-3 gap-3" data-testid="coc-opposed">
          {(
            [
              ['自己贏', win],
              ['平手', tie],
              ['對手贏', lose],
            ] as const
          ).map(([label, p]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="m-0 text-2xl font-bold">{percent(p)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="min-w-0 overflow-x-auto rounded-md border border-border bg-surface">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className={th}>
                骰法
              </th>
              {LEVEL_ORDER.map((l) => (
                <th key={l} scope="col" className={`${th} whitespace-nowrap`}>
                  {LEVEL_LABEL[l]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {coc.rows.map((r) => (
              <tr key={r.bonus}>
                <th scope="row" className="whitespace-nowrap px-3 py-1.5 text-left font-medium">
                  {BONUS_LABEL[r.bonus]}
                </th>
                {LEVEL_ORDER.map((l) => (
                  <td key={l} className={td}>
                    {percent(r.levels[l])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const [tab, setTab] = useState('dice');
  const [mode, setMode] = useState<'dice' | 'coc'>('dice');
  const parsed = useMemo(() => d.rows.map(parseRow), [d.rows]);
  const list = useMemo(() => parsed.flatMap((p) => (p.series ? [p.series] : [])), [parsed]);
  const coc = useCoc(d);
  const current =
    mode === 'coc'
      ? { name: `CoC 技能值 ${d.skill} 的成功率`, picture: coc.picture }
      : { name: S.name, picture: oddsPicture(list, d.view, d.target) };
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            if (v === 'dice' || v === 'coc') setMode(v);
          }}
          items={[
            { value: 'dice', label: '骰子', content: <DiceTab parsed={parsed} /> },
            { value: 'coc', label: 'CoC 7 版', content: <CocTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <PictureExport
                  current={current}
                  disabled={mode === 'dice' && !list.length ? '還沒有算式。' : null}
                />
              ),
            },
          ]}
        />
      }
      preview={mode === 'coc' ? <CocPreview d={d} coc={coc} /> : <DicePreview list={list} d={d} />}
    />
  );
}
