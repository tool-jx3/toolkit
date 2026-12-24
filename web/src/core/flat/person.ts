/** 頭的疊法：後面一組、前面一組，中間放身體（扁平風頭像的胸口、全身立繪的全身） */
import type { Shape } from '@/core/vector';
import { behind } from './behind';
import { group } from './draw';
import { brows, ears, eyes, facePath, marks, mouth } from './face';
import { facewear } from './facewear';
import { backHair, bangs, frontHair, innerHair, sides, tops } from './hair';
import { hatBack, hatFront } from './hats';
import { earrings, gear, halo, horns } from './head';
import type { Colors, Look } from './parts';

/** 一層；存 PSD 時一層一個圖層 */
export interface Layer {
  name: string;
  items: Shape[];
}
export interface HeadAt {
  /** 轉頭 -100～100 */
  turn: number;
  /** % */
  eyeSize: number;
  /** 網點 */
  dotted: boolean;
}

export const headBehind = (look: Look, c: Colors, dotted: boolean): Layer[] => [
  { name: '背後', items: behind(look, c) },
  { name: '帽子後', items: hatBack(look, c) },
  { name: '後髮', items: [...backHair(look, c, dotted), ...innerHair(look, c)] },
];

export function headFront(look: Look, c: Colors, at: HeadAt): Layer[] {
  const t = at.turn / 100;
  const size = at.eyeSize / 100;
  /* 口罩在瀏海下面，其他的在上面 */
  const front = look.wear !== 'mask' && look.wear !== 'blackmask';
  const blind = look.wear === 'blindfold';
  const wear = facewear(look, c, t);
  return [
    { name: '前面的長髮', items: frontHair(look, c) },
    { name: '耳朵', items: ears(look, c) },
    { name: '臉', items: [{ type: 'path', d: facePath(look.face, t * 26), fill: c.skin }] },
    { name: '臉上的記號', items: marks(look, c, t, true) },
    { name: '嘴巴', items: mouth(look, c, t) },
    { name: '眼睛', items: blind ? [] : eyes(look, c, t, size, false) },
    { name: '眼睛下的記號', items: marks(look, c, t, false) },
    { name: '口罩', items: front ? [] : wear },
    { name: '獸耳與角', items: horns(look, c) },
    { name: '側髮', items: sides(look, c) },
    { name: '耳環', items: earrings(look, c) },
    { name: '頭頂的頭髮', items: tops(look, c) },
    { name: '瀏海', items: [group(bangs(look, c, at.dotted), { x: t * 12, y: -8 })] },
    { name: '眼睛的線', items: blind ? [] : eyes(look, c, t, size, true) },
    { name: '眉毛', items: brows(look, c, t) },
    { name: '眼鏡', items: front && look.wear !== 'fox' ? wear : [] },
    { name: '頭飾', items: gear(look, c) },
    { name: '帽子', items: hatFront(look, c, at.dotted) },
    { name: '面具', items: look.wear === 'fox' ? wear : [] },
    { name: '光環', items: halo(look, c) },
  ];
}
