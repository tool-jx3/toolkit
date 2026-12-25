/** 換動作、換錯誤、取景：介面上的按鈕與預覽都用這幾個。 */
import { angleOf } from '@/core/doll/angles';
import { FOV, type Look, type MapKind } from '@/core/doll/stage';
import { clipOf } from './catalog';
import { type Kit, kitOf, loadKit } from './library';
import { aspectOf, clipNow, dollOf, type GymDoc, shotAt, tool } from './model';
import {
  type AngleId,
  dataBox,
  getStage,
  patchView,
  playerBox,
  touchedBox,
  viewNow,
} from './session';
import { aimLook, type GymPaint, type Shot } from './stage';

export const kitNow = (d: Pick<GymDoc, 'clip' | 'sex'>): Kit | undefined => kitOf(d.clip, d.sex);
export const isReady = (d: GymDoc): boolean => !!kitNow(d);
export async function ensure(d: Pick<GymDoc, 'clip' | 'sex'>): Promise<void> {
  if (kitNow(d)) {
    dataBox.set('ready');
    return;
  }
  dataBox.set('loading');
  const mine = () => {
    const now = tool.now();
    return now.clip === d.clip && now.sex === d.sex;
  };
  try {
    await loadKit(d.clip, d.sex);
    if (mine()) dataBox.set('ready');
  } catch {
    if (mine()) dataBox.set('failed');
  }
}
/** 現在停在第幾秒（播放中就是這一刻） */
export const momentNow = (): number => playerBox.get()?.time() ?? tool.now().at;

/* ---------- 鏡頭 ---------- */

export function look(l: Look): void {
  getStage()?.setLook(l);
  patchView({ look: l });
}
/** 整段動作的幾個時刻：取景用，播放時人才不會跑出畫面 */
export const samples = (d: GymDoc, kit: Kit, n = 8): Shot[] =>
  Array.from({ length: n }, (_, i) => shotAt(d, kit, (clipNow(d).seconds * i) / n));
/** 這個角度剛好裝得下整段動作的鏡頭 */
export function lookFor(d: GymDoc, id: Exclude<AngleId, 'now'>, fov: number): Look | null {
  const stage = getStage();
  const kit = kitNow(d);
  if (!stage || !kit) return null;
  const aspect = aspectOf(d.aspect);
  const guide = id === 'guide' ? kit.take.guides[d.mistake] : undefined;
  if (id === 'guide' || id === 'best') return aimLook(guide ?? kit.take.aim, fov, aspect, d.mirror);
  return stage.frameLook(samples(d, kit), { ...angleOf(id, false)!, fov }, aspect);
}
export function face(id: Exclude<AngleId, 'now'>): void {
  const l = lookFor(tool.now(), id, viewNow().look?.fov ?? FOV);
  if (l) look(l);
}
/** 換動作、換錯誤之後轉到看得清楚的角度 */
export const faceBest = (): void => face(tool.now().mistake ? 'guide' : 'best');
/** 角度不變，剛好裝進畫面 */
export function frame(v: Partial<Pick<Look, 'yaw' | 'pitch' | 'fov'>> = {}): void {
  const stage = getStage();
  const d = tool.now();
  const kit = kitNow(d);
  if (!stage || !kit) return;
  const base = stage.getLook();
  look(
    stage.frameLook(
      samples(d, kit),
      { yaw: v.yaw ?? base.yaw, pitch: v.pitch ?? base.pitch, fov: v.fov ?? base.fov },
      aspectOf(d.aspect),
    ),
  );
}
export function shoot(
  d: GymDoc,
  o: { kind: MapKind; look: Look; width: number; height: number; shot: Shot },
): HTMLCanvasElement {
  return getStage()!.shoot({ ...o, doc: dollOf(d), figures: [] } as Omit<
    GymPaint,
    'target' | 'handles'
  >);
}

/* ---------- 換動作 ---------- */

/** 資料好了之後再轉鏡頭、播放 */
async function settle(id: string): Promise<void> {
  await ensure(tool.now());
  const now = tool.now();
  if (now.clip !== id || !isReady(now)) return;
  const { follow, auto } = viewNow();
  requestAnimationFrame(() => {
    if (follow) faceBest();
    if (auto) playerBox.get()?.play();
  });
}
export function applyClip(id: string): void {
  const c = clipOf(id);
  if (!c) return;
  playerBox.get()?.pause();
  touchedBox.set(null);
  tool.edit((d) => {
    d.clip = c.id;
    d.at = c.peak;
    d.mistake = '';
    /* 只看一塊的時候，換成新動作最用力的那一塊 */
    if (!c.muscles.some(([i]) => i === d.muscle)) d.muscle = c.muscles[0]?.[0] ?? 0;
  });
  void settle(c.id);
}
/** 看一種錯誤；'' ＝回到正確的動作 */
export function applyMistake(id: string): void {
  tool.edit((d) => {
    d.mistake = id;
    d.wrong = true;
  });
  void settle(tool.now().clip);
}
export function setWrong(wrong: boolean): void {
  tool.edit((d) => {
    d.wrong = wrong;
  });
}
export function setMirror(mirror: boolean): void {
  if (tool.now().mirror === mirror) return;
  tool.edit((d) => {
    d.mirror = mirror;
  });
  const s = getStage();
  if (!s) return;
  const l = s.getLook();
  look({ ...l, yaw: -l.yaw, at: [-l.at[0], l.at[1], l.at[2]] });
}
