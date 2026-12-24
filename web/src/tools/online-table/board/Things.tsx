/** 盤面上的東西：地圖、格線、範圍、畫的線、牌子、牌、棋子、遮罩。高低用 translateZ 排（立體時才不會互相穿過） */
import { EyeOff, Lock, SquareDashed } from 'lucide-react';
import { type CSSProperties, memo, useEffect, useMemo, useRef } from 'react';
import { readableTextColor } from '@/core/color';
import { cn } from '@/ui';
import { useFileUrl } from '../files';
import type { Area, Card, Cover, Line, MapInfo, Note, Piece } from '../model';
import { inkOn, pieceImage } from '../model';
import { S } from '../strings';
import { CELL } from './camera';
import { cellsPath, outline, turns } from './shapes';

export interface Look {
  tilt: number;
  yaw: number;
  /** 字的放大倍率：拉遠時字還是看得到 */
  k: number;
}
const px = (cells: number) => cells * CELL;
const put = (x: number, y: number, z: number, more = ''): CSSProperties => ({
  transform: `translate3d(${px(x)}px,${px(y)}px,${z}px)${more}`,
});
/** 立著的東西往後倒的角度：平面時看不到，越斜越直 */
export const standAngle = (tilt: number): number => Math.min(90, tilt + 26);

export const Ground = memo(function Ground({ map }: { map: MapInfo }) {
  const url = useFileUrl(map.image);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { cols, rows, grid, coords, gridColor } = map;
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const s = Math.min(1.5, 4000 / px(Math.max(cols, rows)));
    c.width = Math.round(px(cols) * s);
    c.height = Math.round(px(rows) * s);
    const g = c.getContext('2d')!;
    g.scale(s, s);
    if (grid) {
      for (const [color, w] of [
        ['rgb(0 0 0 / .4)', 2.2],
        [`${gridColor}8c`, 1],
      ] as const) {
        g.strokeStyle = color;
        g.lineWidth = w;
        g.beginPath();
        for (let x = 0; x <= cols; x++) {
          g.moveTo(px(x), 0);
          g.lineTo(px(x), px(rows));
        }
        for (let y = 0; y <= rows; y++) {
          g.moveTo(0, px(y));
          g.lineTo(px(cols), px(y));
        }
        g.stroke();
      }
    }
    if (coords) {
      g.font = '600 10px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 2.6;
      g.strokeStyle = 'rgb(0 0 0 / .45)';
      g.fillStyle = `${gridColor}d0`;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const t = `${x + 1}-${y + 1}`;
          g.strokeText(t, px(x + 0.5), px(y + 0.86));
          g.fillText(t, px(x + 0.5), px(y + 0.86));
        }
    }
  }, [cols, rows, grid, coords, gridColor]);
  const box = { width: px(cols), height: px(rows) };
  return (
    <div
      className="absolute top-0 left-0 bg-[#56606e] shadow-[0_0_0_3px_rgb(255_255_255/.55),0_18px_60px_rgb(0_0_0/.5)]"
      style={box}
    >
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full object-fill"
          data-testid="map-image"
        />
      ) : null}
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
});

export const Areas = memo(function Areas({ list, map }: { list: readonly Area[]; map: MapInfo }) {
  return (
    <svg
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
      width={px(map.cols)}
      height={px(map.rows)}
      style={put(0, 0, 1)}
      aria-hidden
    >
      {list.map((a) => (
        <g key={a.id} transform={`translate(${px(a.x)} ${px(a.y)})`}>
          <path d={cellsPath(a, CELL)} fill={a.color} fillOpacity={0.3} />
          <path
            d={outline(a, CELL)}
            transform={turns(a.shape) ? `rotate(${a.rot})` : undefined}
            fill="none"
            stroke={a.color}
            strokeWidth={3}
          />
        </g>
      ))}
    </svg>
  );
});

