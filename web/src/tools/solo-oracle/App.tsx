/** 單人神諭：是非題、場景檢查、轉折、隨機表與日誌。規格：docs/refactor/specs/solo-oracle.md */

import { Dices, PenLine, Sparkles, Trash2, Zap } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { toWeightedText } from '@/core/rolltable';
import {
  Button,
  Field,
  IconButton,
  Section,
  Tabs,
  TextArea,
  TextInput,
  TextOutputPanel,
} from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MyTablesButton } from '@/ui/MyTablesButton';
import { PickList, pickedIndex } from '@/ui/PickList';
import {
  ask,
  type Entry,
  logText,
  MAX_TENSION,
  newTable,
  note,
  ODDS,
  ODDS_IDS,
  openScene,
  push,
  rollTable,
  rollTwist,
  rollWords,
  type SoloDoc,
  type Table,
  TOOL_ID,
  tool,
} from './model';
import { KIND_LABEL, ODDS_LABEL, S } from './strings';

const F = createDocFields(tool);
const add = (e: Entry | null) => {
  if (e) tool.edit((d) => push(d, e));
};

function AskPanel() {
  const [q, setQ] = useState('');
  const [plan, setPlan] = useState('');
  const [text, setText] = useState('');
  const tables = tool.use((d) => d.tables);
  const scene = tool.use((d) => d.scene);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="問一個是非題" persistKey="solo-oracle:ask">
        <Field label="問題">
          <TextInput
            value={q}
            maxLength={400}
            placeholder="門有上鎖嗎？"
            data-testid="oracle-question"
            onChange={(e) => setQ(e.target.value)}
          />
        </Field>
        <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
          <legend className="mb-1.5 p-0 font-medium text-sm">你覺得多有可能</legend>
          {ODDS_IDS.map((o) => (
            <Button
              key={o}
              variant={o === 'even' ? 'primary' : 'secondary'}
              title={`${ODDS[o]}% 是`}
              data-testid={`ask-${o}`}
              onClick={() => {
                add(ask(tool.now(), q, o));
                setQ('');
              }}
            >
              {ODDS_LABEL[o]}
            </Button>
          ))}
        </fieldset>
      </Section>
      <Section title="不問問題，給我靈感" persistKey="solo-oracle:spark">
        <div className="flex flex-wrap gap-2">
          <Button icon={<Sparkles />} onClick={() => add(rollWords(''))}>
            兩個靈感詞
          </Button>
          <Button icon={<Zap />} onClick={() => add(rollTwist(tool.now()))}>
            一個轉折
          </Button>
          {tables.map((t) => (
            <Button key={t.id} icon={<Dices />} onClick={() => add(rollTable(t))}>
              {t.name.trim() || '隨機表'}
            </Button>
          ))}
        </div>
      </Section>
      <Section title="開新的一幕" persistKey="solo-oracle:scene">
        <Field label={`第 ${scene} 幕，你預期會怎樣`}>
          <TextInput
            value={plan}
            maxLength={300}
            placeholder="到診所找林醫師問話"
            onChange={(e) => setPlan(e.target.value)}
          />
        </Field>
        <Button
          data-testid="oracle-scene"
          onClick={() => {
            const e = openScene(tool.now(), plan);
            tool.edit((d) => {
              push(d, e);
              d.scene++;
            });
            setPlan('');
          }}
        >
          開始這一幕
        </Button>
        <F.Slide
          label="緊張程度"
          hint="十次裡大概有幾次會出轉折。"
          min={0}
          max={MAX_TENSION}
          {...F.on('tension')}
        />
      </Section>
      <Section title="自己寫一段" persistKey="solo-oracle:note">
        <Field label="發生了什麼">
          <TextArea
            rows={3}
            value={text}
            maxLength={2000}
            data-testid="oracle-note"
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <Button
          icon={<PenLine />}
          disabled={!text.trim()}
          onClick={() => {
            add(note(text));
            setText('');
          }}
        >
          寫進日誌
        </Button>
      </Section>
    </div>
  );
}
function ListsTab() {
  const tables = tool.use((d) => d.tables);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(tables, id);
  const on = <K extends keyof Table>(k: K) => ({
    get: (d: SoloDoc) => (d.tables[i] ?? newTable())[k],
    set: (d: SoloDoc, v: Table[K]) => {
      const x = d.tables[i];
      if (x) x[k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="名單" persistKey="solo-oracle:lists">
        <F.Text label="人物" hint="一行一個。" rows={4} maxLength={2000} {...F.on('people')} />
        <F.Text
          label="還沒解決的事"
          hint="一行一件。"
          rows={4}
          maxLength={2000}
          {...F.on('threads')}
        />
        <F.Text label="故事的名字" maxLength={60} {...F.on('title')} />
      </Section>
      <Section title="自己的隨機表" persistKey="solo-oracle:tables">
        <PickList
          aria-label="隨機表"
          items={tables}
          selectedId={tables[i]?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.tables))}
          create={newTable}
          name={(t, k) => t.name.trim() || `第 ${k + 1} 張表`}
          max={20}
          addLabel="加一張"
          removeLabel="拿掉這張"
          empty="還沒有表。"
        />
        <MyTablesButton
          tool={TOOL_ID}
          disabled={tables.length >= 20}
          onPick={(t) => {
            const made: Table = {
              ...newTable(),
              name: t.name.slice(0, 24),
              list: toWeightedText(t).slice(0, 4000),
            };
            tool.edit((x) => void x.tables.push(made));
            setId(made.id);
          }}
        />
        {i >= 0 ? (
          <>
            <F.Text label="名稱" maxLength={24} {...on('name')} />
            <F.Text
              label="內容"
              hint="一行一個，後面加「*2」就有兩倍的機會。"
              rows={6}
              maxLength={4000}
              {...on('list')}
            />
          </>
        ) : null}
      </Section>
    </div>
  );
}
const TONE: Record<Entry['kind'], string> = {
  ask: 'border-l-accent',
  scene: 'border-l-[#b9772d]',
  twist: 'border-l-[#a34b3a]',
  words: 'border-l-[#3f7cac]',
  table: 'border-l-[#5b8f4e]',
  note: 'border-l-transparent',
};
function Row({ e, children }: { e: Entry; children: ReactNode }) {
  return (
    <li
      className={`flex items-start gap-3 rounded-md border border-border border-l-4 bg-surface px-3 py-2 ${TONE[e.kind]}`}
    >
      <div className="min-w-0 flex-1 break-words">
        {e.kind === 'note' ? null : (
          <p className="m-0 text-muted text-sm">
            {KIND_LABEL[e.kind]}
            {e.ask ? `：${e.ask}` : ''}
          </p>
        )}
        <p
          className={
            e.kind === 'note' ? 'm-0 whitespace-pre-line' : 'm-0 font-bold text-lg leading-snug'
          }
        >
          {e.answer}
        </p>
        {e.more ? <p className="m-0 text-sm">{e.more}</p> : null}
      </div>
      {children}
    </li>
  );
}
function Log() {
  const log = tool.use((d) => d.log);
  const end = useRef<HTMLDivElement>(null);
  const count = useRef(log.length);
  useEffect(() => {
    if (log.length > count.current) end.current?.scrollIntoView({ block: 'nearest' });
    count.current = log.length;
  }, [log.length]);
  return (
    <section aria-label="日誌" className="flex min-w-0 flex-col gap-2" data-testid="oracle-log">
      {log.length ? (
        <ol className="m-0 flex list-none flex-col gap-2 p-0" aria-live="polite">
          {log.map((e) => (
            <Row key={e.id} e={e}>
              <IconButton
                size="sm"
                variant="ghost"
                label="拿掉這一則"
                icon={<Trash2 />}
                onClick={() =>
                  tool.edit((d) => {
                    d.log = d.log.filter((x) => x.id !== e.id);
                  })
                }
              />
            </Row>
          ))}
        </ol>
      ) : (
        <p className="m-0 rounded-md border-2 border-border border-dashed p-8 text-center text-muted">
          還沒有紀錄。在左邊問第一個問題，或開始第一幕。
        </p>
      )}
      <div ref={end} />
    </section>
  );
}
export function App() {
  const d = tool.use((x) => x);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="ask"
          items={[
            { value: 'ask', label: '問', content: <AskPanel /> },
            { value: 'lists', label: '名單與表', content: <ListsTab /> },
            {
              value: 'output',
              label: '匯出',
              content: <TextOutputPanel title="日誌" text={logText(d)} />,
            },
          ]}
        />
      }
      preview={<Log />}
    />
  );
}
