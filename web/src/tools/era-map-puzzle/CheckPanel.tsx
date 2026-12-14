/**
 * 檢算（規格 F25～F28）：照名字實際解一遍的結果、路線（每一步：誰念、哪一間、數字；按了在預覽上選取）、
 * 錯誤與提醒的清單、「前往要修的地方」。
 */
import { ChevronRight, CircleAlert, CircleCheck } from 'lucide-react';
import { Button, cn, IssueList } from '@/ui';
import { sideLetter } from './model';
import { checkPuzzle, type IssueTarget, routeSteps } from './puzzle';
import { patchView, type TabId, useDoc, viewNow } from './store';
import { S } from './strings';

/** 前往要修的地方：欄位就切到那個分頁聚焦，牌就選取並捲到預覽 */
export function goToTarget(target: IssueTarget | undefined): void {
  if (!target) return;
  if (target.kind === 'field') {
    const dest: TabId = /^emp-(room|trace)-/.test(target.id)
      ? 'places'
      : /^emp-ending/.test(target.id)
        ? 'story'
        : 'puzzle';
    patchView({ tab: dest });
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById(target.id) as HTMLInputElement | null;
        if (!el) return;
        el.scrollIntoView({ block: 'nearest' });
        el.focus({ preventScroll: true });
        el.select?.();
      }),
    );
    return;
  }
  const show = viewNow().show;
  patchView({
    selected: target.place,
    selSide: target.side,
    show: show === 'both' ? 'both' : target.side === 0 ? 'a' : 'b',
  });
  document.querySelector('[data-testid="era-board"]')?.scrollIntoView({ block: 'nearest' });
}

export function CheckPanel() {
  const d = useDoc((s) => s.data);
  const check = checkPuzzle(d);
  const steps = check.errors ? [] : routeSteps(d);
  const firstError = check.issues.find((x) => x.level === 'error');
  return (
    <section
      aria-label={S.check.title}
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface p-3"
      data-testid="check"
      data-errors={check.errors}
      data-warnings={check.warnings}
      data-verified={check.verified ? 'true' : 'false'}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-sm font-semibold',
            check.errors ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success',
          )}
          data-testid="check-status"
        >
          {check.errors ? (
            <CircleAlert aria-hidden className="size-4" />
          ) : (
            <CircleCheck aria-hidden className="size-4" />
          )}
          {check.errors ? S.check.fix : S.check.verified}
        </span>
        <span className="min-w-0 flex-1 text-xs text-muted">
          {check.errors
            ? firstError?.message
            : `${S.check.start(sideLetter(d.first), d.rooms[d.first][d.order[0]] || S.sheet.empty)}${
                check.warnings ? `　${S.check.warnCount(check.warnings)}` : ''
              }`}
        </span>
        {firstError ? (
          <Button
            size="sm"
            variant="primary"
            onClick={() => goToTarget(firstError.target)}
            data-testid="go-fix"
          >
            {S.check.goFix}
          </Button>
        ) : null}
      </div>
      {steps.length ? (
        <ol
          className="m-0 flex list-none flex-wrap items-center gap-1 p-0"
          aria-label={S.field.route}
          data-testid="steps"
        >
          {steps.map((st) => (
            <li key={st.k} className="flex items-center gap-1">
              {st.k ? <ChevronRight aria-hidden className="size-3.5 text-muted" /> : null}
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface-2 px-1.5 py-0.5 text-xs text-fg hover:bg-surface-3 focus-visible:focus-ring"
                aria-label={S.check.stepAria(
                  st.k + 1,
                  sideLetter(st.side),
                  d.rooms[st.side][st.place],
                  st.digit,
                )}
                onClick={() =>
                  patchView({
                    selected: st.place,
                    selSide: st.side,
                    ...(viewNow().show === 'both' ? {} : { show: st.side === 0 ? 'a' : 'b' }),
                  })
                }
              >
                <span className="font-semibold text-accent">{sideLetter(st.side)}</span>
                <span className="max-w-[7em] truncate">{d.rooms[st.side][st.place]}</span>
                <span className="font-mono font-semibold tabular-nums">{st.digit}</span>
              </button>
            </li>
          ))}
        </ol>
      ) : null}
      {check.issues.length ? (
        <IssueList
          aria-label={S.check.title}
          items={check.issues.map((x, i) => ({
            level: x.level,
            message: x.message,
            id: `${x.code}-${i}`,
          }))}
        />
      ) : (
        <p className="m-0 text-xs text-muted">{S.check.verifiedHint}</p>
      )}
    </section>
  );
}
