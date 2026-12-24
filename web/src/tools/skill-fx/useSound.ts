/** 預覽時的聲音：打開以後照現在的設定算好，跟著播放列走 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PcmAudio } from '@/core/audio';
import type { Playback } from '@/ui';
import { soundKey } from './clip';
import type { SkillDoc } from './model';
import { Speaker } from './sound/speaker';

export interface Heard {
  on: boolean;
  /** 按開關時呼叫 */
  toggle: (on: boolean) => void;
  busy: boolean;
  error: string | null;
  speaker: Speaker;
  pcm: PcmAudio | null;
}
export function useSpeaker(): Speaker {
  const [speaker] = useState(() => new Speaker());
  useEffect(() => () => speaker.close(), [speaker]);
  return speaker;
}
/** make 算出要播的聲音；key 一樣就不重算 */
export function useHeard(
  d: SkillDoc,
  make: (d: SkillDoc) => Promise<PcmAudio>,
  tag: string,
): Heard {
  const speaker = useSpeaker();
  const [on, setOn] = useState(false);
  const [pcm, setPcm] = useState<PcmAudio | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useMemo(() => (on && d.mix.on ? tag + soundKey(d) : ''), [on, d, tag]);
  const now = useRef({ d, make });
  now.current = { d, make };
  useEffect(() => {
    if (!key) {
      speaker.load(null);
      setPcm(null);
      return;
    }
    let alive = true;
    setBusy(true);
    /* 拖滑桿時不要每一步都重算 */
    const timer = setTimeout(async () => {
      try {
        const next = await now.current.make(now.current.d);
        if (!alive) return;
        speaker.load(next);
        setPcm(next);
        setError(null);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : '聲音算不出來。');
      } finally {
        if (alive) setBusy(false);
      }
    }, 180);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, speaker]);
  return {
    on,
    toggle: (v) => {
      if (v) speaker.wake();
      setOn(v);
    },
    busy: busy && !!key,
    error,
    speaker,
    pcm,
  };
}
/** 跟著播放列：開始、停下、跳到別的地方都重新對時 */
export function useFollow({ speaker, pcm }: Heard, playback: Playback, active: boolean): void {
  const { clock, playing, rate } = playback;
  useEffect(() => {
    if (!pcm || !playing || !active || rate !== 1) {
      speaker.stop();
      return;
    }
    const length = pcm.channels[0]!.length / pcm.sampleRate;
    const sync = (t: number) => {
      if (t >= length - 0.02) return;
      if (!speaker.playing || Math.abs(speaker.time - t) > 0.12) speaker.play(t);
    };
    sync(clock.time);
    const off = clock.subscribe(sync);
    return () => {
      off();
      speaker.stop();
    };
  }, [speaker, pcm, clock, playing, active, rate]);
}
