/**
 * 對話框：參與者（加入、中途加入、編輯）、卡庫的卡、地點、險境與障礙、貼上 CCFOLIA 的角色資料、
 * 簡易規則的幫忙同伴與調整。哪一個打開由 useUi.dialog 決定；儲存＝一步復原。
 */
import { useState } from 'react';
import { jsonRepairNote } from '@/ccfolia';
import {
  Button,
  Checkbox,
  Dialog,
  Field,
  FieldRow,
  NumberInput,
  Segmented,
  Select,
  TextArea,
  TextInput,
  useConfirm,
  useToast,
} from '@/ui';
import { readCcfolia } from './files';
import {
  blankObstacle,
  blankProfile,
  DIFFICULTY_LIST,
  type Difficulty,
  LIMITS,
  type Member,
  type MvpStatus,
  makeId,
  memberFrom,
  type Obstacle,
  type ObstacleKind,
  type Side,
  SPEED_RESULTS,
  type SpeedResult,
  spotLabel,
} from './model';
import { draftOf, numOrNull, ProfileFields, profileFromDraft } from './ProfileFields';
import { mvpAdjust, mvpEnlist, mvpHelp, mvpInit, mvpSpotBlocker } from './simple';
import {
  clearObstacle,
  deleteSpot,
  editMember,
  enlist,
  findMember,
  insertSpot,
  isCar,
  lateJoin,
  type MemberPatch,
  placeObstacle,
  randomObstacle,
  updateSpot,
} from './standard';
import { type DialogState, doStep, useChase, useUi } from './store';
import { S } from './strings';

const close = () => useUi.setState({ dialog: null });

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap justify-end gap-2">{children}</div>;
}

/* ---------- 參與者 ---------- */

