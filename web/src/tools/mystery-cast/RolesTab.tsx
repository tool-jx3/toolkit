/**
 * 「角色」分頁（規格 F10～F15）：劇本名；角色清單（名字、一句介紹、性別、難度、必選、GM 備註），拖曳或按鈕排序、刪除、貼上清單、範例。
 */
import {
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  GripVertical,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useRef } from 'react';
import {
  Button,
  Checkbox,
  Field,
  IconButton,
  Section,
  Select,
  SortableList,
  TextArea,
  TextInput,
  useConfirm,
} from '@/ui';
import {
  addRole,
  addRolesFromText,
  editRole,
  loadExample,
  moveRole,
  parseRoleLines,
  playersUsingRole,
  removeRole,
  setRoleOption,
  setTitle,
} from './actions';
import { BulkAddButton } from './BulkAdd';
import {
  LIMITS,
  ROLE_DIFFICULTIES,
  ROLE_GENDERS,
  ROLE_MAX,
  type Role,
  type RoleDifficulty,
  type RoleGender,
} from './model';
import { castNow, gesture, useCast } from './store';
import { S } from './strings';

function RoleRow({ role, index, count }: { role: Role; index: number; count: number }) {
  const confirm = useConfirm();
  const label = role.name.trim() || S.roles.namePlaceholder(index + 1);
  const remove = async () => {
    const n = playersUsingRole(castNow(), role.id);
    if (
      n &&
      !(await confirm({
        title: S.roles.removeTitle(label),
        description: S.roles.removeDesc(n),
        confirmLabel: S.roles.removeConfirm,
        danger: true,
      }))
    )
      return;
    removeRole(role.id);
  };
  return (
    <div className="flex flex-col gap-1.5 p-2" data-role-row={role.id}>
      <div className="flex min-w-0 items-center gap-1">
        <button
          type="button"
          data-drag-handle
          tabIndex={-1}
          aria-label={S.roles.drag(label)}
          className="inline-flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-muted hover:text-fg [&_svg]:size-4"
        >
          <GripVertical />
        </button>
        <span className="w-5 shrink-0 text-center text-xs text-muted tabular-nums">
          {index + 1}
        </span>
        <TextInput
          aria-label={S.roles.nameAria(index + 1)}
          placeholder={S.roles.namePlaceholder(index + 1)}
          value={role.name}
          maxLength={LIMITS.roleName * 2}
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) => editRole(role.id, { name: e.target.value })}
          className="min-w-0 flex-1 font-semibold"
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.roles.up(label)}
          icon={<ArrowUp />}
          disabled={index === 0}
          onClick={() => moveRole(index, index - 1)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.roles.down(label)}
          icon={<ArrowDown />}
          disabled={index === count - 1}
          onClick={() => moveRole(index, index + 1)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.roles.remove(label)}
          icon={<Trash2 />}
          onClick={() => void remove()}
        />
      </div>
      <TextInput
        aria-label={`${S.roles.intro}（${label}）`}
        placeholder={S.roles.introPlaceholder}
        value={role.intro}
        maxLength={LIMITS.intro * 2}
        onFocus={gesture.begin}
        onBlur={gesture.commit}
        onChange={(e) => editRole(role.id, { intro: e.target.value })}
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <Select<RoleGender>
          size="sm"
          aria-label={`${S.roles.gender}（${label}）`}
          value={role.gender}
          onValueChange={(v) => setRoleOption(role.id, { gender: v })}
          options={ROLE_GENDERS.map((g) => ({ value: g, label: S.genderOptions[g] }))}
          className="w-auto min-w-[7.5rem] flex-1"
        />
        <Select<RoleDifficulty>
          size="sm"
          aria-label={`${S.roles.difficulty}（${label}）`}
          value={role.difficulty}
          onValueChange={(v) => setRoleOption(role.id, { difficulty: v })}
          options={ROLE_DIFFICULTIES.map((x) => ({ value: x, label: S.difficultyOptions[x] }))}
          className="w-auto min-w-[7.5rem] flex-1"
        />
        <Checkbox
          checked={role.required}
          onCheckedChange={(v) => setRoleOption(role.id, { required: v })}
          label={
            <>
              {S.roles.required}
              <span className="sr-only">（{label}）</span>
            </>
          }
        />
      </div>
      <TextArea
        rows={1}
        aria-label={`${S.roles.note}（${label}）`}
        placeholder={S.roles.notePlaceholder}
        value={role.note}
        onFocus={gesture.begin}
        onBlur={gesture.commit}
        onChange={(e) => editRole(role.id, { note: e.target.value })}
        className="min-h-8 text-xs"
      />
    </div>
  );
}

export function RolesTab() {
  const title = useCast((s) => s.data.title);
  const roles = useCast((s) => s.data.roles);
  const players = useCast((s) => s.data.players.length);
  const confirm = useConfirm();
  const listRef = useRef<HTMLDivElement>(null);
  const full = roles.length >= ROLE_MAX;

  const add = () => {
    const id = addRole();
    if (!id) return;
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLInputElement>(`[data-role-row="${id}"] input`)?.focus(),
    );
  };
  const example = async () => {
    if (
      (roles.length || players || title) &&
      !(await confirm({
        title: S.roles.exampleTitle,
        description: S.roles.exampleDesc,
        confirmLabel: S.roles.exampleConfirm,
      }))
    )
      return;
    loadExample();
  };

  return (
    <div className="flex flex-col gap-3">
      <Section title={S.roles.scenario} fixed>
        <Field label={S.roles.title} hint={S.roles.titleHint}>
          <TextInput
            value={title}
            placeholder={S.roles.titlePlaceholder}
            maxLength={LIMITS.title * 2}
            onFocus={gesture.begin}
            onBlur={gesture.commit}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
      </Section>
      <Section
        title={S.roles.section(roles.length, ROLE_MAX)}
        fixed
        description={S.roles.requiredHint}
      >
        <div className="flex flex-col gap-2" ref={listRef}>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<Plus />} onClick={add} disabled={full}>
              {S.roles.add}
            </Button>
            <BulkAddButton
              label={S.roles.paste}
              icon={<ClipboardPaste />}
              title={S.bulk.rolesTitle}
              lead={S.bulk.rolesLead}
              placeholder={S.bulk.rolesPlaceholder}
              count={(t) => parseRoleLines(t).length}
              room={ROLE_MAX - roles.length}
              onAdd={addRolesFromText}
              disabled={full}
            />
            {!roles.length ? (
              <Button size="sm" variant="ghost" icon={<Sparkles />} onClick={() => void example()}>
                {S.roles.example}
              </Button>
            ) : null}
          </div>
          {full ? <p className="m-0 text-xs text-muted">{S.roles.full(ROLE_MAX)}</p> : null}
          <SortableList
            aria-label={S.roles.listAria}
            items={roles}
            getId={(r) => r.id}
            handleOnly
            onMove={(a, b) => moveRole(a, b, false)}
            onMoveStart={useCast.beginGesture}
            onMoveEnd={useCast.endGesture}
            empty={S.roles.empty}
            renderItem={(r, st) => <RoleRow role={r} index={st.index} count={roles.length} />}
          />
        </div>
      </Section>
    </div>
  );
}
