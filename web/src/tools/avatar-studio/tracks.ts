/** 別的工具送來的一段動作：檔案放在資產庫，用到時讀一次就留著 */
import { useEffect, useState } from 'react';
import { createAssetStore } from '@/core/assets';
import { encodeTrack, type PoseTrack, parseTrack } from '@/core/doll/track';
import { type AvatarDoc, TOOL_ID, tool } from './model';

export const assets = createAssetStore(TOOL_ID);
const ready = new Map<string, PoseTrack>();

/** 已經讀好的（還沒讀好、檔案不見了是 null） */
export const trackNow = (d: Pick<AvatarDoc, 'track'>): PoseTrack | null =>
  (d.track && ready.get(d.track.id)) ?? null;
export async function loadTrack(d: Pick<AvatarDoc, 'track'>): Promise<PoseTrack | null> {
  if (!d.track) return null;
  const hit = ready.get(d.track.id);
  if (hit) return hit;
  const blob = await assets.get(d.track.id);
  const t = blob && parseTrack(await blob.text());
  if (t) ready.set(d.track.id, t);
  return t ?? null;
}
/** 收進來，馬上用它動起來 */
export async function takeTrack(t: PoseTrack): Promise<void> {
  const { id } = await assets.add(new Blob([encodeTrack(t)], { type: 'application/json' }));
  ready.set(id, t);
  tool.edit((d) => {
    d.track = { id, name: t.name };
    d.motion = 'own';
    d.seconds = Math.min(30, Math.max(0.5, Math.round(t.seconds * 10) / 10));
  });
}
export type TrackState = 'none' | 'loading' | 'ready' | 'missing';
export function useTrack(): TrackState {
  const track = tool.use((d) => d.track);
  const [state, setState] = useState<TrackState>('none');
  useEffect(() => {
    let on = true;
    if (!track) {
      setState('none');
      return;
    }
    setState(ready.has(track.id) ? 'ready' : 'loading');
    void loadTrack({ track })
      .catch(() => null)
      .then((t) => on && setState(t ? 'ready' : 'missing'));
    return () => {
      on = false;
    };
  }, [track]);
  return state;
}