function MemberDialog({ state }: { state: Extract<DialogState, { kind: 'member' }> }) {
  const d = useChase((s) => s.data);
  const toast = useToast();
  const existing = state.id ? findMember(d, state.id) : undefined;
  const card = state.cardId ? d.library.find((c) => c.id === state.cardId) : undefined;
  const [draft, setDraft] = useState(() => draftOf(existing ?? card ?? blankProfile()));
  const [side, setSide] = useState<Side>(existing?.side ?? state.side ?? 'pursuer');
  const [rider, setRider] = useState(existing?.rider ?? 'none');
  const [wounded, setWounded] = useState(existing?.wounded ?? false);
  const [toLib, setToLib] = useState(false);
  const [joinAt, setJoinAt] = useState(1);
  const [joinResult, setJoinResult] = useState<'roll' | SpeedResult>('roll');
  const [ovAt, setOvAt] = useState((existing?.at ?? 0) + 1);
  const [ovActions, setOvActions] = useState(existing?.actions ?? 0);
  const [ovDebt, setOvDebt] = useState(existing?.debt ?? 0);
  const M = S.member;
  const simple = d.mode === 'simple';
  const running = d.round > 0;
  const cars = d.members.filter((m) => isCar(m) && m.id !== existing?.id && !m.rider);
  const riderOk = !draft.vehicle && rider !== 'none' && cars.some((c) => c.id === rider);
  const title = existing ? M.edit(existing.name) : state.join ? M.joinTitle : M.addTitle;

  const commitDialog = () => {
    const p = profileFromDraft(draft);
    const riderId = riderOk ? rider : null;
    if (existing) {
      const hp = numOrNull(draft.hp, LIMITS.hp);
      const build = draft.vehicle ? (numOrNull(draft.build, LIMITS.build) ?? 0) : null;
      const patch: MemberPatch = {
        name: p.name,
        side,
        pc: p.pc,
        dex: p.dex,
        mov: p.mov,
        movAuto: p.movAuto,
        speed: p.speed,
        chars: p.chars,
        age: p.age,
        hp,
        hpMax: hp === null ? null : Math.max(existing.hpMax ?? hp, hp),
        build,
        buildMax: build === null ? null : Math.max(existing.buildMax ?? build, build),
        luck: p.luck,
        skills: p.skills,
        tier: p.tier,
        notes: p.notes,
        rider: riderId,
        wounded,
      };
      if (running && !simple) {
        patch.at = Math.max(0, ovAt - 1);
        patch.actions = Math.max(0, ovActions);
        patch.debt = Math.max(0, ovDebt);
      }
      doStep((x) => {
        editMember(x, existing.id, patch);
        const m = findMember(x, existing.id);
        if (m && x.mode === 'simple' && !x.round) mvpInit(m);
      });
    } else {
      if (d.members.length >= LIMITS.members) {
        toast({ title: S.toast.membersFull(LIMITS.members), tone: 'warning' });
        return;
      }
      const m: Member = memberFrom(p, side);
      m.rider = riderId;
      m.wounded = wounded;
      let res = 'joined' as 'joined' | 'too-slow';
      doStep((x) => {
        if (x.mode === 'simple') mvpEnlist(x, m, running ? Math.max(0, joinAt - 1) : 0);
        else if (running)
          res = lateJoin(x, m, Math.max(0, joinAt - 1), joinResult === 'roll' ? null : joinResult);
        else enlist(x, m);
        if (toLib && x.library.length < LIMITS.library) x.library.push({ ...p, id: makeId('c') });
      });
      if (res === 'too-slow') toast({ title: S.toast.tooSlow(m.name), tone: 'warning' });
    }
    close();
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && close()}
      title={title}
      size="lg"
      dismissOnOutside={false}
      footer={
        <Footer>
          <Button variant="ghost" onClick={close}>
            {M.cancel}
          </Button>
          <Button variant="primary" onClick={commitDialog} data-testid="member-save">
            {existing ? M.save : M.ok}
          </Button>
        </Footer>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={M.side}>
          <Segmented<Side>
            aria-label={M.side}
            value={side}
            onValueChange={setSide}
            options={[
              { value: 'pursuer', label: S.side.pursuer },
              { value: 'fleeing', label: S.side.fleeing },
            ]}
          />
        </Field>
        <ProfileFields draft={draft} onChange={setDraft} showTier />
        {!draft.vehicle && cars.length ? (
          <Field label={M.rider} hint={M.riderHint}>
            <Select
              aria-label={M.rider}
              value={riderOk ? rider : 'none'}
              onValueChange={setRider}
              options={[
                { value: 'none', label: M.riderNone },
                ...cars.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          </Field>
        ) : null}
        {simple ? (
          <Field label={M.wounded} layout="inline">
            <Checkbox checked={wounded} onCheckedChange={setWounded} aria-label={M.wounded} />
          </Field>
        ) : null}
        {!existing && running ? (
          <FieldRow columns={2}>
            <Field label={M.joinAt}>
              <NumberInput value={joinAt} min={1} max={LIMITS.spotNo[1]} onChange={setJoinAt} />
            </Field>
            {!simple && !riderOk ? (
              <Field label={M.joinResult}>
                <Select<'roll' | SpeedResult>
                  aria-label={M.joinResult}
                  value={joinResult}
                  onValueChange={setJoinResult}
                  options={[
                    { value: 'roll', label: M.joinRoll },
                    ...SPEED_RESULTS.map((r) => ({ value: r, label: S.speed[r] })),
                  ]}
                />
              </Field>
            ) : null}
          </FieldRow>
        ) : null}
        {existing && running && !simple ? (
          <fieldset className="m-0 flex min-w-0 flex-col gap-2 rounded-md border border-border p-2">
            <legend className="px-1 text-sm font-medium">{M.overrides}</legend>
            <FieldRow columns={3}>
              <Field label={M.at}>
                <NumberInput value={ovAt} min={1} max={LIMITS.spotNo[1]} onChange={setOvAt} />
              </Field>
              <Field label={M.actions}>
                <NumberInput value={ovActions} min={0} max={99} onChange={setOvActions} />
              </Field>
              <Field label={M.debt}>
                <NumberInput value={ovDebt} min={0} max={99} onChange={setOvDebt} />
              </Field>
            </FieldRow>
          </fieldset>
        ) : null}
        {!existing ? (
          <Checkbox checked={toLib} onCheckedChange={setToLib} label={M.saveToLibrary} />
        ) : null}
      </div>
    </Dialog>
  );
}

/* ---------- 卡庫的卡 ---------- */

function CardDialog({ state }: { state: Extract<DialogState, { kind: 'card' }> }) {
  const d = useChase((s) => s.data);
  const existing = state.id ? d.library.find((c) => c.id === state.id) : undefined;
  const [draft, setDraft] = useState(() =>
    draftOf(
      existing ?? {
        ...blankProfile(),
        build: state.vehicle ? 4 : null,
        mov: state.vehicle ? 14 : 8,
      },
    ),
  );
  const commitDialog = () => {
    const p = profileFromDraft(draft);
    doStep((x) => {
      const i = existing ? x.library.findIndex((c) => c.id === existing.id) : -1;
      if (i >= 0) x.library[i] = { ...p, id: x.library[i].id };
      else if (x.library.length < LIMITS.library) x.library.push({ ...p, id: makeId('c') });
    });
    close();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && close()}
      title={S.library.cardTitle(existing?.name ?? null, !!state.vehicle)}
      size="lg"
      dismissOnOutside={false}
      footer={
        <Footer>
          <Button variant="ghost" onClick={close}>
            {S.member.cancel}
          </Button>
          <Button variant="primary" onClick={commitDialog} data-testid="card-save">
            {S.member.save}
          </Button>
        </Footer>
      }
    >
      <ProfileFields draft={draft} onChange={setDraft} showTier />
    </Dialog>
  );
}

/* ---------- 地點 ---------- */

function SpotDialog({ index }: { index: number }) {
  const d = useChase((s) => s.data);
  const toast = useToast();
  const confirm = useConfirm();
  const spot = d.spots[index];
  const [name, setName] = useState(spot?.name ?? '');
  const [text, setText] = useState(spot?.text ?? '');
  const [check, setCheck] = useState(spot?.check ?? '');
  const [alt, setAlt] = useState(spot?.alt ?? '');
  const [level, setLevel] = useState<Difficulty>(spot?.level ?? 'regular');
  if (!spot) return null;
  const simple = d.mode === 'simple';
  const P = S.spot;
  const commitDialog = () => {
    doStep((x) => {
      const s = x.spots[index];
      if (!s) return;
      s.check = Array.from(check.trim()).slice(0, LIMITS.check).join('');
      s.alt = Array.from(alt.trim()).slice(0, LIMITS.check).join('');
      s.level = level;
      updateSpot(
        x,
        index,
        Array.from(name).slice(0, LIMITS.name).join(''),
        Array.from(text).slice(0, LIMITS.text).join(''),
      );
    });
    close();
  };
  const insert = (at: number) => {
    if (d.spots.length >= LIMITS.spots) {
      toast({ title: S.toast.spotsFull(LIMITS.spots), tone: 'warning' });
      return;
    }
    doStep((x) => insertSpot(x, at, '', ''));
    useUi.setState({ dialog: { kind: 'spot', index: at } });
  };
  const askRemove = async () => {
    const why = d.spots.length <= 1 ? P.lastOne : simple ? mvpSpotBlocker(d, index) : null;
    if (why) {
      toast({ title: why, tone: 'warning' });
      return;
    }
    if (
      !(await confirm({
        title: P.removeConfirm(spotLabel(d.spots, index)),
        description: simple ? P.removeDescSimple : P.removeDesc,
        confirmLabel: P.remove,
        danger: true,
      }))
    )
      return;
    doStep((x) => deleteSpot(x, index));
    close();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && close()}
      title={P.dialogTitle(index + 1)}
      size="md"
      dismissOnOutside={false}
      footer={
        <div className="flex w-full flex-wrap justify-between gap-2">
          <Button variant="danger" size="sm" onClick={() => void askRemove()}>
            {P.remove}
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => insert(index)}>
              {P.insertBefore}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => insert(index + 1)}>
              {P.insertAfter}
            </Button>
            <Button variant="primary" onClick={commitDialog} data-testid="spot-save">
              {P.save}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={P.name}>
          <TextInput
            value={name}
            maxLength={LIMITS.name}
            placeholder={P.namePlaceholder(index + 1)}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label={P.text} hint={P.textHint}>
          <TextArea
            rows={3}
            value={text}
            maxLength={LIMITS.text}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <fieldset className="m-0 flex min-w-0 flex-col gap-2 rounded-md border border-border p-2">
          <legend className="px-1 text-sm font-medium">{S.mode.simple}</legend>
          <FieldRow columns={2}>
            <Field label={P.check} hint={P.checkHint}>
              <TextInput
                value={check}
                maxLength={LIMITS.check}
                onChange={(e) => setCheck(e.target.value)}
              />
            </Field>
            <Field label={P.alt} hint={P.altHint}>
              <TextInput
                value={alt}
                maxLength={LIMITS.check}
                onChange={(e) => setAlt(e.target.value)}
              />
            </Field>
          </FieldRow>
          <Field label={P.level}>
            <Segmented<Difficulty>
              aria-label={P.level}
              value={level}
              onValueChange={setLevel}
              options={DIFFICULTY_LIST.map((x) => ({ value: x, label: S.level[x] }))}
            />
          </Field>
        </fieldset>
      </div>
    </Dialog>
  );
}

