/**
 * 試玩（規格 F60、F61）：一個人輪流扮演兩邊點牌——起頭時在先開口的人的地圖上點起點，之後每一位換到念的人的地圖，
 * 點和對方說的線索對得上的牌（念出數字）；每一步寫出該說的那句話，湊齊之後看號碼與結局。可以顯示正確的牌。
 */
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, cn, Dialog } from '@/ui';
import { useFontTick } from './fonts';
import { mapAssets } from './images';
import {
  type Doc,
  docImageIds,
  MAP_BOX,
  otherSide,
  PLACE_INDEXES,
  SHEET_H,
  SHEET_W,
  type Side,
  sideLetter,
} from './model';
import { buildCards, cardSize, clueText, pinsOf, routeSteps } from './puzzle';
import { renderSheet } from './render';
import { S } from './strings';

interface TrialState {
  /** −1＝開始（還不念數字）；0～n−1＝第幾位；n＝湊齊了 */
  step: number;
  read: string[];
  matched: boolean;
  revealed: boolean;
  wrong: boolean;
}

const START: TrialState = { step: -1, read: [], matched: false, revealed: false, wrong: false };

function SheetView({
  d,
  side,
  target,
  show,
  onPick,
}: {
  d: Doc;
  side: Side;
  target: number;
  show: boolean;
  onPick: (place: number) => void;
}) {
  const ids = useMemo(() => docImageIds(d), [d]);
  const { bitmaps } = useAssetBitmaps(mapAssets, ids);
  const ref = useRef<HTMLCanvasElement>(null);
  const im = d.map.images[side];
  const bitmap = im ? (bitmaps.get(im.id) ?? null) : null;
  const tick = useFontTick((x) => x.tick);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 是字型載好後重畫
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const src = renderSheet(d, side, bitmap, { scale: 0.5 });
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d')?.drawImage(src, 0, 0);
  }, [d, side, bitmap, tick]);
  const [w, h] = cardSize(d);
  return (
    <div
      className="relative w-full max-w-[min(100%,30rem)] justify-self-center"
      data-testid="trial-sheet"
      data-side={sideLetter(side)}
    >
      <canvas
        ref={ref}
        className="block h-auto w-full rounded-sm"
        role="img"
        aria-label={S.trial.sheetAria(sideLetter(side), d.eras[side])}
        width={SHEET_W / 2}
        height={SHEET_H / 2}
      />
      {PLACE_INDEXES.map((i) => {
        const [u, v] = pinsOf(d, side)[i];
        const cx = MAP_BOX.x + MAP_BOX.w * u;
        const cy = MAP_BOX.y + MAP_BOX.h * v;
        return (
          <button
            key={i}
            type="button"
            aria-label={S.trial.cardAria(sideLetter(side), d.rooms[side][i])}
            data-place={i}
            className={cn(
              'absolute rounded-md border-2 border-transparent hover:border-accent/60 focus-visible:focus-ring',
              show && i === target && 'border-success bg-success-soft/30',
            )}
            style={{
              left: `${((cx - w / 2) / SHEET_W) * 100}%`,
              top: `${((cy - h / 2) / SHEET_H) * 100}%`,
              width: `${(w / SHEET_W) * 100}%`,
              height: `${(h / SHEET_H) * 100}%`,
            }}
            onClick={() => onPick(i)}
          />
        );
      })}
    </div>
  );
}

