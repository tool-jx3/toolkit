/**
 * 參與者清單（規格 F14～F18、F44）：標準規則依行動順序（延後的人排最後），簡易規則依加入的先後。
 * 每一張卡：名字、陣營、調查員／NPC、輪到了／行動過了、DEX、MOV、行動、欠、HP、體格（或移動點數、地點、狀態）、
 * 標示、技能與備註；選單：編輯、往前／往後一位、存進卡庫、重傷、幫忙、調整、移除。
 */
import { ChevronLeft, ChevronRight, MoreHorizontal, UserPlus } from 'lucide-react';
import {
  Button,
  cn,
  IconButton,
  MenuButton,
  type MenuButtonItem,
  useConfirm,
  useToast,
} from '@/ui';
import { currentActor, removeMember, saveToLibrary } from './actions';
import type { ChaseData, Member } from './model';
import { mvpNudge, mvpWound } from './simple';
import {
  actionsPerRound,
  effMov,
  findMember,
  hasActed,
  rankByDex,
  roundOrder,
  setOrder,
  type Tag,
  tagsFor,
} from './standard';
import { doStep, useChase, useUi } from './store';
import { S } from './strings';

function tagText(t: Tag): string {
  const T = S.member.tags;
  switch (t.kind) {
    case 'rider':
      return T.rider(t.car, t.ready);
    case 'pedal':
      return T.pedal(t.dice);
    default:
      return T[t.kind];
  }
}

function Stat({
  label,
  value,
  testId,
}: {
  label: string;
  value: string | number;
  testId?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-sm font-semibold tabular-nums" data-testid={testId}>
        {value}
      </span>
    </div>
  );
}

/** 標準規則：和前面（或後面）一個沒有延後的人交換 */
function swap(d: ChaseData, id: string, dir: -1 | 1): string[] | null {
  const ids = rankByDex(d).map((m) => m.id);
  const i = ids.indexOf(id);
  let j = i + dir;
  while (j >= 0 && j < ids.length && d.std.delayed.includes(ids[j])) j += dir;
  if (i < 0 || j < 0 || j >= ids.length) return null;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  return ids;
}