/* ---------- 險境與障礙 ---------- */

type Env = 'normal' | 'quiet' | 'danger';

function ObstacleDialog({ gap }: { gap: number }) {
  const d = useChase((s) => s.data);
  const now = d.spots[gap]?.obstacle ?? null;
  const [ob, setOb] = useState<Obstacle>(() => (now ? { ...now } : blankObstacle()));
  const [env, setEnv] = useState<Env>('normal');
  const O = S.obstacle;
  const label = spotLabel(d.spots, gap);
  const setKind = (kind: ObstacleKind) =>
    setOb((o) => ({
      ...o,
      kind,
      hp: kind === 'barrier' ? (o.hp ?? 10) : null,
      hpMax: kind === 'barrier' ? (o.hpMax ?? o.hp ?? 10) : null,
    }));
  const putObstacle = () => {
    doStep((x) =>
      placeObstacle(x, gap, {
        ...ob,
        name: ob.name.trim(),
        skill: ob.skill.trim(),
        hpMax:
          ob.kind === 'barrier'
            ? Math.max(ob.hp ?? 0, now?.kind === 'barrier' ? (now.hpMax ?? 0) : (ob.hp ?? 0))
            : null,
      }),
    );
    close();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && close()}
      title={O.dialogTitle(label)}
      size="md"
      dismissOnOutside={false}
      footer={
        <div className="flex w-full flex-wrap justify-between gap-2">
          <Button
            variant="danger"
            size="sm"
            disabled={!now}
            onClick={() => {
              doStep((x) => clearObstacle(x, gap));
              close();
            }}
          >
            {O.remove}
          </Button>
          <Button variant="primary" onClick={putObstacle} data-testid="obstacle-save">
            {O.place}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={O.kind} hint={O.kindHint}>
          <Segmented<ObstacleKind>
            aria-label={O.kind}
            value={ob.kind}
            onValueChange={setKind}
            options={[
              { value: 'hazard', label: S.kind.hazard },
              { value: 'barrier', label: S.kind.barrier },
            ]}
          />
        </Field>
        <Field label={O.name}>
          <TextInput
            value={ob.name}
            maxLength={LIMITS.obstacleName}
            placeholder={O.namePlaceholder}
            onChange={(e) => setOb({ ...ob, name: e.target.value })}
          />
        </Field>
        <FieldRow columns={2}>
          <Field label={O.skill}>
            <TextInput
              value={ob.skill}
              maxLength={LIMITS.check}
              placeholder={O.skillPlaceholder}
              onChange={(e) => setOb({ ...ob, skill: e.target.value })}
            />
          </Field>
          <Field label={O.level}>
            <Segmented<Difficulty>
              aria-label={O.level}
              value={ob.level}
              onValueChange={(level) => setOb({ ...ob, level })}
              options={DIFFICULTY_LIST.map((x) => ({ value: x, label: S.level[x] }))}
            />
          </Field>
        </FieldRow>
        {ob.kind === 'barrier' ? (
          <Field label={O.hp}>
            <NumberInput
              className="w-28"
              value={ob.hp ?? 0}
              min={0}
              max={LIMITS.hp[1]}
              onChange={(hp) => setOb({ ...ob, hp })}
            />
          </Field>
        ) : null}
        <Field label={O.notes}>
          <TextInput
            value={ob.notes}
            maxLength={LIMITS.notes}
            onChange={(e) => setOb({ ...ob, notes: e.target.value })}
          />
        </Field>
        <fieldset className="m-0 flex min-w-0 flex-col gap-2 rounded-md border border-border p-2">
          <legend className="px-1 text-sm font-medium">{O.randomTitle}</legend>
          <p className="m-0 text-xs text-muted">{O.randomHint}</p>
          <Segmented<Env>
            aria-label={O.env}
            value={env}
            onValueChange={setEnv}
            options={(['normal', 'quiet', 'danger'] as const).map((e) => ({
              value: e,
              label: O.envs[e],
            }))}
          />
          <Button
            className="self-start"
            onClick={() => {
              doStep((x) =>
                randomObstacle(x, gap, env === 'quiet' ? 1 : env === 'danger' ? -1 : 0),
              );
              close();
            }}
            data-testid="obstacle-random"
          >
            {O.roll}
          </Button>
        </fieldset>
      </div>
    </Dialog>
  );
}

