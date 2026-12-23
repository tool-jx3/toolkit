/** 玩家打開連結看到的畫面：勾時段 → 複製一段文字貼回群組。填到一半的內容只存在這個瀏覽器 */
import { ArrowLeft } from 'lucide-react';
import { useRef } from 'react';
import { createPreviewStore } from '@/core/storage';
import { Button, Field, Notice, TextArea, TextInput, TextOutputPanel } from '@/ui';
import { MarkGrid } from './MarkGrid';
import { cleanMarks, type Form, keyOf, LEN, type Marks, newId } from './rules';
import { replyText, S } from './strings';

interface Draft {
  id: string;
  name: string;
  note: string;
  marks: Marks;
  at: number;
}
const useDrafts = createPreviewStore<{ drafts: Record<string, Draft> }>('time-poll:form', {
  drafts: {},
});
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

export function FormView({ form, onExit }: { form: Form; onExit: () => void }) {
  const stored = useDrafts((s) => s.data.drafts[form.formId]);
  const patch = useDrafts((s) => s.patch);
  const fresh = useRef(newId());
  const saved = cleanMarks(stored?.marks);
  const keys = form.dates.flatMap((d) => form.slots.map((s) => keyOf(d, s.id)));
  const draft: Draft = {
    id: text(stored?.id, 16) || fresh.current,
    name: text(stored?.name, LEN.name),
    note: text(stored?.note, LEN.message),
    /* 主持人改過日期時，舊的答案不帶出去 */
    marks: Object.fromEntries(keys.filter((k) => k in saved).map((k) => [k, saved[k]!])),
    at: 0,
  };
  const save = (p: Partial<Draft>) => {
    const all = { ...useDrafts.getState().data.drafts };
    all[form.formId] = { ...draft, ...p, at: Date.now() };
    /* 只留最近十份 */
    const keep = Object.entries(all)
      .sort((a, b) => (b[1]?.at ?? 0) - (a[1]?.at ?? 0))
      .slice(0, 10);
    patch({ drafts: Object.fromEntries(keep) });
  };
  const name = draft.name.trim();
  const left = keys.length - Object.keys(draft.marks).length;
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4" data-testid="poll-form">
      <h2 className="m-0 text-xl font-bold text-fg [overflow-wrap:anywhere]">
        {form.title.trim() || S.name}
      </h2>
      {form.note.trim() && (
        <p className="m-0 whitespace-pre-line text-sm text-fg [overflow-wrap:anywhere]">
          {form.note}
        </p>
      )}
      <Field label="你的名字">
        <TextInput
          value={draft.name}
          maxLength={LEN.name}
          autoComplete="nickname"
          className="max-w-sm"
          onChange={(e) => save({ name: e.target.value })}
        />
      </Field>
      <MarkGrid
        dates={form.dates}
        slots={form.slots}
        marks={draft.marks}
        onChange={(marks) => save({ marks })}
      />
      <Field label="想補充的話">
        <TextArea
          rows={2}
          value={draft.note}
          maxLength={LEN.message}
          onChange={(e) => save({ note: e.target.value })}
        />
      </Field>
      {name ? (
        <>
          <Notice tone={left ? 'warning' : 'success'}>
            {left
              ? `還有 ${left} 格沒填，會當成不行。`
              : '都填好了。複製下面這段，貼回群組或傳給主持人。'}
          </Notice>
          <TextOutputPanel
            title="要貼回去的文字"
            text={replyText(form, {
              formId: form.formId,
              replyId: draft.id,
              name,
              note: draft.note.trim(),
              marks: draft.marks,
            })}
          />
        </>
      ) : (
        <Notice tone="warning">寫上名字，下面就會出現要貼回去的文字。</Notice>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <p className="m-0 mr-auto text-xs text-muted">
          填的內容只存在這個瀏覽器，不會傳到別的地方。
        </p>
        <Button size="sm" variant="ghost" icon={<ArrowLeft />} onClick={onExit}>
          自己辦一份調查
        </Button>
      </div>
    </div>
  );
}
