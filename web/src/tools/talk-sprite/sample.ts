/** 還沒放圖時的人物：用本站的 Q 版零件（core/chibi）畫，同一個人的每一張位置都一樣 */
import { makeMood, sampleCharacter } from '@/core/chibi/character';
import { figure } from '@/core/chibi/figure';
import type { Mood } from '@/core/chibi/parts';
import { drawPicture } from '@/core/vector';
import type { SampleId } from './model';

const VIEW = { width: 1500, height: 1500, x: 750, y: 640 };
const MOODS: Record<SampleId, { base: Partial<Mood>; half: Mood['mouth']; open: Mood['mouth'] }> = {
  calm: { base: { mouth: 'smile' }, half: 'o', open: 'open' },
  happy: {
    base: { mouth: 'cat', brow: 'arc', eyeL: 'sparkle', eyeR: 'sparkle' },
    half: 'open',
    open: 'laugh',
  },
  angry: {
    base: { mouth: 'frown', brow: 'angry', eyeL: 'glare', eyeR: 'glare', blush: 'none' },
    half: 'teeth',
    open: 'shout',
  },
  shock: {
    base: { mouth: 'wavy', brow: 'up', eyeL: 'wide', eyeR: 'wide', blush: 'none' },
    half: 'o',
    open: 'gasp',
  },
  sad: {
    base: { mouth: 'frown', brow: 'worried', eyeL: 'teary', eyeR: 'teary' },
    half: 'o',
    open: 'cry',
  },
  sly: {
    base: { mouth: 'smirk', brow: 'flat', eyeL: 'half', eyeR: 'half' },
    half: 'smile',
    open: 'fang',
  },
};
export function sampleMoods(id: SampleId): Mood[] {
  const { base, half, open } = MOODS[id];
  const shut = { eyeL: 'closed', eyeR: 'closed' } as const;
  return [
    makeMood(base),
    makeMood({ ...base, mouth: half }),
    makeMood({ ...base, mouth: open }),
    makeMood({ ...base, ...shut }),
    makeMood({ ...base, ...shut, mouth: open }),
  ];
}
function sheet(who: number, mood: Mood): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = VIEW.width;
  c.height = VIEW.height;
  const items = figure(
    sampleCharacter(who),
    { mood, pose: 'down', flip: false, turn: 0, eyeSize: 100 },
    15,
  );
  drawPicture(c.getContext('2d')!, {
    width: VIEW.width,
    height: VIEW.height,
    items: [{ type: 'group', items, x: VIEW.x, y: VIEW.y }],
  });
  return c;
}
const cache = new Map<string, HTMLCanvasElement[]>();
/** 五張圖：閉嘴、半開、張嘴、閉眼閉嘴、閉眼張嘴（裁成一樣的範圍） */
export function samplePics(who: number, id: SampleId): HTMLCanvasElement[] {
  const key = `${who}:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const all = sampleMoods(id).map((m) => sheet(who, m));
  const box = { l: VIEW.width, t: VIEW.height, r: 0, b: 0 };
  const px = all[0]!.getContext('2d')!.getImageData(0, 0, VIEW.width, VIEW.height).data;
  for (let y = 0; y < VIEW.height; y += 2)
    for (let x = 0; x < VIEW.width; x += 2)
      if (px[(y * VIEW.width + x) * 4 + 3]! > 8) {
        box.l = Math.min(box.l, x);
        box.r = Math.max(box.r, x + 2);
        box.t = Math.min(box.t, y);
        box.b = Math.max(box.b, y + 2);
      }
  /* 左右留一樣寬，身體才會在正中間 */
  const half = Math.min(VIEW.x, Math.max(VIEW.x - box.l, box.r - VIEW.x) + 4);
  const out = all.map((src) => {
    const c = document.createElement('canvas');
    c.width = half * 2;
    c.height = box.b - box.t + 4;
    c.getContext('2d')!.drawImage(src, half - VIEW.x, 4 - box.t);
    return c;
  });
  if (cache.size > 24) cache.clear();
  cache.set(key, out);
  return out;
}