/* ---------- CCFOLIA ---------- */

function CcfoliaDialog() {
  const toast = useToast();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const L = S.library;
  const readPaste = () => {
    const r = readCcfolia(text);
    if (!r.ok) {
      setError(L.ccfoliaErrors[r.error]);
      return;
    }
    const p = r.profile;
    doStep((x) => {
      if (x.library.length < LIMITS.library) x.library.push({ ...p, id: makeId('c') });
    });
    const notes = [
      r.total > p.skills.length ? L.ccfoliaCut(r.total, p.skills.length) : '',
      r.repairs ? jsonRepairNote(r.repairs) : '',
    ].filter(Boolean);
    toast({
      title: L.ccfoliaDone(p.name, p.skills.length),
      description: notes.join('') || undefined,
      tone: notes.length ? 'warning' : 'success',
      replace: true,
    });
    close();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && close()}
      title={L.ccfoliaTitle}
      description={L.ccfoliaDesc}
      size="md"
      dismissOnOutside={false}
      footer={
        <Footer>
          <Button variant="ghost" onClick={close}>
            {S.member.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={!text.trim()}
            onClick={readPaste}
            data-testid="ccfolia-ok"
          >
            {L.ccfoliaOk}
          </Button>
        </Footer>
      }
    >
      <Field label={L.ccfoliaLabel} error={error ?? undefined}>
        <TextArea
          rows={8}
          className="font-mono text-xs"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          data-testid="ccfolia-text"
        />
      </Field>
    </Dialog>
  );
}

