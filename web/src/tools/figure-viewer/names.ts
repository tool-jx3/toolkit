/** 骨頭的名字 → VRM 標準骨架的名字（規格 3.5）：DAZ、Mixamo、Unreal、Blender、BVH 常見的寫法。純計算 */

type Rule = readonly [RegExp, string];
/** 拿掉前綴、分隔、大小寫，左右換成 left／right 開頭 */
export function plainName(raw: string): string {
  let s = raw
    .replace(/^.*[:|]/, '')
    .replace(
      /^(?:mixamorig\d*|bip\d*|biped|def|org|cc_base|j_bip|armature|character\d*_ctrl_reference|valvebiped)[ _.-]*/i,
      '',
    )
    .replace(/^c_/i, '');
  let side = '';
  const take = (re: RegExp, keep = '') => {
    const m = re.exec(s);
    if (!m || side) return;
    side = /^[lL]/.test(m[1]!) ? 'left' : 'right';
    s = s.replace(re, keep);
  };
  take(/^(left|right)[ _.-]*/i);
  take(/[ _.-]*(left|right)$/i);
  take(/^([lr])[ _.-]+/i);
  take(/[ _.-]+([lr])(?=$|[ _.-]\d+$)/i);
  take(/^([lr])(?=[A-Z])/);
  take(/[ _.-]+([lr])[ _.-]+/i, '_');
  return side + s.replace(/[ _.-]+/g, '').toLowerCase();
}
const both = (rows: readonly (readonly [string, string])[]): Rule[] =>
  (['left', 'right'] as const).flatMap((s) =>
    rows.map(([re, bone]): Rule => [new RegExp(`^${s}(?:${re})$`), `${s}${bone}`]),
  );
const finger = (own: string, bone: string): [string, string][] => [
  [`(?:hand)?(?:${own})(?:finger)?(?:1|01|proximal)`, `${bone}Proximal`],
  [`(?:hand)?(?:${own})(?:finger)?(?:2|02|intermediate|middle)`, `${bone}Intermediate`],
  [`(?:hand)?(?:${own})(?:finger)?(?:3|03|distal)`, `${bone}Distal`],
];
const RULES: readonly Rule[] = [
  [/^(?:hips?|root ?hips?|cog)$/, 'hips'],
  [/^neck(?:lower|1|01)?$/, 'neck'],
  [/^head$/, 'head'],
  ...both([
    ['shoulder|collar|collarbone|clavicle', 'Shoulder'],
    ['shldrbend|shldr|upperarm|uparm|arm|upperarmbend', 'UpperArm'],
    ['forearmbend|forearm|lowerarm|elbow|forearm1', 'LowerArm'],
    ['hand|wrist', 'Hand'],
    ['thighbend|thigh|upperleg|upleg|hip', 'UpperLeg'],
    ['shin|calf|lowerleg|leg|knee', 'LowerLeg'],
    ['foot|ankle', 'Foot'],
    ['toes?|toebase|ball|toe0', 'Toes'],
    ['(?:hand)?thumb(?:1|01|metacarpal)|finger0', 'ThumbMetacarpal'],
    ['(?:hand)?thumb(?:2|02|proximal)|finger01', 'ThumbProximal'],
    ['(?:hand)?thumb(?:3|03|distal)|finger02', 'ThumbDistal'],
    ...finger('index|pointer', 'Index'),
    ...finger('middle|mid', 'Middle'),
    ...finger('ring', 'Ring'),
    ...finger('pinky|little', 'Little'),
  ]),
];
/** 脊椎：由下往上有幾節就分給幾節 */
const SPINE =
  /^(?:spine\d*|abdomen(?:lower|upper|2)?|chest(?:lower|upper)?|upperchest|torso|waist)$/;
const TWIST: readonly Rule[] = both([
  ['shldrtwist', 'UpperArm'],
  ['forearmtwist', 'LowerArm'],
  ['thightwist', 'UpperLeg'],
]);

export interface Named {
  name: string;
  parent: number;
}
export interface Found {
  human: Map<string, number>;
  twist: Map<string, number>;
}
/** nodes 的父節點排在前面 */
export function findHuman(nodes: readonly Named[]): Found {
  const human = new Map<string, number>();
  const twist = new Map<string, number>();
  const plain = nodes.map((n) => plainName(n.name));
  plain.forEach((s, i) => {
    for (const [re, bone] of RULES)
      if (re.test(s) && !human.has(bone)) {
        human.set(bone, i);
        break;
      }
    for (const [re, bone] of TWIST) if (re.test(s) && !twist.has(bone)) twist.set(bone, i);
  });
  const isUnder = (i: number, up: number): boolean => {
    for (let n = i; n >= 0; n = nodes[n]!.parent) if (n === up) return true;
    return false;
  };
  /* Unreal、3ds Max 沒有叫 hips 的：兩條大腿共同的上一層 */
  if (!human.has('hips')) {
    const pelvis = plain.indexOf('pelvis');
    if (pelvis >= 0) human.set('hips', pelvis);
    else {
      const a = human.get('leftUpperLeg');
      const b = human.get('rightUpperLeg');
      if (a !== undefined && b !== undefined)
        for (let n = nodes[a]!.parent; n >= 0; n = nodes[n]!.parent)
          if (isUnder(b, n)) {
            human.set('hips', n);
            break;
          }
    }
  }
  const neck = human.get('neck') ?? human.get('head');
  const spine = plain.flatMap((s, i) =>
    SPINE.test(s) && (neck === undefined || isUnder(neck, i)) && i !== human.get('hips') ? [i] : [],
  );
  if (spine.length) {
    human.set('spine', spine[0]!);
    if (spine.length === 2) human.set('chest', spine[1]!);
    if (spine.length >= 3) {
      human.set('chest', spine[spine.length - 2]!);
      human.set('upperChest', spine.at(-1)!);
    }
  }
  return { human, twist };
}
