/**
 * 按鈕與快捷鍵的動作：一個按鈕＝一步復原（store 的 act），兩種規則的分派、通知、檔案、日誌的文字。
 */
import { copyText, decodeText, downloadText, readAsBytes, safeFileName } from '@/core/files';
import type { ChoiceOptions, ConfirmOptions, ToastOptions } from '@/ui';
import { exampleChase } from './examples';
import { partyFile, prepFile, prepMembers, type ReadError, readChaseFile } from './files';
import {
  blankChase,
  type ChaseData,
  initialMvp,
  initialStd,
  LIMITS,
  type Member,
  type Mode,
  makeId,
  memberFrom,
  type Profile,
  profileOf,
  type Side,
  spotLabel,
} from './model';
import { say } from './rolls';
import { mvpActor, mvpBegin, mvpEnlist, mvpInit, mvpRestart, mvpWithdraw } from './simple';
import {
  canLaunch,
  enlist,
  findMember,
  isRider,
  launch,
  nextRound,
  obstacleAhead,
  stepForward,
  whoseTurn,
  withdraw,
} from './standard';
import { data, doStep } from './store';
import { S } from './strings';

export type Toast = (o: ToastOptions) => void;
export type Choose = (o: ChoiceOptions) => Promise<string | null>;
export type Confirm = (o: ConfirmOptions) => Promise<boolean>;

/* ---------- 參與者 ---------- */

/** 準備中把人加進來（兩種規則）；回傳加了幾個 */
export function addProfiles(list: readonly Profile[], side: Side, toast?: Toast): number {
  const room = LIMITS.members - data().members.length;
  if (room <= 0) {
    toast?.({ title: S.toast.membersFull(LIMITS.members), tone: 'warning' });
    return 0;
  }
  const take = list.slice(0, room);
  doStep((d) => {
    for (const p of take) {
      const m = memberFrom(p, side);
      if (d.mode === 'simple') mvpEnlist(d, m);
      else enlist(d, m);
    }
  });
  if (take.length)
    toast?.({
      title: S.toast.added(
        take.map((p) => p.name),
        side,
      ),
      tone: 'success',
    });
  if (take.length < list.length)
    toast?.({ title: S.toast.membersFull(LIMITS.members), tone: 'warning' });
  return take.length;
}

export function removeMember(id: string): void {
  doStep((d) => {
    if (d.mode === 'simple') mvpWithdraw(d, id);
    else withdraw(d, id);
  });
}

/** 換規則（只在準備中）：簡易規則的移動點數照 MOV 重算 */
export function setMode(mode: Mode): void {
  doStep((d) => {
    if (d.round || d.mode === mode) return;
    d.mode = mode;
    for (const m of d.members) {
      if (mode === 'simple') mvpInit(m);
      else {
        m.status = 'active';
        m.at = 0;
      }
    }
    say(d, S.log.mode(S.mode[mode]));
  });
}

/** 標準規則回到準備中：被甩開的追的人回到名單，速度檢定、行動、欠下的行動清掉 */
export function backToSetup(d: ChaseData): void {
  d.members.push(...d.std.benched);
  for (const m of d.members) {
    m.speedResult = null;
    m.actions = 0;
    m.debt = 0;
    m.pedal = 0;
    m.pedalPenalty = 0;
    m.navigated = false;
    m.riderAction = false;
    m.at = 0;
  }
  const keep = { range: d.std.range, startAt: d.std.startAt };
  d.std = { ...initialStd(), ...keep };
  d.round = 0;
  d.over = false;
  say(d, S.log.backToSetup);
}

export function rewindChase(): void {
  doStep((d) => {
    if (d.mode === 'simple') mvpRestart(d);
    else backToSetup(d);
  });
}

/* ---------- 進行 ---------- */

export function doLaunch(toast: Toast): void {
  if (!canLaunch(data())) {
    toast({ title: S.toast.cantLaunch, tone: 'warning', replace: true });
    return;
  }
  doStep((d) => launch(d));
  const d = data();
  if (d.std.escaped.length)
    toast({
      title: S.toast.escaped(d.std.escaped.map((id) => findMember(d, id)?.name ?? id)),
      tone: 'warning',
    });
}

export function doBegin(toast: Toast): void {
  const ok = doStep((d) => mvpBegin(d));
  if (!ok) toast({ title: S.toast.cantBegin, tone: 'warning', replace: true });
}

export function doEndRound(): void {
  doStep((d) => nextRound(d));
}

/** 快捷鍵 m：輪到的人移動（前面沒有險境、還有移動行動時） */
export function doMoveCurrent(): boolean {
  const d = data();
  if (d.mode !== 'standard') return false;
  const m = whoseTurn(d);
  if (!m || isRider(m) || m.actions <= 0 || m.pedal > 0 || obstacleAhead(d, m)) return false;
  doStep((dd) => stepForward(dd, m.id));
  return true;
}

/** 現在輪到的人（兩種規則） */
export function currentActor(d: ChaseData): Member | null {
  return d.mode === 'simple' ? mvpActor(d) : whoseTurn(d);
}

/* ---------- 卡庫 ---------- */

export function saveToLibrary(id: string, toast: Toast): void {
  const d = data();
  const m = findMember(d, id) ?? d.std.benched.find((x) => x.id === id);
  if (!m) return;
  if (d.library.length >= LIMITS.library) {
    toast({ title: S.toast.libraryFull(LIMITS.library), tone: 'warning' });
    return;
  }
  doStep((dd) => {
    dd.library.push({ ...profileOf(m), id: makeId('c') });
  });
  toast({ title: S.toast.addedToLibrary(m.name), tone: 'success', replace: true });
}

