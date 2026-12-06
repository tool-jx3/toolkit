/**
 * 分開的手臂（still2rig-psd 的 `arm_right`／`arm_left`，與隱藏的「手放在身前」`arm_right_front`／`arm_left_front`；
 * 規格 F111、3.8）。不依賴 WebGL 與 DOM。
 *
 * 行為與數值照 still2rig-psd（MIT）的手臂（webui 的 armSwing.mjs、idleChoreography.mjs 的彈簧、anime25Renderer.ts），
 * 寫法是本站的：一隻手臂量成一個 `Limb`（肩膀、方向、長度、在身體的哪一邊、平常收回幾度），角度的換算都由 `LIMB` 這張表驅動，
 * 「手放在身前」的換圖用自己的兩段狀態（穩定／往外擺準備換）。
 * - 肩膀＝畫出來的手臂上面 12% 的列的中心、從上緣往下 6%；手＝下面 12% 的中心、從下緣往上 6%（透明度 ≥ 128 才算）。
 * - 肩膀附近（手臂長 32% 以內）的頂點逐漸跟著轉，接縫不會裂開；轉的是角度，手臂長度不變。
 * - 張開畫的手臂平常收回張開角度的一半（最多 14°）；手臂高度 1＝比畫的高 10°、−1＝再往內 5°；呼吸時稍微舉起。
 * - 身體傾斜時反方向轉 65%（垂著），用欠阻尼的彈簧（1.7 Hz、阻尼比 0.38）慢半拍、超過一點再回來。
 * - 「手放在身前」和一般的手臂不會同時出現；那一邊沒有身前的圖時，一般的手臂照常顯示（D27）。
 */

/** 手臂的數值（照 still2rig-psd；角度以度計、時間以秒計） */
export const LIMB = {
  /** 從肩膀開始彎的範圍（手臂長的比例） */
  bendZone: 0.32,
  /** 手臂高度 1 時比畫的再舉高 */
  raiseCap: 10,
  /** 張開畫的手臂平常最多收回 */
  tuckCap: 14,
  /** 收回張開角度的比例 */
  tuckShare: 0.5,
  /** 手臂高度 −1 時比平常再往內 */
  inwardMore: 5,
  /** 「手放在身前」的圖進出時往外張開 */
  frontOpen: 8,
  /** 一般的手臂離開時比最內側再多擺 */
  exitExtra: 3,
  /** 身體傾斜時反方向轉的比例 */
  counter: 0.65,
  /** 彈簧的頻率（Hz）與阻尼比 */
  hz: 1.7,
  zeta: 0.38,
  /** 換圖：所有手臂離目標這麼近（度）就換，最多等這麼久（秒） */
  near: 1.5,
  swapWait: 0.35,
  /** 呼吸舉起手臂的比例（一般、身前） */
  breathLift: 0.6,
  frontBreathLift: 0.4,
  /** 量肩膀與手：不透明的門檻、上下的帶寬、往內的比例、最短的高度（px）、「垂在大腿旁」的比例 */
  opaque: 128,
  band: 0.12,
  inset: 0.06,
  shortest: 8,
  besideK: 0.1,
} as const;

const DEG = 180 / Math.PI;

/** 部位名（正規化後） */
export const isHangingArm = (bn: string): boolean => bn === 'arm_right' || bn === 'arm_left';
export const isFrontArm = (bn: string): boolean =>
  bn === 'arm_right_front' || bn === 'arm_left_front';

interface Pt {
  x: number;
  y: number;
}

/** 量好的一隻手臂（畫布座標） */
export interface Limb {
  /** 轉動的中心（肩膀） */
  hinge: Pt;
  /** 肩膀 → 手的單位向量 */
  dir: Pt;
  /** 肩膀到手的長度 */
  reach: number;
  /** 在身體中心（脖子轉軸）的右邊＝1、左邊＝−1（畫面上） */
  away: 1 | -1;
  /** 平常從畫的姿勢往內收的角度；「手放在身前」的圖是 0 */
  tuck: number;
}

