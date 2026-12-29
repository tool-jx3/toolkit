/** 攝影棚：文件變了就把該換的換掉；鏡頭、動作、拍照都在這裡。React 與匯出共用。 */
import { Matrix4, Vector3 } from 'three';
import type { Figure as Stance } from '@/core/doll/doc';
import type { Standing } from '@/core/doll/figures';
import { gaitAt } from '@/core/doll/gaits';
import { motionOf, moving } from '@/core/doll/motions';
import { trackAt } from '@/core/doll/track';
import type { Moment } from '@/core/doll/tween';
import type { Avatar } from './avatar';
import type { Order } from './client';
import type { Wardrobe } from './dress';
import type { Expression } from './face';
import {
  gearParts,
  type HairBuild,
  hairParts,
  headParts,
  propParts,
  seatOf,
  wearParts,
} from './look';
import { type AvatarDoc, aspectOf, dollOf, type Motion, type Scene } from './model';
import { looksOf } from './pieces/now';
import { matricesOf, standFor } from './posing';
import { useReal } from './real/store';
import { B, type Rig, rigOf, type Weights } from './rig';
import { type AvatarStage, type Camera3, createStage } from './stage';
import { trackNow } from './tracks';
import { useVroid } from './vroid/store';

export const SHOTS = ['full', 'half', 'bust', 'face'] as const;
export type Shot = (typeof SHOTS)[number];
export type Studio = ReturnType<typeof createStudio>;
const RAD = Math.PI / 180;

/** 眨眼：一圈裡面眨一次，t 是 0～1 */
export const blinkAt = (t: number, seconds: number): number => {
  /* 一圈很短的動作（跑步）每圈都眨會變成一直眨 */
  if (seconds < 1.3) return 1;
  const d = Math.abs(t - 0.62) * seconds;
  return d < 0.05 ? 0 : d < 0.16 ? (d - 0.05) / 0.11 : 1;
};
/** 說話：嘴巴開合，頭尾接得起來 */
export const talkAt = (t: number, seconds: number): number => {
  const n = Math.max(2, Math.round(seconds * 2));
  const a = t * Math.PI * 2;
  return Math.max(0, Math.sin(a * n) * 0.55 + Math.sin(a * (n + 1) + 1.1) * 0.35 + 0.12);
};

