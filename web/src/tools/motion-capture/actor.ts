/** 站在畫面上的人：人偶或 VRM 角色，用同一套方法擺、取景、畫（規格 3.4） */
import { type Crop, DollStage, fitLook, type Look, type MapKind } from '@/core/doll/stage';
import { dollDoc, figureAt, type MotionDoc, strideOf } from './model';
import type { Moment } from './motion';

export interface Shot {
  moment: Moment;
  /** 秒；loop＝整段多長（不循環是 0） */
  time: number;
  loop: number;
  doc: MotionDoc;
  kind: MapKind;
}
export type Angle = Pick<Look, 'yaw' | 'pitch' | 'fov'>;
export interface Actor {
  /** 畫在預覽上 */
  draw(s: Shot): void;
  /** 畫一張匯出的；底色由呼叫的人鋪（深度圖、骨架、線稿自己有底色） */
  shoot(s: Shot, look: Look, width: number, height: number): CanvasImageSource;
  /** 匯出前：頭髮、裙子先照前面的動作晃好。shots 是第一格之前的樣子 */
  warm(shots: readonly Shot[]): void;
  /** 匯出完把預覽的大小換回來 */
  restore(): void;
  /** 從這個角度把這幾個樣子都裝進畫面 */
  fit(doc: MotionDoc, moments: readonly Moment[], angle: Angle, aspect: number, crop: Crop): Look;
  /** 人站在哪裡（公分） */
  spot(doc: MotionDoc, m: Moment): [number, number];
  getLook(): Look;
  setLook(l: Look): void;
  /** 使用者轉了鏡頭 */
  onLook: ((l: Look) => void) | null;
  resize(width: number, height: number): void;
  dispose(): void;
}

export function createDollActor(canvas: HTMLCanvasElement): Actor {
  const stage = new DollStage(canvas);
  stage.view.start();
  const actor: Actor = {
    onLook: null,
    draw: ({ doc, moment, kind }) =>
      stage.setScene({ ...dollDoc(doc, moment), backdrop: false }, kind, null),
    shoot({ doc, moment, kind }, look, width, height) {
      const d = { ...dollDoc(doc, moment), backdrop: false };
      return stage.shoot({ kind, doc: d, figures: d.figures, look, width, height });
    },
    warm: () => undefined,
    restore: () => stage.view.invalidate(),
    fit: (doc, moments, angle, aspect, crop) =>
      fitLook(
        moments.flatMap((m) => stage.dots([figureAt(doc, m)], crop)),
        angle,
        aspect,
      ),
    spot: (doc, m) => {
      const k = strideOf(doc.body);
      return [m.root[0] * k, m.root[1] * k];
    },
    getLook: () => stage.getLook(),
    setLook: (l) => stage.setLook(l),
    resize: (w, h) => stage.resize(w, h),
    dispose: () => stage.dispose(),
  };
  stage.onLook = (l) => actor.onLook?.(l);
  return actor;
}