/** 量不到的原因：沒有夠不透明的像素、太短 */
export type LimbFault = 'faint' | 'short';

interface Picture {
  x: number;
  y: number;
  img: { width: number; height: number; data: Uint8ClampedArray };
}

const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** smoothstep（0～1） */
const ease01 = (t: number) => {
  const q = within(t, 0, 1);
  return q * q * (3 - 2 * q);
};

/**
 * 從手臂圖層的像素量出肩膀、手與平常收回的角度；量不到時回傳原因（那隻手臂不轉）。
 * 每一列先統計不透明的像素數與 x 的總和，再用列的範圍取平均。
 */
export function measureLimb(pic: Picture, bodyX: number): Limb | LimbFault {
  const { width, height, data } = pic.img;
  const tally = new Uint32Array(height);
  const xsum = new Float64Array(height);
  for (let r = 0; r < height; r++) {
    for (let c = 0, k = r * width * 4 + 3; c < width; c++, k += 4) {
      if (data[k] >= LIMB.opaque) {
        tally[r]++;
        xsum[r] += c;
      }
    }
  }
  const topRow = tally.findIndex((n) => n > 0);
  if (topRow < 0) return 'faint';
  let lowRow = height - 1;
  while (tally[lowRow] === 0) lowRow--;
  const rows = lowRow - topRow;
  if (rows < LIMB.shortest) return 'short';
  /** r0～r1 列（取整後含兩端）的平均 x */
  const meanCol = (r0: number, r1: number) => {
    let s = 0;
    let n = 0;
    for (let r = Math.floor(r0); r <= Math.ceil(r1); r++) {
      s += xsum[r];
      n += tally[r];
    }
    return s / n;
  };
  const hinge = {
    x: pic.x + meanCol(topRow, topRow + rows * LIMB.band),
    y: pic.y + topRow + rows * LIMB.inset,
  };
  const tip = {
    x: pic.x + meanCol(lowRow - rows * LIMB.band, lowRow),
    y: pic.y + lowRow - rows * LIMB.inset,
  };
  const vx = tip.x - hinge.x;
  const vy = tip.y - hinge.y;
  const reach = Math.hypot(vx, vy);
  if (reach < 1) return 'short';
  const away: 1 | -1 = hinge.x >= bodyX ? 1 : -1;
  /* 張開的角度扣掉「手在肩膀線外一點、垂在大腿旁」的角度，收回一部分 */
  const fan = Math.atan2(away * vx, vy);
  const droop = Math.asin(Math.min(1, (LIMB.besideK * Math.abs(hinge.x - bodyX)) / reach));
  const tuck = within(LIMB.tuckShare * (fan - droop) * DEG, 0, LIMB.tuckCap);
  return { hinge, dir: { x: vx / reach, y: vy / reach }, reach, away, tuck };
}

/** 頂點跟著手臂轉的比例：肩膀以上 0，手臂長 32% 以後 1 */
export function limbWeight(limb: Limb, x: number, y: number): number {
  const proj = (x - limb.hinge.x) * limb.dir.x + (y - limb.hinge.y) * limb.dir.y;
  return ease01(proj / limb.reach / LIMB.bendZone);
}

/** 手臂高度（−1～1）→ 比畫的姿勢舉高幾度（0＝平常的姿勢，也就是收回 tuck） */
export function sliderLift(limb: Limb, slider: number): number {
  const v = within(slider, -1, 1);
  const span = v >= 0 ? limb.tuck + LIMB.raiseCap : LIMB.inwardMore;
  return -limb.tuck + v * span;
}

/** 舉高 lift 度、身體傾斜 tiltDeg 度時，手臂在畫面上要轉的角度（度，順時針為正） */
export const screenTurn = (limb: Limb, lift: number, tiltDeg: number): number =>
  -limb.away * lift - tiltDeg * LIMB.counter;

