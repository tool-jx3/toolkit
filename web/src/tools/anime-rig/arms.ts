/**
 * 分開的手臂圖層（still2rig-psd 的 `arm_right`／`arm_left`，與隱藏的「手放在身前」`arm_right_front`／`arm_left_front`；
 * 規格 1.16、3.8）。不依賴 WebGL 與 DOM。
 *
 * 參考 still2rig-psd（MIT）webui 的 armSwing.mjs、idleChoreography.mjs（手臂的彈簧）與 anime25Renderer.ts 裡手臂的段落改寫，數值相同：
 * - 以肩膀為軸轉：肩膀＝畫出來的手臂最上面 12% 的中心、往下 6%；手＝最下面 12% 的中心、往上 6%。
 *   從肩膀算起手臂長 32% 以內的頂點逐漸跟著轉（smoothstep），肩膀不會和衣服分開。
 * - 畫成張開的手臂（A 字）平常往身體收回張開角度的 50%（最多 14°）；手臂高度 1＝比畫的舉高 10°、−1＝再往內 5°。
 * - 身體傾斜時往反方向轉傾斜的 65%（像垂著的重物），用欠阻尼的彈簧（1.7 Hz、阻尼比 0.38）慢半拍再回彈。
 * - 「手放在身前」是另一張圖，和一般的手臂不會同時出現：要換的時候先把手臂擺到交接的角度（等手臂停下來，最多 0.35 秒），
 *   再換成另一張、從交接的角度擺回去。
 */
const smooth = (t: number): number => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};

/** 手臂從肩膀開始彎的範圍（手臂長的比例）：在這之前的頂點跟著肩膀，衣服與手臂的接縫不會裂開 */
export const ARM_BEND_SPAN = 0.32;
/** 手臂高度 1 時比畫的舉高幾度（舉高會露出被手臂蓋住的身體，所以不大） */
export const ARM_MAX_DEGREES = 10;
/** 畫成張開的手臂平常最多收回幾度 */
export const ARM_REST_MAX_DEGREES = 14;
/** 手臂高度 −1 時再往內幾度 */
export const ARM_INWARD_DEGREES = 5;
/** 「手放在身前」的圖進出時往外張開的角度 */
export const ARM_FRONT_HANDOFF_DEGREES = 8;
/** 平常收回張開角度的比例（全部收回的話，張開畫的手臂看起來不對） */
export const ARM_REST_SHARE = 0.5;
/** 手臂的彈簧：頻率（Hz）與阻尼比 */
export const ARM_SPRING = { frequency: 1.7, damping: 0.38 } as const;
/** 身體傾斜時手臂反方向轉的比例 */
export const ARM_BODY_COUNTER = 0.65;
/** 換成另一張手臂的圖最多等幾秒 */
export const ARM_HANDOFF_SECONDS = 0.35;

/** 手臂圖層的部位名（正規化後） */
export const ARM_PARTS = ['arm_right', 'arm_left'] as const;
export const FRONT_ARM_PARTS = ['arm_right_front', 'arm_left_front'] as const;
export const isArmPart = (bn: string): boolean => bn === 'arm_right' || bn === 'arm_left';
export const isFrontArmPart = (bn: string): boolean =>
  bn === 'arm_right_front' || bn === 'arm_left_front';

/** 一隻手臂的肩膀、方向與長度（畫布座標） */
export interface ArmSupport {
  pivotX: number;
  pivotY: number;
  /** 肩膀 → 手的單位向量 */
  axisX: number;
  axisY: number;
  length: number;
  /** 在身體中心的右邊＝1、左邊＝−1（畫面上） */
  outward: 1 | -1;
  /** 平常從畫的姿勢往內收的角度（度）；「手放在身前」的圖是 0 */
  rest: number;
}

interface ArmImage {
  x: number;
  y: number;
  img: { width: number; height: number; data: Uint8ClampedArray };
}

/**
 * 從手臂圖層的像素（透明度 ≥ 128）找肩膀與手：有內容的最上面與最下面的列，
 * 肩膀＝上面 12% 的列的平均 x、高度在上緣往下 6%；手＝下面 12% 的列的平均 x、高度在下緣往上 6%。
 * 太短（< 8 px）或找不到時 null（這隻手臂不轉）。
 */
