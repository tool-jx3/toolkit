/** 換動作、取景、彎手指：介面上的按鈕與預覽都用這幾個。 */
import type { Vector3 } from 'three';
import { FOV, type Look, type MapKind } from '@/core/doll/stage';
import { type AngleId, mirrorTurn, sideTurn, type Turn } from './angles';
import { clipAt, clipOf } from './clips';
import { gestureOf } from './gestures';
import { handMesh, loadHand } from './hands';
import {
  aspectOf,
  bendOf,
  clipNow,
  curlOf,
  dollOf,
  frameAt,
  type HandDoc,
  noTweak,
  shotAt,
  tool,
} from './model';
import { loadMoves } from './moves';
import { dragTip } from './reach';
import { dataBox, getStage, patchView, playerBox, viewNow } from './session';
import { fromScene, type HandPaint, type Shot, type Tip } from './stage';

/** 要用到的模型與動作都下載好了嗎 */
let moves = false;
export const isReady = (d: HandDoc): boolean =>
  !!handMesh(d.type) && (moves || !!gestureOf(d.clip));
export async function ensure(d: HandDoc): Promise<void> {
  if (isReady(d)) {
    dataBox.set('ready');
    return;
  }
  dataBox.set('loading');
  try {
    await Promise.all([
      loadHand(d.type),
      gestureOf(d.clip)
        ? null
        : loadMoves().then(() => {
            moves = true;
          }),
    ]);
    if (isReady(tool.now())) dataBox.set('ready');
  } catch {
    dataBox.set('failed');
  }
}
/** 現在停在第幾秒（播放中就是這一刻） */
export const momentNow = (): number => playerBox.get()?.time() ?? tool.now().at;

/* ---------- 鏡頭 ---------- */

export function look(l: Look): void {
  getStage()?.setLook(l);
  patchView({ look: l });
}
/** 這個動作最清楚的角度（左手就左右相反） */
export const bestTurn = (d: HandDoc): Turn => {
  const [yaw, pitch] = clipNow(d).view;
  return d.lead === 'l' ? mirrorTurn({ yaw, pitch }) : { yaw, pitch };
};
export const turnOf = (d: HandDoc, id: Exclude<AngleId, 'now'>, seconds: number): Turn =>
  id === 'best' ? bestTurn(d) : sideTurn(id, frameAt(d, seconds).hands[0]!);
/** 整段動作的幾個時刻：取景用，播放時手才不會跑出畫面 */
export const samples = (d: HandDoc, n = 10): Shot[] => {
  const { seconds } = clipNow(d);
  return Array.from({ length: n }, (_, i) => shotAt(d, (seconds * i) / n));
};
export function frame(v: Partial<Turn> & { fov?: number } = {}, d: HandDoc = tool.now()): void {
  const stage = getStage();
  if (!stage || !isReady(d)) return;
  const base = viewNow().look ? stage.getLook() : { ...bestTurn(d), fov: FOV };
  look(
    stage.frameLook(
      [...samples(d), shotAt(d, momentNow())],
      { yaw: v.yaw ?? base.yaw, pitch: v.pitch ?? base.pitch, fov: v.fov ?? base.fov },
      aspectOf(d.aspect),
    ),
  );
}
export function shoot(
  d: HandDoc,
  o: { kind: MapKind; look: Look; width: number; height: number; shot: Shot },
): HTMLCanvasElement {
  const stage = getStage()!;
  return stage.shoot({ ...o, doc: dollOf(d), figures: [] } as Omit<
    HandPaint,
    'target' | 'handles'
  >);
}

/* ---------- 換動作 ---------- */

export function applyClip(id: string): void {
  const c = clipOf(id);
  if (!c) return;
  const { follow, auto } = viewNow();
  playerBox.get()?.pause();
  tool.edit((d) => {
    d.clip = c.id;
    d.at = auto ? 0 : c.best;
  });
  const d = tool.now();
  void ensure(d).then(() => {
    if (tool.now().clip !== c.id) return;
    requestAnimationFrame(() => {
      frame(follow ? bestTurn(d) : {});
      if (auto) playerBox.get()?.play();
    });
  });
}
export function setLead(lead: HandDoc['lead']): void {
  if (tool.now().lead === lead) return;
  tool.edit((d) => {
    d.lead = lead;
  });
  const l = viewNow().look;
  if (l) requestAnimationFrame(() => frame(mirrorTurn(l)));
}

/* ---------- 彎手指 ---------- */

/** 把指尖拖到場景的這一點 */
export function pullTip(tip: Tip, to: Vector3): void {
  const now = tool.now();
  const t = momentNow();
  const base = clipAt(now.clip, t, now.swap).hands[tip.hand];
  const pose = frameAt(now, t).hands[tip.hand];
  const tweak = now.tweak[tip.hand as 0 | 1];
  if (!base || !pose || !tweak) return;
  const extra = curlOf(tip.finger, tweak.curl);
  const own = tweak.fingers[tip.finger]!;
  const from = { ...own };
  for (const k of ['root', 'mid', 'tip'] as const) from[k] += extra[k];
  const got = dragTip(base.joints, tip.finger, from, fromScene(to, pose));
  for (const k of ['root', 'mid', 'tip'] as const) got[k] -= extra[k];
  tool.edit((d) => {
    d.tweak[tip.hand as 0 | 1].fingers[tip.finger] = bendOf(got, tip.finger);
  });
}
export const resetHand = (hand: 0 | 1): void =>
  tool.edit((d) => {
    d.tweak[hand] = noTweak();
  });
