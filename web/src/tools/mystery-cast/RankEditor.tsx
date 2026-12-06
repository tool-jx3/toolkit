/**
 * 排希望（規格 F20～F24）：GM 的「玩家」分頁與玩家的填寫頁共用。
 * - 希望順位：拖曳把手（滑鼠、觸控）、↑／↓ 按鈕、列有焦點時 Alt＋↑／↓；✕ 移出希望。
 * - 還沒排的角色：照想演的順序點「排進第 N 希望」（窄畫面最好用），不想演的標「不想要」。
 * - 不想要：「取消不想要」放回還沒排的角色。
 * 按鈕所在的列移走之後，焦點交給同一區的下一個按鈕（沒有就交給希望順位），鍵盤可以一直按下去。
 */
import { ArrowDown, ArrowUp, Ban, GripVertical, Plus, Undo2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button, cn, IconButton, SortableList } from '@/ui';
import { moveItem } from './actions';
import type { RoleDifficulty, RoleGender } from './model';
import { S } from './strings';

export interface RankRole {
  id: string;
  name: string;
  intro: string;
  gender: RoleGender;
  difficulty: RoleDifficulty;
  /** GM 才看得到 */
  required?: boolean;
}

export interface RankEditorProps {
  roles: readonly RankRole[];
  prefs: readonly string[];
  ng: readonly string[];
  /** live＝拖曳中（GM 那邊整次拖曳合成一步復原） */
  onChange: (prefs: string[], ng: string[], live: boolean) => void;
  onMoveStart?: () => void;
  onMoveEnd?: () => void;
  /** 誰的希望（無障礙名稱：「小林的希望順位」） */
  who: string;
  className?: string;
}

export function RoleTags({ role }: { role: RankRole }) {
  const tags: { text: string; strong?: boolean }[] = [];
  if (role.required) tags.push({ text: S.roles.required, strong: true });
  if (role.gender) tags.push({ text: S.genders[role.gender] });
  if (role.difficulty) tags.push({ text: S.difficulties[role.difficulty] });
  if (!tags.length) return null;
  return (
    <span className="ml-1.5 inline-flex flex-wrap gap-1 align-middle">
      {tags.map((t) => (
        <span
          key={t.text}
          className={cn(
            'rounded-sm px-1.5 text-xs font-normal leading-5',
            t.strong ? 'bg-accent-soft text-accent' : 'bg-surface-3 text-muted',
          )}
        >
          {t.text}
        </span>
      ))}
    </span>
  );
}

/** 角色的名字＋標籤＋一句介紹 */
/** 名字＋標籤＋介紹；窄畫面放不下 9rem 時，右邊的按鈕換到下一行（不把介紹擠成一字一行） */
function RoleText({ role, label }: { role: RankRole; label: string }) {
  return (
    <div className="min-w-[min(9rem,100%)] flex-1">
      <div className="text-sm font-semibold text-fg [overflow-wrap:anywhere]">
        {label}
        <RoleTags role={role} />
      </div>
      {role.intro ? (
        <div className="text-xs text-muted [overflow-wrap:anywhere]">{role.intro}</div>
      ) : null}
    </div>
  );
}

