/** 技能鏈：每回合抽技能、排順序、算共鳴與資源。規格：docs/refactor/specs/skill-chain.md */

import { ArrowRight, RefreshCw, Sparkle, Undo2 } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { Button, Field, Section, Segmented, Select, TextOutputPanel } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { POLISH, usePictureDoc } from '@/ui/Polish';
import { H, poolPicture, TILE, tileAt, turnPicture, W } from './art';
import {
  type Board,
  boardOf,
  type ChainDoc,
  MAX_MEMBERS,
  MAX_TURNS,
  MAX_ULTS,
  type Member,
  newMember,
  newUlt,
  type Skill,
  SLOTS,
  tool,
  type Ult,
} from './model';
import { bestPicks, canPay, type Pick, SINS } from './rules';
import { memberName, resonanceList, S, turnText } from './strings';

const F = createDocFields(tool);
const ALL = Array.from({ length: SINS }, (_, i) => i);
const choose = (id: string, p: Pick) =>
  tool.edit((d) => {
    d.picks[id] = p;
  });
const skillName = (s: Skill | undefined) => (s ? s.name.trim() || '沒有名字' : '沒有招');

function TurnTab() {
  const d = usePictureDoc(tool);
  const board = useMemo(() => boardOf(d), [d]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`第 ${d.past.length + 1} 回合`} persistKey="skill-chain:turn">
        <Button
          variant="primary"
          icon={<ArrowRight />}
          data-testid="chain-next"
          disabled={!d.members.length || d.past.length >= MAX_TURNS}
          onClick={() =>
            tool.edit((v) => {
              const now = boardOf(v);
              const picks = Object.fromEntries(now.rows.map((r) => [r.member.id, r.pick]));
              v.past.push({ picks, gain: now.res.counts });
              v.pool = v.pool.map((n, i) => Math.min(999, n + now.res.counts[i]!));
              v.picks = {};
            })
          }
        >
          下一回合
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Sparkle />}
            data-testid="chain-best"
            disabled={!d.members.length}
            onClick={() =>
              tool.edit((v) => {
                const { rows } = boardOf(v);
                const best = bestPicks(
                  rows.map((r) => {
                    const at = (k: 0 | 1) => r.member.skills[r.hand.now[k]]?.sin ?? -1;
                    return [at(0), at(1)] as const;
                  }),
                );
                rows.forEach((r, i) => {
                  v.picks[r.member.id] = best[i]!;
                });
              })
            }
          >
            排出最長的共鳴
          </Button>
          <Button
            icon={<Undo2 />}
            disabled={!d.past.length}
            onClick={() =>
              tool.edit((v) => {
                const t = v.past.pop();
                if (!t) return;
                v.picks = t.picks;
                v.pool = v.pool.map((n, i) => Math.max(0, n - t.gain[i]!));
              })
            }
          >
            退回上一回合
          </Button>
          <Button
            icon={<RefreshCw />}
            onClick={() =>
              tool.edit((v) => {
                v.seed = (v.seed % 99999) + 1;
                v.past = [];
                v.picks = {};
                v.pool = v.pool.map(() => 0);
              })
            }
          >
            重新開戰
          </Button>
        </div>
      </Section>
      <Section title="每個人出哪一招" persistKey="skill-chain:picks">
        {board.rows.map((r) => (
          <Field key={r.member.id} label={memberName(r)}>
            <Segmented<string>
              value={String(r.pick)}
              onValueChange={(v) => choose(r.member.id, Number(v) as Pick)}
              fullWidth
              options={[
                { value: '0', label: skillName(r.member.skills[r.hand.now[0]]) },
                { value: '1', label: skillName(r.member.skills[r.hand.now[1]]) },
                { value: '2', label: S.guard },
              ]}
            />
          </Field>
        ))}
        {d.members.length ? null : <p className="m-0 text-sm text-muted">先到「隊伍」加隊員。</p>}
      </Section>
    </div>
  );
}
function TeamTab() {
  const members = tool.use((d) => d.members);
  const sins = tool.use((d) => d.sins);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(members, id);
  const m = members[i];
  const total = m?.skills.reduce((a, s) => a + s.copies, 0) ?? 0;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="隊員" persistKey="skill-chain:members">
        <PickList
          aria-label="隊員"
          items={members}
          selectedId={m?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.members))}
          create={newMember}
          name={(x) => x.name.trim() || '沒有名字'}
          max={MAX_MEMBERS}
          addLabel="加一個隊員"
          removeLabel="拿掉這個"
          empty="還沒有隊員。"
        />
        {m ? (
          <>
            <F.Text
              label="隊員的名字"
              maxLength={12}
              get={(d) => (d.members[i] ?? newMember()).name}
              set={(d, v) => {
                const x = d.members[i];
                if (x) x.name = v;
              }}
            />
            <Field label="隊員的紋樣">
              <EmblemPicker
                value={m.emblem}
                onChange={(v) => {
                  if (v)
                    tool.edit((d) => {
                      const x = d.members[i];
                      if (x) x.emblem = v;
                    });
                }}
              />
            </Field>
          </>
        ) : null}
      </Section>
      {m
        ? SLOTS.map((k) => {
            const on = <K extends keyof Skill>(key: K) => ({
              get: (d: ChainDoc) => ((d.members[i] ?? newMember()) as Member).skills[k]![key],
              set: (d: ChainDoc, v: Skill[K]) => {
                const x = d.members[i]?.skills[k];
                if (x) x[key] = v;
              },
            });
            const n = k + 1;
            return (
              <Section key={k} title={`第 ${n} 招`} persistKey={`skill-chain:skill-${k}`}>
                <F.Text label={`第 ${n} 招的名稱`} maxLength={12} {...on('name')} />
                <F.Pick<string>
                  label={`第 ${n} 招的屬性`}
                  get={(d) => String(on('sin').get(d))}
                  set={(d, v) => on('sin').set(d, Number(v))}
                  options={ALL.map((s) => ({ value: String(s), label: sins[s]!.name }))}
                />
                <F.Slide
                  label={`第 ${n} 招有幾張`}
                  hint={`這個人的牌堆共 ${total} 張。`}
                  min={0}
                  max={6}
                  {...on('copies')}
                />
                <F.Text
                  label={`第 ${n} 招的威力`}
                  hint="只寫在圖上。"
                  maxLength={8}
                  {...on('power')}
                />
              </Section>
            );
          })
        : null}
    </div>
  );
}
function PoolTab() {
  const d = usePictureDoc(tool);
  const [id, setId] = useState<string | null>(null);
  const i = pickedIndex(d.ults, id);
  const u = d.ults[i];
  const on = <K extends 'name' | 'who'>(k: K) => ({
    get: (v: ChainDoc) => (v.ults[i] ?? newUlt())[k],
    set: (v: ChainDoc, x: Ult[K]) => {
      const t = v.ults[i];
      if (t) t[k] = x;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="大招" persistKey="skill-chain:ults">
        <PickList
          aria-label="大招"
          items={d.ults}
          selectedId={u?.id ?? null}
          onSelect={setId}
          onItems={(fn) => tool.edit((v) => fn(v.ults))}
          create={newUlt}
          name={(x) => x.name.trim() || '沒有名字'}
          meta={(x) => (canPay(d.pool, x.cost) ? '可以用' : '不夠')}
          max={MAX_ULTS}
          addLabel="加一個大招"
          removeLabel="拿掉這個"
          empty="還沒有大招。"
        />
        {u ? (
          <>
            <Button
              variant="primary"
              data-testid="chain-use"
              disabled={!canPay(d.pool, u.cost)}
              onClick={() =>
                tool.edit((v) => {
                  const t = v.ults[i];
                  if (t && canPay(v.pool, t.cost)) v.pool = v.pool.map((n, k) => n - t.cost[k]!);
                })
              }
            >
              使用「{u.name.trim() || '沒有名字'}」
            </Button>
            <F.Text label="大招的名稱" maxLength={16} {...on('name')} />
            <F.Text label="誰的大招" maxLength={12} {...on('who')} />
            {ALL.map((s) => (
              <F.Slide
                key={s}
                label={`要幾個${d.sins[s]!.name}`}
                min={0}
                max={20}
                get={(v) => v.ults[i]?.cost[s] ?? 0}
                set={(v, x) => {
                  const t = v.ults[i];
                  if (t) t.cost[s] = x;
                }}
              />
            ))}
          </>
        ) : null}
      </Section>
      <Section title="手上的資源" persistKey="skill-chain:pool">
        {ALL.map((s) => (
          <F.Num
            key={s}
            label={`有幾個${d.sins[s]!.name}`}
            min={0}
            max={999}
            get={(v) => v.pool[s]!}
            set={(v, x) => {
              v.pool[s] = x;
            }}
          />
        ))}
      </Section>
    </div>
  );
}
function SinTab() {
  const sins = tool.use((d) => d.sins);
  const [at, setAt] = useState('0');
  const i = Number(at);
  const on = <K extends 'name' | 'color'>(k: K) => ({
    get: (d: ChainDoc) => d.sins[i]![k],
    set: (d: ChainDoc, v: string) => {
      d.sins[i]![k] = v;
    },
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="標題" persistKey="skill-chain:title">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
      </Section>
      <Section title="七種屬性" persistKey="skill-chain:sins">
        <Field label="改哪一種">
          <Select
            value={at}
            onValueChange={setAt}
            options={sins.map((s, k) => ({
              value: String(k),
              label: s.name.trim() || `第 ${k + 1} 種`,
            }))}
          />
        </Field>
        <F.Text label="屬性的名稱" maxLength={6} {...on('name')} />
        <F.Color label="屬性的顏色" {...on('color')} />
        <Field label="屬性的紋樣">
          <EmblemPicker
            value={sins[i]!.emblem}
            onChange={(v) => {
              if (v)
                tool.edit((d) => {
                  d.sins[i]!.emblem = v;
                });
            }}
          />
        </Field>
      </Section>
    </div>
  );
}
/** 圖上可以點的技能 */
function Tiles({ d, board }: { d: ChainDoc; board: Board }) {
  const n = board.rows.length;
  return (
    <fieldset aria-label="點技能來選" className="absolute inset-0 m-0 border-0 p-0">
      {board.rows.flatMap((r, i) =>
        ([1, 0] as const).map((k) => {
          const p = tileAt(i, n, k);
          const s = r.member.skills[r.hand.now[k]];
          if (!s) return null;
          return (
            <button
              key={`${r.member.id}-${k}`}
              type="button"
              aria-pressed={r.pick === k}
              aria-label={`${memberName(r)}：${skillName(s)}（${d.sins[s.sin]!.name}）`}
              onClick={() => choose(r.member.id, k)}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-lg border-2 border-dashed border-transparent bg-transparent p-0 hover:border-accent focus-visible:outline-2 focus-visible:outline-focus"
              style={{
                left: `${(p.x / W) * 100}%`,
                top: `${(p.y / H) * 100}%`,
                width: `${(TILE / W) * 100}%`,
                height: `${(160 / H) * 100}%`,
                minWidth: 24,
                minHeight: 24,
              }}
            />
          );
        }),
      )}
    </fieldset>
  );
}

export function App() {
  const d: ChainDoc = useDeferredValue(usePictureDoc(tool));
  const board = useMemo(() => boardOf(d), [d]);
  const views = useMemo(
    () => [
      {
        value: 'turn',
        label: '這回合',
        picture: () => turnPicture(d, board),
        overlay: <Tiles d={d} board={board} />,
      },
      { value: 'pool', label: '資源與大招', picture: () => poolPicture(d) },
    ],
    [d, board],
  );
  const list = resonanceList(d, board);
  return (
    <PictureToolShell
      polish={POLISH}
      tool={tool}
      id="chain"
      name={S.name}
      title={d.title}
      usage={S.usage}
      tabs={[
        { value: 'turn', label: '這回合', content: <TurnTab /> },
        { value: 'pool', label: '資源', content: <PoolTab /> },
        { value: 'team', label: '隊伍', content: <TeamTab /> },
        { value: 'sins', label: '屬性', content: <SinTab /> },
      ]}
      views={views}
      below={list.length ? list.join('、') : '沒有共鳴：同一種屬性要 3 個以上。'}
      output={
        <Section title="文字" persistKey="skill-chain:text">
          <TextOutputPanel title="這一回合" text={turnText(d, board)} />
        </Section>
      }
    />
  );
}