/* ---------- 新的追逐、範例 ---------- */

/** 新的追逐：參與者、地點、日誌清空，卡庫留著（可以復原） */
export function beginBlankChase(toast: Toast): void {
  doStep((d) => {
    const next = blankChase(d.library);
    next.mode = d.mode;
    Object.assign(d, next);
  });
  toast({ title: S.toast.newChase, tone: 'success', replace: true });
}

/** 載入範例的追逐（卡庫留著、範例的卡不在時加回來） */
export function loadExample(toast: Toast): void {
  doStep((d) => {
    const ex = exampleChase();
    const library = [...d.library];
    for (const c of ex.library)
      if (!library.some((x) => x.id === c.id) && library.length < LIMITS.library) library.push(c);
    Object.assign(d, { ...ex, library });
  });
  toast({ title: S.toast.example, tone: 'success', replace: true });
}

/* ---------- 日誌 ---------- */

/** 整份日誌的純文字（複製用）：每一行「第 N 輪｜…」 */
export function logText(d: ChaseData): string {
  const lines = [S.log.textHead(d.title, S.mode[d.mode])];
  for (const l of d.log) lines.push(`${S.log.roundLabel(l.round)}｜${l.text}`);
  return lines.join('\n');
}

export async function copyLog(toast: Toast): Promise<void> {
  const ok = await copyText(logText(data()));
  toast(
    ok
      ? { title: S.toast.logCopied, tone: 'success', replace: true }
      : { title: S.toast.copyFailed, tone: 'danger' },
  );
}

export async function copyCommand(cmd: string, toast: Toast): Promise<void> {
  const ok = await copyText(cmd);
  toast(
    ok
      ? { title: S.toast.cmdCopied(cmd), tone: 'success', replace: true }
      : { title: S.toast.copyFailed, tone: 'danger' },
  );
}

/* ---------- 準備檔與隊伍名單 ---------- */

const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
};

export function exportPrep(): string {
  const d = data();
  const name = `${safeFileName(S.files.prepName(d.title))}_${stamp()}.json`;
  downloadText(prepFile(d), name, 'application/json');
  return name;
}

export function exportParty(): string {
  const name = `${safeFileName(S.files.partyName)}_${stamp()}.json`;
  downloadText(partyFile(data()), name, 'application/json');
  return name;
}

export function readErrorText(error: ReadError, detail?: string): string {
  const e = (S.files.errors as Record<string, string | ((d: string) => string)>)[error];
  return typeof e === 'function' ? e(detail ?? '') : (e ?? S.files.errors.shape);
}

/**
 * 讀入準備檔或隊伍名單：準備檔取代目前的追逐（先確認；卡庫留著），隊伍名單先選加入哪一邊。
 * 壞檔、超過上限、比這一版新的檔不改任何東西，通知原因。
 */
export async function importChaseFile(
  file: File,
  confirm: Confirm,
  choose: Choose,
  toast: Toast,
): Promise<void> {
  const fail = (description: string) =>
    toast({ title: S.files.importFailed, description, tone: 'danger' });
  if (file.size > LIMITS.fileBytes) return fail(S.files.errors.big);
  let text: string;
  try {
    text = decodeText(await readAsBytes(file)).text;
  } catch {
    return fail(S.files.errors.read);
  }
  const r = readChaseFile(text);
  if (!r.ok) return fail(readErrorText(r.error, r.detail));
  if (r.kind === 'party') {
    if (!r.members.length) return fail(S.files.errors.emptyParty);
    const side = await choose({
      title: S.files.partyHow(r.members.length),
      description: S.files.partyHowDesc,
      choices: [
        { value: 'fleeing', label: S.side.fleeing },
        { value: 'pursuer', label: S.side.pursuer, variant: 'secondary' },
      ],
    });
    if (side !== 'fleeing' && side !== 'pursuer') return;
    const d = data();
    if (d.round) {
      toast({ title: S.files.partyRunning, tone: 'warning' });
      return;
    }
    const n = addProfiles(r.members, side);
    if (n)
      doStep((dd) =>
        say(
          dd,
          S.log.party(
            r.members.slice(0, n).map((p) => p.name),
            side,
          ),
        ),
      );
    toast({ title: S.files.partyAdded(n, side), tone: 'success' });
    return;
  }
  const ok = await confirm({
    title: S.files.prepConfirm(r.title || file.name),
    description: S.files.prepConfirmDesc(r.spots.length, r.npcs.length + r.pcs.length, r.source),
    confirmLabel: S.files.prepOk,
    danger: true,
  });
  if (!ok) return;
  doStep((d) => {
    const next = blankChase(d.library);
    next.mode = r.mode ?? d.mode;
    next.title = r.title || file.name.replace(/\.[^.]*$/, '').slice(0, LIMITS.title);
    next.spots = r.spots;
    next.members = prepMembers([...r.npcs, ...r.pcs]);
    if (next.mode === 'simple') for (const m of next.members) mvpInit(m);
    next.mvp = initialMvp();
    Object.assign(d, next);
    say(d, S.log.loaded(next.title));
  });
  toast({
    title: S.files.prepLoaded(r.spots.length, r.npcs.length + r.pcs.length),
    tone: 'success',
  });
}

/* ---------- 地點 ---------- */

export function spotName(d: ChaseData, i: number): string {
  return spotLabel(d.spots, i);
}
