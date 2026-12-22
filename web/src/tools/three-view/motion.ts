/**
 * 動作（規格 3.9）：時間（一圈的 0～1）→ 角度與大小。預覽播放、動圖、影片都用這裡；同樣的時間一定是同樣的角度。
 *
 * - 轉一圈：上下不動、左右轉 360°，從謎面的左右角度開始（上下固定平視，才會剛好經過正面與側面）。
 * - 搖擺：在謎面角度附近左右擺，不會轉到答案。
 * - 謎面 → 正面 → 側面 → 上面 → 謎面：依序轉到每一個用到的面。
 * 「在答案的角度停一下」只影響轉一圈和依序看。
 */
import type { Motion, MotionKind } from './model';
import { FACE_POSE, type FaceId, type Pose } from './views';

export interface FramedPose extends Pose {
  /** 畫面高度裝得下幾格（平行投影的可見高度） */
  view: number;
}

/** 角度看過去時外框（nx × ny × nz 的盒子）的寬與高（格） */
export function boxExtent({ yaw, pitch }: Pose, [nx, ny, nz]: readonly number[]) {
  const a = (yaw * Math.PI) / 180;
  const b = (pitch * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  return {
    width: nx * c + ny * s,
    height: nz * Math.abs(Math.cos(b)) + (nx * s + ny * c) * Math.abs(Math.sin(b)),
  };
}

/** 這個角度裝進正方形畫面要多大（四周留 margin） */
export function fitView(pose: Pose, dims: readonly number[], margin = 1.12): number {
  const { width, height } = boxExtent(pose, dims);
  return Math.max(width, height) * margin;
}

/** 隨便轉都裝得下的大小（預覽、玩家的 HTML） */
export const roamView = (dims: readonly number[]): number =>
  fitView({ yaw: 45, pitch: 36 }, dims, 1.08);

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

interface Leg {
  from: FramedPose;
  to: FramedPose;
  /** 轉過去的時間、到了之後停的時間（比例） */
  move: number;
  rest: number;
}

function along(legs: readonly Leg[], t: number): FramedPose {
  const total = legs.reduce((s, l) => s + l.move + l.rest, 0);
  let left = (((t % 1) + 1) % 1) * total;
  for (const { from, to, move, rest } of legs) {
    if (left <= move + rest) {
      const k = left >= move ? 1 : ease(left / move);
      return {
        yaw: from.yaw + (to.yaw - from.yaw) * k,
        pitch: from.pitch + (to.pitch - from.pitch) * k,
        view: from.view + (to.view - from.view) * k,
      };
    }
    left -= move + rest;
  }
  return legs[legs.length - 1].to;
}

export interface MotionStage {
  riddle: Pose;
  faces: readonly FaceId[];
  dims: readonly number[];
}

/** 一圈裡的時間 t（0～1）→ 角度 */
export function poseAt(
  motion: Pick<Motion, 'kind' | 'hold'>,
  t: number,
  { riddle, faces, dims }: MotionStage,
): FramedPose {
  const turn = ((t % 1) + 1) % 1;
  if (motion.kind === 'sway') {
    const a = turn * 2 * Math.PI;
    const wide = { yaw: riddle.yaw, pitch: riddle.pitch };
    return {
      yaw: riddle.yaw + 16 * Math.sin(a),
      pitch: riddle.pitch + 5 * Math.sin(a * 2),
      view: Math.max(fitView(wide, dims), fitView({ yaw: 45, pitch: riddle.pitch }, dims)),
    };
  }
  if (motion.kind === 'spin') {
    const view = fitView({ yaw: 45, pitch: 0 }, dims);
    /* 平視轉一圈只會正對正面與側面 */
    const stops = motion.hold ? faces.filter((f) => f !== 'top').map((f) => FACE_POSE[f].yaw) : [];
    if (!stops.length) return { yaw: riddle.yaw + turn * 360, pitch: 0, view };
    const start = riddle.yaw;
    const ahead = stops
      .map((yaw) => ((((yaw - start) % 360) + 360) % 360) + start)
      .filter((yaw) => yaw - start > 0.5 && yaw - start < 359.5)
      .sort((a, b) => a - b);
    const marks = [start, ...ahead, start + 360];
    const legs = marks.slice(1).map((yaw, i) => ({
      from: { yaw: marks[i], pitch: 0, view },
      to: { yaw, pitch: 0, view },
      move: (yaw - marks[i]) / 360,
      rest: i < ahead.length ? 0.22 : 0,
    }));
    return along(legs, turn);
  }
  const marks: FramedPose[] = [{ ...riddle, view: fitView(riddle, dims) }];
  for (const f of faces) {
    const last = marks[marks.length - 1];
    const goal = FACE_POSE[f];
    /* 走比較近的那一邊 */
    const yaw = goal.yaw + Math.round((last.yaw - goal.yaw) / 360) * 360;
    marks.push({ yaw, pitch: goal.pitch, view: fitView(goal, dims) });
  }
  const end = marks[marks.length - 1];
  marks.push({
    yaw: riddle.yaw + Math.round((end.yaw - riddle.yaw) / 360) * 360,
    pitch: riddle.pitch,
    view: marks[0].view,
  });
  const rest = motion.hold ? 1 : 0.12;
  const p = along(
    marks.slice(1).map((to, i) => ({ from: marks[i], to, move: 1, rest })),
    turn,
  );
  /* 轉的途中（斜的）比兩頭都寬：至少要裝得下，不切到邊 */
  return { ...p, view: Math.max(p.view, fitView(p, dims, 1.05)) };
}

/** 每種動作建議的秒數 */
export const SUGGESTED_SECONDS: Record<MotionKind, number> = { spin: 6, sway: 4, tour: 8 };
