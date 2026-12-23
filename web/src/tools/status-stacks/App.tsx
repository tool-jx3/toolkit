/** 狀態層數：有強度與次數的狀態圖示與結算。規格：docs/refactor/specs/status-stacks.md */
import { Eraser, Hourglass, RotateCcw, ShieldX, Swords } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Button, Field, NumberInput, Section, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { boardPicture, iconPicture, sheetPicture } from './art';
import {
  type Char,
  type Kind,
  MAX_CHARS,
  MAX_KINDS,
  MAX_LOG,
  newChar,
  newKind,
  SHAPES,
  type StackDoc,
  tool,
  trigger,
} from './model';
import {
  DECAYS,
  type Decay,
  EFFECTS,
  type Effect,
  type Stack,
  TRIGGERS,
  type Trigger,
  totalOf,
} from './rules';
import {
  boardText,
  charName,
  DECAY_LABEL,
  EFFECT_LABEL,
  firedText,
  kindName,
  ruleText,
  S,
  SHAPE_LABEL,
  TRIGGER_LABEL,
} from './strings';

const F = createDocFields(tool);
const note = (d: StackDoc, line: string) => {
  d.log.push(line);
  d.log.splice(0, d.log.length - MAX_LOG);
};
const run = (d: StackDoc, i: number, when: Trigger) => {
  const fired = trigger(d, i, when);
  const c = d.chars[i];
  if (c) note(d, `第 ${d.round} 回合　${firedText(d, c, when, fired)}`);
};
const put = (d: StackDoc, i: number, id: string, s: Stack) => {
  const c = d.chars[i];
  if (!c) return;
  if (s.power > 0 && s.count > 0) c.stacks[id] = s;
  else delete c.stacks[id];
};

