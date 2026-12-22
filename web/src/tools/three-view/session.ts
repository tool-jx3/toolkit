/** 目前的 3D 畫面（預覽掛上去時登記）、通知的橋、把設定變成立體的流程。 */
import { useEffect, useMemo, useRef } from 'react';
import { isAbortError } from '@/core/encode/cancel';
import type { ToastOptions } from '@/ui';
import type { BuildRequest } from './build';
import { cancelBuild, requestBuild } from './client';
import { type Doc, usedFaces } from './model';
import { type EmptyReason, faceKey, faceMask } from './raster';
import type { SolidStage } from './stage';
import { docNow, type Trouble, useDoc, useSession } from './store';
import { S } from './strings';
import type { FaceId, Masks, Pose } from './views';

let stage: SolidStage | null = null;
export const getStage = (): SolidStage | null => stage;
export const setStage = (s: SolidStage | null): void => {
  stage = s;
};

let toaster: ((o: ToastOptions) => void) | null = null;
export const setToaster = (t: ((o: ToastOptions) => void) | null): void => {
  toaster = t;
};
export const notify = (o: ToastOptions): void => toaster?.(o);

/** 會改變立體的設定 */
export function solidKey(d: Doc): string {
  return JSON.stringify([
    usedFaces(d).map((f) => [f, faceKey(d.faces[f], d.size)]),
    d.size,
    d.repair,
    d.repair && d.favour,
    d.join,
    d.base,
    d.look.smooth,
  ]);
}

export async function masksOf(
  d: Doc,
): Promise<{ masks: Masks; empty: { face: FaceId; reason: EmptyReason } | null }> {
  const masks: Masks = { front: null, side: null, top: null };
  for (const f of usedFaces(d)) {
    const { mask, empty } = await faceMask(d.faces[f], d.size);
    if (!mask) return { masks, empty: { face: f, reason: empty ?? 'blank' } };
    masks[f] = mask;
  }
  return { masks, empty: null };
}

/** 連續調整時停這麼久才開始做（ms） */
const PAUSE = 220;

/** 停下目前這一次（等停頓、畫剪影、做立體的任何一步）；沒有在做時不做事 */
let halt: (() => void) | null = null;
export const stopBuilding = (): void => halt?.();

/** 設定改了就重做立體（只留最新的一次）；放在預覽裡用 */
export function useSolidBuilder(): void {
  const doc = useDoc((s) => s.data);
  const retry = useSession((s) => s.retry);
  const key = useMemo(() => solidKey(doc), [doc]);
  const first = useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: retry 只用來重做一次
  useEffect(() => {
    let alive = true;
    if (useSession.getState().solidKey === key && useSession.getState().solid) {
      useSession.setState({ working: false, trouble: null });
      return;
    }
    useSession.setState({ working: true, trouble: null });
    const run = async () => {
      const d = docNow();
      try {
        const { masks, empty } = await masksOf(d);
        if (!alive) return;
        if (empty) {
          useSession.setState({
            working: false,
            solid: null,
            solidKey: '',
            trouble: { kind: 'empty', face: empty.face, reason: empty.reason },
          });
          return;
        }
        const request: BuildRequest = {
          masks,
          options: {
            size: d.size,
            repair: d.repair,
            join: d.join,
            favour: d.favour,
            base: d.base,
          },
          smooth: d.look.smooth,
        };
        const solid = await requestBuild(request);
        if (!alive) return;
        if (!solid.stats.blocks)
          useSession.setState({
            working: false,
            solid: null,
            solidKey: '',
            trouble: { kind: 'nothing' },
          });
        else useSession.setState({ working: false, solid, solidKey: key, trouble: null });
      } catch (e) {
        if (!alive) return;
        useSession.setState({
          working: false,
          trouble: isAbortError(e)
            ? { kind: 'cancelled' }
            : { kind: 'failed', message: e instanceof Error ? e.message : String(e) },
        });
      }
    };
    const t = window.setTimeout(() => void run(), first.current ? 0 : PAUSE);
    first.current = false;
    const drop = () => {
      alive = false;
      window.clearTimeout(t);
      cancelBuild();
    };
    halt = () => {
      if (!alive || !useSession.getState().working) return;
      drop();
      useSession.setState({ working: false, trouble: { kind: 'cancelled' } });
    };
    return () => {
      halt = null;
      drop();
    };
  }, [key, retry]);
}

/** 謎面角度：自動找的，或自己設的 */
export function riddlePose(d: Doc): Pose {
  if (d.riddle.mode === 'own') return d.riddle.pose;
  const hidden = useSession.getState().solid?.hidden;
  return hidden ? { yaw: hidden.yaw, pitch: hidden.pitch } : { yaw: 45, pitch: 30 };
}

/** 做不出立體的原因（預覽、匯出的錯誤訊息） */
export function troubleText(t: Trouble): string {
  if (t.kind === 'empty') return S.trouble.at(t.face, S.trouble.empty[t.reason]);
  if (t.kind === 'nothing') return S.trouble.nothing;
  if (t.kind === 'cancelled') return S.trouble.cancelled;
  return S.trouble.failed(t.message);
}
