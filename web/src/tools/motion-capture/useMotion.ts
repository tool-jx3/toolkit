/** 目前的動作與角色：從資產庫讀回來、整理、剪好 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { assets, type MotionDoc, tool } from './model';
import { type Clip, cutClip, lengthOf, type Moment, momentAt, pitchOf, solve } from './motion';
import { sampleClip } from './samples';
import { live, patchLive, useLive } from './session';
import { S } from './strings';
import { type Take, takeFromText } from './take';

/** 讀回抓下來的動作 */
export async function loadTake(id: string): Promise<Take> {
  const now = live().take;
  if (now?.id === id) return now.take;
  const blob = await assets.get(id);
  if (!blob) throw new Error(S.noTake);
  return takeFromText(await blob.text());
}

type Solve = Pick<MotionDoc, 'smooth' | 'autoPitch' | 'pitch' | 'lock' | 'jump' | 'fingers'>;
const solveWith = (take: Take, d: Solve): Clip | null =>
  solve(take, {
    smooth: d.smooth,
    pitch: d.autoPitch ? null : d.pitch,
    lock: d.lock,
    jump: d.jump,
    fingers: d.fingers,
  });

/** 剪好、接好、左右相反的 */
export function trimmed(full: Clip, d: MotionDoc): Clip {
  const whole = !d.start && !d.end;
  /* 附的動作本來就接得起來 */
  const blend = d.loop && !(whole && !d.take) ? d.blend * full.fps : 0;
  return cutClip(full, {
    from: d.start * full.fps,
    to: (d.end || lengthOf(full)) * full.fps,
    blend,
    mirror: d.mirror,
    stay: d.stay,
  });
}
/** 放出來要幾秒 */
export const playLength = (c: Clip, d: Pick<MotionDoc, 'speed'>): number =>
  lengthOf(c) / (d.speed / 100);
/** 第 t 秒的樣子 */
export const momentOf = (c: Clip, d: Pick<MotionDoc, 'speed' | 'loop'>, t: number): Moment =>
  momentAt(c, t * (d.speed / 100) * c.fps, d.loop);

export interface Motion {
  /** 整理好、還沒剪的 */
  full: Clip | null;
  clip: Clip;
  busy: boolean;
  error: string;
  /** 自己判斷的鏡頭角度 */
  pitch: number | null;
}
export function useMotion(): Motion {
  const d = tool.use((v) => v);
  const loaded = useLive((s) => s.take);
  const error = useLive((s) => s.takeError);
  const id = d.take?.id ?? null;
  const take = loaded && loaded.id === id ? loaded.take : null;
  useEffect(() => {
    if (!id) {
      patchLive({ takeError: '' });
      return;
    }
    if (live().take?.id === id) return;
    let on = true;
    loadTake(id)
      .then((v) => {
        if (on) patchLive({ take: { id, take: v }, takeError: '' });
      })
      .catch((e) => {
        if (on) patchLive({ takeError: e instanceof Error ? e.message : S.noTake });
      });
    return () => {
      on = false;
    };
  }, [id]);

  const { smooth, autoPitch, pitch, lock, jump, fingers } = d;
  const [solved, setSolved] = useState<{ take: Take; key: string; clip: Clip | null } | null>(null);
  const key = [smooth, autoPitch || pitch, lock, jump, fingers].join();
  const first = useRef<Take | null>(null);
  useEffect(() => {
    if (!take) return;
    /* 拖滑桿時不要每動一下就重算；剛抓好的馬上算 */
    const wait = first.current === take ? 220 : 0;
    first.current = take;
    const t = setTimeout(() => {
      setSolved({
        take,
        key,
        clip: solveWith(take, { smooth, autoPitch, pitch, lock, jump, fingers }),
      });
    }, wait);
    return () => clearTimeout(t);
  }, [take, key, smooth, autoPitch, pitch, lock, jump, fingers]);

  const mine = take && solved?.take === take ? solved.clip : null;
  const sample = useMemo(() => sampleClip(d.sample), [d.sample]);
  const full = id ? mine : sample;
  const base = full ?? sample;
  const { start, end, loop, blend, stay, mirror } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只看剪接用到的幾項
  const clip = useMemo(() => trimmed(base, d), [base, start, end, loop, blend, stay, mirror]);
  const guess = useMemo(() => (take ? Math.round(pitchOf(take)) : null), [take]);
  return {
    full,
    clip,
    busy: !!id && !error && (!take || solved?.take !== take || solved.key !== key),
    error: id ? error : '',
    pitch: guess,
  };
}

/** 讀 VRM 角色；換掉時把舊的放掉 */
export function useCharacter(): void {
  const id = tool.use((d) => d.vrm?.id ?? null);
  useEffect(() => {
    if (!id) {
      patchLive({ vrmError: '' });
      return;
    }
    if (live().character?.id === id) return;
    let on = true;
    (async () => {
      const blob = await assets.get(id);
      if (!blob) throw new Error(S.noVrm);
      const m = await import('./vrm');
      const who = await m.readVrm(await blob.arrayBuffer());
      if (!on) return m.freeVrm(who);
      const old = live().character;
      patchLive({ character: { id, who }, vrmError: '' });
      /* 畫面換過去之後再放掉 */
      if (old) setTimeout(() => m.freeVrm(old.who), 1000);
    })().catch((e) => {
      if (on)
        patchLive({
          vrmError: e instanceof Error && e.message === S.noVrm ? S.noVrm : S.badVrm,
        });
    });
    return () => {
      on = false;
    };
  }, [id]);
}
