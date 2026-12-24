/** 把零件疊成一格。同樣的角色、動作、格數一定畫出同樣的點 */
import type { ActionId, Look } from '../parts';
import { back, backFront, tail } from './backs';
import { arm, coat, hand, legs, lower, torso } from './body';
import { drawFace, faceExtra } from './face';
import { fx } from './fx';
import { backHair, frontHair, hairTies } from './hair';
import { COVERS, earsBehind, earsFront, halo, hat } from './headwear';
import { beam, item, offhand } from './items';
import { GROUND, Sprite } from './pen';
import { ATTACK, jointsOf, poseOf, REST } from './rig';

export interface FrameOptions {
  /** 外框的顏色；空字串＝不換；'soft'＝用零件自己的深色 */
  rim: string;
  /** 外面再描一圈幾格 */
  edge: number;
  edgeColor: string;
  /** 不畫特效 */
  plain?: boolean;
}
export const RIM: FrameOptions = { rim: '#0b0710', edge: 0, edgeColor: '#ffffff' };

/** 擋在手前面的東西 */
const COVER_HAND: ReadonlySet<Look['off']> = new Set(['shield', 'kite', 'book', 'orb']);

/** 不會跟著姿勢變的層（頭、頭髮）：畫過的留著 */
const cache = new Map<string, Sprite>();
function layer(key: string, draw: (s: Sprite) => void): Sprite {
  let hit = cache.get(key);
  if (!hit) {
    hit = Sprite.of(draw);
    if (cache.size > 400) cache.clear();
    cache.set(key, hit);
  }
  return hit;
}

export function frame(
  look: Look,
  action: ActionId,
  i: number,
  n: number,
  o: FrameOptions = RIM,
): Sprite {
  const pose = poseOf(action, look, i, n);
  const c = look.colors;
  const j = jointsOf(pose, look.height);
  const key = JSON.stringify([
    look.hair,
    look.bangs,
    look.ahoge,
    look.tips,
    look.ears,
    look.hat,
    look.extra,
    look.eyes,
    look.mouth,
    c,
  ]);
  const s = new Sprite();
  const [hx, hy] = j.head.map(Math.round) as [number, number];
  /** 越下面飄得越多 */
  const flow = (y: number) => (y < 20 ? 0 : -pose.sway * Math.min(1.4, ((y - 20) / 26) ** 1.4));
  const covered = COVERS.has(look.hat);

  back(s, look.back, c, j, pose);
  s.over(
    layer(`back${key}`, (q) => {
      earsBehind(q, look.ears, c);
      backHair(q, look.hair, c, look.tips, false);
    }),
    hx,
    hy,
    flow,
  );
  tail(s, look.tail, c, j, pose);
  /* 右手（遠的那一側）拿著的東西在身體後面、頭的前面 */
  const tool = pose.tool ?? REST[look.item];
  /* 兩隻手一起用的東西：左手不拿別的 */
  const both = look.item === 'rifle' || (look.item === 'bow' && action === 'attack');
  arm(s, look, c, j, 'far');
  legs(s, look, c, j, 'far');
  legs(s, look, c, j, 'near');
  lower(s, look, c, j, pose);
  torso(s, look, c, j);
  coat(s, look, c, j, pose);
  backFront(s, look.back, c, j, pose);
  const head = layer(`head${pose.mood}${key}`, (q) => {
    drawFace(q, c, look, pose.mood);
    frontHair(q, look.bangs, look.ahoge && !covered, c, look.tips);
    hairTies(q, look.hair, c);
    if (!covered) earsFront(q, look.ears, c);
    if (look.extra !== 'foxMask') faceExtra(q, look.extra, c);
    hat(q, look.hat, c, look.bangs !== 'none');
    if (look.extra === 'foxMask') faceExtra(q, look.extra, c);
    if (covered) earsFront(q, look.ears, c);
  });
  s.over(head, hx, hy);
  s.over(
    layer(`near${key}`, (q) => backHair(q, look.hair, c, look.tips, true)),
    hx,
    hy,
    flow,
  );
  const held = look.item !== 'none' && action !== 'sleep';
  if (held) {
    item(s, look.item, c, j.far.hand, tool, pose.sway);
    hand(s, c, j, 'far');
  } else if (action === 'attack' || action === 'cast' || action === 'wave') {
    arm(s, look, c, j, 'far');
    hand(s, c, j, 'far');
  } else hand(s, c, j, 'far');
  arm(s, look, c, j, 'near');
  const off = !both && action !== 'sleep' ? look.off : 'none';
  offhand(s, off, c, j.near.hand, pose.sway, pose.near[0]);
  if (!COVER_HAND.has(off)) hand(s, c, j, 'near');

  let out = s;
  if (pose.lie) out = s.lie();
  if (o.rim === '') out.bare();
  else if (o.rim !== 'soft') out.rim(o.rim);
  if (o.edge) out.edge(o.edgeColor, o.edge);
  if (look.hat === 'halo' && !pose.lie) halo(out, hx, hy, pose.wag > 0.3 ? 1 : 0);
  if (held && look.item === 'flashlight' && !pose.lie) beam(out, j.far.hand, tool);
  if (pose.flash) out.tint(out.mask(), '#ffffff', 130);
  if (!o.plain && pose.fx) {
    const under = Sprite.of((q) => fx(q, pose, j, c, look.item, true));
    under.over(out);
    fx(under, pose, j, c, look.item, false);
    out = under;
  }
  return out;
}
export { ATTACK, GROUND };