export const Lines = memo(function Lines({
  list,
  map,
}: {
  list: readonly (Pick<Line, 'color' | 'width' | 'pts'> & { id: string })[];
  map: MapInfo;
}) {
  return (
    <svg
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
      width={px(map.cols)}
      height={px(map.rows)}
      style={put(0, 0, 2)}
      aria-hidden
    >
      {list.map((l) => (
        <polyline
          key={l.id}
          points={l.pts.map((v) => (v * CELL).toFixed(1)).join(' ')}
          fill="none"
          stroke={l.color}
          strokeWidth={l.width * CELL}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
});

/** 沒有本體可以抓的東西（範圍、遮罩）：左上角一個小標籤，拖它就是拖整個 */
export function Handle({
  table,
  id,
  x,
  y,
  z,
  label,
  color,
  look,
  picked,
}: {
  table: 'areas' | 'covers';
  id: string;
  x: number;
  y: number;
  z: number;
  label: string;
  color: string;
  look: Look;
  picked: boolean;
}) {
  return (
    <button
      type="button"
      data-item={`${table}:${id}`}
      data-testid={`${table}-handle`}
      className={cn(
        'absolute bottom-0 left-0 flex cursor-grab items-center gap-1 rounded-sm border px-1 text-[11px] leading-4 font-bold whitespace-nowrap shadow-1',
        picked ? 'border-white ring-2 ring-white/70' : 'border-black/30',
      )}
      style={{
        ...put(x, y, z, ` rotateZ(${-look.yaw}deg) rotateX(${-look.tilt}deg) scale(${look.k})`),
        transformOrigin: '0 100%',
        background: color,
        color: readableTextColor(color),
      }}
    >
      <SquareDashed className="size-3" aria-hidden />
      {label}
    </button>
  );
}

export const CoverBox = memo(function CoverBox({ c, gm }: { c: Cover; gm: boolean }) {
  const w = px(c.w);
  const h = px(c.h);
  const t = px(c.tall);
  /* 遮罩：玩家看到整塊、GM 看到半透明；開了之後只有 GM 看得到虛線 */
  if (c.mask && c.open)
    return gm ? (
      <div
        className="pointer-events-none absolute top-0 left-0 border-2 border-dashed"
        style={{ ...put(c.x, c.y, 3), width: w, height: h, borderColor: c.color }}
      />
    ) : null;
  const alpha = c.mask && gm ? 0.55 : 1;
  const base = c.mask ? 2.5 + t : t;
  const face = (shade: number): CSSProperties => ({
    background: `color-mix(in srgb, ${c.color}, black ${shade}%)`,
    opacity: alpha,
  });
  if (c.tall === 0)
    return (
      <div
        data-cover
        data-testid="cover"
        className={cn('absolute top-0 left-0', !c.mask && 'pointer-events-none')}
        style={{ ...put(c.x, c.y, c.mask ? 2.5 : 0.6), width: w, height: h, ...face(0) }}
      />
    );
  return (
    <div
      className="pointer-events-none absolute top-0 left-0 [transform-style:preserve-3d]"
      style={{ ...put(c.x, c.y, 0), width: w, height: h }}
      data-testid="cover"
    >
      <div
        className="absolute inset-0 shadow-[inset_0_0_0_1.5px_rgb(255_255_255/.25)]"
        style={{ ...face(0), transform: `translateZ(${base}px)` }}
      />
      {(
        [
          [`rotateX(-90deg)`, '0 100%', { left: 0, top: h - t, width: w, height: t }, 28],
          [`rotateX(90deg)`, '0 0', { left: 0, top: 0, width: w, height: t }, 44],
          [`rotateY(90deg)`, '100% 0', { left: w - t, top: 0, width: t, height: h }, 36],
          [`rotateY(-90deg)`, '0 0', { left: 0, top: 0, width: t, height: h }, 20],
        ] as const
      ).map(([transform, transformOrigin, box, shade]) => (
        <div
          key={transform}
          className="absolute"
          style={{ ...box, transform, transformOrigin, ...face(shade) }}
        />
      ))}
    </div>
  );
});

export const NoteCard = memo(function NoteCard({
  n,
  picked,
  gm,
  look,
}: {
  n: Note;
  picked: boolean;
  gm: boolean;
  look: Look;
}) {
  const url = useFileUrl(n.open || gm ? n.image : '');
  const closed = !n.open;
  return (
    <div
      data-item={`notes:${n.id}`}
      data-testid="board-note"
      className={cn(
        'absolute top-0 left-0 flex cursor-grab items-center justify-center overflow-hidden rounded-[5px] border border-black/25 p-1 text-center leading-snug shadow-[0_3px_8px_rgb(0_0_0/.35)]',
        picked && 'ring-3 ring-white',
        n.hidden && 'opacity-60',
      )}
      style={{
        ...put(n.x, n.y, 3 + (n.z % 100) * 0.05),
        width: px(n.w),
        height: px(n.h),
        background: url ? undefined : n.color,
        color: readableTextColor(n.color),
        fontSize: 13,
        transition: 'transform .18s',
      }}
    >
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
      {closed ? (
        <span className="relative rounded-sm bg-black/55 px-1.5 text-white">
          {n.back || S.board.closed}
        </span>
      ) : n.text ? (
        <span
          className={cn(
            'relative whitespace-pre-wrap',
            url && 'rounded-sm bg-black/60 px-1 text-white',
          )}
        >
          {n.text}
        </span>
      ) : null}
      {n.hidden ? (
        <EyeOff
          className="absolute top-1 right-1 size-4 rounded-sm bg-black/60 p-0.5 text-white"
          style={{ transform: `scale(${look.k})` }}
          aria-label={S.board.hidden}
        />
      ) : null}
    </div>
  );
});

export const CARD_W = 1.5;
export const CARD_H = 2.1;
export function CardFace({ card, text }: { card: Pick<Card, 'open' | 'color'>; text: string }) {
  const suit = /^([♠♥♦♣])(.{1,2})$/u.exec(text);
  if (!text)
    return (
      <span
        aria-label={S.cards.back}
        role="img"
        className="absolute inset-1 rounded-[3px] border border-white/60"
        style={{
          background: `repeating-linear-gradient(45deg, rgb(255 255 255 / .16) 0 4px, transparent 4px 9px), ${card.color}`,
        }}
      />
    );
  if (suit)
    return (
      <span
        className={cn('font-bold', '♥♦'.includes(suit[1]!) ? 'text-[#c22f2f]' : 'text-[#1b1d22]')}
      >
        <span className="absolute top-0.5 left-1.5 text-sm leading-4">{suit[2]}</span>
        <span className="text-[34px] leading-none">{suit[1]}</span>
        <span className="absolute right-1.5 bottom-0.5 rotate-180 text-sm leading-4">
          {suit[2]}
        </span>
      </span>
    );
  return (
    <span className="line-clamp-6 text-[12px] leading-tight break-words whitespace-pre-wrap">
      {text}
    </span>
  );
}
export const TableCard = memo(function TableCard({ c, picked }: { c: Card; picked: boolean }) {
  return (
    <div
      data-item={`cards:${c.id}`}
      data-testid="table-card"
      className={cn(
        'absolute top-0 left-0 flex cursor-grab items-center justify-center rounded-md border border-black/30 bg-white p-1 text-center text-[#1b1d22] shadow-[0_3px_8px_rgb(0_0_0/.4)]',
        picked && 'ring-3 ring-[#ffd54a]',
      )}
      style={{
        ...put(c.x, c.y, 8 + (c.z % 200) * 0.05, ` rotateZ(${c.rot}deg)`),
        width: px(CARD_W),
        height: px(CARD_H),
        transition: 'transform .18s',
      }}
    >
      <CardFace card={c} text={c.open ? c.text : ''} />
      {!c.open && c.text ? <span className="sr-only">{c.text}</span> : null}
    </div>
  );
});

export const PieceToken = memo(function PieceToken({
  p,
  look,
  picked,
  turn,
  dragging,
}: {
  p: Piece;
  look: Look;
  picked: boolean;
  turn: boolean;
  dragging: boolean;
}) {
  const url = useFileUrl(pieceImage(p));
  const size = px(p.size);
  const solid = look.tilt > 8;
  const k = look.k;
  const bars = useMemo(
    () => p.stats.filter((s) => s.max !== null && s.max > 0).slice(0, 2),
    [p.stats],
  );
  const face = url ? (
    <img
      src={url}
      alt=""
      draggable={false}
      className={cn(
        'size-full',
        solid ? 'object-contain object-bottom' : 'object-cover object-top',
      )}
      style={{ filter: solid ? 'drop-shadow(0 0 1.5px rgb(0 0 0 / .7))' : undefined }}
    />
  ) : (
    <span
      className={cn(
        'flex size-full items-center justify-center font-bold',
        solid && 'rounded-full border-3 border-white/80 shadow-2',
      )}
      style={{ background: p.color, color: inkOn(p.color), fontSize: size * 0.46 }}
    >
      {[...p.name.trim()][0] ?? '?'}
    </span>
  );
  const plate = (
    <span
      className="flex flex-col items-center gap-0.5"
      style={solid ? undefined : { transform: `scale(${k})`, transformOrigin: '50% 0' }}
    >
      <span className="max-w-32 truncate rounded-sm bg-white/90 px-1 text-[11px] leading-4 font-bold text-[#17202b] shadow-1">
        {p.name}
      </span>
      {bars.map((s, i) => (
        <span
          key={s.name}
          title={`${s.name} ${s.now}／${s.max}`}
          className="block h-1.5 w-12 overflow-hidden rounded-full border border-black/50 bg-black/60"
        >
          <span
            className="block h-full"
            style={{
              width: `${Math.min(100, Math.max(0, (s.now / s.max!) * 100))}%`,
              background: i === 0 ? '#5fc26c' : '#5b9bea',
            }}
          />
        </span>
      ))}
      {p.marks.length ? (
        <span className="flex max-w-32 flex-wrap justify-center gap-0.5">
          {p.marks.map((m) => (
            <span
              key={m}
              className="rounded-sm bg-[#7a2f8f] px-1 text-[10px] leading-3.5 text-white"
            >
              {m}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
  return (
    <div
      data-item={`pieces:${p.id}`}
      data-testid="piece"
      data-name={p.name}
      className={cn(
        'absolute top-0 left-0 [transform-style:preserve-3d]',
        p.locked ? 'cursor-pointer' : 'cursor-grab',
      )}
      style={{
        ...put(p.x, p.y, 20 + (p.z % 400) * 0.05 + (dragging ? 14 : 0)),
        width: size,
        height: size,
        transition: dragging ? undefined : 'transform .22s ease-out',
      }}
    >
      <span
        className={cn(
          'absolute inset-0 rounded-[4px] border-2',
          picked && 'ring-3 ring-white',
          turn && 'shadow-[0_0_0_4px_#ffd54a,0_0_22px_8px_rgb(255_213_74/.75)]',
        )}
        style={{
          borderColor: p.color,
          background: solid
            ? `color-mix(in srgb, ${p.color}, transparent 72%)`
            : 'rgb(0 0 0 / .25)',
        }}
      />
      {solid ? (
        <span
          className="absolute bottom-1/2 left-1/2"
          style={{
            transformOrigin: '50% 100%',
            transform: `translateX(-50%) translateZ(${size * (url ? 1.25 : 0.82) + 4}px) rotateZ(${-look.yaw}deg) rotateX(${-look.tilt}deg) scale(${k})`,
          }}
        >
          {plate}
        </span>
      ) : null}
      {solid ? (
        <span
          className="absolute flex flex-col items-center justify-end"
          style={{
            left: 0,
            bottom: size / 2,
            width: size,
            height: size * 1.25,
            transformOrigin: '50% 100%',
            transform: `rotateZ(${-look.yaw}deg) translateY(${size * 0.3}px) rotateX(${-standAngle(look.tilt)}deg)`,
          }}
        >
          <span
            className={cn(url ? 'size-full' : 'aspect-square w-[82%]', p.hidden && 'opacity-55')}
          >
            {face}
          </span>
        </span>
      ) : (
        <>
          <span
            className={cn(
              'absolute inset-[2px] overflow-hidden rounded-[3px]',
              p.hidden && 'opacity-55',
            )}
            style={{ rotate: `${p.rot}deg` }}
          >
            {face}
          </span>
          <span className="absolute top-full left-1/2 mt-0.5 -translate-x-1/2">{plate}</span>
        </>
      )}
      {p.hidden || p.locked ? (
        <span
          className="absolute top-0.5 right-0.5 flex gap-0.5 rounded-sm bg-black/65 p-0.5 text-white"
          style={{ scale: k, transformOrigin: '100% 0' }}
        >
          {p.hidden ? <EyeOff className="size-3" aria-label={S.board.hidden} /> : null}
          {p.locked ? <Lock className="size-3" aria-label={S.board.locked} /> : null}
        </span>
      ) : null}
    </div>
  );
});
