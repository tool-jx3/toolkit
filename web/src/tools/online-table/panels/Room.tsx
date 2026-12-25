/** 房間：在場的人、自己、房間設定、紀錄與存檔 */
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  LogOut,
  Plus,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { downloadBytes, downloadText, safeFileName } from '@/core/files';
import { roomBase } from '@/core/peer';
import {
  Button,
  Checkbox,
  ColorField,
  Field,
  FieldRow,
  IconButton,
  MenuButton,
  NumberInput,
  Section,
  TextInput,
  useConfirm,
  useToast,
} from '@/ui';
import { logHtml, logText } from '../ccfolia';
import { uid } from '../chance';
import { MAIN_TAB, type Role } from '../model';
import { Avatar } from '../picture';
import {
  act,
  forgive,
  hasPassword,
  outsideCount,
  packRoom,
  setPassword,
  undo,
  useIsGm,
  useMe,
  useSave,
  useSession,
} from '../session';
import { S } from '../strings';
import { setPrefs, usePrefs } from '../ui';
import { Panel, SystemPicker } from './common';

export function RoomPanel({ onLeave }: { onLeave: () => void }) {
  const gm = useIsGm();
  const { host, canUndo } = useSession();
  return (
    <Panel data-testid="room-panel">
      <Members />
      <Section title="我" defaultOpen persistKey="online-table:me">
        <Myself />
      </Section>
      {gm ? <RoomSettings /> : null}
      <Section title="紀錄與存檔" defaultOpen persistKey="online-table:save">
        <Records />
        {host ? (
          <Button
            icon={<Undo2 />}
            className="self-start"
            disabled={!canUndo}
            onClick={undo}
            data-testid="undo"
          >
            回到桌面的上一步
          </Button>
        ) : null}
      </Section>
      <Button icon={<LogOut />} className="self-start" onClick={onLeave} data-testid="leave">
        {host ? '關掉房間（內容會留著）' : '離開房間'}
      </Button>
    </Panel>
  );
}

function Members() {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const gm = useIsGm();
  const confirm = useConfirm();
  const isHost = useSession((s) => s.host);
  const list = Object.values(t.members).sort(
    (a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, 'zh-Hant'),
  );
  const roles: Role[] = ['gm', 'player', 'watch'];
  return (
    <Section
      title="在場的人"
      defaultOpen
      persistKey="online-table:members"
      summary={`${list.filter((m) => m.online).length} 人`}
    >
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="members">
        {list.map((m) => (
          <li key={m.id} className="flex items-center gap-2">
            <Avatar image="" name={m.name} color={m.color} size={28} />
            <span className="min-w-0 flex-1 truncate">
              {m.name}
              {m.id === me.id ? '（我）' : ''}
              <span className="text-sm text-muted">
                　{S.roles[m.role]}
                {m.online ? '' : '・不在'}
              </span>
            </span>
            {gm && m.id !== me.id ? (
              <MenuButton
                label="管理"
                size="sm"
                variant="ghost"
                align="end"
                items={[
                  ...roles
                    .filter((r) => r !== m.role)
                    .map((r) => ({
                      label: `換成${S.roles[r]}`,
                      onSelect: () => act({ k: 'role', id: m.id, role: r }),
                    })),
                  {
                    label: m.online ? '請對方離開' : '從名單拿掉',
                    onSelect: async () => {
                      const what = m.online
                        ? '對方會馬上斷線，之後也不能再進這間房間。想讓對方回來，請開房的人到「房間設定」按「讓請出去的人回來」。'
                        : '對方的棋子會留著。';
                      if (
                        await confirm({
                          title: `${m.online ? '請' : '拿掉'}「${m.name}」${m.online ? '離開' : ''}？`,
                          description: what,
                          confirmLabel: m.online ? '請離開' : '拿掉',
                          danger: true,
                        })
                      )
                        act({ k: 'forget', id: m.id });
                    },
                  },
                ]}
              />
            ) : null}
          </li>
        ))}
      </ul>
      {isHost ? null : <p className="m-0 text-sm text-muted">{S.privacy[1]}</p>}
    </Section>
  );
}

