/** 預覽與匯出（規格 F80～F86）：目前這張卡畫在 canvas 上；點卡上的技能直接選取；PNG（這張、全部） */

import { useEffect, useMemo, useRef, useState } from 'react';
import { onFacesChange } from '@/core/fonts/faces';
import { type ExportFormatOption, ExportPanel, Notice, Stage } from '@/ui';
import { SendCardsButton } from '@/ui/SendCards';
import { CARD_FONT, cardsToPrint, ensureCardFonts, exportCards, makeEnv } from './exporter';
import { useImageTick } from './images';
import { currentCard, TOOL_ID } from './model';
import { type CardLayout, cardText, clearWidths, drawCard, layoutCard } from './render';
import { docNow, selectSkill, setTab, useDoc, useLibrary } from './store';
import { S } from './strings';

const SCALES = [0.5, 1, 2] as const;
const FONT_IDLE_MS = 400;

/** 用到的字變了就載入（停下 400 ms 後；第一次馬上），載好後重畫 */
function useFontTick(text: string): number {
  const [tick, setTick] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(
      () => {
        void ensureCardFonts(text).then(() => alive && setTick((n) => n + 1));
      },
      first.current ? 0 : FONT_IDLE_MS,
    );
    first.current = false;
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [text]);
  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts) return;
    const bump = () => {
      clearWidths();
      setTick((n) => n + 1);
    };
    document.fonts.addEventListener?.('loadingdone', bump);
    const off = onFacesChange(bump);
    return () => {
      off();
      document.fonts.removeEventListener?.('loadingdone', bump);
    };
  }, []);
  return tick;
}

export function Preview() {
  const doc = useDoc((s) => s.data);
  const lib = useLibrary((l) => l.data);
  const imageTick = useImageTick((t) => t.tick);
  const card = currentCard(doc);
  const text = useMemo(() => cardText(card, doc), [card, doc]);
  const fontTick = useFontTick(text);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<CardLayout | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型、圖讀好時重畫
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const env = makeEnv(doc, lib);
    const size = layoutCard(ctx, env, card);
    if (el.width !== size.width) el.width = size.width;
    if (el.height !== size.height) el.height = size.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    setLayout(drawCard(ctx, env, card));
  }, [card, doc, lib, imageTick, fontTick]);

  const formats: ExportFormatOption[] = [
    { id: 'png', label: S.preview.formats.png, description: S.preview.formatHints.png },
    { id: 'all', label: S.preview.formats.all, description: S.preview.formatHints.all },
  ];

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const el = canvas.current;
    if (!el || !layout) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * el.width;
    const y = ((e.clientY - r.top) / r.height) * el.height;
    const hit = layout.blocks.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (!hit) return;
    selectSkill(card.id, hit.skill.id);
    setTab('skills');
  };

  const w = layout?.width ?? 1200;
  const h = layout?.height ?? 800;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Stage
        width={w}
        height={h}
        aria-label={S.preview.stage}
        defaultBackground={{ kind: 'checker' }}
      >
        <canvas
          ref={canvas}
          role="img"
          aria-label={S.preview.canvasLabel(card.name.trim() || S.cards.unnamed)}
          data-testid="card-canvas"
          data-font={CARD_FONT}
          data-size={`${w}x${h}`}
          className="block size-full cursor-pointer"
          onClick={onCanvasClick}
        />
      </Stage>
      {layout?.overflow ? <Notice tone="warning">{S.preview.overflow}</Notice> : null}
      <ExportPanel
        title={S.preview.exportTitle}
        formats={formats}
        scaleOptions={SCALES}
        defaultSettings={{ format: 'png', scale: 1 }}
        baseSize={{ width: w, height: h }}
        resetKey={doc}
        extra={
          <SendCardsButton
            from={TOOL_ID}
            make={() => cardsToPrint(docNow(), useLibrary.getState().data)}
          />
        }
        onExport={(settings, ctx) =>
          exportCards(
            settings.format === 'all' ? 'all' : 'current',
            docNow(),
            useLibrary.getState().data,
            settings.scale,
            ctx,
          )
        }
      />
    </div>
  );
}
