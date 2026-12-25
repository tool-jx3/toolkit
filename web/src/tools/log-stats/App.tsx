/** 日誌擲骰統計。規格：docs/refactor/specs/log-stats.md */
import { FileText } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { toCsv } from '@/core/csv';
import { decodeText, downloadBlob, safeFileName } from '@/core/files';
import {
  Button,
  Field,
  FileDrop,
  Section,
  Segmented,
  Tabs,
  TextArea,
  TextOutputPanel,
  useToast,
} from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { SamplePicture } from '@/ui/SampleCover';
import { recordPicture, spreadPicture } from './art';
import { MAX_ROLLS, SORTS, tool } from './model';
import { peopleOf, type ReadResult, readLogs, readText } from './parse';
import { sampleText } from './sample';
import samplePicture from './sample.webp';
import { growthOf, growthText, rate, signed, statsOf, totalOf } from './stats';
import { OUTCOME_LABEL, S, SORT_LABEL } from './strings';

const F = createDocFields(tool);

function useLoad() {
  const toast = useToast();
  return (r: ReadResult, source: string) => {
    if (!r.rolls.length) {
      toast({
        title: '沒有找到擲骰',
        description: '要有「(1D100<=50) ＞ 23 ＞ 成功」這樣的結果。',
        tone: 'warning',
      });
      return;
    }
    const rolls = r.rolls.slice(0, MAX_ROLLS);
    tool.edit((d) => {
      d.people = peopleOf({ ...r, rolls }, d.people);
      d.rolls = rolls;
      d.source = source.slice(0, 80);
      if (r.title) d.title = r.title.slice(0, 40);
    });
    toast({
      title: `讀到 ${r.rolls.length} 次擲骰`,
      description: r.rolls.length > MAX_ROLLS ? `只算前 ${MAX_ROLLS} 次。` : undefined,
      tone: 'success',
    });
  };
}

function LogTab() {
  const load = useLoad();
  const toast = useToast();
  const source = tool.use((d) => d.source);
  const count = tool.use((d) => d.rolls.length);
  const [text, setText] = useState('');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="日誌" persistKey="log-stats:log">
        <FileDrop
          accept=".html,.htm,.txt,text/html,text/plain"
          multiple
          mineFiles="log"
          paste="off"
          compact
          label="CCFOLIA 的日誌（HTML）"
          hint="讀新的會取代現在的。"
          aria-label="日誌檔"
          onReject={() => toast({ title: '請選日誌的 HTML 或文字檔', tone: 'warning' })}
          onFiles={async (files) => {
            const all = await Promise.all(
              files.map(async (f) => ({
                f,
                t: decodeText(new Uint8Array(await f.arrayBuffer())).text,
              })),
            );
            const isHtml = (t: string) => /<\s*(html|p|span|article|div)\b/i.test(t);
            const html = all.filter((v) => isHtml(v.t));
            const plain = all.filter((v) => !isHtml(v.t));
            const a = readLogs(html.map((v) => v.t));
            const b = readText(plain.map((v) => v.t).join('\n'));
            load(
              { ...a, rolls: [...a.rolls, ...b.rolls] },
              files.length > 1 ? `${files[0]!.name} 等 ${files.length} 個檔案` : files[0]!.name,
            );
          }}
        />
        {count ? (
          <p className="m-0 text-sm text-muted" data-testid="log-source">
            {source}：{count} 次擲骰
          </p>
        ) : null}
        <Field label="或貼上文字">
          <TextArea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            data-testid="log-text"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<FileText />}
            disabled={!text.trim()}
            onClick={() =>
              load(
                /<\s*(html|p|span|article)\b/i.test(text) ? readLogs([text]) : readText(text),
                '貼上的文字',
              )
            }
          >
            讀這段文字
          </Button>
          <Button onClick={() => load(readText(sampleText()), '範例')} data-testid="log-sample">
            看範例
          </Button>
        </div>
      </Section>
      <Section title="顯示" persistKey="log-stats:show">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <F.Seg
          label="照什麼排"
          columns={2}
          {...F.on('sort')}
          options={SORTS.map((v) => ({ value: v, label: SORT_LABEL[v] }))}
        />
      </Section>
    </div>
  );
}
function PeopleTab() {
  const people = tool.use((d) => d.people);
  if (!people.length)
    return <p className="m-0 text-sm text-muted">讀了日誌之後，這裡會列出擲過骰的人。</p>;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-sm text-muted">名字改成一樣的會算在一起。</p>
      {people.map((p, i) => (
        <Section key={p.from} title={p.from || '（沒有名字）'}>
          <F.Switch
            label="算進去"
            get={(d) => d.people[i]?.show ?? true}
            set={(d, v) => {
              d.people[i]!.show = v;
            }}
          />
          <F.Text
            label="顯示成"
            maxLength={24}
            get={(d) => d.people[i]?.name ?? ''}
            set={(d, v) => {
              d.people[i]!.name = v;
            }}
          />
          <F.Color
            label="顏色"
            get={(d) => d.people[i]?.color ?? '#666666'}
            set={(d, v) => {
              d.people[i]!.color = v;
            }}
          />
        </Section>
      ))}
    </div>
  );
}

