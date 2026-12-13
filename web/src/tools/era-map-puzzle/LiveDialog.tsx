/**
 * 帶團進行（規格 F105、F106）：GM 用的畫面。左邊是路線（開場、第 1～n 位、結束後），右邊是這一步：
 * - 開場：導入（可以複製）、起頭的人要說的線索；
 * - 第 k 位：誰該找到哪一間、念什麼數字、接著要說什麼；診斷（填玩家說的，判斷哪裡出錯，附一句可以複製給玩家的話）；
 *   卡住時的 4 段提示（一段一段打開，可以複製）；
 * - 結束後：結局（共用或各自，可以複製）、兩圖比較。
 * GM 備忘在最下面。只在工具裡，不進任何輸出。
 */
import { ClipboardCopy, Images } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { copyText } from '@/core/files';
import { Button, cn, Dialog, Field, Segmented, Select, TextInput, useToast } from '@/ui';
import { type DiagKind, diagnoseStep } from './diagnose';
import { endingOf } from './exporting';
import { type Doc, otherSide, PLACE_INDEXES, SIDES, type Side, sideLetter } from './model';
import { buildCards, clueText, fileCodeOf, hintLines, routeSteps } from './puzzle';
import { S } from './strings';

function Passage({ text, testId }: { text: string; testId?: string }) {
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-md border border-border bg-surface-2 p-2.5">
      <p className="m-0 whitespace-pre-wrap break-words text-sm text-fg" data-testid={testId}>
        {text}
      </p>
      <Button
        size="sm"
        icon={<ClipboardCopy />}
        className="self-end"
        onClick={async () => {
          const ok = await copyText(text);
          toast(
            ok
              ? { title: S.live.copied, tone: 'success', replace: true }
              : { title: S.live.copyFailed, tone: 'warning' },
          );
        }}
      >
        {S.live.copy}
      </Button>
    </div>
  );
}

/** 卡住時的提示：一段一段打開（打開過前一段才能開下一段） */
function Hints({ d }: { d: Doc }) {
  const lines = hintLines(d);
  const [opened, setOpened] = useState(0);
  return (
    <section className="flex min-w-0 flex-col gap-2" aria-label={S.live.hintsTitle}>
      <h3 className="m-0 text-sm font-semibold text-fg">{S.live.hintsTitle}</h3>
      {lines.map((h, i) => (
        <div key={h} className="flex min-w-0 flex-col gap-1.5">
          {i < opened ? (
            <>
              <p className="m-0 text-xs font-medium text-muted">{S.live.hintN(i + 1)}</p>
              <Passage text={h} testId={`live-hint-${i}`} />
            </>
          ) : (
            <Button
              size="sm"
              className="self-start"
              disabled={i > opened}
              onClick={() => setOpened(i + 1)}
              data-testid={`live-hint-open-${i}`}
            >
              {S.live.hintN(i + 1)}
            </Button>
          )}
        </div>
      ))}
    </section>
  );
}

const RESULT_TONE: Record<DiagKind, string> = {
  empty: 'text-muted',
  reader: 'text-danger',
  room: 'text-danger',
  otherMap: 'text-danger',
  digit: 'text-danger',
  digitOnly: 'text-warning',
  roomOnly: 'text-warning',
  ok: 'text-success',
};

