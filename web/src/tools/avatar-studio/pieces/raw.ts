/** 從模型檔拆出來的一塊一塊（頭髮、衣服），還沒套到角色身上。座標：公分、臉朝 +z、上面是 +y。背景與畫面共用，不碰 three.js。 */
export type V3 = [number, number, number];
export const PART_KINDS = ['hair', 'wear', 'body'] as const;
/** 頭髮、衣服；body＝皮膚與五官，用不到 */
export type PartKind = (typeof PART_KINDS)[number];

export interface RawPart {
  id: string;
  /** 給人看的名稱 */
  label: string;
  kind: PartKind;
  faces: number;
  position: Float32Array;
  normal: Float32Array;
  /** 圖的下面是 0（和畫面上的貼圖一樣） */
  uv: Float32Array;
  index: Uint32Array;
  /** 每點四根：Raw.joints 的第幾個 */
  joint: Uint8Array;
  weight: Float32Array;
  /** 跟著裙子、下襬那種多出來的骨頭多少（0～1） */
  loose: Float32Array;
  /** 貼圖在這一點是透明的（蕾絲、下襬的鋸齒）：1＝透明 */
  hole: Uint8Array;
  /** 貼著皮膚的（襪子、手套、緊身衣）：不管身材差多少都貼緊 */
  snug?: boolean;
}
/** 頭在哪裡：wide＝眼睛那麼高的地方頭有多寬 */
export type HeadSpot =
  | { by: 'eyes'; x: number; y: number; front: number; wide: number }
  | { by: 'skull'; center: V3; radius: number };
export interface Raw {
  id: string;
  /** 認得出來的骨頭（VRM 的標準名稱）；空的＝檔案沒有骨架 */
  joints: string[];
  at: Record<string, V3>;
  head: HeadSpot | null;
  parts: RawPart[];
}

/* ---------- 名稱 → 種類 ---------- */
const HAIR =
  /_HAIR|hair(?!_?(?:band|pin|acc|ribbon))|髮|髪|发型|bang|fringe|pony|braid|twin_?tail|ahoge|wig|머리카락|헤어/i;
const BODY =
  /_SKIN|_FACE|_EYE|face|head(?!phone|band|dress)|body|skin|eye|brow|lash|iris|pupil|mouth|teeth|tooth|tongue|nail|顔|臉|脸|身體|身体|肌|素体|目|眉|口内|歯|舌|얼굴|몸|피부/i;
const WEAR = /_CLOTH|cloth|wear|outfit|costume|服|衣|huku|fuku/i;
/** 這個工具自己存的 VRM：材質叫「top:shirt:0」；打底的衣服（suit）本來就穿著 */
const OWN_LABEL: Record<string, string> = {
  suit: '打底',
  top: '上衣',
  bottom: '下身',
  outer: '外套',
  tie: '領口',
  waist: '腰間',
  gloves: '手套',
  socks: '襪子',
  shoes: '鞋子',
  own: '載入的衣服',
};
const ownSlot = (material: string): string | undefined => {
  const [head, rest] = material.split(':');
  return head && rest !== undefined && Object.hasOwn(OWN_LABEL, head) ? head : undefined;
};
/** 材質的名稱比較準（VRoid 的頭髮常常併在身體裡，只有材質寫著 HAIR） */
export function kindOf(material: string, mesh: string): PartKind {
  const own = ownSlot(material);
  if (own) return own === 'suit' ? 'body' : 'wear';
  for (const n of [material, mesh]) {
    if (/_CLOTH/i.test(n)) return 'wear';
    if (HAIR.test(n)) return 'hair';
    if (WEAR.test(n)) return 'wear';
    if (BODY.test(n)) return 'body';
  }
  return 'wear';
}
/** 內建的整套服裝裡，本來畫在皮膚上的那幾塊 */
export const isSnug = (material: string): boolean => material.endsWith('_SKIN_CLOTH');
const WORDS: readonly (readonly [RegExp, string])[] = [
  [/onepiece|one_piece|dress/i, '連身裙'],
  [/tops?(?![a-z])|shirt|blouse|jacket|hoodie|parka/i, '上衣'],
  [/bottoms?(?![a-z])|skirt|pants|trouser|shorts/i, '下身'],
  [/shoes?(?![a-z])|boots?(?![a-z])|sandal/i, '鞋子'],
  [/socks?|stocking|legwear/i, '襪子'],
  [/glove/i, '手套'],
  [/accessor|ribbon|necktie|(?<![a-z])tie(?![a-z])/i, '配件'],
  [/hair_?back/i, '頭髮（底層）'],
  [/_hair|hair/i, '頭髮'],
];
/** 認得出來的換成中文；認不出來的用檔案裡的名稱 */
export function labelOf(material: string, mesh: string, kind: PartKind): string {
  const own = ownSlot(material);
  if (own) return OWN_LABEL[own] as string;
  /* 內建的整套服裝裡貼著皮膚的：材質的前半就是中文名稱 */
  const plain = /^(\p{Script=Han}+)_SKIN_CLOTH$/u.exec(material)?.[1];
  if (plain) return plain;
  for (const n of [material, mesh]) {
    const hit = WORDS.find(([re, w]) => re.test(n) && w.startsWith('頭髮') === (kind === 'hair'));
    if (hit) return hit[1];
  }
  return (material || mesh || '沒有名稱').slice(0, 40);
}