/* ---------- 簡易規則：幫忙、調整 ---------- */

function HelpDialog() {
  const d = useChase((s) => s.data);
  const toast = useToast();
  const active = d.members.filter((m) => m.status === 'active' && m.mvp >= 2);
  const fallen = d.members.filter(
    (m) => (m.status !== 'active' || m.mvp === 0) && m.status !== 'escaped',
  );
  const [helper, setHelper] = useState(active[0]?.id ?? '');
  const [ally, setAlly] = useState(fallen[0]?.id ?? '');
  const V = S.mvp;
  const ok = () => {
    const err = doStep((x) => mvpHelp(x, helper, ally));
    if (err) toast({ title: S.toast.helpFailed, description: err, tone: 'warning' });
    else close();
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && close()}
      title={V.helpTitle}
      description={V.helpDesc}
      size="sm"
      footer={
        <Footer>
          <Button variant="ghost" onClick={close}>
            {S.member.cancel}
          </Button>
          <Button variant="primary" disabled={!helper || !ally} onClick={ok}>
            {V.helpOk}
          </Button>
        </Footer>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={V.helper}>
          <Select
            aria-label={V.helper}
            value={helper}
            onValueChange={setHelper}
            options={active.map((m) => ({ value: m.id, label: `${m.name}（${m.mvp}）` }))}
            placeholder="—"
          />
        </Field>
        <Field label={V.ally}>
          <Select
            aria-label={V.ally}
            value={ally}
            onValueChange={setAlly}
            options={fallen.map((m) => ({
              value: m.id,
              label: `${m.name}（${S.mvpStatus[m.status]}）`,
            }))}
            placeholder="—"
          />
        </Field>
      </div>
    </Dialog>
  );
}