/** 診斷這一位 */
function Diagnosis({ d, k }: { d: Doc; k: number }) {
  const steps = routeSteps(d);
  const step = steps[k];
  const [side, setSide] = useState<Side>(step.side);
  const [place, setPlace] = useState('-1');
  const [digit, setDigit] = useState('');
  const r = diagnoseStep(d, { k, side, place: Number(place), digit });
  if (!r) return null;
  const word = S.clue.word[d.clue];
  const want = sideLetter(step.side);
  const room = d.rooms[step.side][step.place] || S.sheet.empty;
  const resultText = {
    empty: S.diag.result.empty,
    reader: S.diag.result.reader(want),
    room: S.diag.result.room(room),
    otherMap: S.diag.result.otherMap,
    digit: S.diag.result.digit(step.digit),
    digitOnly: S.diag.result.digitOnly,
    roomOnly: S.diag.result.roomOnly,
    ok: S.diag.result.ok,
  }[r.kind];
  let tip = '';
  if (r.matched) {
    if (r.last) tip = S.diag.tipLast(d.story.autoUnlock);
    else {
      const next = buildCards(d)[step.side][step.place].next;
      tip = S.diag.tipNext(
        want,
        d.rooms[step.side][next] || S.sheet.empty,
        word,
        clueText(d, step.side, next) || S.sheet.empty,
      );
    }
  } else if (r.kind !== 'empty')
    tip = S.diag.tipRetry(
      want,
      word,
      clueText(d, otherSide(step.side), step.place) || S.sheet.empty,
    );
  return (
    <section
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-3"
      aria-label={S.diag.title}
      data-testid="diag"
    >
      <h3 className="m-0 text-sm font-semibold text-fg">{S.diag.title}</h3>
      <p className="m-0 text-xs text-muted">{S.diag.lead}</p>
      <div className="grid min-w-0 gap-2 sm:grid-cols-[auto_minmax(0,1fr)_6rem]">
        <Field label={S.diag.reader}>
          <Segmented<'0' | '1'>
            value={String(side) as '0' | '1'}
            onValueChange={(v) => {
              setSide(v === '1' ? 1 : 0);
              setPlace('-1');
            }}
            options={SIDES.map((s) => ({ value: String(s) as '0' | '1', label: sideLetter(s) }))}
            data-testid="diag-reader"
          />
        </Field>
        <Field label={S.diag.room}>
          <Select
            value={place}
            onValueChange={setPlace}
            options={[
              { value: '-1', label: S.diag.none },
              ...PLACE_INDEXES.map((i) => ({
                value: String(i),
                label: S.diag.roomOption(
                  d.rooms[side][i] || S.sheet.empty,
                  clueText(d, side, i) || S.sheet.empty,
                ),
              })),
            ]}
            data-testid="diag-room"
          />
        </Field>
        <Field label={S.diag.digit}>
          <TextInput
            value={digit}
            maxLength={2}
            inputMode="numeric"
            autoComplete="off"
            onChange={(e) => setDigit(e.target.value)}
            data-testid="diag-digit"
          />
        </Field>
      </div>
      <p
        className={cn('m-0 text-sm font-semibold', RESULT_TONE[r.kind])}
        role="status"
        data-testid="diag-result"
        data-kind={r.kind}
      >
        {resultText}
      </p>
      {r.kind !== 'empty' ? (
        <p className="m-0 text-xs text-muted">{S.diag.answerLine(want, room, step.digit)}</p>
      ) : null}
      {tip ? (
        <>
          <p className="m-0 text-xs font-medium text-muted">{S.diag.say}</p>
          <Passage text={tip} testId="diag-tip" />
        </>
      ) : null}
    </section>
  );
}