/** 一個頂點以肩膀為中心轉 deg × w 度，結果寫進 out */
export function turnAbout(limb: Limb, w: number, x: number, y: number, deg: number, out: Pt): Pt {
  const rad = (deg * w) / DEG;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = x - limb.hinge.x;
  const dy = y - limb.hinge.y;
  out.x = limb.hinge.x + dx * cos - dy * sin;
  out.y = limb.hinge.y + dx * sin + dy * cos;
  return out;
}

/** 欠阻尼的彈簧（角度以度計）：120 Hz 的子步、一次最多 0.1 秒 */
export class Pendulum {
  ang = 0;
  vel = 0;

  pull(goal: number, dt: number): void {
    const w = 2 * Math.PI * LIMB.hz;
    const k = w * w;
    const c = 2 * LIMB.zeta * w;
    const n = Math.max(1, Math.ceil(dt * 120));
    const h = Math.min(dt, 0.1) / n;
    for (let i = 0; i < n; i++) {
      this.vel += (-k * (this.ang - goal) - c * this.vel) * h;
      this.ang += this.vel * h;
    }
  }

  rest(at: number): void {
    this.ang = at;
    this.vel = 0;
  }
}

/** 一個手臂部件的狀態（LayerRuntime.limb；deform 讀 weights 與 swing.ang） */
export interface LimbSlot {
  limb: Limb;
  /** 每個頂點跟著轉的比例 */
  weights: Float32Array;
  swing: Pendulum;
  kind: 'hang' | 'front';
  /** 一般的手臂：同一邊有「手放在身前」的圖（換圖時會藏起來） */
  covered: boolean;
  /** 這一格畫不畫 */
  shown: boolean;
}

/** 掛手臂狀態的部件（LayerRuntime 的一部分） */
export interface LimbHost {
  bn: string;
  base: Float32Array;
  x: number;
  y: number;
  limb?: LimbSlot;
}

/** 一格的輸入 */
export interface LimbDrive {
  /** 手臂高度（參數 armY） */
  slider: number;
  /** 身體傾斜（參數 body，−1～1） */
  tilt: number;
  /** 呼吸（0～1） */
  breath: number;
  /** 姿勢待機的手臂（度） */
  gesture: number;
  /** 姿勢待機要「手放在身前」（0～1） */
  gestureFront: number;
  /** 「手放在身前」的開關（0～1） */
  frontSwitch: number;
}

type Pose = 'hang' | 'front';
/** 穩定：顯示 pose 的手臂；outSince 有值＝pose 的手臂正往外擺到交接的角度，齊了（或時間到）就換 */
type Stage = { pose: Pose; outSince: number | null };

/** 一個模型的手臂（engine 每個模型建一個）；部件的圖在建網格時給（量肩膀用） */
export class LimbSet {
  readonly slots: LimbSlot[] = [];
  /** 量得到、會轉的一般手臂數 */
  readonly turning: number;
  /** 兩種圖都有（才會換） */
  readonly canSwap: boolean;
  private stage: Stage = { pose: 'hang', outSince: null };

  constructor(items: readonly { host: LimbHost; pic: Picture }[], bodyX: number) {
    for (const { host, pic } of items) {
      const kind: Pose | null = isHangingArm(host.bn)
        ? 'hang'
        : isFrontArm(host.bn)
          ? 'front'
          : null;
      if (!kind) continue;
      const measured = measureLimb({ x: host.x, y: host.y, img: pic.img }, bodyX);
      if (typeof measured === 'string') continue;
      /* 「手放在身前」的圖就畫成要停的樣子，不收回 */
      const limb = kind === 'front' ? { ...measured, tuck: 0 } : measured;
      const weights = new Float32Array(host.base.length / 2);
      weights.forEach((_, i) => {
        weights[i] = limbWeight(limb, host.base[i * 2], host.base[i * 2 + 1]);
      });
      host.limb = {
        limb,
        weights,
        swing: new Pendulum(),
        kind,
        covered: false,
        shown: kind === 'hang',
      };
      this.slots.push(host.limb);
    }
    const fronts = this.slots.filter((s) => s.kind === 'front');
    for (const s of this.slots) {
      if (s.kind === 'hang') s.covered = fronts.some((f) => f.limb.away === s.limb.away);
    }
    this.turning = this.slots.filter((s) => s.kind === 'hang').length;
    this.canSwap = fronts.length > 0 && this.turning > 0;
  }

