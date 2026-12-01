/**
 * 緣分（規格 F30～F37）：小鎮固定在第一列；其他對象可以連結同桌的角色（兩邊一起改）。
 * 每條緣分：對象、你→對方（內容、深度）、對方→你（內容、深度）、備忘、加強（花費夢）、刪除。
 * 內容與深度不合（好感 3 以上、戀慕 1 以下、PC 的接納）時提醒。
 */
import { ArrowUpCircle, Link2, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  Button,
  Dialog,
  Field,
  IconButton,
  Notice,
  NumberInput,
  Select,
  useConfirm,
  useToast,
} from '@/ui';
import {
  addConnection,
  deleteConnection,
  linkTo,
  patchConnection,
  setBond,
  upgradeConnection,
} from './actions';
import { Area, Num, Text } from './controls';
import {
  type BondIssue,
  bondIssues,
  type Character,
  type Connection,
  connectionName,
  DEPTH_MAX,
  DEPTH_MIN,
  ROW_LIMIT,
  type Rules,
  settlement,
  upgradeCost,
} from './model';
import { EMOTIONS, S } from './strings';

const NO_LINK = '__none__';
const LIST_ID = 'yuyake-emotions';

function Issues({ issues }: { issues: BondIssue[] }) {
  if (!issues.length) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-0.5 p-0" data-testid="bond-issues">
      {issues.map((k) => (
        <li key={k} className="text-xs text-warning">
          {S.connections.issues[k]}
        </li>
      ))}
    </ul>
  );
}

