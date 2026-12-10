/**
 * 進行的區域中段：準備中是「開始前」（規則、速度檢定、開始的距離；簡易規則的先跑了一段），
 * 進行中是「輪到的人的回合」：標準規則的移動、全速前進、險境與障礙、衝突、乘客的導航；
 * 簡易規則的挑戰、失敗後三選一、孤注一擲、不移動。
 */
import { ClipboardCopy, Dices, Footprints, Gauge, Hammer, Hourglass, Swords } from 'lucide-react';
import { useState } from 'react';
import { historyGesture } from '@/core/storage';
import {
  Button,
  Checkbox,
  Field,
  FieldRow,
  NativeNumberInput,
  NumberInput,
  Segmented,
  Select,
  TextInput,
  Toggle,
  useToast,
} from '@/ui';
import { copyCommand, doBegin, doLaunch, setMode } from './actions';
import {
  type ChaseData,
  DIFFICULTY_LIST,
  type Difficulty,
  LIMITS,
  type Member,
  type Mode,
  SPEED_RESULTS,
  type SpeedResult,
} from './model';
import { RollBox } from './RollBox';
import { ccCommand, clampBonus } from './rolls';
import {
  checkValue,
  dexStandIn,
  mvpActor,
  mvpChallenge,
  mvpLose,
  mvpLuck,
  mvpPush,
  mvpRoll,
  mvpSkip,
} from './simple';
import {
  actionsPerRound,
  canLaunch,
  crossObstacle,
  declareAttack,
  effMov,
  FLOOR_IT_RANGE,
  findMember,
  floorIt,
  freeAction,
  holdBack,
  isCar,
  isRider,
  landManeuver,
  markSpeed,
  navigateFor,
  obstacleAhead,
  opponentsOf,
  smashBarrier,
  speedRoll,
  stepForward,
  tagsFor,
  whoseTurn,
} from './standard';
import { doStep, edit, useChase, useUi } from './store';
import { S } from './strings';

const g = historyGesture(useChase);
const box = 'flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-3';

/**
 * 自由輸入的技能文字（「跳躍或 DEX」）找這個人的值：第一個找得到的技能或屬性；
 * 都沒有時 NPC 用 DEX 代替（照「沒有這項技能時」），調查員由 KP 填。
 */
export function guessValue(m: Member, text: string): { value: number | null; note?: string } {
  const parts = text
    .split(/[、,，/／]|或|\bor\b/i)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const p of parts) {
    const r = checkValue({ ...m, pc: true }, p);
    if (r.value !== null) return { value: r.value };
  }
  if (!m.pc) return { value: dexStandIn(m.dex, m.tier), note: S.roll.standIn(S.tier[m.tier]) };
  return { value: null, note: S.roll.noValue };
}

/* ---------- 開始前 ---------- */

