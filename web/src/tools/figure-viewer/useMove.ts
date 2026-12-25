/** 現在要播的動作（規格 3.5） */
import { useEffect, useMemo, useState } from 'react';
import type { DazPose } from './daz/pack';
import { type FigureDoc, tool } from './model';
import { ModelBody } from './modelBody';
import { dazMove, fileMove, libraryMove, type Move, ownMove, sampleMove, standing } from './moves';
import { live, useLive } from './session';

export function moveFor(d: FigureDoc, pose: { path: string; pose: DazPose } | null): Move {
  const { body, motion } = live();
  const m = d.move;
  const found = (): Move | null => {
    switch (m.kind) {
      case 'sample':
        return sampleMove(d, m.id);
      case 'pose':
        return libraryMove(d, m.id);
      case 'own':
        return body instanceof ModelBody ? ownMove(d, body, m.name) : null;
      case 'daz':
        return pose?.path === m.path ? dazMove(d, m.path, pose.pose) : null;
      case 'file':
        return motion?.id === m.id ? fileMove(d, m.id, motion.body, m.clip) : null;
      default:
        return null;
    }
  };
  return found() ?? standing(d);
}
export function useMove(): Move {
  const d = tool.use((v) => v);
  const body = useLive((s) => s.body);
  const motion = useLive((s) => s.motion);
  const daz = useLive((s) => s.daz);
  const [pose, setPose] = useState<{ path: string; pose: DazPose } | null>(null);
  const path = d.move.kind === 'daz' ? d.move.path : '';
  useEffect(() => {
    if (!path || !daz) return;
    let on = true;
    void daz.client.pose(path).then((p) => {
      if (on && p) setPose({ path, pose: p });
    });
    return () => {
      on = false;
    };
  }, [path, daz]);
  const { move, speed, stay, seconds } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只看動作用到的幾項
  return useMemo(() => moveFor(d, pose), [body, motion, pose, move, speed, stay, seconds]);
}
