/**
 * 工作台（介面質感第三批，2026-12-13）：Stage 與 PanZoomViewport 的 surface="desk"——比面板深一階的底、很淡的點格，
 * 作品沒有外框線、只有兩層陰影，透明棋盤格只在作品的範圍裡。第五批（2026-12-14）起 Stage 的預設是工作台；
 * 「素色（原本）」是 Stage 的 surface="plain"、PanZoomViewport 不給 surface 的樣子，比較用。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Box } from '@/core/layout';
import { Field, Section, Segmented, Stage } from '@/ui';
import { type PanZoomView, PanZoomViewport } from '@/ui/PanZoomViewport';

const CARD_W = 360;
const CARD_H = 240;
/** 盤面示範的作品範圍（世界座標） */
const SHEET: Box = { x: 0, y: 0, width: 400, height: 260 };

type Surface = 'desk' | 'plain';

/** 示範的作品：四角是透明的圓角卡片（看得出棋盤格只在作品的範圍裡） */
function paintCard(c: HTMLCanvasElement) {
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = '#f3ead6';
  ctx.beginPath();
  ctx.roundRect(8, 8, CARD_W - 16, CARD_H - 16, 28);
  ctx.fill();
  ctx.fillStyle = '#7a3b2e';
  ctx.fillRect(32, 34, 150, 14);
  ctx.fillStyle = '#a89a80';
  for (let i = 0; i < 5; i++) ctx.fillRect(32, 70 + i * 22, i === 4 ? 160 : 230, 6);
  ctx.strokeStyle = '#b3261e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(282, 160, 36, 0, Math.PI * 2);
  ctx.stroke();
}

/** 盤面示範：作畫時只畫作品（工作台時沒畫到的地方透出工作台） */
function paintBoard(ctx: CanvasRenderingContext2D, v: PanZoomView) {
  const a = v.toScreen(SHEET.x, SHEET.y);
  const w = SHEET.width * v.scale;
  const h = SHEET.height * v.scale;
  ctx.fillStyle = '#fbf8f1';
  ctx.fillRect(a.x, a.y, w, h);
  ctx.strokeStyle = '#d9cfbd';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 20; x < SHEET.width; x += 20) {
    const sx = Math.round(a.x + x * v.scale) + 0.5;
    ctx.moveTo(sx, a.y);
    ctx.lineTo(sx, a.y + h);
  }
  for (let y = 20; y < SHEET.height; y += 20) {
    const sy = Math.round(a.y + y * v.scale) + 0.5;
    ctx.moveTo(a.x, sy);
    ctx.lineTo(a.x + w, sy);
  }
  ctx.stroke();
  ctx.fillStyle = '#4b6b8a';
  const r = v.toScreen(60, 60);
  ctx.fillRect(r.x, r.y, 160 * v.scale, 100 * v.scale);
}

export function DeskDemo() {
  const [surface, setSurface] = useState<Surface>('desk');
  const card = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (card.current) paintCard(card.current);
  }, []);
  const draw = useCallback(paintBoard, []);
  const desk = surface === 'desk' ? ('desk' as const) : undefined;
  return (
    <Section title="工作台 Stage（預設）／PanZoomViewport surface=&quot;desk&quot;">
      <Field label="舞台的底" hint="工作台：點格固定不動，作品只有陰影、棋盤格只在作品裡。">
        <Segmented<Surface>
          value={surface}
          onValueChange={setSurface}
          options={[
            { value: 'desk', label: '工作台' },
            { value: 'plain', label: '素色（原本）' },
          ]}
        />
      </Field>
      <div className="flex min-w-0 flex-col gap-3" data-testid="gallery-desk">
        <Stage width={CARD_W} height={CARD_H} surface={surface} aria-label="工作台示範">
          <canvas ref={card} width={CARD_W} height={CARD_H} className="block size-full" />
        </Stage>
        <PanZoomViewport
          world={SHEET}
          padding={24}
          surface={desk}
          sheet={SHEET}
          draw={draw}
          aria-label="工作台示範的盤面"
          className="h-64!"
        />
      </div>
    </Section>
  );
}