function Myself() {
  const me = useMe();
  const prefs = usePrefs();
  const [name, setName] = useState(me.name);
  const save = (v: { name?: string; color?: string }) => {
    const next = { name: (v.name ?? me.name).trim() || me.name, color: v.color ?? me.color };
    act({ k: 'me', ...next });
    setPrefs(next);
  };
  return (
    <>
      <FieldRow columns={2}>
        <Field label="名字">
          <TextInput
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name !== me.name && save({ name })}
          />
        </Field>
        <Field label="顏色">
          <ColorField value={me.color} onChange={(color) => save({ color })} />
        </Field>
      </FieldRow>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
        <Checkbox
          checked={prefs.snap}
          onCheckedChange={(snap) => setPrefs({ snap })}
          label="棋子對齊格子"
        />
        <Checkbox
          checked={prefs.stands}
          onCheckedChange={(stands) => setPrefs({ stands })}
          label="說話時顯示立繪"
        />
        <Checkbox
          checked={prefs.dice3d}
          onCheckedChange={(dice3d) => setPrefs({ dice3d })}
          label="滾立體骰子"
        />
        <Checkbox
          checked={prefs.cursors}
          onCheckedChange={(cursors) => setPrefs({ cursors })}
          label="互相看得到游標"
        />
        <Checkbox
          checked={prefs.sound}
          onCheckedChange={(sound) => setPrefs({ sound })}
          label="播聲音"
        />
      </div>
    </>
  );
}

function RoomSettings() {
  const { room } = useSession((s) => s.tables.meta);
  const tabs = useSession((s) => s.tables.tabs);
  const host = useSession((s) => s.host);
  const [name, setName] = useState(room.name);
  const [unit, setUnit] = useState(room.unitName);
  const [pass, setPass] = useState('');
  const [locked, setLocked] = useState(hasPassword);
  const outside = useSession(outsideCount);
  const toast = useToast();
  const confirm = useConfirm();
  const set = (v: Record<string, unknown>) => act({ k: 'meta', id: 'room', v });
  const list = Object.values(tabs).sort((a, b) => a.order - b.order);
  const swap = (i: number, j: number) => {
    const order = list.map((t) => t.id);
    [order[i], order[j]] = [order[j]!, order[i]!];
    order.forEach((id, n) => {
      if (tabs[id]!.order !== n) act({ k: 'put', table: 'tabs', id, v: { order: n } });
    });
  };
  return (
    <>
      <Section title="房間設定" defaultOpen persistKey="online-table:room">
        <Field label="房間的名字">
          <TextInput
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() && name !== room.name && set({ name: name.trim() })}
          />
        </Field>
        <Field label="規則系統">
          <SystemPicker value={room.system} onChange={(system) => set({ system })} />
        </Field>
        <FieldRow columns={2}>
          <Field label="一格代表">
            <NumberInput
              value={room.unit}
              min={0.1}
              max={1000}
              step={0.5}
              precision={2}
              onChange={() => {}}
              onCommit={(v) => set({ unit: v })}
            />
          </Field>
          <Field label="單位">
            <TextInput
              value={unit}
              maxLength={8}
              onChange={(e) => setUnit(e.target.value)}
              onBlur={() => unit !== room.unitName && set({ unitName: unit })}
            />
          </Field>
        </FieldRow>
        <Checkbox
          checked={room.freePieces}
          onCheckedChange={(freePieces) => set({ freePieces })}
          label="玩家可以動所有的棋子（關掉時只能動自己的）"
        />
        <Checkbox
          checked={room.freeAdd}
          onCheckedChange={(freeAdd) => set({ freeAdd })}
          label="玩家可以加棋子、範圍、牌子，也可以畫線"
        />
        <Checkbox
          checked={room.watch}
          onCheckedChange={(watch) => set({ watch })}
          label="觀眾可以進來"
        />
        {host ? (
          <Field
            label={locked ? '換密碼' : '設密碼'}
            hint={locked ? '空白就是拿掉密碼' : '進房間要輸入'}
          >
            <div className="flex gap-1.5">
              <TextInput
                className="min-w-0 flex-1"
                autoComplete="off"
                value={pass}
                maxLength={40}
                onChange={(e) => setPass(e.target.value)}
              />
              <Button
                disabled={!pass && !locked}
                onClick={async () => {
                  await setPassword(pass);
                  setLocked(hasPassword());
                  setPass('');
                  toast({ title: pass ? '密碼設好了' : '密碼拿掉了', tone: 'success' });
                }}
              >
                {pass || !locked ? '設定' : '拿掉'}
              </Button>
            </div>
          </Field>
        ) : null}
        {outside ? (
          <Button
            className="self-start"
            data-testid="forgive"
            onClick={() => {
              forgive();
              toast({ title: '請出去的人可以再進來了', tone: 'success' });
            }}
          >
            讓請出去的人回來（{outside} 人）
          </Button>
        ) : null}
      </Section>
      <Section
        title="聊天分頁"
        defaultOpen={false}
        persistKey="online-table:tabs"
        summary={`${list.length} 個`}
      >
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {list.map((t, i) => (
            <li key={t.id} className="flex flex-wrap items-center gap-1.5">
              <TabName id={t.id} name={t.name} />
              <IconButton
                label={`「${t.name}」往前`}
                icon={<ChevronUp />}
                size="sm"
                variant="ghost"
                disabled={i === 0}
                onClick={() => swap(i, i - 1)}
              />
              <IconButton
                label={`「${t.name}」往後`}
                icon={<ChevronDown />}
                size="sm"
                variant="ghost"
                disabled={i === list.length - 1}
                onClick={() => swap(i, i + 1)}
              />
              <IconButton
                label={`刪掉「${t.name}」`}
                icon={<Trash2 />}
                size="sm"
                variant="ghost"
                disabled={t.id === MAIN_TAB}
                onClick={async () => {
                  if (
                    await confirm({
                      title: `刪掉分頁「${t.name}」？`,
                      description: '裡面的對話會一起刪掉。',
                      confirmLabel: '刪掉',
                      danger: true,
                    })
                  )
                    act({ k: 'del', table: 'tabs', id: t.id });
                }}
              />
              <Checkbox
                checked={t.open}
                onCheckedChange={(open) => act({ k: 'put', table: 'tabs', id: t.id, v: { open } })}
                label="觀眾可以說話"
              />
            </li>
          ))}
        </ul>
        <Button
          size="sm"
          icon={<Plus />}
          className="self-start"
          onClick={() =>
            act({
              k: 'put',
              table: 'tabs',
              id: uid(),
              v: { name: `分頁 ${list.length + 1}`, order: list.length },
            })
          }
        >
          加分頁
        </Button>
      </Section>
    </>
  );
}
function TabName({ id, name }: { id: string; name: string }) {
  const [v, setV] = useState(name);
  return (
    <TextInput
      className="min-w-0 flex-1"
      aria-label="分頁的名字"
      value={v}
      maxLength={20}
      onChange={(e) => setV(e.target.value)}
      onBlur={() =>
        v.trim() && v !== name && act({ k: 'put', table: 'tabs', id, v: { name: v.trim() } })
      }
    />
  );
}

