/** 演出：切入、背景音樂、投票與點名、鬧鐘、自訂表 */
import { BellRing, Check, Pencil, Play, Plus, Square, Vote } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  cn,
  Dialog,
  Field,
  FieldRow,
  IconButton,
  Section,
  Select,
  Slider,
  TextArea,
  TextInput,
} from '@/ui';
import { useFileUrl } from '../files';
import type { Cutin } from '../model';
import { SoundField } from '../picture';
import { act, request, useIsGm, useMe, useSession } from '../session';
import { openDialog } from '../ui';
import { Empty, Panel } from './common';

export function ShowPanel() {
  const t = useSession((s) => s.tables);
  const gm = useIsGm();
  const me = useMe();
  const { bgm } = t.meta;
  const byName = <T extends { name: string }>(v: Record<string, T>) =>
    Object.values(v).sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
  const play = me.role !== 'watch';
  return (
    <Panel>
      {play ? (
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Vote />}
            onClick={() => openDialog({ kind: 'vote' })}
            data-testid="open-vote"
          >
            投票、點名
          </Button>
          <Button icon={<BellRing />} onClick={() => openDialog({ kind: 'bell' })}>
            敲鐘、鬧鐘
          </Button>
        </div>
      ) : null}
      {gm ? (
        <Section
          title="切入"
          defaultOpen
          persistKey="online-table:cutins"
          summary={`${Object.keys(t.cutins).length} 個`}
        >
          <Button
            size="sm"
            icon={<Plus />}
            className="self-start"
            onClick={() => openDialog({ kind: 'edit', table: 'cutins', id: null })}
          >
            新增切入
          </Button>
          {Object.keys(t.cutins).length === 0 ? (
            <Empty>大家的桌面上一起跳出來的圖、大字與音效。</Empty>
          ) : null}
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {byName(t.cutins).map((c) => (
              <CutinRow key={c.id} c={c} />
            ))}
          </ul>
        </Section>
      ) : null}
      {gm ? (
        <Section
          title="背景音樂"
          defaultOpen
          persistKey="online-table:bgm"
          summary={bgm.playing ? bgm.name || '播放中' : '沒有'}
        >
          <SoundField
            label="背景音樂"
            value={bgm.sound}
            onChange={(sound, name) =>
              act({ k: 'meta', id: 'bgm', v: { sound, name, playing: false } })
            }
          />
          {bgm.name ? <p className="m-0 truncate text-text-muted">{bgm.name}</p> : null}
          {bgm.sound ? (
            <>
              <Button
                variant="primary"
                icon={bgm.playing ? <Square /> : <Play />}
                className="self-start"
                onClick={() => act({ k: 'meta', id: 'bgm', v: { playing: !bgm.playing } })}
              >
                {bgm.playing ? '停止' : '播給大家聽（會一直重複）'}
              </Button>
              <Field label="音量">
                <Volume key={bgm.volume} value={bgm.volume} />
              </Field>
            </>
          ) : null}
        </Section>
      ) : bgm.playing ? (
        <p className="m-0 text-text-muted">正在播：{bgm.name || '背景音樂'}</p>
      ) : null}
      <Section
        title="自訂表"
        defaultOpen
        persistKey="online-table:tables"
        summary={`${Object.keys(t.dice).length} 張`}
      >
        {gm ? (
          <Button
            size="sm"
            icon={<Plus />}
            className="self-start"
            onClick={() => openDialog({ kind: 'edit', table: 'dice', id: null })}
          >
            新增自訂表
          </Button>
        ) : null}
        {Object.keys(t.dice).length === 0 ? (
          <Empty>{gm ? '自己寫的隨機表，在聊天欄打指令就會擲。' : 'GM 還沒寫自訂表。'}</Empty>
        ) : null}
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {byName(t.dice).map((d) => (
            <li
              key={d.id}
              className="flex items-center gap-2 rounded-sm border border-border bg-surface-2 p-1.5 pl-3"
            >
              <span className="min-w-0 flex-1 truncate">
                {d.name}
                <span className="text-sm text-text-muted">
                  {d.cmd ? `　打「${d.cmd}」` : '　還沒有指令'}
                </span>
              </span>
              {gm ? (
                <IconButton
                  label={`編輯「${d.name}」`}
                  icon={<Pencil />}
                  size="sm"
                  variant="ghost"
                  onClick={() => openDialog({ kind: 'edit', table: 'dice', id: d.id })}
                />
              ) : null}
            </li>
          ))}
        </ul>
      </Section>
    </Panel>
  );
}
/** 拖的時候先動自己的，放開才送出 */
function Volume({ value }: { value: number }) {
  const [v, setV] = useState(value);
  return (
    <Slider
      aria-label="音樂的音量"
      value={v}
      min={0}
      max={100}
      step={5}
      unit="%"
      onChange={setV}
      onCommit={(volume) => act({ k: 'meta', id: 'bgm', v: { volume } })}
    />
  );
}
function CutinRow({ c }: { c: Cutin }) {
  const url = useFileUrl(c.image);
  return (
    <li className="flex items-center gap-2 rounded-sm border border-border bg-surface-2 p-1.5">
      <span className="flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-surface-3 text-xs">
        {url ? <img src={url} alt="" className="size-full object-cover" /> : c.text.slice(0, 4)}
      </span>
      <span className="min-w-0 flex-1 truncate">{c.name}</span>
      <Button
        size="sm"
        icon={<Play />}
        onClick={() => request({ t: 'cutin', id: c.id })}
        data-testid="play-cutin"
      >
        播
      </Button>
      <IconButton
        label={`編輯「${c.name}」`}
        icon={<Pencil />}
        size="sm"
        variant="ghost"
        onClick={() => openDialog({ kind: 'edit', table: 'cutins', id: c.id })}
      />
    </li>
  );
}

