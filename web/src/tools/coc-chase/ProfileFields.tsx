/**
 * 角色的資料的欄位（參與者與卡庫共用，規格 F10～F13）：名字、調查員、人物／載具、DEX、MOV（可以由屬性與年齡自動算）、
 * 速度檢定的值、HP、幸運、體格、屬性、技能、沒有技能時用 DEX 的幾分之幾、備註。
 */
import { Plus, X } from 'lucide-react';
import { movementRate7 } from '@/core/coc';
import {
  Button,
  Checkbox,
  Field,
  FieldRow,
  IconButton,
  NativeNumberInput,
  NumberInput,
  Segmented,
  TextArea,
  TextInput,
  Toggle,
} from '@/ui';
import { CHAR_KEYS, type CharKey, LIMITS, type Profile, TIERS, type Tier } from './model';
import { S } from './strings';

/** 編輯中的資料：數字欄是字串（可以空白） */
export interface ProfileDraft {
  name: string;
  pc: boolean;
  vehicle: boolean;
  dex: number;
  mov: number;
  movAuto: boolean;
  speed: number;
  chars: Partial<Record<CharKey, string>>;
  age: string;
  hp: string;
  luck: string;
  build: string;
  skills: { name: string; value: string }[];
  tier: Tier;
  notes: string;
}

const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n));
export const numOrNull = (s: string, [lo, hi]: readonly [number, number]): number | null => {
  if (s.trim() === '') return null;
  const n = Math.round(Number(s));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null;
};

export function draftOf(p: Profile): ProfileDraft {
  return {
    name: p.name,
    pc: p.pc,
    vehicle: p.build !== null,
    dex: p.dex,
    mov: p.mov,
    movAuto: p.movAuto,
    speed: p.speed,
    chars: Object.fromEntries(CHAR_KEYS.map((k) => [k, str(p.chars[k])])),
    age: str(p.age),
    hp: str(p.hp),
    luck: str(p.luck),
    build: str(p.build),
    skills: p.skills.map((s) => ({ name: s.name, value: String(s.value) })),
    tier: p.tier,
    notes: p.notes,
  };
}

/** 自動算的 MOV（STR、DEX、SIZ 都有時） */
export function autoMov(d: ProfileDraft): number | null {
  return movementRate7({
    STR: numOrNull(d.chars.STR ?? '', LIMITS.stat),
    DEX: d.dex,
    SIZ: numOrNull(d.chars.SIZ ?? '', LIMITS.stat),
    age: numOrNull(d.age, LIMITS.age),
  });
}

/** 編輯中的資料 → 角色的資料（HP、體格是目前值＝最大值；呼叫端決定要不要保留目前值） */
export function profileFromDraft(d: ProfileDraft): Profile {
  const chars: Partial<Record<CharKey, number>> = {};
  for (const k of CHAR_KEYS) {
    const v = numOrNull(d.chars[k] ?? '', LIMITS.stat);
    if (v !== null) chars[k] = v;
  }
  const auto = !d.vehicle && d.movAuto ? autoMov(d) : null;
  const hp = numOrNull(d.hp, LIMITS.hp);
  const build = d.vehicle ? (numOrNull(d.build, LIMITS.build) ?? 0) : null;
  const skills = d.skills
    .map((s) => ({
      name: Array.from(s.name.trim()).slice(0, LIMITS.skillName).join(''),
      value: numOrNull(s.value, LIMITS.stat) ?? 0,
    }))
    .filter((s) => s.name)
    .slice(0, LIMITS.skills);
  return {
    name: Array.from(d.name.trim()).slice(0, LIMITS.name).join('') || S.member.unnamed,
    pc: d.pc,
    dex: d.dex,
    mov: auto ?? d.mov,
    movAuto: !d.vehicle && d.movAuto && auto !== null,
    speed: d.speed,
    chars,
    age: numOrNull(d.age, LIMITS.age),
    hp,
    hpMax: hp,
    build,
    buildMax: build,
    luck: numOrNull(d.luck, LIMITS.luck),
    skills,
    tier: d.tier,
    notes: Array.from(d.notes).slice(0, LIMITS.notes).join(''),
  };
}

