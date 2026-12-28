/** 站在畫面上的人（或東西）：不管是從 DAZ、VRM、GLB 還是 FBX 來的，都用同一套方法擺（規格 3.5） */
import type { AnimationClip, Mesh, Object3D } from 'three';
import type { DazPose } from './daz/pack';

export type Shelf = 'figure' | 'hair' | 'wear' | 'prop';
export interface Part {
  id: string;
  label: string;
  shelf: Shelf;
  /** 拿得掉、可以藏起來的；身體本身是 false */
  loose: boolean;
  object: Object3D;
  meshes: Mesh[];
}
export type Source = 'daz' | 'vrm' | 'glb' | 'fbx';
export interface Dial {
  id: string;
  label: string;
  group: string;
  min: number;
  max: number;
}
export interface Body {
  source: Source;
  name: string;
  /** 放進場景的最外層。公尺、腳底在 y＝0、臉朝 +z */
  scene: Object3D;
  /** 會動的節點，父節點排在前面 */
  nodes: Object3D[];
  /** VRM 標準骨架的名字 → 節點；不是人的就是空的 */
  human: ReadonlyMap<string, Object3D>;
  /** 上臂、前臂、大腿另外分出來負責扭轉的那一節 */
  twist: ReadonlyMap<string, Object3D>;
  parts: Part[];
  /** 檔案裡附的動作 */
  clips: AnimationClip[];
  /** 骨架是在這裡裝上的，檔案本來沒有（規格 3.10） */
  fitted?: boolean;
  /** 體型、表情的滑桿 */
  dials: Dial[];
  /** 檔案裡原本的值 */
  first(id: string): number;
  setDial(id: string, value: number): void;
  /** 全部的節點回到原本的站姿 */
  toRest(): void;
  /** 擺好姿勢之後：手肘的形狀修正、VRM 的頭髮。dt＝經過幾秒 */
  settle(dt: number): void;
  /** 頭髮從頭開始晃 */
  still?(): void;
  /** DAZ 的姿勢檔；回傳動到幾根骨頭 */
  applyDazPose?(pose: DazPose): number;
  dispose(): void;
}
