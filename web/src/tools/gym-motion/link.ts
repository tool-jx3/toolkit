/** 「動作」與「訓練表與紀錄」之間：帶著一個動作切過去。用到才載入另一邊。 */
import { openPart } from '@/core/parts';

/** 加到一週的訓練表，傳回排在哪一天；那一天滿了是 null */
export async function addToPlan(clip: string): Promise<string | null> {
  const { addClip, tool } = await import('./gym-plan/model');
  let day: string | null = null;
  tool.edit((d) => {
    day = addClip(d, clip);
  });
  return day;
}
/** 打開「紀錄」，選好這個動作 */
export async function logSet(clip: string): Promise<void> {
  const { patchView } = await import('./gym-plan/session');
  patchView({ tab: 'log', view: 'progress', clip });
  openPart('gym-plan');
}
/** 在「動作」看這個動作怎麼做 */
export async function showClip(clip: string): Promise<void> {
  const [{ applyClip }, { getStage, patchView }] = await Promise.all([
    import('./actions'),
    import('./session'),
  ]);
  /* 那邊的畫面還沒開：打開時重新取景 */
  patchView(getStage() ? { tab: 'study' } : { tab: 'study', look: null });
  applyClip(clip);
  openPart('gym-motion');
}