export function createStudio(canvas: HTMLCanvasElement) {
  const stage: AvatarStage = createStage(canvas);
  let doc: AvatarDoc | null = null;
  let worn: { order: Order; wardrobe: Wardrobe } | null = null;
  let hair: HairBuild | null = null;
  let matrices: Matrix4[] = [];
  let stand: Standing | null = null;
  /** 現在畫出來的臉（眨眼時和文件不一樣） */
  let faceNow = '';
  let playing = false;
  const seen = new Map<string, readonly unknown[]>();
  /** 相關的設定沒變就不用重做 */
  const once = (key: string, deps: readonly unknown[], make: () => void) => {
    const old = seen.get(key);
    if (old && old.length === deps.length && old.every((v, i) => v === deps[i])) return false;
    seen.set(key, deps);
    make();
    return true;
  };
  /** 畫面上的角色：體型與衣服用已經做好的那一份 */
  const shown = (d: AvatarDoc): { a: Avatar; rig: Rig } | null =>
    worn
      ? {
          a: { ...d.now, body: worn.order.body, outfit: worn.order.outfit },
          rig: rigOf(worn.order.body),
        }
      : null;

  /** 側臉修正到第幾格（−10～10） */
  let aside = 0;
  let last: [Avatar, Rig, Expression] | null = null;
  const face = (a: Avatar, rig: Rig, x: Expression) => {
    const key = `${x.openL},${x.openR},${x.open},${x.round}`;
    faceNow = key;
    last = [a, rig, x];
    stage.set('head', headParts(a, rig, x, worn?.wardrobe.face, aside / 10));
  };
  const turnFace = (to: number) => {
    if (to === aside) return;
    aside = to;
    if (last && !worn?.wardrobe.face) face(...last);
  };
  /* 每次畫之前看鏡頭在臉的哪一邊；一格一格換，不用每一格都重做 */
  stage.hooks.before = (eye) => {
    if (!worn || !matrices.length) return;
    const d = eye.clone().sub(headAt().p).transformDirection(boneAt(B.head).invert());
    const deg = Math.atan2(d.x, d.z) / RAD;
    const k = Math.min(1, Math.max(0, (Math.min(Math.abs(deg), 180 - Math.abs(deg)) - 25) / 60));
    turnFace(Math.round(Math.sign(deg) * k * k * (3 - 2 * k) * 10));
  };
  /** acting＝播動作的那一刻；手上的東西照角色自己的 */
  const place = (d: AvatarDoc, breath = 0, acting: Moment | null = null) => {
    if (!worn) return;
    const pose = acting ? { ...d.pose, ...acting, held: d.pose.held } : d.pose;
    const { body, outfit } = worn.order;
    stand = standFor(pose, body, outfit.shoes, breath, !!acting, worn.wardrobe.sole);
    matrices = matricesOf(stand, pose, body);
    stage.pose(rigOf(body), matrices);
  };
  const light = (s: Scene) => {
    stage.setSun(s.sun, s.sunHeight);
    stage.setTone(0.5 + s.shade * 0.0028, 0.012 + s.soft * 0.0016, s.rim * 0.0025);
    stage.setLines(s.lines, s.lineWidth / 100);
    stage.setGray(s.gray);
    stage.setFloor(s.floor);
  };
  /** ahead：往前走多快；頭髮和衣服往後飄 */
  const breeze = (s: Scene, phase: number, k = 1, ahead = 0) => {
    const p = (s.wind / 100) * k;
    const a = s.windFrom * RAD;
    const back = ahead / 6;
    stage.setWind(
      p * 4.5 + back * 1.6,
      phase,
      Math.sin(a) * p * 1.4,
      Math.cos(a) * p * 1.4 - back * 1.4,
    );
  };

  function show(d: AvatarDoc): void {
    doc = d;
    const v = shown(d);
    if (!v || !worn) return;
    const { a, rig } = v;
    const n = d.now;
    const { body, outfit } = worn.order;
    const w = worn.wardrobe;
    /* 寫實人體、VRoid 素體的圖讀好了要重新上色 */
    const ready = n.loaded.on ? useReal.getState().pictures + useVroid.getState().pictures : 0;
    once('wear', [w, n.cloth, n.hue, n.loaded, n.own.wear, ready], () =>
      stage.set('wear', wearParts(a, w)),
    );
    once(
      'head',
      [body, n.head, n.ear, n.face, n.iris, n.hue, n.loaded, n.gear.ears.kind, d.x, ready],
      () => face(a, rig, d.x),
    );
    once(
      'hair',
      [
        body,
        outfit.top,
        outfit.outer,
        n.head,
        n.hair,
        n.edits,
        n.extra,
        n.ties,
        n.dye,
        n.trinkets,
        n.hue,
        n.gear.hat.kind,
        n.own.hair,
        n.own.hair && looksOf(n.own.hair.file),
      ],
      () => {
        hair = hairParts(a, rig);
        stage.set('hair', hair.parts);
      },
    );
    once('gear', [body, outfit.outer.kind, n.head, n.face, n.gear, n.hair.volume, n.hue], () =>
      stage.set('gear', gearParts(a, rig)),
    );
    once('held', [body, d.pose.held, d.pose.propColor], () =>
      stage.set('held', propParts(rig, d.pose.held, d.pose.propColor)),
    );
    once('pose', [body, outfit.shoes, w.sole, d.pose], () => {
      place(d);
      bounds();
    });
    once('scene', [d.scene], () => {
      light(d.scene);
      if (!playing) breeze(d.scene, 0.9);
    });
  }
  /** 影子要照到的範圍 */
  const bounds = () => {
    const b = stage.box();
    if (b) stage.setBounds((b.min.y + b.max.y) / 2, Math.max(60, b.max.distanceTo(b.min) / 2 + 8));
  };
  /** 頭的中心現在在哪裡（公分） */
  const headAt = (): { p: Vector3; k: number } => {
    const rig = rigOf(worn!.order.body);
    const seat = seatOf(rig);
    const p = new Vector3(seat.at[0], seat.at[1] + 9.5 * seat.k, seat.at[2] + 1);
    return { p: p.applyMatrix4(boneAt(B.head)), k: seat.k * rig.m.scale };
  };
  /** 做衣服的姿勢 → 現在 */
  const boneAt = (i: number): Matrix4 =>
    (matrices[i] as Matrix4).clone().multiply(rigOf(worn!.order.body).inverse[i] as Matrix4);

  function frame(
    shot: Shot,
    yaw: number,
    pitch: number,
    d: AvatarDoc | null = doc,
  ): Camera3 | null {
    if (!worn || !matrices.length || !d) return null;
    const aspect = aspectOf(d.scene.aspect);
    const { fov } = d.scene;
    if (shot === 'full') {
      const r = stage.box(yaw, pitch);
      if (!r) return null;
      const w = r.max.x - r.min.x;
      const h = r.max.y - r.min.y;
      /* 靠近鏡頭的地方看起來比較大，留一點邊 */
      const near =
        1 +
        ((r.max.z - r.min.z) / 2 / (Math.max(h, w / aspect) / (2 * Math.tan((fov * RAD) / 2)))) *
          0.5;
      const span = Math.max(h, w / aspect) * 1.06 * near;
      const mid = r.min.clone().add(r.max).multiplyScalar(0.5);
      const [x, y, z] = stage.axes(yaw, pitch);
      const at = x.multiplyScalar(mid.x).add(y.multiplyScalar(mid.y)).add(z.multiplyScalar(mid.z));
      return { yaw, pitch, span, at: [at.x, at.y, at.z], fov };
    }
    const { p, k } = headAt();
    const size = { half: 98, bust: 62, face: 34 }[shot];
    const down = { half: 32, bust: 13, face: 0.5 }[shot];
    const span = size * k * Math.max(1, 0.72 / aspect);
    return { yaw, pitch, span, at: [p.x, p.y - down * k, p.z], fov };
  }

  /** 人自己動的動作：這一刻的樣子；鏡頭與待機的動作是 null */
  function actingAt(kind: Motion, t: number, d: AvatarDoc): Moment | null {
    if (kind === 'own') {
      const track = trackNow(d);
      return track && trackAt(track, t);
    }
    if (kind === 'gait') {
      const { cycle, spec } = gaitAt(d.pace);
      return moving(
        d.pose,
        { id: 'gait', name: '', en: '', seconds: cycle, make: { kind: 'whole', spec } },
        t,
      );
    }
    const id = dollOf(kind);
    return id && moving(d.pose, motionOf(id), t);
  }

  /** 動作的一格：t 是 0～1，頭尾接得起來；回傳鏡頭要多轉幾度 */
  function move(kind: Motion, t: number, seconds: number, d: AvatarDoc | null = doc): number {
    const v = d && shown(d);
    if (!d || !v) return 0;
    playing = true;
    const a = t * Math.PI * 2;
    const cycles = Math.max(1, Math.round(seconds / 2.2));
    breeze(d.scene, a * cycles, 1.25, kind === 'gait' ? d.pace : 0);
    if (kind === 'turn') return t * 360;
    place(d, Math.sin(a * Math.max(1, Math.round(seconds / 3))), actingAt(kind, t, d));
    const k = blinkAt(t, seconds);
    const x: Expression = { ...d.x, openL: d.x.openL * k, openR: d.x.openR * k };
    if (kind === 'talk') {
      const open = talkAt(t, seconds);
      x.open = Math.min(1, open);
      x.round = 0.25 + 0.3 * Math.sin(a * 3);
      x.tongue = 0;
    }
    if (`${x.openL},${x.openR},${x.open},${x.round}` !== faceNow) face(v.a, v.rig, x);
    return kind === 'swing' ? Math.sin(a) * 24 : 0;
  }
  /** 這個動作一圈幾秒 */
  const beat = (kind: Motion, d: AvatarDoc): number => {
    if (kind === 'gait') return gaitAt(d.pace).cycle;
    const id = dollOf(kind);
    if (id) return motionOf(id).seconds;
    return kind === 'own' ? d.seconds : 3;
  };
  /** 停下來：回到文件的樣子 */
  function rest(d: AvatarDoc | null = doc): void {
    playing = false;
    const v = d && shown(d);
    if (!d || !v) return;
    place(d);
    face(v.a, v.rig, d.x);
    breeze(d.scene, 0.9);
  }
  /** 只換表情（存表情差分用） */
  function mood(x: Expression, d: AvatarDoc | null = doc): void {
    const v = d && shown(d);
    if (v) face(v.a, v.rig, x);
  }

  /** 骨頭的權重 → 那一點現在的矩陣 */
  const blended = (w: Weights): Matrix4 => {
    const out = new Matrix4();
    out.elements.fill(0);
    for (const [b, k] of w) {
      const m = boneAt(b).elements;
      for (let i = 0; i < 16; i++)
        out.elements[i] = (out.elements[i] as number) + (m[i] as number) * k;
    }
    return out;
  };
  return {
    stage,
    show,
    frame,
    move,
    beat,
    /** 做衣服的姿勢 → 現在（每根骨頭一個） */
    bones: () => matrices.map((_, i) => boneAt(i)),
    rest,
    mood,
    /** 存 3D 檔之前：五官回到正面的位置（下一次畫又會照鏡頭修） */
    straight: () => turnFace(0),
    blended,
    bounds,
    dress(order: Order, wardrobe: Wardrobe) {
      /* 載入的人體：實際的身材是量出來的 */
      worn = { order: { ...order, body: wardrobe.body }, wardrobe };
      if (doc) show(doc);
    },
    get ready() {
      return !!worn && !!doc;
    },
    get worn() {
      return worn;
    },
    get hair() {
      return hair;
    },
    get stand() {
      return stand;
    },
    get rig() {
      return worn ? rigOf(worn.order.body) : null;
    },
    dispose: () => stage.dispose(),
  };
}
export type { Stance };