/** 一種狀態的強度與次數 */
function StackRow({ at, kind, stack }: { at: number; kind: Kind; stack: Stack | undefined }) {
  const name = kindName(kind);
  const now = stack ?? { power: 0, count: 0 };
  /* 從 0 開始填時，另一個先補 1，不然會馬上消失 */
  const write = (k: keyof Stack, v: number) =>
    tool.edit((d) => {
      const other = k === 'power' ? 'count' : 'power';
      put(d, at, kind.id, { ...now, [k]: v, [other]: v && !now[other] ? 1 : now[other] } as Stack);
    });
  const total = stack && kind.trigger !== 'none' ? totalOf(stack, kind.decay) : null;
  return (
    <fieldset
      aria-label={name}
      className="m-0 flex min-w-0 flex-wrap items-center gap-2 border-0 border-l-4 p-0 pl-2"
      style={{ borderLeftColor: kind.color }}
    >
      <span className="min-w-0 flex-1 basis-20 text-sm">
        <span className="block truncate">{name}</span>
        {total !== null && kind.effect !== 'note' ? (
          <span className="block text-xs text-muted">總共 {total}</span>
        ) : null}
      </span>
      <NumberInput
        aria-label={`${name}的強度`}
        className="w-24"
        min={0}
        max={999}
        value={now.power}
        onChange={tool.gesture.live((v: number) => write('power', v))}
        onCommit={tool.gesture.commit}
      />
      <NumberInput
        aria-label={`${name}的次數`}
        className="w-24"
        min={0}
        max={999}
        value={now.count}
        onChange={tool.gesture.live((v: number) => write('count', v))}
        onCommit={tool.gesture.commit}
      />
    </fieldset>
  );
}
function FieldTab() {
  const d = tool.use((v) => v);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(d.chars, id);
  const c = d.chars[i];
  const on = <K extends keyof Char>(k: K) => ({
    get: (v: StackDoc) => (v.chars[i] ?? newChar())[k],
    set: (v: StackDoc, x: Char[K]) => {
      const t = v.chars[i];
      if (t) t[k] = x;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="場上的人" persistKey="status-stacks:chars">
        <PickList
          aria-label="角色"
          items={d.chars}
          selectedId={c?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((v) => fn(v.chars))}
          create={newChar}
          name={charName}
          meta={(x) => `${x.hp}／${x.hpMax}`}
          max={MAX_CHARS}
          addLabel="加一個人"
          removeLabel="拿掉這個人"
          empty="場上還沒有人。"
        />
        <Button
          variant="primary"
          icon={<RotateCcw />}
          disabled={!d.chars.length}
          data-testid="stacks-round"
          onClick={() =>
            tool.edit((v) => {
              v.chars.forEach((_, k) => {
                run(v, k, 'end');
              });
              v.round = Math.min(999, v.round + 1);
            })
          }
        >
          全部的人回合結束
        </Button>
      </Section>
      {c ? (
        <>
          <Section title={charName(c)} persistKey="status-stacks:one">
            <div className="flex flex-wrap gap-2">
              <Button icon={<Swords />} onClick={() => tool.edit((v) => run(v, i, 'act'))}>
                出手
              </Button>
              <Button icon={<ShieldX />} onClick={() => tool.edit((v) => run(v, i, 'hit'))}>
                被打中
              </Button>
              <Button icon={<Hourglass />} onClick={() => tool.edit((v) => run(v, i, 'end'))}>
                這個角色回合結束
              </Button>
            </div>
            <p className="m-0 text-sm text-muted">
              每一列前面是強度，後面是次數。「被打中」只算狀態，招式本身的傷害另外從體力扣。
            </p>
            {d.kinds.map((k) => (
              <StackRow key={k.id} at={i} kind={k} stack={c.stacks[k.id]} />
            ))}
          </Section>
          <Section title="體力與理智" persistKey="status-stacks:body">
            <F.Text label="名字" maxLength={16} {...on('name')} />
            <F.Num label="體力" min={0} max={c.hpMax} {...on('hp')} />
            <F.Num
              label="體力上限"
              min={1}
              max={9999}
              get={(v) => (v.chars[i] ?? newChar()).hpMax}
              set={(v, x) => {
                const t = v.chars[i];
                if (!t) return;
                t.hpMax = x;
                t.hp = Math.min(t.hp, x);
              }}
            />
            <F.Num label="理智" min={c.mindMin} max={c.mindMax} {...on('mind')} />
          </Section>
        </>
      ) : null}
      <Section title="紀錄" persistKey="status-stacks:log">
        {d.log.length ? (
          <ol
            className="m-0 flex max-h-72 list-none flex-col gap-1 overflow-auto p-0 text-sm"
            data-testid="stacks-log"
          >
            {[...d.log].reverse().map((l, k) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 紀錄只會加在最後，倒著數的編號不會變
              <li key={`${d.log.length - k}`} className="border-l-4 border-border pl-2">
                {l}
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 text-sm text-muted">還沒有紀錄。</p>
        )}
        <Button
          icon={<Eraser />}
          disabled={!d.log.length}
          onClick={() =>
            tool.edit((v) => {
              v.log = [];
            })
          }
        >
          清掉紀錄
        </Button>
      </Section>
    </div>
  );
}
function KindTab({ at, onPick }: { at: number; onPick: (id: string) => void }) {
  const kinds = tool.use((d) => d.kinds);
  const k = kinds[at];
  const on = <K extends keyof Kind>(key: K) => ({
    get: (d: StackDoc) => (d.kinds[at] ?? newKind())[key],
    set: (d: StackDoc, v: Kind[K]) => {
      const x = d.kinds[at];
      if (x) x[key] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="狀態" persistKey="status-stacks:kinds">
        <PickList
          aria-label="狀態"
          items={kinds}
          selectedId={k?.id ?? null}
          onSelect={onPick}
          onItems={(fn) =>
            tool.edit((d) => {
              fn(d.kinds);
              for (const c of d.chars)
                for (const id of Object.keys(c.stacks))
                  if (!d.kinds.some((x) => x.id === id)) delete c.stacks[id];
            })
          }
          create={newKind}
          name={kindName}
          meta={(x) => TRIGGER_LABEL[x.trigger]}
          max={MAX_KINDS}
          addLabel="加一種"
          removeLabel="拿掉這種"
          empty="還沒有狀態。"
        />
        {k ? (
          <>
            <F.Text label="狀態的名稱" maxLength={8} {...on('name')} />
            <F.Pick<Trigger>
              label="什麼時候發作"
              {...on('trigger')}
              options={TRIGGERS.map((v) => ({ value: v, label: TRIGGER_LABEL[v] }))}
            />
            <F.Pick<Effect>
              label="發作時"
              disabled={k.trigger === 'none'}
              {...on('effect')}
              options={EFFECTS.map((v) => ({ value: v, label: EFFECT_LABEL[v] }))}
            />
            <F.Pick<Decay>
              label="發作之後"
              disabled={k.trigger === 'none'}
              {...on('decay')}
              options={DECAYS.map((v) => ({ value: v, label: DECAY_LABEL[v] }))}
            />
            <p className="m-0 text-sm text-muted">{ruleText(k)}。</p>
            <F.Text label="說明" maxLength={60} {...on('note')} />
            <F.Color label="顏色" {...on('color')} />
            <Field label="紋樣">
              <EmblemPicker
                value={k.emblem}
                onChange={(v) => {
                  if (v)
                    tool.edit((d) => {
                      const x = d.kinds[at];
                      if (x) x.emblem = v;
                    });
                }}
              />
            </Field>
          </>
        ) : null}
      </Section>
    </div>
  );
}
function LookTab() {
  return (
    <Section title="樣子" persistKey="status-stacks:look">
      <F.Text label="標題" hint="寫在場上的總表，也是檔名。" maxLength={40} {...F.on('title')} />
      <F.Num label="第幾回合" min={1} max={999} {...F.on('round')} />
      <F.Seg
        label="圖示的形狀"
        columns={3}
        {...F.on('shape')}
        options={SHAPES.map((v) => ({ value: v, label: SHAPE_LABEL[v] }))}
      />
      <F.Seg
        label="圖示上的數字"
        {...F.on('numbers')}
        options={[
          { value: 'both', label: '強度與次數' },
          { value: 'power', label: '只有強度' },
          { value: 'none', label: '不寫' },
        ]}
      />
    </Section>
  );
}

export function App() {
  const d: StackDoc = useDeferredValue(tool.use((v) => v));
  const live = tool.use((v) => v.kinds);
  const [kindId, setKind] = useState<string | null>(null);
  const at = pickedIndex(live, kindId);
  const kind = d.kinds[at] ?? d.kinds[0];
  const views = useMemo(
    () => [
      { value: 'board', label: '場上', picture: () => boardPicture(d) },
      { value: 'sheet', label: '狀態一覽', picture: () => sheetPicture(d) },
      {
        value: 'icon',
        label: '圖示',
        name: `${d.title.trim() || S.name}-${kind ? kindName(kind) : '圖示'}`,
        picture: () => iconPicture(d, kind ?? newKind(), { power: 3, count: 2 }),
      },
    ],
    [d, kind],
  );
  const pictures = useCallback(() => {
    const now = tool.now();
    const base = now.title.trim() || S.name;
    return [
      ...now.kinds.map((k, i) => ({
        name: `圖示-${i + 1}-${kindName(k)}`,
        picture: iconPicture(now, k, null),
      })),
      { name: `${base}-場上`, picture: boardPicture(now) },
      { name: `${base}-狀態一覽`, picture: sheetPicture(now) },
    ];
  }, []);
  return (
    <PictureToolShell
      tool={tool}
      id="stacks"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'field', label: '場上', content: <FieldTab /> },
        { value: 'kinds', label: '狀態', content: <KindTab at={at} onPick={setKind} /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
      bundle={{ label: '沒有數字的圖示、場上、狀態一覽（ZIP）', pictures }}
      output={
        <Section title="文字" persistKey="status-stacks:text">
          <TextOutputPanel title="場上的狀態" text={boardText(d)} />
          <TextOutputPanel title="紀錄" text={d.log.join('\n')} />
        </Section>
      }
    />
  );
}
