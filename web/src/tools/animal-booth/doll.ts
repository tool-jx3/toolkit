/** 一隻玩偶：把做好的零件掛到骨架上、上色、畫臉、擺姿勢。 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Group,
  Mesh,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { JOINTS } from './base';
import { drawFace, FACE_BOX, FACE_SIZE, type FaceLook, type FaceNow } from './face';
import type { Bone, Made } from './kit';
import { type Paint, PlushMaterial } from './materials';

/** 布料花樣繞一圈的半徑：讓花樣在身上、手上一樣大 */
const WRAP: Partial<Record<Bone, number>> = { head: 5, arm: 1.3, leg: 1.6, ear: 1.3 };
export type Slot = string;
export interface Worn {
  /** 同一件的零件 */
  made: readonly Made[];
  paint: (ink: string, print: boolean) => { a: string } & Partial<Paint>;
  /** 轉一轉再放（手上拿的東西） */
  key: string;
}
const geometries = new WeakMap<Made, BufferGeometry>();
function geometryOf(m: Made): BufferGeometry {
  let g = geometries.get(m);
  if (!g) {
    g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(m.position, 3));
    g.setAttribute('normal', new BufferAttribute(m.normal, 3));
    g.setAttribute('extra', new BufferAttribute(m.extra, 3));
    g.setIndex(new BufferAttribute(m.index, 1));
    g.computeBoundingSphere();
    geometries.set(m, g);
  }
  return g;
}
interface Hung {
  key: string;
  meshes: { mesh: Mesh; made: Made; material: PlushMaterial }[];
}

export class Doll {
  readonly root = new Group();
  readonly body = new Group();
  readonly head = new Group();
  readonly arm = { L: new Group(), R: new Group() };
  readonly leg = { L: new Group(), R: new Group() };
  readonly ear = { L: new Group(), R: new Group() };
  readonly tail = new Group();
  readonly skirt = new Group();
  readonly wing = new Group();
  readonly hand = { L: new Group(), R: new Group() };
  /** 拿在手上的東西：跟著手的位置，方向自己決定 */
  readonly hold = new Group();
  readonly face: Texture;
  readonly sign: CanvasTexture;
  private canvas: HTMLCanvasElement;
  readonly signCanvas: HTMLCanvasElement;
  private hung = new Map<Slot, Hung>();
  private faceKey = '';
  signKey = '';

  constructor() {
    const { root, body, head } = this;
    root.add(body, this.hold);
    body.position.set(...JOINTS.body);
    body.add(head, this.skirt, this.wing, this.tail);
    head.position.set(...JOINTS.head);
    this.skirt.position.set(...JOINTS.skirt);
    this.wing.position.set(...JOINTS.wing);
    this.tail.position.set(...JOINTS.tail);
    for (const s of ['L', 'R'] as const) {
      const k = s === 'L' ? 1 : -1;
      const [ax, ay, az] = JOINTS.arm;
      const [lx, ly, lz] = JOINTS.leg;
      this.arm[s].position.set(ax * k, ay, az);
      this.leg[s].position.set(lx * k, ly, lz);
      for (const g of [this.arm[s], this.leg[s], this.ear[s]]) g.scale.x = k;
      this.hand[s].position.set(0, -2.9, 0.1);
      this.arm[s].add(this.hand[s]);
      body.add(this.arm[s], this.leg[s]);
      head.add(this.ear[s]);
    }
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = FACE_SIZE;
    const face = new CanvasTexture(this.canvas);
    face.colorSpace = SRGBColorSpace;
    face.anisotropy = 4;
    this.face = face;
    this.signCanvas = document.createElement('canvas');
    this.signCanvas.width = 768;
    this.signCanvas.height = 512;
    this.sign = new CanvasTexture(this.signCanvas);
    this.sign.colorSpace = SRGBColorSpace;
  }
  private groupsOf(b: Bone): Group[] {
    switch (b) {
      case 'arm':
        return [this.arm.L, this.arm.R];
      case 'armL':
        return [this.arm.L];
      case 'armR':
        return [this.arm.R];
      case 'leg':
        return [this.leg.L, this.leg.R];
      case 'legL':
        return [this.leg.L];
      case 'legR':
        return [this.leg.R];
      case 'ear':
        return [this.ear.L, this.ear.R];
      case 'hand':
        return [this.hand.R];
      default:
        return [this[b] as Group];
    }
  }
  /** 穿上一件；null＝脫掉。key 一樣就只換顏色 */
  wear(slot: Slot, worn: Worn | null): boolean {
    const old = this.hung.get(slot);
    let changed = false;
    if (old && old.key !== worn?.key) {
      for (const h of old.meshes) {
        h.mesh.removeFromParent();
        h.material.dispose();
      }
      this.hung.delete(slot);
      changed = true;
    }
    if (!worn) return changed;
    let now = this.hung.get(slot);
    if (!now) {
      changed = true;
      now = { key: worn.key, meshes: [] };
      for (const made of worn.made)
        for (const g of this.groupsOf(made.bone)) {
          const material = new PlushMaterial(
            made.mat,
            made.face ? this.face : made.sign ? this.sign : null,
            WRAP[made.bone] ?? 3.4,
            made.face
              ? [FACE_BOX.x, FACE_BOX.y, FACE_BOX.size, FACE_BOX.size]
              : [-3.6, -2.4, 7.2, 4.8],
          );
          const mesh = new Mesh(geometryOf(made), material);
          mesh.castShadow = made.mat !== 'glass' && made.mat !== 'film';
          mesh.receiveShadow = made.mat !== 'glow';
          g.add(mesh);
          now.meshes.push({ mesh, made, material });
        }
      this.hung.set(slot, now);
    }
    for (const { made, material } of now.meshes) {
      const main = worn.paint(made.ink, made.print);
      material.paint({
        b: main.a,
        print: 'plain',
        printSize: 1,
        ...main,
        m1: worn.paint(made.ink1, false).a,
        m2: worn.paint(made.ink2, false).a,
      });
    }
    return changed;
  }
  /** 整件往前移 */
  push(slot: Slot, z: number): void {
    for (const h of this.hung.get(slot)?.meshes ?? []) h.mesh.position.z = z;
  }
  setFace(look: FaceLook, now: FaceNow): void {
    const key = JSON.stringify([look, now]);
    if (key === this.faceKey) return;
    this.faceKey = key;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    drawFace(ctx, look, now);
    this.face.needsUpdate = true;
  }
  dispose(): void {
    for (const s of [...this.hung.keys()]) this.wear(s, null);
    this.face.dispose();
    this.sign.dispose();
    this.root.removeFromParent();
  }
}
/** 不再用的零件 */
export const dropGeometry = (m: Made): void => {
  geometries.get(m)?.dispose();
  geometries.delete(m);
};