export function VoteDialog() {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState('');
  const list = options
    .split('\n')
    .map((o) => o.trim())
    .filter(Boolean)
    .slice(0, 8);
  const start = (q: string, o: string[]) => {
    act({ k: 'vote', do: 'start', question: q, options: o });
    openDialog(null);
  };
  return (
    <Dialog
      open
      size="sm"
      title="投票、點名"
      onOpenChange={(open) => !open && openDialog(null)}
      footer={
        <Button
          variant="primary"
          disabled={!question.trim() || list.length < 2}
          onClick={() => start(question, list)}
          data-testid="start-vote"
        >
          開始投票
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <Button icon={<Check />} onClick={() => start('', [])} data-testid="roll-call">
          點名：請大家按「我在」
        </Button>
        <Field label="問題">
          <TextInput
            value={question}
            maxLength={200}
            placeholder="要不要進去？"
            onChange={(e) => setQuestion(e.target.value)}
          />
        </Field>
        <Field label="選項" hint="一行一個，2～8 個">
          <TextArea
            rows={4}
            value={options}
            placeholder={'進去\n先回去'}
            onChange={(e) => setOptions(e.target.value)}
          />
        </Field>
      </div>
    </Dialog>
  );
}
/** 正在進行的投票：放在桌面右上角 */
export function VoteCard() {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const v = t.meta.vote.now;
  if (!v) return null;
  const mine = v.answers[me.id];
  const people = Object.values(t.members).filter((m) => m.online && m.role !== 'watch');
  const waiting = people.filter((m) => v.answers[m.id] === undefined);
  return (
    <section
      data-over
      data-testid="vote"
      aria-label={v.question ? '投票' : '點名'}
      className="flex w-60 max-w-full flex-col gap-2 rounded-lg border border-border bg-surface p-3 shadow-2"
    >
      <h3 className="m-0 text-base font-bold">
        {v.question || `${t.members[v.by]?.name ?? ''}在點名`}
      </h3>
      {v.options.map((o, i) => {
        const names = Object.entries(v.answers)
          .filter(([, a]) => a === i)
          .map(([id]) => t.members[id]?.name ?? '離開的人');
        return (
          <button
            key={o}
            type="button"
            aria-pressed={mine === i}
            disabled={me.role === 'watch'}
            className={cn(
              'flex flex-col rounded-sm border px-2 py-1 text-left',
              mine === i
                ? 'border-accent bg-accent-soft'
                : 'border-border bg-surface-2 hover:border-accent',
            )}
            onClick={() => act({ k: 'vote', do: 'answer', pick: i })}
          >
            <span className="flex w-full justify-between gap-2">
              {o}
              <b className="tabular-nums">{names.length}</b>
            </span>
            {names.length ? (
              <span className="text-xs text-text-muted">{names.join('、')}</span>
            ) : null}
          </button>
        );
      })}
      <p className="m-0 text-sm text-text-muted">
        {waiting.length ? `還沒回應：${waiting.map((m) => m.name).join('、')}` : '大家都回應了'}
      </p>
      {me.role === 'gm' || v.by === me.id ? (
        <Button size="sm" onClick={() => act({ k: 'vote', do: 'end' })}>
          結束
        </Button>
      ) : null}
    </section>
  );
}

export function BellDialog() {
  const members = useSession((s) => s.tables.members);
  const me = useMe();
  const [to, setTo] = useState('all');
  const [text, setText] = useState('');
  const [when, setWhen] = useState('0');
  return (
    <Dialog
      open
      size="sm"
      title="敲鐘、鬧鐘"
      description="對方的畫面會跳出通知，並響三聲。"
      onOpenChange={(open) => !open && openDialog(null)}
      footer={
        <Button
          variant="primary"
          icon={<BellRing />}
          onClick={() => {
            request({
              t: 'bell',
              to: to === 'all' ? '' : to,
              text: text.trim(),
              seconds: Number(when),
            });
            openDialog(null);
          }}
          data-testid="ring"
        >
          {when === '0' ? '敲' : '設定'}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <FieldRow columns={2}>
          <Field label="敲誰">
            <Select
              value={to}
              onValueChange={setTo}
              options={[
                { value: 'all', label: '大家' },
                ...Object.values(members)
                  .filter((m) => m.online)
                  .map((m) => ({
                    value: m.id,
                    label: m.id === me.id ? `${m.name}（我）` : m.name,
                  })),
              ]}
            />
          </Field>
          <Field label="什麼時候">
            <Select
              value={when}
              onValueChange={setWhen}
              options={[
                ['0', '現在'],
                ['60', '1 分鐘後'],
                ['180', '3 分鐘後'],
                ['300', '5 分鐘後'],
                ['600', '10 分鐘後'],
                ['900', '15 分鐘後'],
                ['1800', '30 分鐘後'],
                ['3600', '1 小時後'],
              ].map(([value, label]) => ({ value: value!, label }))}
            />
          </Field>
        </FieldRow>
        <Field label="要說什麼">
          <TextInput
            value={text}
            maxLength={100}
            placeholder="休息時間結束囉"
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      </div>
    </Dialog>
  );
}