export function locateArm(part: ArmImage, bodyCenterX: number): ArmSupport | null {
  const { width, height, data } = part.img;
  let top = Number.POSITIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      if (data[(row * width + col) * 4 + 3] < 128) continue;
      top = Math.min(top, row);
      bottom = Math.max(bottom, row);
      break;
    }
  }
  if (!Number.isFinite(top) || bottom - top < 8) return null;
  /** from～to 列裡不透明像素的平均 x */
  const meanX = (from: number, to: number): number | null => {
    let sum = 0;
    let count = 0;
    for (let row = Math.floor(from); row <= Math.ceil(to); row++) {
      for (let col = 0; col < width; col++) {
        if (data[(row * width + col) * 4 + 3] < 128) continue;
        sum += col;
        count++;
      }
    }
    return count ? sum / count : null;
  };
  const span = bottom - top;
  const shoulderX = meanX(top, top + span * 0.12);
  const handX = meanX(bottom - span * 0.12, bottom);
  if (shoulderX === null || handX === null) return null;
  const pivotX = part.x + shoulderX;
  const pivotY = part.y + top + span * 0.06;
  const handPx = part.x + handX;
  const handPy = part.y + bottom - span * 0.06;
  const length = Math.hypot(handPx - pivotX, handPy - pivotY);
  if (length < 1) return null;
  const outward: 1 | -1 = pivotX >= bodyCenterX ? 1 : -1;
  /* 張開的角度扣掉「自然垂在大腿旁」的角度（手在肩膀線外一點），收回一半、最多 14° */
  const spread = Math.atan2(outward * (handPx - pivotX), handPy - pivotY);
  const beside = Math.asin(Math.min(1, (0.1 * Math.abs(pivotX - bodyCenterX)) / length));
  const rest = Math.max(
    0,
    Math.min(ARM_REST_MAX_DEGREES, (ARM_REST_SHARE * (spread - beside) * 180) / Math.PI),
  );
  return {
    pivotX,
    pivotY,
    axisX: (handPx - pivotX) / length,
    axisY: (handPy - pivotY) / length,
    length,
    outward,
    rest,
  };
}

/** 頂點跟著手臂轉的比例：肩膀以上 0，手臂長 32% 以後 1 */
export function armBend(arm: ArmSupport, x: number, y: number): number {
  const along = ((x - arm.pivotX) * arm.axisX + (y - arm.pivotY) * arm.axisY) / arm.length;
  return smooth(along / ARM_BEND_SPAN);
}

/** 手臂高度（−1～1）→ 從畫的姿勢舉高幾度：0＝平常的姿勢（收回 rest）、1＝比畫的高 10°、−1＝比平常再往內 5° */
export function armParameterDegrees(value: number, rest = 0): number {
  const v = Math.max(-1, Math.min(1, value));
  return v >= 0 ? -rest + v * (rest + ARM_MAX_DEGREES) : -rest + v * ARM_INWARD_DEGREES;
}

/** 把手舉離身體 raise 度時，畫面上的轉角（度，順時針為正） */
export const raiseAngle = (arm: ArmSupport, raise: number): number => -arm.outward * raise;

/** 一個頂點以肩膀為軸轉 degrees × bend（轉的是角度不是位移，手臂長度不變），結果寫進 out */
export function swingPoint(
  arm: ArmSupport,
  bend: number,
  x: number,
  y: number,
  degrees: number,
  out: [number, number],
): [number, number] {
  const a = (degrees * bend * Math.PI) / 180;
  const rx = x - arm.pivotX;
  const ry = y - arm.pivotY;
  const c = Math.cos(a);
  const s = Math.sin(a);
  out[0] = arm.pivotX + rx * c - ry * s;
  out[1] = arm.pivotY + rx * s + ry * c;
  return out;
}

export interface ArmSpring {
  angle: number;
  velocity: number;
}

/** 欠阻尼的彈簧（角度以度計）：停下來時稍微超過一點再回來；120 Hz 的子步、一步最多 0.1 秒 */
export function stepArmSpring(s: ArmSpring, target: number, dt: number): number {
  const omega = 2 * Math.PI * ARM_SPRING.frequency;
  const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = Math.min(dt, 0.1) / steps;
  for (let i = 0; i < steps; i++) {
    s.velocity +=
      (-omega * omega * (s.angle - target) - 2 * ARM_SPRING.damping * omega * s.velocity) * h;
    s.angle += s.velocity * h;
  }
  return s.angle;
}

/** 部件上的手臂狀態（engine 建網格後加上） */
export interface ArmState extends ArmSpring {
  support: ArmSupport;
  /** 每個頂點跟著轉的比例 */
  bend: Float32Array;
  /** 「手放在身前」的圖 */
  front: boolean;
  /** 這一格畫不畫 */
  visible: boolean;
}

/** 有手臂的部件（LayerRuntime 的一部分） */
export interface ArmLayer {
  bn: string;
  base: Float32Array;
  x: number;
  y: number;
  arm?: ArmState;
}

/** 一格的輸入 */
export interface ArmInput {
  /** 手臂高度（−1～1，參數 armY） */
  armY: number;
  /** 身體傾斜（−1～1） */
  body: number;
  /** 呼吸（0～1） */
  breath: number;
  /** 姿勢待機的手臂（度，舉高為正） */
  actArm: number;
  /** 姿勢待機要「手放在身前」（0～1） */
  actFront: number;
  /** 「手放在身前」的開關（0～1） */
  armFront: number;
}

