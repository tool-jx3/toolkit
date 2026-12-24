/** 把內文和卡片放進劇本主持台（和劇本放在一起，主持時按一下就複製或送出） */
import { Presentation } from 'lucide-react';
import { useState } from 'react';
import { openPart } from '@/core/parts';
import { Button, Checkbox, Dialog, Field, Segmented } from '@/ui';
import { deskTitle, toDesk } from '../handoff';
import { currentProject, notify, useWorkspace } from './store';
import { S } from './strings';

type Where = 'open' | 'new';

export function ToDesk() {
  const cards = useWorkspace((s) => s.data.cards.length);
  const text = useWorkspace((s) => !!s.data.text.trim());
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [where, setWhere] = useState<Where>('open');
  const [withText, setWithText] = useState(true);
  const [busy, setBusy] = useState(false);

  const ask = async () => {
    setBusy(true);
    try {
      const now = await deskTitle();
      setTitle(now.title);
      /* 主持台還沒用過、開著的是範例：預設另開一份 */
      if (now.sample) setWhere('new');
      setOpen(true);
    } finally {
      setBusy(false);
    }
  };
  const send = async () => {
    setBusy(true);
    try {
      const { name, text: script, cards: list } = currentProject();
      const pages = await toDesk({ name, text: withText ? script : '', cards: list }, where);
      setOpen(false);
      if (pages) openPart('scenario-desk');
      else notify(S.status.deskFull, 'warning');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button
        icon={<Presentation />}
        disabled={!cards && !text}
        loading={busy && !open}
        onClick={() => void ask()}
        className="self-start"
      >
        {S.toDesk}
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        size="sm"
        title={S.toDesk}
        description={S.toDeskHint(cards)}
        footer={
          <Button
            variant="primary"
            loading={busy}
            disabled={!cards && !(text && withText)}
            onClick={() => void send()}
          >
            {S.toDeskSend}
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={S.toDeskWhere} hint={where === 'open' ? S.toDeskOpen(title) : undefined}>
            <Segmented<Where>
              fullWidth
              value={where}
              onValueChange={setWhere}
              options={[
                { value: 'open', label: S.toDeskWhereOpen },
                { value: 'new', label: S.toDeskWhereNew },
              ]}
            />
          </Field>
          {text ? (
            <Checkbox checked={withText} onCheckedChange={setWithText} label={S.toDeskText} />
          ) : null}
        </div>
      </Dialog>
    </>
  );
}