export function ProfileFields({
  draft,
  onChange,
  showTier,
}: {
  draft: ProfileDraft;
  onChange: (next: ProfileDraft) => void;
  showTier: boolean;
}) {
  const set = (patch: Partial<ProfileDraft>) => onChange({ ...draft, ...patch });
  const auto = autoMov(draft);
  const M = S.member;
  return (
    <div className="flex flex-col gap-3">
      <Field label={M.name}>
        <TextInput
          value={draft.name}
          maxLength={LIMITS.name}
          onChange={(e) => set({ name: e.target.value })}
          data-testid="profile-name"
        />
      </Field>
      <FieldRow columns={2}>
        <Field label={M.type}>
          <Segmented<'person' | 'vehicle'>
            aria-label={M.type}
            value={draft.vehicle ? 'vehicle' : 'person'}
            onValueChange={(v) => set({ vehicle: v === 'vehicle', build: draft.build || '4' })}
            options={[
              { value: 'person', label: M.person },
              { value: 'vehicle', label: M.vehicle },
            ]}
          />
        </Field>
        <Field label={M.pc} hint={M.pcHint} layout="inline">
          <Checkbox checked={draft.pc} onCheckedChange={(pc) => set({ pc })} aria-label={M.pc} />
        </Field>
      </FieldRow>
      <FieldRow columns={3}>
        <Field label={draft.vehicle ? M.dexVehicle : M.dex}>
          <NumberInput
            value={draft.dex}
            min={LIMITS.stat[0]}
            max={LIMITS.stat[1]}
            onChange={(dex) => set({ dex })}
          />
        </Field>
        <Field
          label={M.mov}
          hint={!draft.vehicle && draft.movAuto ? M.movAutoHint(auto) : undefined}
        >
          <NumberInput
            value={!draft.vehicle && draft.movAuto && auto !== null ? auto : draft.mov}
            min={LIMITS.mov[0]}
            max={LIMITS.mov[1]}
            disabled={!draft.vehicle && draft.movAuto && auto !== null}
            onChange={(mov) => set({ mov })}
          />
        </Field>
        <Field
          label={draft.vehicle ? M.speedVehicle : M.speed}
          hint={draft.vehicle ? undefined : M.speedHint}
        >
          <NumberInput
            value={draft.speed}
            min={LIMITS.stat[0]}
            max={LIMITS.stat[1]}
            onChange={(speed) => set({ speed })}
          />
        </Field>
      </FieldRow>
      {draft.vehicle ? (
        <Field label={M.build}>
          <NativeNumberInput
            className="w-28"
            value={draft.build}
            min={0}
            max={LIMITS.build[1]}
            onChange={(build) => set({ build })}
          />
        </Field>
      ) : (
        <Field label={M.movAuto} layout="inline">
          <Toggle checked={draft.movAuto} onCheckedChange={(movAuto) => set({ movAuto })} />
        </Field>
      )}
      <FieldRow columns={3}>
        <Field label={M.hp}>
          <NativeNumberInput
            value={draft.hp}
            min={0}
            max={LIMITS.hp[1]}
            onChange={(hp) => set({ hp })}
          />
        </Field>
        <Field label={M.luck}>
          <NativeNumberInput
            value={draft.luck}
            min={0}
            max={LIMITS.luck[1]}
            onChange={(luck) => set({ luck })}
          />
        </Field>
        {!draft.vehicle ? (
          <Field label={M.age}>
            <NativeNumberInput
              value={draft.age}
              min={0}
              max={LIMITS.age[1]}
              onChange={(age) => set({ age })}
            />
          </Field>
        ) : null}
      </FieldRow>
      {!draft.vehicle ? (
        <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
          <legend className="mb-1 text-sm font-medium">{M.chars}</legend>
          <p className="m-0 text-xs text-muted">{M.charsHint}</p>
          <div className="grid grid-cols-4 gap-2 max-[400px]:grid-cols-3">
            {CHAR_KEYS.map((k) => (
              <div key={k} className="flex min-w-0 flex-col gap-0.5 text-xs text-muted">
                <span aria-hidden>{k}</span>
                <NativeNumberInput
                  size="sm"
                  aria-label={k}
                  value={draft.chars[k] ?? ''}
                  min={0}
                  max={LIMITS.stat[1]}
                  onChange={(v) => set({ chars: { ...draft.chars, [k]: v } })}
                />
              </div>
            ))}
          </div>
        </fieldset>
      ) : null}
      <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="mb-1 text-sm font-medium">{M.skills}</legend>
        <p className="m-0 text-xs text-muted">{M.skillsHint}</p>
        {draft.skills.map((s, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 技能列沒有 id，順序只會在這裡改
          <div key={i} className="flex min-w-0 items-center gap-2">
            <TextInput
              className="min-w-0 flex-1"
              aria-label={`${M.skillName} ${i + 1}`}
              value={s.name}
              maxLength={LIMITS.skillName}
              onChange={(e) =>
                set({
                  skills: draft.skills.map((x, j) =>
                    j === i ? { ...x, name: e.target.value } : x,
                  ),
                })
              }
              data-testid="skill-name"
            />
            <NativeNumberInput
              className="w-20 shrink-0"
              aria-label={`${M.skillValue} ${i + 1}`}
              value={s.value}
              min={0}
              max={LIMITS.stat[1]}
              onChange={(value) =>
                set({ skills: draft.skills.map((x, j) => (j === i ? { ...x, value } : x)) })
              }
            />
            <IconButton
              size="sm"
              variant="ghost"
              label={M.skillRemove(s.name)}
              icon={<X />}
              onClick={() => set({ skills: draft.skills.filter((_, j) => j !== i) })}
            />
          </div>
        ))}
        <div className="flex flex-wrap gap-1.5">
          {M.quickSkills
            .filter((n) => !draft.skills.some((s) => s.name === n))
            .map((n) => (
              <Button
                key={n}
                size="sm"
                variant="ghost"
                icon={<Plus />}
                disabled={draft.skills.length >= LIMITS.skills}
                onClick={() => set({ skills: [...draft.skills, { name: n, value: '' }] })}
              >
                {n}
              </Button>
            ))}
          <Button
            size="sm"
            icon={<Plus />}
            disabled={draft.skills.length >= LIMITS.skills}
            onClick={() => set({ skills: [...draft.skills, { name: '', value: '' }] })}
          >
            {M.skillAdd}
          </Button>
        </div>
      </fieldset>
      {showTier && !draft.pc ? (
        <Field label={M.tier} hint={M.tierHint}>
          <Segmented<Tier>
            aria-label={M.tier}
            value={draft.tier}
            onValueChange={(tier) => set({ tier })}
            options={TIERS.map((t) => ({ value: t, label: S.tier[t] }))}
          />
        </Field>
      ) : null}
      <Field label={M.notes}>
        <TextArea
          rows={2}
          value={draft.notes}
          maxLength={LIMITS.notes}
          placeholder={M.notesPlaceholder}
          onChange={(e) => set({ notes: e.target.value })}
        />
      </Field>
    </div>
  );
}