function MemberCard({ m, d, index }: { m: Member; d: ChaseData; index: number }) {
  const toast = useToast();
  const confirm = useConfirm();
  const simple = d.mode === 'simple';
  const running = d.round > 0;
  const now = currentActor(d)?.id === m.id;
  const done = !simple && hasActed(d, m.id);
  const M = S.member;
  const tags = simple ? [] : tagsFor(d, m.id);
  const up = !simple ? swap(d, m.id, -1) : null;
  const down = !simple ? swap(d, m.id, 1) : null;
  const fallen =
    simple && running && (m.status !== 'active' || m.mvp === 0) && m.status !== 'escaped';
  const menu: MenuButtonItem[] = [
    {
      label: M.edit(m.name),
      onSelect: () => useUi.setState({ dialog: { kind: 'member', id: m.id, join: false } }),
    },
  ];
  if (!simple) {
    menu.push(
      {
        label: M.moveUp,
        disabled: !up || d.std.delayed.includes(m.id),
        onSelect: () => up && doStep((x) => setOrder(x, up)),
      },
      {
        label: M.moveDown,
        disabled: !down || d.std.delayed.includes(m.id),
        onSelect: () => down && doStep((x) => setOrder(x, down)),
      },
    );
  } else {
    menu.push(
      {
        label: M.adjust,
        onSelect: () => useUi.setState({ dialog: { kind: 'adjust', id: m.id } }),
      },
      {
        label: M.wound,
        disabled: !running || m.status !== 'active',
        onSelect: () => doStep((x) => mvpWound(x, m.id)),
      },
      {
        label: M.help,
        disabled: !fallen,
        onSelect: () => useUi.setState({ dialog: { kind: 'help' } }),
      },
    );
  }
  menu.push(
    { label: M.toLibrary, onSelect: () => saveToLibrary(m.id, toast) },
    {
      label: M.remove,
      onSelect: async () => {
        if (
          await confirm({
            title: M.removeTitle(m.name),
            description: M.removeDesc,
            confirmLabel: S.member.remove.replace('…', ''),
            danger: true,
          })
        ) {
          removeMember(m.id);
          toast({ title: S.toast.removed(m.name), tone: 'info', replace: true });
        }
      },
    },
  );
  const car = m.rider ? findMember(d, m.rider) : undefined;
  return (
    <li
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-md border bg-surface-2 p-2',
        now ? 'border-accent ring-1 ring-accent' : 'border-border',
        done && 'opacity-80',
      )}
      data-testid="member"
      data-name={m.name}
      data-index={index}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <strong className="min-w-0 truncate text-base">{m.name}</strong>
        <span
          className={cn(
            'rounded-sm px-1.5 text-xs',
            m.side === 'pursuer' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent',
          )}
        >
          {S.side[m.side]}
        </span>
        <span className="rounded-sm bg-surface-3 px-1.5 text-xs">
          {m.pc ? M.investigator : M.npc}
        </span>
        {m.build !== null ? (
          <span className="rounded-sm bg-surface-3 px-1.5 text-xs">{M.vehicle}</span>
        ) : null}
        {now ? <span className="text-xs font-semibold text-accent">{M.now}</span> : null}
        {done ? <span className="text-xs text-muted">{M.acted}</span> : null}
        {simple && m.status !== 'active' ? (
          <span
            className="rounded-sm bg-warning-soft px-1.5 text-xs text-warning"
            data-testid="status-badge"
          >
            {S.mvpStatus[m.status]}
          </span>
        ) : null}
        <span className="ml-auto">
          <MenuButton
            size="sm"
            variant="ghost"
            label={<MoreHorizontal aria-hidden className="size-4" />}
            menuLabel={M.menu(m.name)}
            title={M.menu(m.name)}
            aria-label={M.menu(m.name)}
            align="end"
            items={menu}
          />
        </span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
        <Stat label={M.stat.dex} value={m.dex} />
        {simple ? (
          <>
            <Stat label={M.stat.mvp} value={`${m.mvp}／${m.mov}`} testId="stat-mvp" />
            <Stat label={M.stat.at} value={m.at + 1} testId="stat-at" />
            {m.luck !== null ? <Stat label={M.stat.luck} value={m.luck} /> : null}
            {m.nextPenalty ? (
              <Stat label={M.stat.penalty} value={M.penaltyNext(m.nextPenalty)} />
            ) : null}
          </>
        ) : (
          <>
            <Stat label={M.stat.mov} value={running || m.speedResult ? effMov(m) : m.mov} />
            {running ? (
              <>
                <Stat
                  label={M.stat.actions}
                  value={m.rider ? '—' : `${m.actions}／${actionsPerRound(d, m)}`}
                  testId="stat-actions"
                />
                <Stat label={M.stat.debt} value={m.debt} testId="stat-debt" />
                <Stat label={M.stat.at} value={m.at + 1} testId="stat-at" />
              </>
            ) : (
              <Stat label={M.stat.speed} value={m.speed} />
            )}
          </>
        )}
        {m.hp !== null ? (
          <Stat label={M.stat.hp} value={`${m.hp}／${m.hpMax ?? m.hp}`} testId="stat-hp" />
        ) : null}
        {m.build !== null ? (
          <Stat
            label={M.stat.build}
            value={`${m.build}／${m.buildMax ?? m.build}`}
            testId="stat-build"
          />
        ) : null}
      </div>
      {tags.length || car ? (
        <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
          {tags.map((t) => (
            <li
              key={t.kind}
              className="rounded-sm bg-warning-soft px-1.5 text-xs text-warning"
              data-testid="tag"
            >
              {tagText(t)}
            </li>
          ))}
        </ul>
      ) : null}
      {m.skills.length ? (
        <p className="m-0 text-xs text-muted">
          {m.skills.map((s) => `${s.name} ${s.value}`).join('・')}
        </p>
      ) : null}
      {m.notes ? <p className="m-0 text-xs italic text-muted">{m.notes}</p> : null}
      {simple && running ? (
        <div className="flex items-center gap-1">
          <IconButton
            size="sm"
            variant="ghost"
            label={M.nudgeBack(m.name)}
            icon={<ChevronLeft />}
            disabled={m.at <= 0}
            onClick={() => doStep((x) => mvpNudge(x, m.id, -1))}
          />
          <span className="text-xs text-muted">
            {S.member.stat.at} {m.at + 1}
          </span>
          <IconButton
            size="sm"
            variant="ghost"
            label={M.nudgeForward(m.name)}
            icon={<ChevronRight />}
            onClick={() => doStep((x) => mvpNudge(x, m.id, 1))}
          />
        </div>
      ) : null}
    </li>
  );
}

export function Members() {
  const d = useChase((s) => s.data);
  const simple = d.mode === 'simple';
  const running = d.round > 0;
  const list = simple ? d.members : running ? roundOrder(d) : rankByDex(d);
  const O = S.order;
  const ended = simple ? !!d.mvp.outcome : d.over;
  return (
    <section
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-3"
      aria-labelledby="chase-members-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="chase-members-title" className="m-0 text-base font-semibold">
          {simple ? O.titleSimple : O.title}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {!ended ? (
            <Button
              size="sm"
              icon={<UserPlus />}
              onClick={() =>
                useUi.setState({ dialog: { kind: 'member', id: null, join: running } })
              }
              data-testid="add-member"
            >
              {running ? S.member.join : S.member.add}
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" onClick={() => useUi.setState({ tab: 'library' })}>
            {O.fromLibrary}
          </Button>
        </div>
      </div>
      {list.length ? (
        <ol
          className="m-0 flex list-none flex-col gap-2 p-0"
          aria-label={simple ? O.titleSimple : O.title}
        >
          {list.map((m, i) => (
            <MemberCard key={m.id} m={m} d={d} index={i} />
          ))}
        </ol>
      ) : (
        <p className="m-0 text-sm text-muted">{O.empty}</p>
      )}
      {!simple && d.std.benched.length ? (
        <p className="m-0 text-xs text-muted" data-testid="benched">
          {S.member.benched}：{d.std.benched.map((m) => m.name).join('、')}
        </p>
      ) : null}
    </section>
  );
}
