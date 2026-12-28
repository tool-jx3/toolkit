/** 頭像、外框疊成一張圖。單位：中心 (0, 0)、邊長 1000 */

import type { FaceGuess } from '@/core/image/face';
import { headOf } from '@/core/image/face';
import type { Picture, Shape } from '@/core/vector';
import { type Bitmap, rect } from '@/core/vector/kit';
import { madeOpening, ringShapes } from './art';
import { home, type IconRingDoc, type Place } from './model';
import { disc, EDGE } from './polar';

/** 自己放的外框：處理好的圖與量到的洞（直徑 %，null＝不圓） */
export interface OwnRing extends Bitmap {
  opening: number | null;
}

/** zoom 100：頭像的短邊、外框的長邊是整張圖 */
function placed(img: Bitmap, p: Place, by: 'cover' | 'contain'): Shape {
  const side = by === 'cover' ? Math.min(img.width, img.height) : Math.max(img.width, img.height);
  const k = (EDGE * 2) / side;
  return {
    type: 'group',
    x: p.x * 10,
    y: p.y * 10,
    rotate: p.angle,
    scale: p.zoom / 100,
    mirror: p.flip,
    items: [
      {
        type: 'image',
        source: img.source,
        x: (-img.width * k) / 2,
        y: (-img.height * k) / 2,
        w: img.width * k,
        h: img.height * k,
      },
    ],
  };
}

/** 現在頭像裁成多大的圓（% 的直徑；100＝不裁）；沒有外框時不裁 */
export function maskOf(d: IconRingDoc, own: OwnRing | null): number {
  if (!d.autoMask) return d.mask;
  if (d.source === 'made') return madeOpening(d);
  return own?.opening ?? 100;
}

function frame(d: IconRingDoc, items: readonly Shape[]): Picture {
  const s = d.size;
  return {
    width: s,
    height: s,
    items: [
      {
        type: 'group',
        x: s / 2,
        y: s / 2,
        scale: s / 1000,
        ...(d.shape === 'round' ? { clip: disc(EDGE) } : {}),
        items,
      },
    ],
  };
}
function ringLayer(d: IconRingDoc, own: OwnRing | null): Shape[] {
  if (d.source === 'own') return own ? [placed(own, d.ring, 'contain')] : [];
  return [
    {
      type: 'group',
      x: d.ring.x * 10,
      y: d.ring.y * 10,
      rotate: d.ring.angle,
      scale: d.ring.zoom / 100,
      mirror: d.ring.flip,
      items: ringShapes(d, d),
    },
  ];
}

export const ringPicture = (d: IconRingDoc, own: OwnRing | null): Picture =>
  frame(d, ringLayer(d, own));

export function iconPicture(
  d: IconRingDoc,
  own: OwnRing | null,
  face: Bitmap | null,
  place: Place = home(),
): Picture {
  const mask = maskOf(d, own);
  const inside: Shape[] = [
    ...(d.hasBack ? [rect(-EDGE, -EDGE, EDGE * 2, EDGE * 2, { fill: d.back })] : []),
    ...(face ? [placed(face, place, 'cover')] : []),
  ];
  return frame(d, [
    mask < 100
      ? {
          type: 'group',
          clip: disc((EDGE * mask * d.ring.zoom) / 10000, d.ring.x * 10, d.ring.y * 10),
          items: inside,
        }
      : { type: 'group', items: inside },
    ...ringLayer(d, own),
  ]);
}

/** 對準臉：頭（含頭髮）的高是洞的 58%，放在洞的中間 */
export function aimFace(
  d: IconRingDoc,
  own: OwnRing | null,
  face: FaceGuess,
  img: { width: number; height: number },
): Place {
  const head = headOf(face);
  const open = (1000 * maskOf(d, own) * d.ring.zoom) / 10000;
  const unit = 1000 / Math.min(img.width, img.height);
  const zoom = Math.min(8, Math.max(0.1, (open * 0.58) / (head.size * img.height * unit)));
  return {
    ...home(),
    zoom: Math.round(zoom * 100),
    x: Math.round(d.ring.x - (head.x - 0.5) * img.width * unit * zoom * 0.1),
    y: Math.round(d.ring.y - (head.y - 0.5) * img.height * unit * zoom * 0.1),
  };
}