export function App() {
  const live = tool.use((v) => v);
  const d = useDeferredValue(live);
  const list = useMemo(() => statsOf(d), [d]);
  const growth = useMemo(() => growthOf(d), [d]);
  const [view, setView] = useState<'record' | 'spread'>('record');
  const [who, setWho] = useState('');
  const picked = list.find((s) => s.name === who);
  const spread = useMemo(() => picked ?? totalOf(list), [picked, list]);
  const picture = useMemo(
    () =>
      view === 'record'
        ? recordPicture(d.title, list)
        : spreadPicture(picked ? `${picked.name} ` : '大家', spread),
    [view, d.title, list, picked, spread],
  );
  const name = `${d.title.trim() || '擲骰戰績'}${view === 'spread' ? `-${picked?.name ?? '全部'}的骰值` : ''}`;
  const problem = list.length ? null : d.rolls.length ? '所有人都關掉了。' : '還沒有日誌。';
  const csv = () => {
    const rows = [
      ['人物', '擲骰', '檢定', '成功', '成功率', '大成功', '大失敗', '1D100 平均', '骰運'],
      ...list.map((s) => [
        s.name,
        s.count,
        s.checks,
        s.success,
        rate(s),
        s.critical,
        s.fumble,
        s.average?.toFixed(1) ?? '',
        s.luck.toFixed(2),
      ]),
      [],
      ['人物', '名稱', '目標', '結果', '獎勵／懲罰骰', '判定'],
      ...d.rolls.flatMap((r) => {
        const p = d.people.find((x) => x.from === r.speaker);
        return p?.show
          ? [
              [
                p.name,
                r.skill,
                r.target ?? '',
                r.value,
                r.bonus || '',
                r.outcome ? OUTCOME_LABEL[r.outcome] : '',
              ],
            ]
          : [];
      }),
    ];
    downloadBlob(
      new Blob([toCsv(rows, { bom: true, guard: true })], { type: 'text/csv;charset=utf-8' }),
      `${safeFileName(d.title.trim() || '擲骰統計')}.csv`,
    );
  };
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="log"
          items={[
            { value: 'log', label: '日誌', content: <LogTab /> },
            { value: 'people', label: '人物', content: <PeopleTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <PictureExport current={{ name, picture }} disabled={problem} />
                  <Button onClick={csv} disabled={!!problem} data-testid="log-csv">
                    下載 CSV
                  </Button>
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        problem ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border-strong p-6 text-center">
            {d.rolls.length ? null : (
              <SamplePicture src={samplePicture} alt="四個人的擲骰戰績圖" className="max-h-80" />
            )}
            <p className="m-0 font-medium">{problem}</p>
            <p className="m-0 text-sm text-muted">
              {d.rolls.length
                ? '到「人物」打開要算的人。'
                : '把 CCFOLIA 匯出的日誌放進左邊，或按「看範例」。檔案不會上傳。'}
            </p>
          </div>
        ) : (
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented<'record' | 'spread'>
                aria-label="預覽"
                value={view}
                onValueChange={setView}
                options={[
                  { value: 'record', label: '戰績' },
                  { value: 'spread', label: '骰值分布' },
                ]}
              />
              {view === 'spread' ? (
                <fieldset
                  className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0"
                  aria-label="看誰的"
                >
                  {[{ name: '' }, ...list].map((s) => (
                    <Button
                      key={s.name}
                      size="sm"
                      pressed={(picked?.name ?? '') === s.name}
                      onClick={() => setWho(s.name)}
                    >
                      {s.name || '全部'}
                    </Button>
                  ))}
                </fieldset>
              ) : null}
            </div>
            <PictureStage
              picture={picture}
              label={view === 'record' ? '戰績圖' : '骰值分布圖'}
              testId="stats-canvas"
            />
            <div className="min-w-0 overflow-x-auto rounded-md border border-border bg-surface">
              <table className="w-full border-collapse text-sm" data-testid="stats-table">
                <thead>
                  <tr className="border-b border-border">
                    {[
                      '人物',
                      '擲骰',
                      '檢定',
                      '成功率',
                      '大成功',
                      '大失敗',
                      '平均骰值',
                      '骰運',
                      '最常用',
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="whitespace-nowrap px-3 py-2 text-left font-medium text-muted"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.map((s) => (
                    <tr key={s.name}>
                      <th scope="row" className="px-3 py-1.5 text-left font-medium">
                        {s.name}
                      </th>
                      {[
                        s.count,
                        s.checks,
                        rate(s),
                        s.critical,
                        s.fumble,
                        s.average?.toFixed(1) ?? '－',
                        s.d100 ? signed(s.luck) : '－',
                        s.best || '－',
                      ].map((v, k) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: 欄位固定
                        <td key={k} className="whitespace-nowrap px-3 py-1.5 tabular-nums">
                          {v}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Section title="可以做成長檢定的技能" persistKey="log-stats:growth">
              <p className="m-0 text-sm text-muted">
                CoC 用：成功過的技能，能力值、理智、幸運和克蘇魯神話不算。
              </p>
              <F.Switch label="用了獎勵骰的不算" hint="CoC 7 版的規則。" {...F.on('noBonus')} />
              {growth.length ? (
                <TextOutputPanel title="名單" text={growthText(growth)} />
              ) : (
                <p className="m-0 text-sm">沒有符合的技能。</p>
              )}
            </Section>
          </div>
        )
      }
    />
  );
}