/* ---------- 網格 ---------- */
/** 同一個位置的點算同一個：回傳每一點的代表 */
export function weld(position: Float32Array, step = 0.01): Uint32Array {
  const n = position.length / 3;
  const at = new Uint32Array(n);
  const seen = new Map<string, number>();
  const q = (v: number) => Math.round(v / step);
  for (let i = 0; i < n; i++) {
    const k = `${q(position[i * 3] as number)},${q(position[i * 3 + 1] as number)},${q(position[i * 3 + 2] as number)}`;
    const hit = seen.get(k);
    if (hit === undefined) seen.set(k, i);
    at[i] = hit ?? i;
  }
  return at;
}
/** 連在一起的是同一塊：回傳每一點屬於哪一塊（代表的點） */
export function islands(position: Float32Array, index: Uint32Array): Uint32Array {
  const root = weld(position);
  const find = (i: number): number => {
    let r = i;
    while (root[r] !== r) r = root[r] as number;
    for (let v = i; root[v] !== r; ) {
      const next = root[v] as number;
      root[v] = r;
      v = next;
    }
    return r;
  };
  for (let i = 0; i < index.length; i += 3) {
    const a = find(index[i] as number);
    const b = find(index[i + 1] as number);
    if (a !== b) root[b] = a;
    const c = find(index[i + 2] as number);
    if (a !== c) root[c] = a;
  }
  for (let i = 0; i < root.length; i++) root[i] = find(i);
  return root;
}
/** 骨頭的名稱在 joints 的第幾個，加總這一點屬於這些骨頭多少 */
export function share(raw: Raw, p: RawPart, test: RegExp): Float32Array {
  const use = raw.joints.map((j) => test.test(j));
  const out = new Float32Array(p.position.length / 3);
  for (let i = 0; i < p.joint.length; i++)
    if (use[p.joint[i] as number]) out[i >> 2] = (out[i >> 2] as number) + (p.weight[i] as number);
  return out;
}

const LEGS = /UpperLeg|LowerLeg/;
/**
 * 裙子有兩種做法：有的多接一圈骨頭，有的直接跟著兩隻腳。後面這種從形狀認：胯下底下還有布連著左右兩邊。
 * 是裙子的那一塊，胯下以下整片都算。
 */
export function markSkirts(raw: Raw): void {
  const [l, r] = [raw.at.leftUpperLeg, raw.at.rightUpperLeg];
  const knee = raw.at.leftLowerLeg;
  if (!l || !r || !knee) return;
  const crotch = l[1];
  const mid = (l[0] + r[0]) / 2;
  const leg = crotch - knee[1];
  const wide = Math.abs(l[0] - r[0]);
  for (const p of raw.parts) {
    if (p.kind !== 'wear' || p.snug) continue;
    const legs = share(raw, p, LEGS);
    const root = islands(p.position, p.index);
    /* 褲子的內側也靠近中間，但它前前後後都有；裙子只有最前面和最後面 */
    const bridge = new Map<number, number[]>();
    for (let i = 0; i < p.index.length; i += 3) {
      const v = [p.index[i], p.index[i + 1], p.index[i + 2]] as [number, number, number];
      const y = v.reduce((s, j) => s + (p.position[j * 3 + 1] as number), 0) / 3;
      const x = v.map((j) => (p.position[j * 3] as number) - mid);
      if (y > crotch - leg * 0.35 || y < crotch - leg * 2) continue;
      if (Math.min(...x) > wide * 0.12 || Math.max(...x) < -wide * 0.12) continue;
      const k = root[v[0]] as number;
      const z = v.reduce((s, j) => s + (p.position[j * 3 + 2] as number), 0) / 3;
      const list = bridge.get(k);
      if (list) list.push(z);
      else bridge.set(k, [z]);
    }
    const skirts = new Set(
      [...bridge].flatMap(([k, z]) => {
        const [a, b] = [Math.min(...z), Math.max(...z)];
        const inside = z.filter((v) => v > a + (b - a) * 0.25 && v < b - (b - a) * 0.25).length;
        return z.length > 1 && b - a > wide * 0.5 && inside < z.length * 0.1 ? [k] : [];
      }),
    );
    for (let i = 0; i < root.length; i++) {
      if (!skirts.has(root[i] as number)) continue;
      const y = p.position[i * 3 + 1] as number;
      const down = Math.min(1, Math.max(0, (crotch + leg * 0.12 - y) / (leg * 0.2)));
      p.loose[i] = Math.max(
        p.loose[i] as number,
        down * Math.min(1, (legs[i] as number) * 2 + 0.5),
      );
    }
  }
}

/* ---------- 穿在哪裡 ---------- */
export type Covering = 'top' | 'bottom' | 'shoes' | 'socks' | 'gloves';
const AREAS: Record<Covering, RegExp> = {
  top: /chest|upperChest|Shoulder|UpperArm/,
  bottom: /hips|UpperLeg/,
  shoes: /Foot|Toes/,
  socks: /LowerLeg/,
  gloves: /Hand|Thumb|Index|Middle|Ring|Little/,
};
/** 這幾塊衣服蓋到身體的哪些部位：載入時用來決定要脫掉內建的哪幾件 */
export function covering(raw: Raw, ids: readonly string[]): Covering[] {
  const list = raw.parts.filter((p) => ids.includes(p.id));
  const points = list.reduce((s, p) => s + p.weight.length / 4, 0);
  if (!points || !raw.joints.length) return [];
  return (Object.keys(AREAS) as Covering[]).filter((k) => {
    let sum = 0;
    for (const p of list) for (const v of share(raw, p, AREAS[k])) sum += v;
    /* 袖口碰到一點點手掌、長上衣碰到一點點腿不算 */
    return sum > Math.max(24, points * (k === 'gloves' || k === 'bottom' ? 0.12 : 0.06));
  });
}