export function TrialDialog({
  open,
  onOpenChange,
  doc,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doc: Doc;
}) {
  const [st, setSt] = useState<TrialState>(START);
  useEffect(() => {
    if (open) setSt(START);
  }, [open]);
  const steps = useMemo(() => routeSteps(doc), [doc]);
  const cards = useMemo(() => buildCards(doc), [doc]);
  const n = steps.length;
  const done = st.step >= n;
  const side: Side = st.step < 0 ? doc.first : (steps[Math.min(st.step, n - 1)]?.side ?? doc.first);
  const target = st.step < 0 ? doc.order[0] : (steps[st.step]?.place ?? -1);

  const pick = (place: number) => {
    if (st.matched || done) return;
    if (place !== target) {
      setSt({ ...st, wrong: true });
      return;
    }
    const read = st.step >= 0 ? [...st.read, cards[side][place].digit] : st.read;
    setSt({ ...st, read, matched: true, wrong: false });
  };
  const advance = () =>
    setSt({ step: st.step + 1, read: st.read, matched: false, revealed: false, wrong: false });

  const after = steps[st.step + 1];
  const shown = Array.from(doc.answer, (_, k) => st.read[k] ?? '·').join(' ');

  let body: ReactNode;
  if (done) {
    const code = st.read.join('');
    const endings = doc.story.separateEndings
      ? [0, 1].map(
          (s) => `${sideLetter(s as Side)}：${doc.story.endings[s].trim() || S.trial.doneNoEnding}`,
        )
      : [doc.story.ending.trim() || S.trial.doneNoEnding];
    body = (
      <div className="flex flex-col items-center gap-3 py-4 text-center" data-testid="trial-done">
        <p className="m-0 text-sm text-muted">{S.trial.doneCode}</p>
        <p
          className="m-0 font-mono text-3xl font-bold tracking-widest text-accent"
          data-testid="trial-code"
        >
          {code}
        </p>
        {code === doc.answer ? (
          <p className="m-0 text-sm text-success">{S.trial.doneMatch}</p>
        ) : null}
        <div className="flex w-full max-w-prose flex-col gap-1 text-left">
          <p className="m-0 text-sm font-semibold text-fg">{S.trial.doneEnding}</p>
          {endings.map((t) => (
            <p key={t} className="m-0 whitespace-pre-wrap text-sm text-fg">
              {t}
            </p>
          ))}
        </div>
      </div>
    );
  } else {
    const heading = st.step < 0 ? doc.rooms[side][target] : clueText(doc, otherSide(side), target);
    const other = sideLetter(otherSide(side));
    const word = S.clue.word[doc.clue];
    let feedback = '';
    if (st.wrong) feedback = S.trial.wrong;
    else if (st.matched) {
      if (st.step < 0)
        feedback = S.trial.sayStart(
          other,
          doc.rooms[side][target],
          word,
          clueText(doc, side, target),
        );
      else {
        const digit = cards[side][target].digit;
        feedback = after
          ? S.trial.sayStep(
              digit,
              other,
              doc.rooms[side][after.place],
              word,
              clueText(doc, side, after.place),
            )
          : S.trial.sayLast(digit, n);
      }
    } else if (st.revealed) feedback = S.trial.revealed(doc.rooms[side][target]);
    body = (
      <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <SheetView
          d={doc}
          side={side}
          target={target}
          show={st.matched || st.revealed}
          onPick={pick}
        />
        <div className="flex min-w-0 flex-col gap-2" data-testid="trial-info">
          <p className="m-0 text-sm font-semibold text-accent">
            {S.trial.you(sideLetter(side), doc.eras[side] || S.sheet.empty)}
          </p>
          <p className="m-0 text-xs text-muted">
            {st.step < 0 ? S.trial.startLabel : S.trial.stepLabel}
          </p>
          <p className="m-0 text-xl font-bold text-fg" data-testid="trial-heading">
            {heading || S.sheet.empty}
          </p>
          <p className="m-0 text-sm text-fg">{st.step < 0 ? S.trial.startDo : S.trial.stepDo}</p>
          <p className="m-0 text-xs text-muted">{S.trial.collected}</p>
          <p
            className="m-0 font-mono text-2xl tracking-widest text-accent tabular-nums"
            data-testid="trial-digits"
          >
            {shown}
          </p>
          <p
            className={cn('m-0 min-h-10 text-sm', st.wrong ? 'text-danger' : 'text-fg')}
            aria-live="polite"
            data-testid="trial-feedback"
          >
            {feedback}
          </p>
          {st.matched ? (
            <Button variant="primary" onClick={advance} data-testid="trial-next">
              {after || st.step < 0 ? S.trial.pass(other) : S.trial.finish}
            </Button>
          ) : (
            <Button
              onClick={() => setSt({ ...st, revealed: true, wrong: false })}
              data-testid="trial-reveal"
            >
              {S.trial.reveal}
            </Button>
          )}
        </div>
      </div>
    );
  }
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${S.trial.title}　／　${done ? S.trial.doneTitle : st.step < 0 ? S.trial.startTitle : S.trial.stepTitle(st.step + 1, n)}`}
      description={S.trial.lead}
      size="xl"
      footer={
        <>
          <Button onClick={() => setSt(START)}>{S.trial.again}</Button>
          <Button variant={done ? 'primary' : 'secondary'} onClick={() => onOpenChange(false)}>
            {S.trial.close}
          </Button>
        </>
      }
    >
      {body}
    </Dialog>
  );
}