  get size(): number {
    return this.slots.length;
  }

  /** 目前是不是「手放在身前」 */
  get inFront(): boolean {
    return this.stage.pose === 'front';
  }

  /** 這一格要不要顯示「手放在身前」 */
  private target(d: LimbDrive): Pose {
    return this.canSwap && Math.max(d.frontSwitch, d.gestureFront) >= 0.5 ? 'front' : 'hang';
  }

  /** 這個部件跟著目前的姿勢動（沒被身前的圖蓋住的一般手臂一直都動） */
  private active(s: LimbSlot): boolean {
    return s.kind === this.stage.pose || (s.kind === 'hang' && !s.covered);
  }

  /** 換圖時會換掉的部件 */
  private swapping(s: LimbSlot): boolean {
    return s.kind === 'front' || s.covered;
  }

  /** 平常的舉高（度） */
  private liftOf(s: LimbSlot, d: LimbDrive): number {
    if (s.kind === 'front') return d.breath * LIMB.frontBreathLift;
    const aim = sliderLift(s.limb, d.slider) + d.gesture + d.breath * LIMB.breathLift;
    return Math.max(aim, -s.limb.tuck - LIMB.inwardMore);
  }

  /** 交接的舉高（度）：身前的圖往外張開；一般的手臂往內收到底（離開時再多 3°） */
  private doorway(s: LimbSlot, leaving: boolean): number {
    if (s.kind === 'front') return LIMB.frontOpen;
    return -s.limb.tuck - LIMB.inwardMore - (leaving ? LIMB.exitExtra : 0);
  }

  private refresh(): void {
    for (const s of this.slots) s.shown = this.active(s);
  }

  /** 一格（now、dt：秒） */
  update(d: LimbDrive, now: number, dt: number): void {
    const tiltDeg = d.tilt * 0.028 * DEG;
    const st = this.stage;
    if (st.outSince === null && this.target(d) !== st.pose) st.outSince = now;
    const inSwap = st.outSince !== null;
    let spread = 0;
    for (const s of this.slots) {
      if (!this.active(s)) continue;
      const outgoing = inSwap && this.swapping(s);
      const raised = outgoing ? this.doorway(s, true) : this.liftOf(s, d);
      const goal = screenTurn(s.limb, raised, tiltDeg);
      s.swing.pull(goal, dt);
      if (outgoing) spread = Math.max(spread, Math.abs(s.swing.ang - goal));
    }
    if (st.outSince !== null && (spread <= LIMB.near || now - st.outSince > LIMB.swapWait)) {
      this.stage = { pose: st.pose === 'front' ? 'hang' : 'front', outSince: null };
      for (const s of this.slots) {
        if (this.active(s) && this.swapping(s))
          s.swing.rest(screenTurn(s.limb, this.doorway(s, false), tiltDeg));
      }
    }
    this.refresh();
  }

  /** 直接停在目標（靜止的畫面、暫停中改數值）：要「手放在身前」時直接換 */
  settle(d: LimbDrive): void {
    const tiltDeg = d.tilt * 0.028 * DEG;
    this.stage = { pose: this.target(d), outSince: null };
    for (const s of this.slots) {
      s.swing.rest(this.active(s) ? screenTurn(s.limb, this.liftOf(s, d), tiltDeg) : 0);
    }
    this.refresh();
  }

  /** 彈簧歸零、回到一般的手臂 */
  reset(): void {
    this.stage = { pose: 'hang', outSince: null };
    for (const s of this.slots) s.swing.rest(0);
    this.refresh();
  }
}
