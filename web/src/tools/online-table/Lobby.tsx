/** 大廳：開房間、我的房間、用連結加入；門口：取名字、密碼、玩家或觀眾 */
import { DoorOpen, FolderOpen, Play, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { downloadBytes, readAsBytes, safeFileName } from '@/core/files';
import { isRoomId } from '@/core/peer';
import {
  Button,
  Checkbox,
  ColorField,
  Field,
  FieldRow,
  FileDrop,
  IconButton,
  Notice,
  Section,
  Segmented,
  TextInput,
  useConfirm,
  useToast,
} from '@/ui';
import { emptyTables } from './model';
import { Empty, SystemPicker } from './panels/common';
import { sampleTables } from './sample';
import {
  createRoom,
  enter,
  knock,
  leave,
  listRooms,
  openSaved,
  packRoom,
  type RoomCard,
  removeRoom,
  unpackRoom,
  useSession,
} from './session';
import { S } from './strings';
import { setPrefs, usePrefs } from './ui';

/** 貼上的連結或房號 → 房號 */
export function readInvite(text: string): string {
  const v = text.trim();
  const m = /#room=([^&\s]+)/.exec(v);
  let id = m ? m[1]! : v;
  try {
    id = decodeURIComponent(id);
  } catch {
    /* 照原樣 */
  }
  return isRoomId(id) ? id : '';
}
const NAMES = ['路過的冒險者', '新來的', '拿著骰子的人'];

function MeFields({ what }: { what: string }) {
  const { name, color } = usePrefs();
  return (
    <FieldRow columns={2}>
      <Field label={what}>
        <TextInput
          value={name}
          maxLength={20}
          placeholder={NAMES[0]}
          autoComplete="nickname"
          onChange={(e) => setPrefs({ name: e.target.value })}
          data-testid="my-name"
        />
      </Field>
      <Field label="顏色">
        <ColorField value={color} onChange={(v) => setPrefs({ color: v })} />
      </Field>
    </FieldRow>
  );
}
const meNow = (fallback: string) => {
  const { name, color } = usePrefs.getState();
  return { name: name.trim() || fallback, color };
};

export function Lobby() {
  const toast = useToast();
  const confirm = useConfirm();
  const [rooms, setRooms] = useState<RoomCard[] | null>(null);
  const [name, setName] = useState('');
  const [system, setSystem] = useState('DiceBot');
  const [pass, setPass] = useState('');
  const [sample, setSample] = useState(false);
  const [busy, setBusy] = useState('');
  const [link, setLink] = useState('');
  const [turn, setTurn] = useState({ urls: '', username: '', credential: '' });
  const recent = usePrefs((s) => s.recent);
  const refresh = useCallback(() => void listRooms().then(setRooms), []);
  useEffect(refresh, [refresh]);
  const run = async (key: string, job: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await job();
    } catch (e) {
      toast({
        title:
          e instanceof Error && /[\u4e00-\u9fff]/.test(e.message) ? e.message : '打不開，再試一次',
        tone: 'danger',
      });
    } finally {
      setBusy('');
    }
  };
  const servers = () =>
    /^turns?:\S+/.test(turn.urls.trim()) ? [{ ...turn, urls: turn.urls.trim() }] : undefined;
  const target = readInvite(link);
  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <section
        className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4"
        aria-label="開房間"
      >
        <h2 className="m-0 text-lg font-bold">開房間（當 GM）</h2>
        <MeFields what="你的名字" />
        <Field label="房間的名字">
          <TextInput
            value={name}
            maxLength={40}
            placeholder="週五晚上的團"
            onChange={(e) => setName(e.target.value)}
            data-testid="room-name"
          />
        </Field>
        <Field label="規則系統" hint="擲骰指令用，之後可以換">
          <SystemPicker value={system} onChange={setSystem} />
        </Field>
        <Checkbox
          checked={sample}
          onCheckedChange={setSample}
          label="先放一個範例戰鬥（地城、棋子、遮罩），看看怎麼用"
        />
        <Section title="密碼與連線" defaultOpen={false} persistKey="online-table:open">
          <Field label="密碼" hint="空白就不用密碼">
            <TextInput
              value={pass}
              maxLength={40}
              autoComplete="off"
              onChange={(e) => setPass(e.target.value)}
              data-testid="room-pass"
            />
          </Field>
          <Field
            label="TURN 伺服器"
            hint="有自己的才填。被公司或學校網路擋住的人可以靠它連上，只用這一次、不會記住"
          >
            <TextInput
              value={turn.urls}
              placeholder="turn:example.com:3478"
              autoComplete="off"
              onChange={(e) => setTurn({ ...turn, urls: e.target.value })}
            />
          </Field>
          {turn.urls ? (
            <FieldRow columns={2}>
              <Field label="帳號">
                <TextInput
                  value={turn.username}
                  autoComplete="off"
                  onChange={(e) => setTurn({ ...turn, username: e.target.value })}
                />
              </Field>
              <Field label="密碼">
                <TextInput
                  type="password"
                  value={turn.credential}
                  autoComplete="off"
                  onChange={(e) => setTurn({ ...turn, credential: e.target.value })}
                />
              </Field>
            </FieldRow>
          ) : null}
        </Section>
        <Button
          variant="primary"
          size="lg"
          icon={<DoorOpen />}
          loading={busy === 'new'}
          onClick={() =>
            void run('new', () => {
              const title = name.trim() || '跑團房間';
              return createRoom(sample ? sampleTables(title, system) : emptyTables(title, system), {
                me: meNow('GM'),
                pass,
                turn: servers(),
              });
            })
          }
          data-testid="create-room"
        >
          開房間
        </Button>
        <ul className="m-0 flex flex-col gap-1 pl-5 text-sm text-text-muted">
          {S.privacy.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <div className="flex min-w-0 flex-col gap-4">
        <section
          className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4"
          aria-label="加入房間"
        >
          <h2 className="m-0 text-lg font-bold">加入別人的房間</h2>
          <form
            className="flex items-end gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (target) goTo(target);
            }}
          >
            <Field
              label="GM 給的連結"
              className="min-w-0 flex-1"
              error={link.trim() && !target ? '這不是邀請連結，請把整個網址貼上來' : undefined}
            >
              <TextInput
                value={link}
                placeholder="貼上邀請連結"
                onChange={(e) => setLink(e.target.value)}
                data-testid="invite-link"
              />
            </Field>
            <Button type="submit" variant="primary" disabled={!target}>
              去敲門
            </Button>
          </form>
          {recent.length ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm text-text-muted">最近去過</span>
              {recent.map((r) => (
                <Button key={r.id} size="sm" onClick={() => goTo(r.id)}>
                  {r.name}
                </Button>
              ))}
            </div>
          ) : null}
        </section>
        <section
          className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4"
          aria-label="我的房間"
          data-testid="my-rooms"
        >
          <h2 className="m-0 text-lg font-bold">我的房間</h2>
          {rooms?.length === 0 ? <Empty>你開過的房間會留在這裡，下次可以接著跑。</Empty> : null}
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {rooms?.map((r) => (
              <li
                key={r.base}
                className="flex items-center gap-1.5 rounded-sm border border-border bg-surface-2 p-2"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{r.name}</span>
                  <span className="block truncate text-xs text-text-muted">
                    {new Date(r.at).toLocaleString('zh-TW', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      hour12: false,
                    })}
                    ・{r.pieces} 個棋子・{r.messages} 則對話
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Play />}
                  loading={busy === r.base}
                  onClick={() =>
                    void run(r.base, () => openSaved(r.base, { me: meNow('GM'), turn: servers() }))
                  }
                >
                  打開
                </Button>
                <IconButton
                  label={`把「${r.name}」存成房間檔`}
                  icon={<Save />}
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void run('', async () => {
                      const out = await packRoom(r.base);
                      if (out)
                        downloadBytes(
                          out.bytes,
                          `${safeFileName(out.name || '跑團房間')}.zip`,
                          'application/zip',
                        );
                    })
                  }
                />
                <IconButton
                  label={`刪掉「${r.name}」`}
                  icon={<Trash2 />}
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    if (
                      !(await confirm({
                        title: `刪掉房間「${r.name}」？`,
                        description: '棋子、對話、筆記都會不見，救不回來。',
                        confirmLabel: '刪掉',
                        danger: true,
                      }))
                    )
                      return;
                    await removeRoom(r.base);
                    refresh();
                  }}
                />
              </li>
            ))}
          </ul>
          <FileDrop
            compact
            accept=".zip"
            paste="off"
            mine={false}
            icon={<FolderOpen />}
            label="打開房間檔（ZIP）"
            onFiles={(files) =>
              void run('file', async () => {
                await unpackRoom(await readAsBytes(files[0]!));
                refresh();
                toast({ title: '房間放進「我的房間」了', tone: 'success' });
              })
            }
          />
        </section>
      </div>
    </div>
  );
}