function SpeedRow({ m, d }: { m: Member; d: ChaseData }) {
  const toast = useToast();
  const [ext, setExt] = useState('');
  const car = m.rider ? findMember(d, m.rider) : undefined;
  if (isRider(m))
    return (
      <li
        className="flex flex-wrap items-center gap-2 py-1.5 text-sm"
        data-testid="speed-row"
        data-name={m.name}
      >
        <strong>{m.name}</strong>
        <span className="text-muted">{car ? S.setup.rider(car.name) : S.setup.noCar}</span>
      </li>
    );
  const v = Math.round(Number(ext));
  const extOk = ext.trim() !== '' && Number.isFinite(v) && v >= 1 && v <= 100;
  const cmd = ccCommand(m.speed, 0, S.check.speedLabel, 'regular');
  return (
    <li
      className="flex flex-col gap-1.5 border-b border-border py-2 last:border-b-0"
      data-testid="speed-row"
      data-name={m.name}
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <strong>{m.name}</strong>
        <span className="text-xs text-muted">
          {S.side[m.side]}・{m.pc ? S.member.investigator : S.member.npc}・MOV {m.mov}・
          {S.member.stat.speed} {m.speed}
          {m.speedResult ? ` → MOV ${effMov(m)}` : ''}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<SpeedResult>
          size="sm"
          aria-label={`${m.name} ${S.check.speedLabel}`}
          value={m.speedResult ?? ('' as SpeedResult)}
          onValueChange={(r) => doStep((x) => markSpeed(x, m.id, r))}
          options={SPEED_RESULTS.map((r) => ({ value: r, label: S.speed[r] }))}
        />
        <Button
          size="sm"
          variant={m.pc ? 'ghost' : 'secondary'}
          icon={<Dices />}
          onClick={() => doStep((x) => speedRoll(x, m.id))}
          aria-label={`${m.name}：${S.roll.roll}`}
        >
          {S.roll.roll}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={<ClipboardCopy />}
          title={cmd}
          aria-label={S.roll.copyAria(cmd)}
          onClick={() => void copyCommand(cmd, toast)}
        />
        <NativeNumberInput
          size="sm"
          className="w-20"
          aria-label={`${m.name}：${S.roll.external}`}
          min={1}
          max={100}
          placeholder="1–100"
          value={ext}
          onChange={setExt}
        />
        <Button
          size="sm"
          variant={m.pc ? 'secondary' : 'ghost'}
          disabled={!extOk}
          onClick={() => {
            doStep((x) => speedRoll(x, m.id, undefined, v));
            setExt('');
          }}
          aria-label={`${m.name}：${S.roll.fill}`}
        >
          {S.roll.fill}
        </Button>
      </div>
    </li>
  );
}

export function SetupPanel() {
  const d = useChase((s) => s.data);
  const toast = useToast();
  const P = S.setup;
  const simple = d.mode === 'simple';
  const movers = d.members.filter((m) => !isRider(m));
  const missing = movers.filter((m) => !m.speedResult).map((m) => m.name);
  const both = movers.some((m) => m.side === 'pursuer') && movers.some((m) => m.side === 'fleeing');
  return (
    <section className={box} aria-labelledby="chase-setup-title" data-testid="setup">
      <h2 id="chase-setup-title" className="m-0 text-base font-semibold">
        {P.title}
      </h2>
      <Field label={S.mode.label} hint={simple ? S.mode.simpleHint : S.mode.standardHint}>
        <Segmented<Mode>
          aria-label={S.mode.label}
          value={d.mode}
          onValueChange={setMode}
          options={[
            { value: 'standard', label: S.mode.standard },
            { value: 'simple', label: S.mode.simple },
          ]}
        />
      </Field>
      {simple ? (
        <>
          <Field label={P.headStart} hint={P.headStartHint} layout="inline">
            <Toggle
              checked={d.mvp.headStart}
              onCheckedChange={(v) =>
                doStep((x) => {
                  x.mvp.headStart = v;
                })
              }
            />
          </Field>
          <Field label={P.hardFrom} hint={P.hardFromHint}>
            <NumberInput
              className="w-28"
              value={d.mvp.hardFrom ?? 0}
              min={0}
              max={LIMITS.spotNo[1]}
              onChange={(v) =>
                edit((x) => {
                  x.mvp.hardFrom = v > 0 ? v : null;
                })
              }
            />
          </Field>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              icon={<Footprints />}
              onClick={() => doBegin(toast)}
              data-testid="begin"
            >
              {P.begin}
            </Button>
            <span className="text-xs text-muted">{P.beginHint}</span>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <h3 className="m-0 text-sm font-semibold">{P.speedTitle}</h3>
            <p className="m-0 text-xs text-muted">{P.speedHint}</p>
            {d.members.length ? (
              <ul className="m-0 list-none p-0" aria-label={P.speedTitle}>
                {d.members.map((m) => (
                  <SpeedRow key={m.id} m={m} d={d} />
                ))}
              </ul>
            ) : (
              <p className="m-0 text-sm text-muted">{S.order.empty}</p>
            )}
          </div>
          <FieldRow columns={2}>
            <Field label={P.range}>
              <Segmented<'2' | '1'>
                aria-label={P.range}
                value={String(d.std.range) as '2' | '1'}
                onValueChange={(v) =>
                  doStep((x) => {
                    x.std.range = v === '1' ? 1 : 2;
                  })
                }
                options={[
                  { value: '2', label: P.ranges[2] },
                  { value: '1', label: P.ranges[1] },
                ]}
              />
            </Field>
            <Field label={P.startAt}>
              <NumberInput
                className="w-28"
                value={d.std.startAt + 1}
                min={1}
                max={LIMITS.spotNo[1]}
                onChange={(v) =>
                  edit((x) => {
                    x.std.startAt = v - 1;
                  })
                }
              />
            </Field>
          </FieldRow>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              icon={<Footprints />}
              disabled={!canLaunch(d)}
              onClick={() => doLaunch(toast)}
              data-testid="launch"
            >
              {P.launch}
            </Button>
            <span className="text-xs text-muted">
              {!both ? P.needBoth : missing.length ? P.needSpeed(missing) : P.launchHint}
            </span>
          </div>
        </>
      )}
    </section>
  );
}

