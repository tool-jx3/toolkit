import {
  ClipboardPaste,
  Copy,
  LocateFixed,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Plus,
} from 'lucide-react';
import { useState } from 'react';
import { Button, cn, Dialog, IconButton, MenuButton, Notice, TextArea } from '@/ui';
import { CharacterPickButton } from '@/ui/CharacterPickButton';
import { copyPiece } from '../board/menus';
import { pieceFromCcfolia, pieceFromCharacter } from '../ccfolia';
import { uid } from '../chance';
import { addPicture } from '../files';
import { type Piece, PLACES, type Place, type Stat, TOOL_ID } from '../model';
import { Avatar } from '../picture';
import { mayAdd, mayEdit } from '../rights';
import { canSpeakAs } from '../say';
import { act, share, useMe, useSession } from '../session';
import { speakAs } from '../talk';
import { openDialog, useBoard } from '../ui';
import { Empty, Heading, Panel } from './common';

const PLACE_NAME: Record<Place, string> = { board: '桌面上', wait: '待機區', grave: '退場' };

export function PiecesPanel({ onChat }: { onChat: () => void }) {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const all = Object.values(t.pieces).sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
  return (
    <Panel>
      {mayAdd(t, me) ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Plus />}
            onClick={() => openDialog({ kind: 'edit', table: 'pieces', id: null })}
            data-testid="add-piece"
          >
            新增棋子
          </Button>
          <Button icon={<ClipboardPaste />} onClick={() => openDialog({ kind: 'import' })}>
            貼上 CCFOLIA 角色
          </Button>
          <CharacterPickButton
            tool={TOOL_ID}
            fills="名字、立繪、代表色、HP 與能力值"
            multiple
            onPick={async (c, file) => {
              const image = file ? await addPicture(file) : '';
              if (image) await share(image);
              const { camera } = useBoard.getState();
              act({
                k: 'put',
                table: 'pieces',
                id: uid(),
                v: {
                  ...pieceFromCharacter(c, image),
                  x: Math.round(camera.cx),
                  y: Math.round(camera.cy),
                  owner: me.role === 'gm' ? '' : me.id,
                },
              });
            }}
          />
        </div>
      ) : null}
      {PLACES.map((place) => {
        const list = all.filter((p) => p.place === place);
        if (list.length === 0)
          return place === 'board' ? <Empty key={place}>桌面上還沒有棋子。</Empty> : null;
        return (
          <section key={place} className="flex flex-col gap-1.5">
            <Heading count={list.length}>{PLACE_NAME[place]}</Heading>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
              {list.map((p) => (
                <PieceRow key={p.id} p={p} onChat={onChat} />
              ))}
            </ul>
          </section>
        );
      })}
    </Panel>
  );
}

function PieceRow({ p, onChat }: { p: Piece; onChat: () => void }) {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const picked = useBoard((s) => s.picked?.table === 'pieces' && s.picked.id === p.id);
  const edit = mayEdit(t, me, { table: 'pieces', id: p.id });
  const to = (place: Place) => () => act({ k: 'put', table: 'pieces', id: p.id, v: { place } });
  return (
    <li
      className={cn(
        'flex flex-col gap-1 rounded-sm border bg-surface-2 p-2',
        picked ? 'border-accent' : 'border-border',
      )}
      data-testid="piece-row"
    >
      <div className="flex items-center gap-2">
        <Avatar image={p.image} name={p.name} color={p.color} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{p.name}</span>
          <span className="block truncate text-xs text-muted">
            {[
              p.owner ? (t.members[p.owner]?.name ?? '離開的人') : '大家的',
              p.hidden ? '藏著' : '',
              ...p.marks,
            ]
              .filter(Boolean)
              .join('・')}
          </span>
        </span>
        {p.place === 'board' ? (
          <IconButton
            label={`在桌面上找${p.name}`}
            icon={<LocateFixed />}
            size="sm"
            variant="ghost"
            onClick={() =>
              useBoard.setState((s) => ({
                picked: { table: 'pieces', id: p.id },
                camera: { ...s.camera, cx: p.x + p.size / 2, cy: p.y + p.size / 2 },
              }))
            }
          />
        ) : null}
        {canSpeakAs(p, me) ? (
          <IconButton
            label={`用${p.name}說話`}
            icon={<MessageCircle />}
            size="sm"
            variant="ghost"
            onClick={() => {
              onChat();
              speakAs(p.id);
            }}
          />
        ) : null}
        {edit ? (
          <>
            <IconButton
              label={`編輯${p.name}`}
              icon={<Pencil />}
              size="sm"
              variant="ghost"
              onClick={() => openDialog({ kind: 'edit', table: 'pieces', id: p.id })}
            />
            <MenuButton
              label=""
              aria-label={`${p.name}的其他動作`}
              icon={<MoreHorizontal />}
              size="sm"
              variant="ghost"
              align="end"
              items={[
                ...(mayAdd(t, me)
                  ? [{ label: '複製一個', icon: <Copy />, onSelect: () => copyPiece(t, p.id) }]
                  : []),
                ...PLACES.filter((v) => v !== p.place).map((v) => ({
                  label: v === 'board' ? '放回桌面' : `收進${PLACE_NAME[v]}`,
                  onSelect: to(v),
                })),
                { label: '刪除', onSelect: () => act({ k: 'del', table: 'pieces', id: p.id }) },
              ]}
            />
          </>
        ) : null}
      </div>
      {p.stats.length ? (
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {p.stats.map((s) => (
            <StatEdit key={s.name} piece={p} s={s} disabled={!edit} />
          ))}
        </div>
      ) : null}
    </li>
  );
}