/**
 * 一個模型的手臂（engine 每個模型建一個）。
 * 部件的圖要在建網格之前給（找肩膀用）；`attach` 把狀態掛到部件上，deform 讀 `L.arm`。
 */
export class ArmRig {
  readonly layers: ArmLayer[] = [];
  /** 有「手放在身前」的圖，也有一般的手臂（兩者都要有才會換） */
  readonly hasFront: boolean;
  private pose = { front: false, leaving: false, started: 0 };

  constructor(items: readonly { layer: ArmLayer; img: ArmImage['img'] }[], bodyCenterX: number) {
    for (const { layer, img } of items) {
      const front = isFrontArmPart(layer.bn);
      if (!front && !isArmPart(layer.bn)) continue;
      const support = locateArm({ x: layer.x, y: layer.y, img }, bodyCenterX);
      if (!support) continue;
      /* 「手放在身前」的圖就畫成要停的樣子；只有垂著的手臂往內收 */
      if (front) support.rest = 0;
      const n = layer.base.length / 2;
      const bend = new Float32Array(n);
      for (let i = 0; i < n; i++)
        bend[i] = armBend(support, layer.base[i * 2], layer.base[i * 2 + 1]);
      layer.arm = { support, bend, angle: 0, velocity: 0, front, visible: !front };
      this.layers.push(layer);
    }
    this.hasFront =
      this.layers.some((L) => L.arm?.front) && this.layers.some((L) => L.arm && !L.arm.front);
  }

  get count(): number {
    return this.layers.length;
  }

  /** 目前是不是「手放在身前」的圖 */
  get front(): boolean {
    return this.pose.front;
  }

  private handoff(arm: ArmState, entering: boolean): number {
    return arm.front
      ? ARM_FRONT_HANDOFF_DEGREES
      : -arm.support.rest - ARM_INWARD_DEGREES - (entering ? 0 : 3);
  }

  private lift(arm: ArmState, x: ArmInput): number {
    /* 姿勢待機的手勢與滑桿舉高手；每一次呼吸也稍微帶一點 */
    if (arm.front) return x.breath * 0.4;
    const raise = x.actArm + x.breath * 0.6;
    return Math.max(
      -arm.support.rest - ARM_INWARD_DEGREES,
      armParameterDegrees(x.armY, arm.support.rest) + raise,
    );
  }

  private target(arm: ArmState, lift: number, bodyDegrees: number): number {
    return raiseAngle(arm.support, lift) - bodyDegrees * ARM_BODY_COUNTER;
  }

  private updateVisibility(): void {
    for (const L of this.layers) {
      const arm = L.arm as ArmState;
      arm.visible = this.hasFront ? arm.front === this.pose.front : !arm.front;
    }
  }

  /** 一格（time：秒，dt：秒） */
  update(x: ArmInput, time: number, dt: number): void {
    const bodyDegrees = (x.body * 0.028 * 180) / Math.PI;
    const wantFront = this.hasFront && (x.armFront >= 0.5 || x.actFront >= 0.5);
    const pose = this.pose;
    if (wantFront !== pose.front && !pose.leaving) {
      pose.leaving = true;
      pose.started = time;
    }
    let settled = true;
    for (const L of this.layers) {
      const arm = L.arm as ArmState;
      if (arm.front !== pose.front) continue;
      const lift = pose.leaving ? this.handoff(arm, false) : this.lift(arm, x);
      const target = this.target(arm, lift, bodyDegrees);
      stepArmSpring(arm, target, dt);
      if (Math.abs(arm.angle - target) > 1.5) settled = false;
    }
    if (pose.leaving && (settled || time - pose.started > ARM_HANDOFF_SECONDS)) {
      pose.front = !pose.front;
      pose.leaving = false;
      for (const L of this.layers) {
        const arm = L.arm as ArmState;
        if (arm.front !== pose.front) continue;
        arm.angle = this.target(arm, this.handoff(arm, true), bodyDegrees);
        arm.velocity = 0;
      }
    }
    this.updateVisibility();
  }

  /** 直接停在目標的角度（靜止的畫面、測試）：要「手放在身前」時直接換圖 */
  settle(x: ArmInput): void {
    const bodyDegrees = (x.body * 0.028 * 180) / Math.PI;
    this.pose = { front: this.hasFront && x.armFront >= 0.5, leaving: false, started: 0 };
    for (const L of this.layers) {
      const arm = L.arm as ArmState;
      arm.angle =
        arm.front === this.pose.front ? this.target(arm, this.lift(arm, x), bodyDegrees) : 0;
      arm.velocity = 0;
    }
    this.updateVisibility();
  }

  /** 彈簧歸零、回到一般的手臂（換模型、物理歸零時） */
  reset(): void {
    this.pose = { front: false, leaving: false, started: 0 };
    for (const L of this.layers) {
      const arm = L.arm as ArmState;
      arm.angle = 0;
      arm.velocity = 0;
    }
    this.updateVisibility();
  }
}