/* ---------- 標準規則：輪到的人 ---------- */

function HazardBox({ d, m }: { d: ChaseData; m: Member }) {
  const ob = obstacleAhead(d, m);
  const hint = useUi((s) => s.hint);
  const [cautious, setCautious] = useState('0');
  const [lost, setLost] = useState('');
  const [damage, setDamage] = useState('');
  const [smash, setSmash] = useState('');
  if (!ob) return null;
  const T = S.turn;
  const impaired = tagsFor(d, m.id).some((t) => t.kind === 'impaired');
  const c = Number(cautious);
  const bonus = clampBonus(c - (m.pedal ? m.pedalPenalty : 0) - (impaired ? 1 : 0));
  const key = `${m.id}:${m.at}:${d.round}:${ob.name}`;
  const suggest = hint?.key === key ? hint.pass : null;
  const guess = guessValue(m, ob.skill || ob.name);
  const lostN =
    lost.trim() === '' ? null : Math.max(0, Math.min(99, Math.round(Number(lost)) || 0));
  const dmg = Math.max(0, Math.round(Number(damage)) || 0);
  const decide = (passed: boolean) => {
    doStep((x) => crossObstacle(x, m.id, passed, c, lostN, dmg));
    useUi.setState({ hint: null });
    setLost('');
    setDamage('');
    setCautious('0');
  };
  const smashN = Math.max(0, Math.round(Number(smash)) || 0);
  return (
    <div
      className="flex flex-col gap-2 rounded-md border border-warning bg-warning-soft p-2"
      data-testid="hazard"
    >
      <strong className="text-sm">{T.ahead(ob)}</strong>
      <span className="text-xs text-muted">{T.aheadInfo(ob)}</span>
      {ob.notes ? <span className="text-xs">{ob.notes}</span> : null}
      {m.pedal ? <span className="text-xs text-warning">{T.pedalNote(m.pedalPenalty)}</span> : null}
      {impaired ? <span className="text-xs text-warning">{T.impairedNote}</span> : null}
      <Field label={T.cautious}>
        <Segmented<string>
          size="sm"
          aria-label={T.cautious}
          value={cautious}
          onValueChange={setCautious}
          options={T.cautiousOptions.map((label, i) => ({
            value: String(i),
            label,
            disabled: i > 0 && m.actions - (m.pedal ? 0 : 1) < i,
          }))}
        />
      </Field>
      <RollBox
        key={`${key}:${bonus}`}
        hintKey={key}
        who={m.name}
        pc={m.pc}
        label={ob.skill || ob.name || S.kind[ob.kind]}
        need={ob.level}
        bonus={bonus}
        defaultTarget={guess.value}
        note={guess.note}
        testId="hazard-roll"
      />
      <FieldRow columns={2}>
        <Field label={T.lost} hint={T.lostHint}>
          <NativeNumberInput value={lost} min={0} max={99} onChange={setLost} />
        </Field>
        <Field label={T.damage} hint={T.damageHint}>
          <NativeNumberInput value={damage} min={0} max={999} onChange={setDamage} />
        </Field>
      </FieldRow>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={suggest === true ? 'primary' : 'secondary'}
          onClick={() => decide(true)}
          data-testid="pass"
          title={suggest === true ? T.suggested : undefined}
        >
          {T.pass}
        </Button>
        <Button
          variant={suggest === false ? 'primary' : 'secondary'}
          onClick={() => decide(false)}
          data-testid="fail"
          title={suggest === false ? T.suggested : undefined}
        >
          {T.fail}
        </Button>
      </div>
      {ob.kind === 'barrier' ? (
        <div className="flex flex-col gap-2 border-t border-border pt-2">
          <strong className="text-sm">{T.smashTitle}</strong>
          <div className="flex flex-wrap items-end gap-2">
            <Field label={T.smashDamage}>
              <NativeNumberInput
                className="w-24"
                value={smash}
                min={0}
                max={999}
                onChange={setSmash}
              />
            </Field>
            <Button
              icon={<Hammer />}
              disabled={!smash.trim()}
              onClick={() => {
                doStep((x) => smashBarrier(x, m.id, smashN));
                setSmash('');
              }}
              data-testid="smash"
            >
              {T.smash}
            </Button>
            {isCar(m) ? (
              <Button
                title={T.ramHint}
                onClick={() => doStep((x) => smashBarrier(x, m.id, null))}
                data-testid="ram"
              >
                {T.ram(Math.max(1, m.build ?? 1))}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ConflictBox({ d, m }: { d: ChaseData; m: Member }) {
  const toast = useToast();
  const T = S.turn;
  const foes = opponentsOf(d, m.id);
  const [target, setTarget] = useState(foes[0]?.id ?? '');
  const [lost, setLost] = useState('');
  const [damage, setDamage] = useState('');
  const [note, setNote] = useState('');
  const tid = foes.some((t) => t.id === target) ? target : (foes[0]?.id ?? '');
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2">
      <strong className="text-sm">{T.conflict}</strong>
      {foes.length ? (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <Field label={T.target}>
              <Select
                aria-label={T.target}
                value={tid}
                onValueChange={setTarget}
                options={foes.map((t) => ({ value: t.id, label: t.name }))}
              />
            </Field>
            <Button
              icon={<Swords />}
              title={T.attackHint}
              onClick={() => doStep((x) => declareAttack(x, m.id, tid))}
            >
              {T.attack}
            </Button>
          </div>
          <FieldRow columns={2}>
            <Field label={T.maneuverLost} hint={T.maneuverLostHint}>
              <NativeNumberInput value={lost} min={0} max={99} onChange={setLost} />
            </Field>
            <Field label={T.maneuverDamage}>
              <NativeNumberInput value={damage} min={0} max={999} onChange={setDamage} />
            </Field>
          </FieldRow>
          <Button
            className="self-start"
            onClick={() => {
              const n = lost.trim() === '' ? null : Math.max(0, Math.round(Number(lost)) || 0);
              doStep((x) =>
                landManeuver(x, m.id, tid, n, Math.max(0, Math.round(Number(damage)) || 0)),
              );
              setLost('');
              setDamage('');
            }}
            data-testid="maneuver"
          >
            {T.maneuver}
          </Button>
        </>
      ) : (
        <span className="text-xs text-muted">{T.noTarget}</span>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <Field label={T.other} className="min-w-0 flex-1">
          <TextInput
            value={note}
            maxLength={80}
            placeholder={T.otherPlaceholder}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <Button
          disabled={!note.trim()}
          onClick={() => {
            doStep((x) => freeAction(x, m.id, note.trim()));
            setNote('');
          }}
        >
          {T.otherDo}
        </Button>
      </div>
      <Button
        className="self-start"
        variant="ghost"
        icon={<Hourglass />}
        title={T.delayHint}
        onClick={() => {
          doStep((x) => holdBack(x, m.id));
          toast({ title: `${m.name}：${T.delay}`, tone: 'info', replace: true });
        }}
        data-testid="delay"
      >
        {T.delay}
      </Button>
    </div>
  );
}

function RiderBox({ d, m }: { d: ChaseData; m: Member }) {
  const T = S.turn;
  const car = m.rider ? findMember(d, m.rider) : undefined;
  const guess = guessValue(m, '導航、偵查');
  return (
    <div className="flex flex-col gap-2">
      <strong className="text-sm">{T.navigateTitle(car?.name ?? '')}</strong>
      <span className="text-xs text-muted">{T.navigateHint}</span>
      <RollBox
        key={`${m.id}:${d.round}`}
        hintKey={`nav:${m.id}:${d.round}`}
        who={m.name}
        pc={m.pc}
        label="導航"
        need="regular"
        bonus={0}
        defaultTarget={guess.value}
        note={guess.note}
      />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => doStep((x) => navigateFor(x, m.id, true))} data-testid="nav-ok">
          {T.navOk}
        </Button>
        <Button onClick={() => doStep((x) => navigateFor(x, m.id, false))} data-testid="nav-fail">
          {T.navFail}
        </Button>
      </div>
    </div>
  );
}

export function TurnPanel() {
  const d = useChase((s) => s.data);
  const m = whoseTurn(d);
  const T = S.turn;
  if (d.over)
    return (
      <section className={box}>
        <p className="m-0 text-sm">{T.over}</p>
      </section>
    );
  if (!m)
    return (
      <section className={box}>
        <p className="m-0 text-sm" data-testid="all-acted">
          {T.allActed}
        </p>
      </section>
    );
  const ob = obstacleAhead(d, m);
  const rider = isRider(m);
  return (
    <section
      className={`${box} border-accent`}
      aria-labelledby="chase-turn-title"
      data-testid="turn-panel"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id="chase-turn-title" className="m-0 text-base font-semibold">
          {T.title(m.name)}
        </h2>
        {!rider ? (
          <span className="text-sm tabular-nums" data-testid="actions-left">
            {T.actions(m.actions, actionsPerRound(d, m))}
            {m.debt ? `・${T.debt(m.debt)}` : ''}
          </span>
        ) : null}
      </div>
      {rider ? (
        <RiderBox key={`${m.id}:${d.round}`} d={d} m={m} />
      ) : ob ? (
        <HazardBox key={`${m.id}:${m.at}`} d={d} m={m} />
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              icon={<Footprints />}
              title={T.moveHint}
              disabled={m.actions <= 0}
              onClick={() => doStep((x) => stepForward(x, m.id))}
              data-testid="move"
            >
              {T.move}
            </Button>
            <span className="text-xs text-muted">{T.moveHint}</span>
          </div>
          {isCar(m) ? (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Gauge aria-hidden className="size-4 text-muted" />
                <span className="text-sm font-medium">{T.floorItTitle}</span>
                {FLOOR_IT_RANGE.map((n) => (
                  <Button
                    key={n}
                    size="sm"
                    disabled={m.actions <= 0}
                    onClick={() => doStep((x) => floorIt(x, m.id, n))}
                    data-testid={`floor-${n}`}
                  >
                    {T.floorIt(n)}
                  </Button>
                ))}
              </div>
              <span className="text-xs text-muted">{T.floorItHint}</span>
            </div>
          ) : null}
        </div>
      )}
      <ConflictBox key={m.id} d={d} m={m} />
    </section>
  );
}

/* ---------- 簡易規則：輪到的人 ---------- */

export function SimpleTurn() {
  const d = useChase((s) => s.data);
  const toast = useToast();
  const m = mvpActor(d);
  const [useAlt, setUseAlt] = useState(false);
  const [shooting, setShooting] = useState(false);
  const [extra, setExtra] = useState('0');
  const [loss, setLoss] = useState('');
  const [reason, setReason] = useState('');
  const V = S.mvp;
  if (d.mvp.outcome || !m)
    return (
      <section className={box}>
        <p className="m-0 text-sm">{d.mvp.outcome || S.turn.over}</p>
      </section>
    );
  const spot = d.spots[m.at];
  const failed = d.mvp.failed?.id === m.id ? d.mvp.failed : null;
  const pushed = d.mvp.pushed?.id === m.id ? d.mvp.pushed : null;
  const ch = mvpChallenge(d, m, { bonus: Number(extra), shooting, useAlt });
  const value = ch ? checkValue(m, ch.check) : { value: null, standIn: false };
  const label = ch ? ch.check : '';
  const key = `mvp:${m.id}:${m.at}:${d.round}:${pushed ? 'p' : ''}`;
  const setSpot = (patch: { check?: string; alt?: string; level?: Difficulty }) =>
    edit((x) => {
      const s = x.spots[m.at];
      if (!s) return;
      if (patch.check !== undefined)
        s.check = Array.from(patch.check).slice(0, LIMITS.check).join('');
      if (patch.alt !== undefined) s.alt = Array.from(patch.alt).slice(0, LIMITS.check).join('');
      if (patch.level !== undefined) s.level = patch.level;
    });
  const record = (passed: boolean) => {
    if (!ch) {
      toast({ title: S.toast.noChallenge, tone: 'warning', replace: true });
      return;
    }
    doStep((x) =>
      mvpRoll(x, {
        check: ch.check,
        level: ch.level,
        bonus: ch.bonus,
        total: null,
        value: value.value,
        passed,
      }),
    );
    setShooting(false);
    setExtra('0');
    setUseAlt(false);
  };
  return (
    <section
      className={`${box} border-accent`}
      aria-labelledby="chase-mvp-title"
      data-testid="turn-panel"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id="chase-mvp-title" className="m-0 text-base font-semibold">
          {S.turn.title(m.name)}
        </h2>
        <span className="text-sm tabular-nums" data-testid="mvp-left">
          {S.member.stat.mvp} {m.mvp}・{S.member.stat.at} {m.at + 1}
          {m.luck !== null ? `・${S.member.stat.luck} ${m.luck}` : ''}
        </span>
      </div>
      {failed ? (
        <div
          className="flex flex-col gap-2 rounded-md border border-danger bg-danger-soft p-2"
          data-testid="failed"
        >
          <strong className="text-sm">
            {V.failedTitle(m.name, S.check.mvpLabel(failed.check, failed.level))}
            {V.failedRoll(failed.total, failed.target)}
          </strong>
          <div className="flex flex-wrap items-end gap-2">
            <Button
              icon={<Dices />}
              onClick={() => doStep((x) => mvpLose(x, null))}
              data-testid="lose-roll"
            >
              {V.loseRoll}
            </Button>
            <Field label={V.loseValue}>
              <NativeNumberInput className="w-20" value={loss} min={0} max={6} onChange={setLoss} />
            </Field>
            <Button
              disabled={!loss.trim()}
              onClick={() => {
                doStep((x) => mvpLose(x, Math.max(0, Math.round(Number(loss)) || 0)));
                setLoss('');
              }}
              data-testid="lose-fill"
            >
              {V.loseFill}
            </Button>
          </div>
          {failed.luck !== null ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                disabled={m.luck !== null && m.luck < failed.luck}
                onClick={() => doStep((x) => mvpLuck(x))}
                data-testid="spend-luck"
              >
                {V.luck(failed.luck)}
              </Button>
              <span className="text-xs text-muted">
                {m.luck !== null && m.luck < failed.luck ? V.luckShort : V.luckHave(m.luck)}
              </span>
            </div>
          ) : (
            <span className="text-xs text-muted">{V.noLuck}</span>
          )}
          {failed.canPush ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="danger" onClick={() => doStep((x) => mvpPush(x))} data-testid="push">
                {V.push}
              </Button>
              <span className="text-xs text-muted">{V.pushHint}</span>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {pushed ? (
            <div className="rounded-md border border-danger p-2 text-sm">
              <strong>{V.pushedTitle(S.check.mvpLabel(pushed.check, pushed.level))}</strong>
              <p className="m-0 text-xs text-muted">{V.pushedHint}</p>
            </div>
          ) : (
            <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
              <legend className="mb-1 text-sm font-medium">{V.challenge}</legend>
              <FieldRow columns={2}>
                <Field label={S.spot.check}>
                  <TextInput
                    value={spot?.check ?? ''}
                    maxLength={LIMITS.check}
                    placeholder={S.spot.checkHint}
                    onFocus={g.begin}
                    onBlur={g.commit}
                    onChange={(e) => setSpot({ check: e.target.value })}
                    data-testid="mvp-check"
                  />
                </Field>
                <Field label={S.spot.alt}>
                  <TextInput
                    value={spot?.alt ?? ''}
                    maxLength={LIMITS.check}
                    onFocus={g.begin}
                    onBlur={g.commit}
                    onChange={(e) => setSpot({ alt: e.target.value })}
                  />
                </Field>
              </FieldRow>
              <Segmented<Difficulty>
                size="sm"
                aria-label={S.spot.level}
                value={spot?.level ?? 'regular'}
                onValueChange={(level) => setSpot({ level })}
                options={DIFFICULTY_LIST.map((x) => ({ value: x, label: S.level[x] }))}
              />
              {spot?.alt.trim() ? (
                <Checkbox
                  checked={useAlt}
                  onCheckedChange={setUseAlt}
                  label={`${V.useAlt}：${spot.alt}`}
                />
              ) : null}
              <div className="flex flex-wrap items-center gap-3">
                <Checkbox checked={shooting} onCheckedChange={setShooting} label={V.shooting} />
                <Segmented<string>
                  size="sm"
                  aria-label={V.extraBonus}
                  value={extra}
                  onValueChange={setExtra}
                  options={['-2', '-1', '0', '1', '2'].map((v) => ({
                    value: v,
                    label: S.roll.bonusOptions[v],
                  }))}
                />
              </div>
              {m.nextPenalty ? (
                <span className="text-xs text-warning">{V.nextPenalty(m.nextPenalty)}</span>
              ) : null}
            </fieldset>
          )}
          {ch ? (
            <RollBox
              key={`${key}:${ch.check}:${ch.level}:${ch.bonus}`}
              hintKey={key}
              who={m.name}
              pc={m.pc}
              label={label}
              need={ch.level}
              bonus={ch.bonus}
              defaultTarget={value.value}
              note={
                value.standIn
                  ? S.roll.standIn(S.tier[m.tier])
                  : value.value === null
                    ? S.roll.noValue
                    : undefined
              }
              apply={(x, r, target) => {
                mvpRoll(x, {
                  check: ch.check,
                  level: ch.level,
                  bonus: ch.bonus,
                  total: r.value,
                  value: target,
                  passed: r.pass,
                });
              }}
              testId="mvp-roll"
            />
          ) : (
            <span className="text-xs text-warning">{S.toast.noChallenge}</span>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => record(true)} data-testid="mvp-pass">
              {S.turn.pass}
            </Button>
            <Button onClick={() => record(false)} data-testid="mvp-fail">
              {S.turn.fail}
            </Button>
          </div>
          {!pushed ? (
            <div className="flex flex-wrap items-end gap-2 border-t border-border pt-2">
              <Field label={V.skip} className="min-w-0 flex-1">
                <TextInput
                  value={reason}
                  maxLength={60}
                  placeholder={V.skipPlaceholder}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
              <Button
                onClick={() => {
                  doStep((x) => mvpSkip(x, reason));
                  setReason('');
                }}
                data-testid="mvp-skip"
              >
                {V.skip}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
