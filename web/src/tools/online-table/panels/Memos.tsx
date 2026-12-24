/** 共用筆記：大家都看得到、只給 GM，或只給某幾個人 */
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, Checkbox, Field, TextArea, TextInput, Toggle, useConfirm } from '@/ui';
import { uid } from '../chance';
import type { Member, Memo } from '../model';
import { act, useMe, useSession } from '../session';
import { Empty, Panel } from './common';

export function shareLabel(m: Memo, members: Record<string, Member>): string {
  if (m.share.includes('all')) return '大家都看得到';
  const names = m.share
    .filter((s) => s !== 'gm' && s !== m.owner)
    .map((id) => members[id]?.name ?? '離開的人');
  return names.length ? `只給 ${names.join('、')}` : '只有寫的人和 GM';
}
export function MemosPanel() {
  const memos = useSession((s) => s.tables.memos);
  const members = useSession((s) => s.tables.members);
  const me = useMe();
  const [open, setOpen] = useState('');
  const now = memos[open];
  if (now) return <MemoEdit key={now.id} m={now} onBack={() => setOpen('')} />;
  const list = Object.values(memos).sort((a, b) => b.at - a.at);
  return (
    <Panel>
      {me.role === 'watch' ? null : (
        <Button
          variant="primary"
          icon={<Plus />}
          className="self-start"
          onClick={() => {
            const id = uid();
            act({ k: 'put', table: 'memos', id, v: { title: '', share: ['all'] } });
            setOpen(id);
          }}
          data-testid="add-memo"
        >
          新增筆記
        </Button>
      )}
      {list.length === 0 ? (
        <Empty>還沒有筆記。線索、NPC 名單、劇情摘要都可以寫在這裡。</Empty>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {list.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              className="flex w-full flex-col gap-0.5 rounded-sm border border-border bg-surface-2 px-3 py-2 text-left hover:border-accent"
              onClick={() => setOpen(m.id)}
            >
              <span className="w-full truncate font-bold">{m.title || '沒有標題'}</span>
              <span className="w-full truncate text-xs text-text-muted">
                {m.owner ? `${members[m.owner]?.name ?? '離開的人'}・` : ''}
                {shareLabel(m, members)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
function MemoEdit({ m, onBack }: { m: Memo; onBack: () => void }) {
  const members = useSession((s) => s.tables.members);
  const me = useMe();
  const confirm = useConfirm();
  const own = m.owner === me.id || me.role === 'gm';
  const edit = own || (m.free && me.role !== 'watch');
  const [text, setText] = useState(m.text);
  const [title, setTitle] = useState(m.title);
  /* 停下來半秒就送出；自己沒在打字時跟著別人的更新 */
  const pending = useRef<{ text: string; title: string } | null>(null);
  const flush = useRef(() => {});
  flush.current = () => {
    if (!pending.current) return;
    act({ k: 'put', table: 'memos', id: m.id, v: pending.current });
    pending.current = null;
  };
  const timer = useRef(0);
  const type = (v: { text: string; title: string }) => {
    setText(v.text);
    setTitle(v.title);
    pending.current = v;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => flush.current(), 500);
  };
  useEffect(() => {
    if (pending.current) return;
    setText(m.text);
    setTitle(m.title);
  }, [m.text, m.title]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      flush.current();
    },
    [],
  );
  const all = m.share.includes('all');
  return (
    <Panel>
      <div className="flex items-center gap-2">
        <Button icon={<ArrowLeft />} onClick={onBack}>
          所有筆記
        </Button>
        {own ? (
          <Button
            icon={<Trash2 />}
            className="ml-auto"
            onClick={async () => {
              if (!(await confirm({ title: '刪掉這份筆記？', confirmLabel: '刪掉', danger: true })))
                return;
              pending.current = null;
              act({ k: 'del', table: 'memos', id: m.id });
              onBack();
            }}
          >
            刪除
          </Button>
        ) : null}
      </div>
      <Field label="標題">
        <TextInput
          value={title}
          placeholder="線索"
          maxLength={60}
          readOnly={!edit}
          onChange={(e) => type({ text, title: e.target.value })}
        />
      </Field>
      <Field label="內容">
        <TextArea
          rows={12}
          value={text}
          maxLength={20000}
          readOnly={!edit}
          onChange={(e) => type({ text: e.target.value, title })}
          data-testid="memo-text"
        />
      </Field>
      {own ? (
        <>
          <Toggle
            checked={all}
            onCheckedChange={(on) =>
              act({ k: 'put', table: 'memos', id: m.id, v: { share: on ? ['all'] : ['gm'] } })
            }
            label="大家都看得到"
          />
          {all ? null : (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm text-text-muted">還要給誰看（GM 一定看得到）</span>
              {Object.values(members)
                .filter((p) => p.id !== m.owner && p.role !== 'gm')
                .map((p) => (
                  <Checkbox
                    key={p.id}
                    checked={m.share.includes(p.id)}
                    onCheckedChange={(on) =>
                      act({
                        k: 'put',
                        table: 'memos',
                        id: m.id,
                        v: { share: on ? [...m.share, p.id] : m.share.filter((s) => s !== p.id) },
                      })
                    }
                    label={p.name}
                  />
                ))}
            </div>
          )}
          <Toggle
            checked={m.free}
            onCheckedChange={(free) => act({ k: 'put', table: 'memos', id: m.id, v: { free } })}
            label="看得到的人都可以改"
          />
        </>
      ) : (
        <p className="m-0 text-sm text-text-muted">{shareLabel(m, members)}</p>
      )}
    </Panel>
  );
}