function AdjustDialog({ id }: { id: string }) {
  const d = useChase((s) => s.data);
  const m = findMember(d, id);
  const [mvp, setMvp] = useState(m?.mvp ?? 0);
  const [at, setAt] = useState((m?.at ?? 0) + 1);
  const [status, setStatus] = useState<MvpStatus>(m?.status ?? 'active');
  if (!m) return null;
  const M = S.member;
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && close()}
      title={S.mvp.adjustTitle(m.name)}
      size="sm"
      footer={
        <Footer>
          <Button variant="ghost" onClick={close}>
            {M.cancel}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              doStep((x) => mvpAdjust(x, id, { mvp, at: at - 1, status }));
              close();
            }}
          >
            {M.save}
          </Button>
        </Footer>
      }
    >
      <div className="flex flex-col gap-3">
        <FieldRow columns={2}>
          <Field label={M.mvp}>
            <NumberInput value={mvp} min={0} max={99} onChange={setMvp} />
          </Field>
          <Field label={M.at}>
            <NumberInput value={at} min={1} max={LIMITS.spotNo[1]} onChange={setAt} />
          </Field>
        </FieldRow>
        <Field label={M.status}>
          <Select<MvpStatus>
            aria-label={M.status}
            value={status}
            onValueChange={setStatus}
            options={(['active', 'caught', 'out', 'escaped'] as const).map((s) => ({
              value: s,
              label: S.mvpStatus[s],
            }))}
          />
        </Field>
      </div>
    </Dialog>
  );
}

export function Dialogs() {
  const dialog = useUi((s) => s.dialog);
  const spots = useChase((s) => s.data.spots);
  if (!dialog) return null;
  switch (dialog.kind) {
    case 'member':
      return <MemberDialog key={`${dialog.id}:${dialog.cardId ?? ''}`} state={dialog} />;
    case 'card':
      return <CardDialog key={dialog.id ?? 'new'} state={dialog} />;
    case 'spot':
      return <SpotDialog key={spots[dialog.index]?.id ?? 'none'} index={dialog.index} />;
    case 'obstacle':
      return <ObstacleDialog key={`ob-${dialog.gap}`} gap={dialog.gap} />;
    case 'ccfolia':
      return <CcfoliaDialog />;
    case 'help':
      return <HelpDialog />;
    case 'adjust':
      return <AdjustDialog key={dialog.id} id={dialog.id} />;
    default:
      return null;
  }
}