/** 數值：直接打新的，或打 -3、+5 加減 */
export function StatEdit({
  piece,
  s,
  disabled,
  bare,
}: {
  piece: Piece;
  s: Stat;
  disabled: boolean;
  bare?: boolean;
}) {
  const [text, setText] = useState<string | null>(null);
  const done = () => {
    const v = (text ?? '').trim().replace('＋', '+').replace('－', '-');
    setText(null);
    if (!v || !Number.isFinite(Number(v)) || v === String(s.now)) return;
    act({
      k: 'stat',
      id: piece.id,
      name: s.name,
      ...(/^[+-]/.test(v) ? { by: Number(v) } : { to: Number(v) }),
    });
  };
  return (
    <label className="flex items-center gap-1 text-sm" title="直接打新的數字，或打 -3、+5 加減">
      {bare ? null : <span className="max-w-20 truncate">{s.name}</span>}
      <input
        className="h-7 w-14 rounded-sm border border-border bg-input px-1 text-right tabular-nums disabled:opacity-70"
        aria-label={`${piece.name}的${s.name}`}
        inputMode="text"
        disabled={disabled}
        value={text ?? String(s.now)}
        onFocus={(e) => {
          setText(String(s.now));
          e.currentTarget.select();
        }}
        onChange={(e) => setText(e.target.value)}
        onBlur={done}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
      />
      {s.max !== null ? <span className="text-muted tabular-nums">／{s.max}</span> : null}
    </label>
  );
}

export function ImportDialog() {
  const me = useMe();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const go = async (source: string) => {
    setBusy(true);
    setError('');
    const got = await pieceFromCcfolia(source).catch(() => null);
    setBusy(false);
    if (!got) {
      setError(
        '這不是 CCFOLIA 的角色。在 CCFOLIA 對角色按右鍵（手機長按）→「複製到剪貼簿」，再貼到這裡。',
      );
      return;
    }
    for (const ref of [got.piece.image, ...got.piece.faces.map((f) => f.image)]) await share(ref);
    const { camera } = useBoard.getState();
    act({
      k: 'put',
      table: 'pieces',
      id: uid(),
      v: {
        ...got.piece,
        x: Math.round(camera.cx),
        y: Math.round(camera.cy),
        owner: me.role === 'gm' ? '' : me.id,
      },
    });
    if (got.missing)
      setNote(
        `「${got.piece.name}」加進來了，但有 ${got.missing} 張圖下載不到，請在棋子的編輯裡自己放。`,
      );
    else openDialog(null);
  };
  return (
    <Dialog
      open
      title="貼上 CCFOLIA 角色"
      size="sm"
      onOpenChange={(open) => !open && openDialog(null)}
      footer={
        note ? (
          <Button variant="primary" onClick={() => openDialog(null)}>
            知道了
          </Button>
        ) : (
          <Button
            variant="primary"
            loading={busy}
            disabled={!text.trim()}
            onClick={() => void go(text)}
          >
            加進來
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-3">
        <p className="m-0">
          在 CCFOLIA
          對角色按右鍵（手機長按）→「複製到剪貼簿」，再貼到下面。名字、數值、參數、聊天面板都會帶過來。
        </p>
        <TextArea
          rows={6}
          autoFocus
          aria-label="CCFOLIA 的角色"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const v = e.clipboardData.getData('text');
            if (!v.includes('"character"')) return;
            e.preventDefault();
            setText(v);
            void go(v);
          }}
        />
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {note ? <Notice tone="warning">{note}</Notice> : null}
      </div>
    </Dialog>
  );
}