export function RankEditor({
  roles,
  prefs,
  ng,
  onChange,
  onMoveStart,
  onMoveEnd,
  who,
  className,
}: RankEditorProps) {
  const box = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const byId = new Map(roles.map((r) => [r.id, r]));
  const labelOf = (id: string) => {
    const i = roles.findIndex((r) => r.id === id);
    return roles[i]?.name.trim() || S.roles.namePlaceholder(i + 1);
  };
  const ranked = prefs.filter((id) => byId.has(id));
  const ngList = roles.filter((r) => ng.includes(r.id));
  const rest = roles.filter((r) => !prefs.includes(r.id) && !ng.includes(r.id));

  /** 動作之後焦點交給同一區的第 index 個按鈕（沒有就前一個，再沒有就希望順位的最後一列） */
  const refocus = (zone: 'add' | 'unng' | 'out', index: number) => {
    requestAnimationFrame(() => {
      const root = box.current;
      if (!root) return;
      const list = [...root.querySelectorAll<HTMLElement>(`[data-zone="${zone}"]`)];
      const target =
        list[Math.min(index, list.length - 1)] ??
        root.querySelector<HTMLElement>('[data-ranked-list] li:last-child') ??
        root.querySelector<HTMLElement>('[data-zone="add"]');
      target?.focus();
    });
  };

  const add = (id: string, index: number) => {
    onChange(
      [...ranked, id],
      ng.filter((x) => x !== id),
      false,
    );
    refocus('add', index);
  };
  const markNg = (id: string, index: number) => {
    onChange(ranked, [...ng.filter((x) => x !== id), id], false);
    refocus('add', index);
  };
  const unNg = (id: string, index: number) => {
    onChange(
      ranked,
      ng.filter((x) => x !== id),
      false,
    );
    refocus('unng', index);
  };
  const out = (id: string, index: number) => {
    onChange(
      ranked.filter((x) => x !== id),
      [...ng],
      false,
    );
    refocus('out', index);
  };
  const move = (from: number, to: number, live = false) =>
    onChange(moveItem(ranked, from, to), [...ng], live);

  const heading = 'm-0 text-sm font-semibold text-fg';
  const hint = 'm-0 text-xs text-muted';

  return (
    <div ref={box} className={cn('flex min-w-0 flex-col gap-3', className)}>
      <section className="flex flex-col gap-1.5" aria-label={S.rank.ranked}>
        <h4 className={heading}>
          {S.rank.ranked}
          <span className="ml-1 font-normal text-muted tabular-nums">
            （{ranked.length}／{roles.length}）
          </span>
        </h4>
        <p className={hint}>{S.rank.rankedHint}</p>
        <div data-ranked-list>
          <SortableList
            aria-label={S.rank.rankedAria(who)}
            items={ranked}
            getId={(id) => id}
            handleOnly
            selectedId={selected}
            onSelect={setSelected}
            onMove={(a, b) => move(a, b, true)}
            onMoveStart={onMoveStart}
            onMoveEnd={onMoveEnd}
            empty={S.rank.rankedEmpty}
            renderItem={(id, st) => {
              const role = byId.get(id) as RankRole;
              const name = labelOf(id);
              return (
                <div
                  className="flex flex-wrap items-start gap-1.5 px-1.5 py-1.5"
                  data-rank-row={id}
                >
                  <button
                    type="button"
                    data-drag-handle
                    tabIndex={-1}
                    aria-label={S.rank.drag(name)}
                    className="mt-0.5 inline-flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-muted hover:text-fg [&_svg]:size-4"
                  >
                    <GripVertical />
                  </button>
                  <span
                    className="mt-0.5 inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-contrast tabular-nums"
                    title={S.rank.nth(st.index + 1)}
                  >
                    {st.index + 1}
                  </span>
                  <RoleText role={role} label={name} />
                  <div className="ml-auto flex shrink-0 items-center">
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={S.rank.up(name)}
                      icon={<ArrowUp />}
                      disabled={st.index === 0}
                      onClick={() => move(st.index, st.index - 1)}
                    />
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={S.rank.down(name)}
                      icon={<ArrowDown />}
                      disabled={st.index === ranked.length - 1}
                      onClick={() => move(st.index, st.index + 1)}
                    />
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={S.rank.out(name)}
                      icon={<X />}
                      data-zone="out"
                      onClick={() => out(id, st.index)}
                    />
                  </div>
                </div>
              );
            }}
          />
        </div>
      </section>

      <section className="flex flex-col gap-1.5" aria-label={S.rank.unranked}>
        <h4 className={heading}>
          {S.rank.unranked}
          <span className="ml-1 font-normal text-muted tabular-nums">（{rest.length}）</span>
        </h4>
        <p className={hint}>{S.rank.unrankedHint}</p>
        {rest.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {rest.map((role, i) => {
              const name = labelOf(role.id);
              return (
                <li
                  key={role.id}
                  data-unranked={role.id}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-dashed border-border px-2 py-1.5"
                >
                  <RoleText role={role} label={name} />
                  <div className="ml-auto flex shrink-0 flex-wrap justify-end gap-1">
                    <Button
                      size="sm"
                      icon={<Plus />}
                      data-zone="add"
                      aria-label={S.rank.addAria(name, ranked.length + 1)}
                      onClick={() => add(role.id, i)}
                    >
                      {S.rank.nth(ranked.length + 1)}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Ban />}
                      aria-label={S.rank.markNgAria(name)}
                      onClick={() => markNg(role.id, i)}
                    >
                      {S.rank.markNg}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted">{S.rank.unrankedEmpty}</p>
        )}
      </section>

      <section className="flex flex-col gap-1.5" aria-label={S.rank.ng}>
        <h4 className={heading}>
          {S.rank.ng}
          <span className="ml-1 font-normal text-muted tabular-nums">（{ngList.length}）</span>
        </h4>
        <p className={hint}>{S.rank.ngHint}</p>
        {ngList.length ? (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {ngList.map((role, i) => {
              const name = labelOf(role.id);
              return (
                <li
                  key={role.id}
                  data-ng={role.id}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-danger-soft px-2 py-1.5"
                >
                  <div className="min-w-0 flex-1 text-sm text-fg [overflow-wrap:anywhere]">
                    <span className="mr-1 text-danger" aria-hidden>
                      ✕
                    </span>
                    {name}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Undo2 />}
                    data-zone="unng"
                    aria-label={S.rank.unmarkNgAria(name)}
                    onClick={() => unNg(role.id, i)}
                    className="ml-auto"
                  >
                    {S.rank.unmarkNg}
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted">{S.rank.ngEmpty}</p>
        )}
      </section>
    </div>
  );
}