/** 去某間房間門口；網址跟著換，重新整理時還在同一間 */
export function goTo(id: string): void {
  history.replaceState(null, '', `#room=${id}`);
  void knock(id);
}
export function goHome(): void {
  history.replaceState(null, '', location.pathname + location.search);
  leave();
}

export function Doorway() {
  const { door, no, blocked } = useSession();
  const [pass, setPass] = useState('');
  const [role, setRole] = useState<'player' | 'watch'>('player');
  const [sent, setSent] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (no) setSent(false);
  }, [no]);
  useEffect(() => {
    if (door) return;
    const timer = setTimeout(() => setSlow(true), 20000);
    return () => clearTimeout(timer);
  }, [door]);
  if (!door || no === 'kicked')
    return (
      <section
        className="mx-auto flex w-full max-w-md flex-col gap-3 rounded-lg border border-border bg-surface p-5 text-center"
        data-testid="door"
      >
        <h2 className="m-0 text-lg font-bold" aria-live="polite">
          {no === 'kicked' ? S.no.kicked : '正在找房間…'}
        </h2>
        {no === 'kicked' ? null : blocked ? (
          <Notice tone="warning">
            找到 GM 了，但你們的網路連不起來。換一個網路再試（例如改用手機熱點），或請 GM 換一個。
          </Notice>
        ) : slow ? (
          <Notice tone="info">
            還沒找到。請 GM 確認房間的頁面還開著；開著的話等一下就會自己連上，不用重新整理。
          </Notice>
        ) : (
          <p className="m-0 text-text-muted">通常幾秒就會連上。GM 的房間頁面要開著。</p>
        )}
        <Button onClick={goHome} className="self-center">
          回大廳
        </Button>
      </section>
    );
  return (
    <form
      className="mx-auto flex w-full max-w-md flex-col gap-3 rounded-lg border border-border bg-surface p-5"
      data-testid="door"
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
        enter({ ...meNow(NAMES[0]!), role, pass });
      }}
    >
      <h2 className="m-0 text-lg font-bold">{door.room}</h2>
      <MeFields what="你的名字" />
      {door.watch ? (
        <Field label="身分">
          <Segmented
            value={role}
            onValueChange={setRole}
            options={[
              { value: 'player', label: '玩家' },
              { value: 'watch', label: '觀眾（只看）' },
            ]}
          />
        </Field>
      ) : null}
      {door.lock ? (
        <Field label="密碼" error={no === 'pass' ? S.no.pass : undefined}>
          <TextInput
            value={pass}
            autoComplete="off"
            onChange={(e) => setPass(e.target.value)}
            data-testid="door-pass"
          />
        </Field>
      ) : null}
      {no && no !== 'pass' ? <Notice tone="danger">{S.no[no]}</Notice> : null}
      {door.full && no !== 'full' ? <Notice tone="warning">{S.no.full}</Notice> : null}
      <p className="m-0 text-sm text-text-muted">{S.privacy[1]}</p>
      <div className="flex gap-2">
        <Button
          type="submit"
          variant="primary"
          icon={<DoorOpen />}
          loading={sent}
          className="flex-1"
          data-testid="enter"
        >
          進房間
        </Button>
        <Button onClick={goHome}>回大廳</Button>
      </div>
    </form>
  );
}