function Records() {
  const t = useSession((s) => s.tables);
  const host = useSession((s) => s.host);
  const roomId = useSession((s) => s.roomId);
  const saved = useSave();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const file = safeFileName(t.meta.room.name || '跑團房間');
  const list = () => Object.values(t.messages).sort((a, b) => a.n - b.n);
  const none = Object.keys(t.messages).length === 0;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<Download />}
          disabled={none}
          onClick={() => downloadText(logHtml(t, list()), `${file}-紀錄.html`, 'text/html')}
          data-testid="log-html"
        >
          聊天紀錄（HTML）
        </Button>
        <Button
          icon={<FileText />}
          disabled={none}
          onClick={() => downloadText(logText(t, list()), `${file}-紀錄.txt`)}
        >
          純文字
        </Button>
      </div>
      <p className="m-0 text-sm text-muted">
        HTML 和 CCFOLIA 的紀錄同一種格式，本站讀紀錄的工具都打得開。別人的密語與祕密擲骰不在裡面（GM
        的有）。
      </p>
      {host ? (
        <>
          <Button
            icon={<Save />}
            loading={busy}
            className="self-start"
            onClick={async () => {
              setBusy(true);
              const out = await packRoom(roomBase(roomId)).catch(() => null);
              setBusy(false);
              if (out) downloadBytes(out.bytes, `${file}.zip`, 'application/zip');
              else toast({ title: '房間檔做不出來，再試一次', tone: 'danger' });
            }}
            data-testid="save-room"
          >
            存成房間檔
          </Button>
          <p className="m-0 text-sm text-muted">
            {saved.error ||
              (saved.at
                ? `已自動存在這個瀏覽器（${new Date(saved.at).toLocaleTimeString('zh-TW', { hour12: false })}）。`
                : '內容會自動存在這個瀏覽器。')}
            房間檔含圖片與音樂，換電腦時用。
          </p>
        </>
      ) : null}
    </>
  );
}
