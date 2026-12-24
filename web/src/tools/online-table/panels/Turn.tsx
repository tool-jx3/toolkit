/** 先攻表：輪數、現在輪到誰、先攻值與數值 */
import { ChevronLeft, ChevronRight, Dices, Play, Plus, Square, X } from 'lucide-react';
import { useState } from 'react';
import { askDice } from '@/core/bcdice';
import { Button, cn, IconButton, TextInput, useToast } from '@/ui';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import { initOrder } from '../model';
import { Avatar } from '../picture';
import { mayEdit } from '../rights';
import { act, useIsGm, useMe, useSession } from '../session';
import { useBoard } from '../ui';
import { Empty, Heading, Panel } from './common';
import { StatEdit } from './Pieces';

export function TurnButtons({ size }: { size?: 'sm' }) {
  const turn = useSession((s) => s.tables.meta.turn);
  return (
    <>
      <IconButton
        label="上一位"
        icon={<ChevronLeft />}
        size={size}
        onClick={() => act({ k: 'turn', go: 'prev' })}
        disabled={turn.round === 0}
      />
      <Button
        size={size}
        icon={<ChevronRight />}
        onClick={() => act({ k: 'turn', go: 'next' })}
        data-testid="turn-next"
      >
        下一位
      </Button>
    </>
  );
}

export function TurnPanel() {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const gm = useIsGm();
  const toast = useToast();
  const [how, setHow] = useState('1D20');
  const { turn } = t.meta;
  const order = initOrder(t.pieces);
  const rest = Object.values(t.pieces).filter((p) => p.place === 'board' && p.init === null);
  const names = [...new Set(order.flatMap((p) => p.stats.map((s) => s.name)))].slice(0, 6);
  const rollAll = async () => {
    const v: Record<string, number> = {};
    try {
      for (const p of order) {
        const r = await askDice((api) => api.roll('DiceBot', how));
        const n = Number(/(-?\d+)\D*$/.exec(r?.text ?? '')?.[1]);
        if (!r || !Number.isFinite(n)) throw new Error();
        v[p.id] = n + p.mod;
      }
      act({ k: 'inits', v });
    } catch {
      toast({ title: '這個擲法看不懂，試試 1D20、2D6+3', tone: 'danger' });
    }
  };
  return (
    <Panel data-testid="turn-panel">
      <div className="flex flex-wrap items-center gap-2">
        {turn.round === 0 ? (
          <Button
            variant="primary"
            icon={<Play />}
            disabled={order.length === 0}
            onClick={() => act({ k: 'turn', go: 'start' })}
            data-testid="turn-start"
          >
            開始戰鬥
          </Button>
        ) : (
          <>
            <span className="text-lg font-bold tabular-nums">第 {turn.round} 輪</span>
            <TurnButtons />
            <Button icon={<Square />} onClick={() => act({ k: 'turn', go: 'stop' })}>
              結束
            </Button>
          </>
        )}
      </div>
      {order.length === 0 ? (
        <Empty>還沒有棋子有先攻值。在下面按「加入」，或在棋子的編輯裡填。</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-text-muted">
                <th className="py-1 pr-2 font-normal">棋子</th>
                <th className="py-1 pr-2 font-normal">先攻</th>
                {names.map((n) => (
                  <th key={n} className="max-w-24 truncate py-1 pr-2 font-normal">
                    {n}
                  </th>
                ))}
                <th className="w-8">
                  <span className="sr-only">動作</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {order.map((p) => {
                const now = turn.round > 0 && turn.who === p.id;
                const edit = mayEdit(t, me, { table: 'pieces', id: p.id });
                return (
                  <tr
                    key={p.id}
                    aria-current={now || undefined}
                    className={cn('border-t border-border', now && 'bg-warning-soft font-bold')}
                    data-testid="turn-row"
                  >
                    <td className="py-1 pr-2">
                      <button
                        type="button"
                        className="flex max-w-40 min-w-0 items-center gap-1.5 text-left"
                        onClick={() => useBoard.setState({ picked: { table: 'pieces', id: p.id } })}
                      >
                        <Avatar image={p.image} name={p.name} color={p.color} size={24} />
                        <span className="truncate">{p.name}</span>
                      </button>
                    </td>
                    <td className="py-1 pr-2">
                      <OptionalNumberInput
                        size="sm"
                        className="w-16"
                        aria-label={`${p.name}的先攻`}
                        value={p.init}
                        disabled={!edit}
                        onChange={() => {}}
                        onCommit={(init) =>
                          init !== p.init &&
                          act({ k: 'put', table: 'pieces', id: p.id, v: { init } })
                        }
                      />
                    </td>
                    {names.map((n) => {
                      const s = p.stats.find((v) => v.name === n);
                      return (
                        <td key={n} className="py-1 pr-2">
                          {s ? <StatEdit piece={p} s={s} disabled={!edit} bare /> : null}
                        </td>
                      );
                    })}
                    <td>
                      {edit ? (
                        <IconButton
                          label={`把${p.name}拿出先攻表`}
                          icon={<X />}
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            act({ k: 'put', table: 'pieces', id: p.id, v: { init: null } })
                          }
                        />
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {gm && order.length ? (
        <div className="flex items-center gap-2">
          <TextInput
            className="w-28"
            aria-label="先攻的擲法"
            value={how}
            onChange={(e) => setHow(e.target.value)}
          />
          <Button icon={<Dices />} onClick={() => void rollAll()}>
            幫大家重擲先攻
          </Button>
        </div>
      ) : null}
      {rest.length ? (
        <section className="flex flex-col gap-1.5">
          <Heading count={rest.length}>沒有先攻值的棋子</Heading>
          <div className="flex flex-wrap gap-1.5">
            {rest.map((p) => (
              <Button
                key={p.id}
                size="sm"
                icon={<Plus />}
                disabled={!mayEdit(t, me, { table: 'pieces', id: p.id })}
                onClick={() => act({ k: 'put', table: 'pieces', id: p.id, v: { init: 0 } })}
              >
                {p.name}
              </Button>
            ))}
          </div>
        </section>
      ) : null}
    </Panel>
  );
}
