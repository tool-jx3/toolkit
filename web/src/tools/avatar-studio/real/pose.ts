/**
 * 資料檔的站姿（手往前下方垂、腳張開）→ T 字站姿：每根骨頭要怎麼轉、搬到哪裡。
 * 只算左邊，右邊鏡射。單位公尺。
 */
import { Matrix4, Quaternion, Vector3 } from 'three';

const X = new Vector3(1, 0, 0);
const turnTo = (from: Vector3, to: Vector3) =>
  new Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
const about = (axis: Vector3, angle: number) => new Quaternion().setFromAxisAngle(axis, angle);
const slerp = (a: Quaternion, b: Quaternion, t: number) => a.clone().slerp(b, t);
/** 繞著 from 轉、再把 from 搬到 to */
const placed = (q: Quaternion, from: Vector3, to: Vector3) =>
  new Matrix4()
    .makeTranslation(to.x, to.y, to.z)
    .multiply(new Matrix4().makeRotationFromQuaternion(q))
    .multiply(new Matrix4().makeTranslation(-from.x, -from.y, -from.z));

const MIRROR = new Matrix4().makeScale(-1, 1, 1);
const FINGERS = [2, 3, 4, 5] as const;

export interface Posed {
  /** 資料檔的骨頭名稱 → 怎麼搬 */
  moves: Map<string, Matrix4>;
  /** T 字站姿的關節（鞋底 y＝0） */
  joints: Map<string, Vector3>;
}
/** at：資料檔的關節；low：腳底最低的地方離左腳踝多少 */
export function straighten(at: (name: string) => Vector3, low: number): Posed {
  const moves = new Map<string, Matrix4>();
  const joints = new Map<string, Vector3>();
  const still = new Matrix4();
  for (const b of ['hips', 'spine', 'chest', 'neck', 'head']) moves.set(b, still);

  /* 手臂 */
  const S = at('upperarm01.L');
  const E = at('lowerarm01.L');
  const W = at('hand.L');
  const upper = E.clone().sub(S);
  const fore = W.clone().sub(E);
  let arm = turnTo(upper, X);
  /* 手肘往前彎：前臂轉到水平的那一面 */
  const bent = fore.clone().applyQuaternion(arm);
  arm = about(X, Math.atan2(bent.y, Math.max(1e-6, bent.z))).multiply(arm);
  const elbow = S.clone().addScaledVector(X, upper.length());
  const wrist = elbow.clone().addScaledVector(X, fore.length());
  const lower = turnTo(fore.clone().applyQuaternion(arm), X).multiply(arm);
  /* 手掌朝下、食指那一側朝前 */
  const x = at('finger3-1.L').sub(W).normalize();
  const side = at('finger2-1.L').sub(at('finger5-1.L'));
  const z = side.addScaledVector(x, -side.dot(x)).normalize();
  const y = z.clone().cross(x);
  const palm = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)).invert();
  const rel = palm.clone().multiply(lower.clone().invert());
  let twist = 2 * Math.atan2(rel.x, rel.w);
  if (twist > Math.PI) twist -= 2 * Math.PI;
  if (twist < -Math.PI) twist += 2 * Math.PI;
  const half = (t: number) => about(X, twist * t).multiply(lower);
  moves.set('shoulder.L', still);
  moves.set('cap.L', placed(slerp(new Quaternion(), arm, 0.5), S, S));
  moves.set('upperarm01.L', placed(slerp(new Quaternion(), arm, 0.94), S, S));
  moves.set('upperarm02.L', placed(arm, S, S));
  moves.set('lowerarm01.L', placed(half(0.25), E, elbow));
  moves.set('lowerarm02.L', placed(half(0.7), E, elbow));
  const inHand = placed(palm, W, wrist);
  moves.set('hand.L', inHand);
  const put = (name: string, m: Matrix4) => joints.set(name, at(name).applyMatrix4(m));
  for (let i = 1; i <= 3; i++) moves.set(`finger1-${i}.L`, inHand);
  for (let i = 1; i <= 4; i++) put(`finger1-${i}.L`, inHand);
  /* 四根手指伸直：每一節都朝著整根手指的方向（不高不低） */
  for (const f of FINGERS) {
    const p = [1, 2, 3, 4].map((i) => at(`finger${f}-${i}.L`));
    const first = (p[0] as Vector3).clone().applyMatrix4(inHand);
    const last = (p[3] as Vector3).clone().applyMatrix4(inHand);
    const to = last.sub(first).setY(0);
    to.z *= 0.6;
    to.normalize();
    let now = first;
    for (let i = 0; i < 3; i++) {
      const a = p[i] as Vector3;
      const d = (p[i + 1] as Vector3).clone().sub(a);
      const q = turnTo(d.clone().applyQuaternion(palm), to).multiply(palm);
      moves.set(`finger${f}-${i + 1}.L`, placed(q, a, now));
      joints.set(`finger${f}-${i + 1}.L`, now);
      now = now.clone().addScaledVector(to, d.length());
    }
    joints.set(`finger${f}-4.L`, now);
  }

  /* 腿：直直往下 */
  const H = at('upperleg01.L');
  const K = at('lowerleg01.L');
  const A = at('foot.L');
  const down = new Vector3(0.02, -1, 0).normalize();
  const thigh = K.clone().sub(H);
  const shin = A.clone().sub(K);
  const knee = H.clone().addScaledVector(down, thigh.length());
  const ankle = knee.clone().addScaledVector(down, shin.length());
  const leg = turnTo(thigh, down);
  moves.set('upperleg01.L', placed(slerp(new Quaternion(), leg, 0.8), H, H));
  moves.set('upperleg02.L', placed(leg, H, H));
  const calf = placed(turnTo(shin, down), K, knee);
  moves.set('lowerleg01.L', calf);
  moves.set('lowerleg02.L', calf);
  const foot = placed(new Quaternion(), A, ankle);
  moves.set('foot.L', foot);
  moves.set('toes.L', foot);

  /* 腳底放在地上 */
  const lift = new Matrix4().makeTranslation(0, -(ankle.y + low), 0);
  for (const [k, m] of moves) moves.set(k, lift.clone().multiply(m));
  for (const p of joints.values()) p.applyMatrix4(lift);
  for (const [name, by] of [
    ['hips', 'hips'],
    ['spine', 'spine'],
    ['chest', 'chest'],
    ['neck', 'neck'],
    ['head', 'head'],
    ['eye.L', 'head'],
    ['shoulder.L', 'shoulder.L'],
    ['upperarm01.L', 'upperarm02.L'],
    ['lowerarm01.L', 'lowerarm02.L'],
    ['hand.L', 'hand.L'],
    ['upperleg01.L', 'upperleg02.L'],
    ['lowerleg01.L', 'lowerleg01.L'],
    ['foot.L', 'foot.L'],
    ['toes.L', 'toes.L'],
  ] as const)
    joints.set(name, at(name).applyMatrix4(moves.get(by) as Matrix4));
  for (const [k, m] of [...moves])
    if (k.endsWith('.L'))
      moves.set(k.replace('.L', '.R'), MIRROR.clone().multiply(m).multiply(MIRROR));
  for (const [k, p] of [...joints])
    if (k.endsWith('.L')) joints.set(k.replace('.L', '.R'), new Vector3(-p.x, p.y, p.z));
  return { moves, joints };
}