export function LiveDialog({
  open,
  onOpenChange,
  doc: d,
  onCompare,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doc: Doc;
  onCompare: () => void;
}) {
  const steps = useMemo(() => routeSteps(d), [d]);
  const cards = useMemo(() => buildCards(d), [d]);
  const n = steps.length;
  /** −1＝開場、0～n−1＝第幾位、n＝結束後 */
  const [at, setAt] = useState(-1);
  /* 題目改了（路線可能不同）就回到開場；關掉再打開（例如看完兩圖比較）留在原本那一步 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: d 是觸發條件
  useEffect(() => {
    setAt(-1);
  }, [d]);
  const go = (k: number) => setAt(Math.max(-1, Math.min(n, k)));
  const word = S.clue.word[d.clue];
  const code = fileCodeOf(d);
  const start = d.order[0];

  let body: ReactNode;
  if (at < 0) {
    body = (
      <>
        <h3 className="m-0 text-base font-semibold text-fg">{S.live.open}</h3>
        <Passage text={d.story.intro.trim() || S.live.noIntro} testId="live-intro" />
        <p className="m-0 text-sm text-fg">{S.live.openLead}</p>
        <p className="m-0 text-sm font-semibold text-accent" data-testid="live-say">
          {S.live.openSay(
            sideLetter(d.first),
            d.rooms[d.first][start] || S.sheet.empty,
            word,
            clueText(d, d.first, start) || S.sheet.empty,
          )}
        </p>
      </>
    );
  } else if (at < n) {
    const st = steps[at];
    const L = sideLetter(st.side);
    const after = steps[at + 1];
    const next = cards[st.side][st.place].next;
    body = (
      <>
        <h3 className="m-0 text-base font-semibold text-fg">{S.live.stepHead(at + 1, n)}</h3>
        <p className="m-0 text-sm font-semibold text-accent" data-testid="live-expect">
          {S.live.expect(L, d.rooms[st.side][st.place] || S.sheet.empty, st.digit)}
        </p>
        <p className="m-0 text-sm text-fg" data-testid="live-then">
          {after
            ? S.live.thenSay(
                L,
                d.rooms[st.side][next] || S.sheet.empty,
                word,
                clueText(d, st.side, next) || S.sheet.empty,
              )
            : S.live.lastStep}
        </p>
        <Diagnosis key={at} d={d} k={at} />
        <Hints key={`h${at}`} d={d} />
      </>
    );
  } else {
    body = (
      <>
        <h3 className="m-0 text-base font-semibold text-fg">{S.live.end}</h3>
        <p className="m-0 text-sm text-fg">{S.live.endLead(d.story.autoUnlock)}</p>
        {d.story.separateEndings ? (
          SIDES.map((s) => (
            <div key={s} className="flex min-w-0 flex-col gap-1">
              <p className="m-0 text-xs font-medium text-muted">
                {S.live.endingFor(sideLetter(s))}
              </p>
              <Passage text={endingOf(d, s) || S.live.noEnding} testId={`live-ending-${s}`} />
            </div>
          ))
        ) : (
          <div className="flex min-w-0 flex-col gap-1">
            <p className="m-0 text-xs font-medium text-muted">{S.live.ending}</p>
            <Passage text={endingOf(d, 0) || S.live.noEnding} testId="live-ending" />
          </div>
        )}
        <Button
          icon={<Images />}
          className="self-start"
          onClick={onCompare}
          data-testid="live-compare"
        >
          {S.live.compare}
        </Button>
      </>
    );
  }

  const items: { k: number; label: string }[] = [
    { k: -1, label: S.live.open },
    ...steps.map((st) => ({
      k: st.k,
      label: S.live.stepItem(
        st.k + 1,
        sideLetter(st.side),
        d.rooms[st.side][st.place] || S.sheet.empty,
      ),
    })),
    { k: n, label: S.live.end },
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${S.live.title}　／　${d.title || S.sheet.empty}`}
      description={S.live.lead}
      size="xl"
      footer={
        <>
          <Button onClick={() => go(at - 1)} disabled={at < 0} data-testid="live-prev">
            {S.live.prev}
          </Button>
          {at >= n ? (
            <Button onClick={() => go(-1)}>{S.live.restart}</Button>
          ) : (
            <Button variant="primary" onClick={() => go(at + 1)} data-testid="live-next">
              {at === n - 1 ? S.live.toEnd : S.live.next}
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)}>{S.live.close}</Button>
        </>
      }
    >
      <div className="grid min-w-0 gap-4 md:grid-cols-[13rem_minmax(0,1fr)]" data-testid="live">
        <nav aria-label={S.live.route} className="flex min-w-0 flex-col gap-1">
          <p className="m-0 font-mono text-xs text-muted tabular-nums">
            FILE {code}　{S.live.answer(d.answer)}
          </p>
          {/* 窄畫面排成可以換行的一列，寬畫面是左邊一欄 */}
          <ol className="m-0 flex list-none flex-wrap gap-1 p-0 md:flex-col md:flex-nowrap">
            {items.map((it) => (
              <li key={it.k}>
                <button
                  type="button"
                  aria-current={it.k === at ? 'step' : undefined}
                  className={cn(
                    'rounded-md border px-2.5 py-1.5 text-left text-sm focus-visible:focus-ring md:w-full',
                    it.k === at
                      ? 'border-accent bg-accent-soft font-semibold text-fg'
                      : 'border-border bg-surface text-fg hover:bg-surface-2',
                  )}
                  onClick={() => go(it.k)}
                >
                  {it.label}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex min-w-0 flex-col gap-3" data-testid="live-step" data-step={at}>
          {body}
          {d.story.notes.trim() ? (
            <details className="rounded-md border border-border p-2.5 text-sm">
              <summary className="cursor-pointer font-medium text-fg">{S.live.notes}</summary>
              <p className="m-0 mt-2 whitespace-pre-wrap break-words text-fg">{d.story.notes}</p>
            </details>
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