function UpgradeDialog({
  open,
  onOpenChange,
  character: c,
  conn,
  name,
  rules,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  character: Character;
  conn: Connection;
  name: string;
  rules: Rules;
  /** 關掉後焦點回到「加強」按鈕 */
  returnFocus: HTMLElement | null;
}) {
  const toast = useToast();
  const from = conn.mine.depth;
  const [to, setTo] = useState(Math.min(DEPTH_MAX, from + 1));
  const [cost, setCost] = useState(() => upgradeCost(from, from + 1, rules.costs));
  const have = c.resources.dreams;
  const short = cost > have;
  const options = Array.from({ length: DEPTH_MAX - from }, (_, i) => {
    const d = from + 1 + i;
    return { value: String(d), label: S.upgrade.toOption(d, upgradeCost(from, d, rules.costs)) };
  });
  const like = conn.mine.content.trim() === S.emotions.like && to > 2;
  const confirm = () => {
    if (short) return;
    if (upgradeConnection(conn.id, to, cost, name)) {
      toast({ title: S.upgrade.done(name, to, cost), tone: 'success', duration: 2500 });
      onOpenChange(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      returnFocus={returnFocus}
      title={S.upgrade.title(name)}
      description={S.upgrade.description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {S.upgrade.cancel}
          </Button>
          <Button variant="primary" disabled={short} onClick={confirm}>
            {S.upgrade.confirm}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="m-0 text-sm">{S.upgrade.from(from)}</p>
        <Field label={S.upgrade.to}>
          <Select
            value={String(to)}
            onValueChange={(v) => {
              const d = Number(v);
              setTo(d);
              setCost(upgradeCost(from, d, rules.costs));
            }}
            options={options}
          />
        </Field>
        <Field label={S.upgrade.cost} hint={S.upgrade.costHint}>
          <NumberInput value={cost} onChange={setCost} min={0} max={999} />
        </Field>
        <p className="m-0 text-sm" data-testid="upgrade-dreams">
          {S.upgrade.have(have)}
          {short ? '' : `；${S.upgrade.after(have - cost)}`}
        </p>
        {short ? <Notice tone="warning">{S.upgrade.notEnough}</Notice> : null}
        {like ? <Notice tone="info">{S.upgrade.likeWarn}</Notice> : null}
      </div>
    </Dialog>
  );
}

function BondFields({ conn, side, i }: { conn: Connection; side: 'mine' | 'theirs'; i: number }) {
  const C = S.connections;
  const bond = conn[side];
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend className="mb-1 p-0 text-xs font-medium text-muted">
        {side === 'mine' ? C.mine : C.theirs}
      </legend>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_4.5rem] gap-2">
        <Text
          aria-label={side === 'mine' ? C.mineContent(i) : C.theirsContent(i)}
          value={bond.content}
          list={LIST_ID}
          placeholder={C.contentPlaceholder}
          onChange={(e) => setBond(conn.id, side, { content: e.target.value })}
        />
        <Num
          aria-label={side === 'mine' ? C.mineDepth(i) : C.theirsDepth(i)}
          value={bond.depth}
          min={DEPTH_MIN}
          max={DEPTH_MAX}
          onChange={(v) => setBond(conn.id, side, { depth: v })}
        />
      </div>
      <Issues issues={bondIssues(bond, side)} />
    </fieldset>
  );
}

function ConnectionRow({
  character: c,
  characters,
  conn,
  index,
  rules,
}: {
  character: Character;
  characters: readonly Character[];
  conn: Connection;
  index: number;
  rules: Rules;
}) {
  const C = S.connections;
  const confirm = useConfirm();
  const [upgrading, setUpgrading] = useState(false);
  /* 每次打開都是新的對話框（目標深度與花費重算）；關掉時留著，焦點才回得到「加強」 */
  const [opened, setOpened] = useState(0);
  const upgradeButton = useRef<HTMLButtonElement>(null);
  const i = index + 1;
  const name = connectionName(conn, characters) || (conn.town ? C.town : '');
  /* 連結的選項：自己以外、還沒被別條緣分連結的角色 */
  const taken = new Set(
    c.connections.filter((x) => x.id !== conn.id && x.targetId).map((x) => x.targetId),
  );
  const linkOptions = [
    { value: NO_LINK, label: C.noLink },
    ...characters
      .filter((x) => x.id !== c.id && !taken.has(x.id))
      .map((x) => ({ value: x.id, label: x.name.trim() || S.model.unnamed })),
  ];
  const remove = async () => {
    const ok = await confirm({
      title: C.removeTitle(name || C.target),
      description: conn.targetId ? C.removeLinked : undefined,
      confirmLabel: S.connections.remove(i),
      danger: true,
    });
    if (ok) deleteConnection(conn.id);
  };
  return (
    <li
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface-2 p-2"
      data-testid={conn.town ? 'town-row' : 'connection-row'}
    >
      <div className="flex min-w-0 flex-wrap items-end gap-2">
        {conn.town ? (
          <Field label={C.townName} className="min-w-40 flex-1">
            <Text
              aria-label={C.townName}
              value={conn.name}
              placeholder={C.town}
              onChange={(e) => patchConnection(conn.id, { name: e.target.value })}
            />
          </Field>
        ) : (
          <>
            <Field label={C.target} className="min-w-36 flex-1">
              {conn.targetId ? (
                <p
                  className="m-0 flex h-8 items-center gap-1 text-sm font-medium"
                  data-testid="linked-name"
                >
                  <Link2 className="size-4 text-accent" aria-hidden />
                  {name}
                </p>
              ) : (
                <Text
                  aria-label={C.targetName(i)}
                  value={conn.name}
                  placeholder={C.targetPlaceholder}
                  onChange={(e) => patchConnection(conn.id, { name: e.target.value })}
                />
              )}
            </Field>
            {linkOptions.length > 1 || conn.targetId ? (
              <Field label={C.linkLabel} className="min-w-36 flex-1">
                <Select
                  aria-label={C.link(i)}
                  value={conn.targetId ?? NO_LINK}
                  onValueChange={(v) => linkTo(conn.id, v === NO_LINK ? null : v)}
                  options={linkOptions}
                />
              </Field>
            ) : null}
          </>
        )}
        <div className="flex gap-1">
          <Button
            ref={upgradeButton}
            size="md"
            icon={<ArrowUpCircle />}
            aria-label={C.upgradeLabel(i)}
            disabled={conn.mine.depth >= DEPTH_MAX}
            title={conn.mine.depth >= DEPTH_MAX ? C.maxed : undefined}
            onClick={() => {
              setOpened((n) => n + 1);
              setUpgrading(true);
            }}
          >
            {C.upgrade}
          </Button>
          {conn.town ? null : (
            <IconButton label={C.remove(i)} icon={<Trash2 />} onClick={() => void remove()} />
          )}
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
        <BondFields conn={conn} side="mine" i={i} />
        <BondFields conn={conn} side="theirs" i={i} />
      </div>
      <Area
        aria-label={C.memo(i)}
        placeholder={C.memoLabel}
        value={conn.memo}
        rows={1}
        onChange={(e) => patchConnection(conn.id, { memo: e.target.value })}
      />
      {opened ? (
        <UpgradeDialog
          key={opened}
          open={upgrading}
          onOpenChange={setUpgrading}
          character={c}
          conn={conn}
          name={name || C.target}
          rules={rules}
          returnFocus={upgradeButton.current}
        />
      ) : null}
    </li>
  );
}

export function ConnectionsTab({
  character: c,
  characters,
  rules,
}: {
  character: Character;
  characters: readonly Character[];
  rules: Rules;
}) {
  const C = S.connections;
  const toast = useToast();
  const s = settlement(c, rules);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-xs text-muted">{C.hint}</p>
      <p className="m-0 text-sm" data-testid="connections-summary">
        {C.summary(s.wonder, s.feelings)}
        {s.tight ? `；${C.tight(s.tight, rules.tightBonus)}` : ''}
      </p>
      <datalist id={LIST_ID}>
        {EMOTIONS.map((e) => (
          <option key={e} value={e} />
        ))}
      </datalist>
      <ol aria-label={C.title} className="m-0 flex list-none flex-col gap-3 p-0">
        {c.connections.map((conn, idx) => (
          <ConnectionRow
            key={conn.id}
            character={c}
            characters={characters}
            conn={conn}
            index={idx}
            rules={rules}
          />
        ))}
      </ol>
      <div>
        <Button
          icon={<Plus />}
          onClick={() => {
            if (!addConnection()) toast({ title: C.limit(ROW_LIMIT), tone: 'warning' });
          }}
        >
          {C.add}
        </Button>
      </div>
    </div>
  );
}
