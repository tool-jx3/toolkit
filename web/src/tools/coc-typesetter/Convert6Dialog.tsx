/**
 * 6 版 → 7 版的數值換算（規格 1.10、3.14）：格式按鈕列最後的「6→7 版」打開這個對話框，
 * 先列出會換算的數值、7 版才有的數值（參考）與要自己確認的地方，按「換算」才寫回文字欄（瀏覽器的復原可以還原）。
 */
import { Button, Dialog, Notice } from '@/ui';
import type { ConvResult } from './convert6';
import { S } from './strings';

/** 列表最多列幾個（多的寫「還有 N 個」） */
const LIST_MAX = 200;

export interface ConvertRequest {
  /** 按下時的內文（寫回前確認沒有變） */
  source: string;
  whole: boolean;
  result: ConvResult;
}

function Rows({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <section aria-label={label} className="flex min-w-0 flex-col gap-1">
      <h3 className="m-0 text-sm font-bold">{label}</h3>
      <ul className="m-0 flex max-h-48 min-w-0 list-none flex-col gap-0.5 overflow-auto rounded-md border border-border bg-surface-2 p-2 text-sm">
        {children}
      </ul>
    </section>
  );
}

export function Convert6Dialog({
  request,
  onClose,
  onApply,
  returnFocus,
}: {
  request: ConvertRequest | null;
  onClose: () => void;
  onApply: (r: ConvertRequest) => void;
  returnFocus?: HTMLElement | null;
}) {
  const r = request?.result;
  const changes = r?.changes ?? [];
  const notes = r?.notes ?? [];
  const refs = r?.refs ?? [];
  return (
    <Dialog
      open={!!request}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title={S.convert.title}
      description={
        request
          ? request.whole
            ? S.convert.scopeAll
            : S.convert.scopeLines(request.result.lines[0] + 1, request.result.lines[1] + 1)
          : undefined
      }
      size="lg"
      returnFocus={returnFocus ?? null}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {S.convert.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={!changes.length}
            onClick={() => {
              if (request) onApply(request);
            }}
          >
            {S.convert.apply}
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-3" data-testid="convert6">
        <section aria-label={S.convert.rulesLabel} className="flex min-w-0 flex-col gap-1">
          <h3 className="m-0 text-sm font-bold">{S.convert.rulesLabel}</h3>
          <ul className="m-0 flex flex-col gap-0.5 pl-5 text-sm text-muted">
            {S.convert.rules.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
        {changes.length ? (
          <Rows label={S.convert.changes(changes.length)}>
            {changes.slice(0, LIST_MAX).map((c) => (
              <li
                key={`${c.line}:${c.key}:${c.from}:${c.to}`}
                className="flex min-w-0 flex-wrap gap-x-2"
              >
                <span className="text-muted">{S.convert.change(c.line + 1, c.key)}</span>
                <span className="min-w-0 break-all">
                  {c.from} → <strong>{c.to}</strong>
                </span>
              </li>
            ))}
            {changes.length > LIST_MAX ? (
              <li className="text-muted">{S.convert.more(changes.length - LIST_MAX)}</li>
            ) : null}
          </Rows>
        ) : (
          <Notice tone="info">{S.convert.none}</Notice>
        )}
        {refs.length ? (
          <Rows label={S.convert.refs}>
            {refs.slice(0, LIST_MAX).map((f) => (
              <li key={f.line} className="flex min-w-0 flex-wrap gap-x-2">
                <span className="text-muted">{S.convert.ref(f.line + 1)}</span>
                <span>{S.convert.refText(f.db, f.build, f.mov)}</span>
              </li>
            ))}
          </Rows>
        ) : null}
        {notes.length ? (
          <Rows label={S.convert.notes(notes.length)}>
            {notes.slice(0, LIST_MAX).map((n, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: 同一行可以有好幾個一樣的寫法
                key={i}
                className="flex min-w-0 flex-wrap gap-x-2"
              >
                <span className="text-muted">{S.convert.ref(n.line + 1)}</span>
                <span className="min-w-0 break-all">
                  「{n.text}」：{S.convert.noteKinds[n.kind]}
                </span>
              </li>
            ))}
            {notes.length > LIST_MAX ? (
              <li className="text-muted">{S.convert.more(notes.length - LIST_MAX)}</li>
            ) : null}
          </Rows>
        ) : null}
      </div>
    </Dialog>
  );
}
