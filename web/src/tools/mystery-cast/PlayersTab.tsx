/**
 * 「玩家」分頁（規格 F16～F19、F25）：玩家清單（名字、已回覆、希望的摘要、給 GM 的話、鎖定），「編輯希望」展開排希望。
 */
import { ChevronDown, ChevronUp, ClipboardPaste, Plus, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { Button, IconButton, Section, Select, TextInput } from '@/ui';
import {
  addPlayer,
  addPlayersFromText,
  editPlayerName,
  parsePlayerNames,
  removePlayer,
  setLock,
  setPrefs,
} from './actions';
import { BulkAddButton } from './BulkAdd';
import { LIMITS, PLAYER_MAX, type Player, type Role } from './model';
import { RankEditor } from './RankEditor';
import { gesture, useCast, useView } from './store';
import { S } from './strings';
import { playerLabel, roleLabel } from './text';

const LOCK_NONE = '\u0000none';

function PrefSummary({ player, roles }: { player: Player; roles: readonly Role[] }) {
  const name = (id: string) => roleLabel({ roles }, id);
  if (!player.prefs.length && !player.ng.length)
    return <p className="m-0 text-xs text-muted">{S.players.noPrefs}</p>;
  return (
    <div className="flex flex-col gap-0.5 text-xs" data-testid="pref-summary">
      {player.prefs.length ? (
        <p className="m-0 text-fg [overflow-wrap:anywhere]">
          <span className="text-muted">{S.players.prefs}：</span>
          {player.prefs.map((id, i) => `${i + 1} ${name(id)}`).join('、')}
        </p>
      ) : null}
      {player.ng.length ? (
        <p className="m-0 text-fg [overflow-wrap:anywhere]">
          <span className="text-danger">{S.players.ngList}：</span>
          {player.ng.map(name).join('、')}
        </p>
      ) : null}
    </div>
  );
}

function PlayerRow({ player, index }: { player: Player; index: number }) {
  const d = useCast((s) => s.data);
  const open = useView((s) => s.data.openPlayer === player.id);
  const patchView = useView((s) => s.patch);
  const label = player.name.trim() || S.players.namePlaceholder(index + 1);
  const lockOptions = [
    { value: LOCK_NONE, label: S.players.lockNone },
    ...d.roles.map((r) => {
      const owner = d.players.find((p) => p.lock === r.id && p.id !== player.id);
      const rl = roleLabel(d, r.id);
      return {
        value: r.id,
        label: owner ? S.players.lockTaken(rl, playerLabel(d, owner.id)) : rl,
      };
    }),
  ];
  return (
    <li
      className="flex flex-col gap-2 rounded-md border border-border bg-surface p-2"
      data-player-row={player.id}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="w-5 shrink-0 text-center text-xs text-muted tabular-nums">
          {index + 1}
        </span>
        <TextInput
          aria-label={S.players.nameAria(index + 1)}
          placeholder={S.players.namePlaceholder(index + 1)}
          value={player.name}
          maxLength={LIMITS.playerName * 2}
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) => editPlayerName(player.id, e.target.value)}
          className="min-w-0 flex-1 font-semibold"
        />
        {player.replyId ? (
          <span
            className="shrink-0 rounded-sm bg-success-soft px-1.5 text-xs leading-5 text-success"
            title={S.players.repliedHint}
          >
            {S.players.replied}
          </span>
        ) : null}
        <IconButton
          size="sm"
          variant="ghost"
          label={S.players.remove(label)}
          icon={<Trash2 />}
          onClick={() => removePlayer(player.id)}
        />
      </div>
      <PrefSummary player={player} roles={d.roles} />
      {player.message ? (
        <p className="m-0 rounded-sm bg-surface-2 px-2 py-1 text-xs text-fg [overflow-wrap:anywhere] whitespace-pre-line">
          <span className="text-muted">{S.players.message}：</span>
          {player.message}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted" aria-hidden>
          {S.players.lock}
        </span>
        <Select
          size="sm"
          aria-label={`${S.players.lock}（${label}）`}
          value={player.lock ?? LOCK_NONE}
          onValueChange={(v) => setLock(player.id, v === LOCK_NONE ? null : v)}
          options={lockOptions}
          className="w-auto min-w-[8rem] flex-1"
        />
        <Button
          size="sm"
          variant={open ? 'primary' : 'secondary'}
          icon={open ? <ChevronUp /> : <ChevronDown />}
          aria-expanded={open}
          onClick={() => patchView({ openPlayer: open ? null : player.id })}
          disabled={!d.roles.length}
        >
          {open ? S.players.editDone : S.players.edit}
        </Button>
      </div>
      {open && d.roles.length ? (
        <RankEditor
          who={label}
          roles={d.roles}
          prefs={player.prefs}
          ng={player.ng}
          onChange={(prefs, ng, live) => setPrefs(player.id, prefs, ng, !live)}
          onMoveStart={useCast.beginGesture}
          onMoveEnd={useCast.endGesture}
          className="border-t border-border pt-2"
        />
      ) : null}
    </li>
  );
}

export function PlayersTab() {
  const players = useCast((s) => s.data.players);
  const patchView = useView((s) => s.patch);
  const listRef = useRef<HTMLUListElement>(null);
  const full = players.length >= PLAYER_MAX;
  const add = () => {
    const id = addPlayer();
    if (!id) return;
    patchView({ openPlayer: id });
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLInputElement>(`[data-player-row="${id}"] input`)?.focus(),
    );
  };
  return (
    <Section title={S.players.section(players.length, PLAYER_MAX)} fixed>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<Plus />} onClick={add} disabled={full}>
            {S.players.add}
          </Button>
          <BulkAddButton
            label={S.players.paste}
            icon={<ClipboardPaste />}
            title={S.bulk.playersTitle}
            lead={S.bulk.playersLead}
            placeholder={S.bulk.playersPlaceholder}
            count={(t) => parsePlayerNames(t).length}
            room={PLAYER_MAX - players.length}
            onAdd={addPlayersFromText}
            disabled={full}
          />
        </div>
        {full ? <p className="m-0 text-xs text-muted">{S.players.full(PLAYER_MAX)}</p> : null}
        {players.length ? (
          <ul
            ref={listRef}
            aria-label={S.players.listAria}
            className="m-0 flex list-none flex-col gap-2 p-0"
          >
            {players.map((p, i) => (
              <PlayerRow key={p.id} player={p} index={i} />
            ))}
          </ul>
        ) : (
          <p className="m-0 rounded-md border border-dashed border-border px-3 py-4 text-center text-sm text-muted">
            {S.players.empty}
          </p>
        )}
      </div>
    </Section>
  );
}
