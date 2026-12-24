/** 換動作、加一層時，每種動作一開始的樣子：從現成的特效裡挑，沒有的另外配 */
import { type Motion, normalizeLayer } from '@/core/spellfx';
import { type FxLayer, PARTS, SKILLS, unpack } from './catalog';
import { PLAIN_SOUND } from './rules';

/** 不用第一個找到的，改用這個零件的 */
const BETTER: Partial<Record<Motion, string>> = {
  nova: 'flash-burst',
  drift: 'stardust',
  surge: 'whirlpool',
  fountain: 'cleansing-rain',
  arc: 'comet-spray',
  rain: 'water-curtain',
  fireball: 'wildfire',
};
const OWN: Partial<Record<Motion, object>> = {
  horizon: { radius: 62, life: 4, glow: 1.4, color: '#ffd9a0', endColor: '#ff6a2a' },
  infall: {
    count: 260,
    size: 1.1,
    radius: 150,
    height: 0,
    turns: 1.2,
    spread: 0.4,
    trail: 0.35,
    life: 3,
    glow: 1.6,
    color: '#9fd4ff',
    endColor: '#ff8a4a',
  },
};
const cache = new Map<Motion, FxLayer>();
function find(motion: Motion): FxLayer {
  const own = OWN[motion];
  if (own)
    return { ...normalizeLayer({ ...own, motion }, 1), sound: { ...PLAIN_SOUND }, image: null };
  const has = (p: { layers: readonly object[] }) =>
    p.layers.some((l) => (l as { motion: Motion }).motion === motion);
  const from =
    PARTS.find((p) => p.id === BETTER[motion] && has(p)) ?? PARTS.find(has) ?? SKILLS.find(has)!;
  return unpack(from.layers).find((l) => l.motion === motion)!;
}
export function starterOf(motion: Motion): FxLayer {
  let l = cache.get(motion);
  if (!l) {
    l = { ...find(motion), delay: 0, after: 0, event: 'start', name: '', role: null, travel: null };
    cache.set(motion, l);
  }
  return structuredClone(l);
}
