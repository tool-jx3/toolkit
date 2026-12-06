/**
 * 「自動」的四個選項（規格 F97；token-workshop b922955 的 Auto suggestions）：按「自動」打開大的對話框，
 * 先找選項（可以取消），好了之後四張大卡片：外框附近的圖淡淡的、選到的部分照原樣、外框的位置畫一個圈；
 * 第一張標「最可能」，和本站以前的「自動」相同的那張標「原本的自動」。點一張就套用（一步復原）並關掉，什麼都沒點就不改。
 */
import { useEffect, useRef, useState } from 'react';
import { makeCanvas } from '@/core/image';
import { Button, Dialog, Notice, useToast } from '@/ui';
import { applySuggestion, findSuggestions, type SuggestOutcome, suggestionLabel } from './actions';
import { peekImageWork } from './sources';
import { useUi } from './store';
import { S } from './strings';
import type { RingSpot, Suggestion } from './suggest';

/** 打開「自動」的選項（工具列與「出框」分頁的「自動」按鈕） */
export function openSuggestions(): void {
  useUi.setState({ suggestOpen: true });
}

const closeSuggestions = () => useUi.setState({ suggestOpen: false });

type State = { status: 'running' } | ({ status: 'ready' } & SuggestOutcome);

export function SuggestDialog() {
  const open = useUi((s) => s.suggestOpen);
  const [state, setState] = useState<State | null>(null);
  const run = useRef(0);
  const toast = useToast();

  useEffect(() => {
    if (!open) {
      run.current++;
      setState(null);
      return;
    }
    const id = ++run.current;
    setState({ status: 'running' });
    void findSuggestions(() => run.current !== id).then((r) => {
      if (run.current !== id) return;
      if (!r) {
        closeSuggestions();
        return;
      }
      if ('title' in r) {
        toast({ title: r.title, description: r.description, tone: r.tone, replace: true });
        closeSuggestions();
        return;
      }
      setState({ status: 'ready', ...r });
    });
  }, [open, toast]);

  const apply = async (s: Suggestion) => {
    if (state?.status !== 'ready') return;
    const tokenId = state.tokenId;
    closeSuggestions();
    const n = await applySuggestion(tokenId, s);
    if (n) toast({ title: n.title, description: n.description, tone: n.tone, replace: true });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) closeSuggestions();
      }}
      title={S.suggestTitle}
      description={S.suggestDesc}
      size="xl"
      footer={
        <Button variant="secondary" onClick={closeSuggestions}>
          {S.suggestCancel}
        </Button>
      }
    >
      {state?.status === 'ready' ? (
        <SuggestCards outcome={state} onPick={apply} />
      ) : (
        <div data-testid="suggest-running">
          <Notice tone="progress">{S.suggestRunning}</Notice>
        </div>
      )}
    </Dialog>
  );
}

function SuggestCards({
  outcome,
  onPick,
}: {
  outcome: SuggestOutcome;
  onPick: (s: Suggestion) => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);
  return (
    <fieldset
      data-testid="suggest-list"
      className="m-0 grid min-w-0 grid-cols-2 gap-3 border-0 p-0 lg:grid-cols-4"
    >
      <legend className="sr-only">{S.suggestListLabel}</legend>
      {outcome.options.map((opt, i) => {
        const label = suggestionLabel(opt);
        return (
          <button
            key={opt.id}
            ref={i === 0 ? first : undefined}
            type="button"
            title={S.suggestCardTitle(label.name, label.kind)}
            data-testid="suggest-card"
            data-id={opt.id}
            data-kind={opt.kind}
            data-original={opt.original ? 'true' : undefined}
            onClick={() => onPick(opt)}
            className="relative flex min-w-0 cursor-pointer flex-col items-center gap-0.5 rounded-lg border-2 border-border bg-surface p-2 text-fg outline-none hover:border-accent focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-focus"
          >
            <SuggestThumb option={opt} imageId={outcome.imageId} spot={outcome.spot} />
            <span className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1">
              {i === 0 ? (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-contrast">
                  {S.suggestBest}
                </span>
              ) : null}
              {opt.original ? (
                <span
                  className="rounded-full border border-border bg-surface px-2 py-0.5 text-xs text-fg"
                  title={S.suggestOriginalTitle}
                >
                  {S.suggestOriginal}
                </span>
              ) : null}
            </span>
            <b className="mt-1 text-center text-sm font-semibold break-words">{label.name}</b>
            <span className="text-xs text-muted">{label.kind}</span>
          </button>
        );
      })}
    </fieldset>
  );
}

const THUMB = 440;

/**
 * 一個選項的縮圖：外框附近（外框中心 ± 1.8 R）的圖片，選到的部分照原樣、其他淡淡的（28%），
 * 棋盤格底，外框的位置畫一個白圈。
 */
function SuggestThumb({
  option,
  imageId,
  spot,
}: {
  option: Suggestion;
  imageId: string;
  spot: RingSpot;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    const work = peekImageWork(imageId);
    if (!canvas || !ctx || !work) return;
    const P = THUMB;
    const m = option.mask;
    const bmp = work.bitmap;
    /* 遮罩 px → 圖片（bitmap）px */
    const kx = bmp.width / m.width;
    const ky = bmp.height / m.height;
    const half = spot.R * 1.8;
    const sx = spot.cx - half;
    const sy = spot.cy - half;
    const side = half * 2;
    ctx.clearRect(0, 0, P, P);
    ctx.fillStyle = '#d8d8de';
    ctx.fillRect(0, 0, P, P);
    ctx.fillStyle = '#ececf0';
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++)
        if ((i + j) % 2) ctx.fillRect((i * P) / 8, (j * P) / 8, P / 8, P / 8);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const drawPicture = (c: CanvasRenderingContext2D) =>
      c.drawImage(bmp, sx * kx, sy * ky, side * kx, side * ky, 0, 0, P, P);
    ctx.globalAlpha = 0.28;
    drawPicture(ctx);
    ctx.globalAlpha = 1;
    /* 選到的部分：圖片 × 遮罩 */
    const maskCanvas = makeCanvas(m.width, m.height) as HTMLCanvasElement;
    const mctx = maskCanvas.getContext('2d');
    const layer = makeCanvas(P, P) as HTMLCanvasElement;
    const lctx = layer.getContext('2d');
    if (mctx && lctx) {
      const img = mctx.createImageData(m.width, m.height);
      for (let i = 0; i < m.data.length; i++) {
        img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255;
        img.data[i * 4 + 3] = m.data[i];
      }
      mctx.putImageData(img, 0, 0);
      lctx.imageSmoothingEnabled = true;
      lctx.imageSmoothingQuality = 'high';
      drawPicture(lctx);
      lctx.globalCompositeOperation = 'destination-in';
      lctx.drawImage(maskCanvas, sx, sy, side, side, 0, 0, P, P);
      ctx.drawImage(layer, 0, 0);
    }
    ctx.beginPath();
    ctx.arc(P / 2, P / 2, P / 3.6, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.stroke();
  }, [option, imageId, spot]);
  return (
    <canvas
      ref={ref}
      width={THUMB}
      height={THUMB}
      aria-hidden
      className="block aspect-square w-full rounded-md"
    />
  );
}
