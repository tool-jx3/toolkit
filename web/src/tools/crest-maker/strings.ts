import type { CrestDoc, Ordinary, Partition, Place, Tincture } from './model';

export const SHIELD_LABEL: Record<CrestDoc['shield'], string> = {
  heater: '熨斗盾',
  french: '法式盾',
  spanish: '西班牙盾',
  swiss: '瑞士盾',
  kite: '水滴盾',
  horse: '馬首盾',
  oval: '橢圓盾',
  lozenge: '菱形盾',
  banner: '方旗',
};
export const TINCTURE_LABEL: Record<Tincture, string> = {
  or: '金',
  argent: '銀',
  gules: '紅',
  azure: '藍',
  sable: '黑',
  vert: '綠',
  purpure: '紫',
  tenne: '橙褐',
  sanguine: '暗紅',
  ermine: '白貂毛皮',
  vair: '松鼠毛皮',
};
export const PARTITION_LABEL: Record<Partition, string> = {
  plain: '不分割',
  perPale: '左右對分',
  perFess: '上下對分',
  perBend: '斜分',
  perBendSinister: '反斜分',
  perChevron: '人字分',
  perSaltire: '交叉分',
  quarterly: '四分',
  gyronny: '八分',
  paly: '直條紋',
  barry: '橫條紋',
  bendy: '斜條紋',
  chequy: '方格',
  lozengy: '菱格',
};
export const ORDINARY_LABEL: Record<Ordinary, string> = {
  none: '沒有',
  pale: '直帶',
  fess: '橫帶',
  bend: '斜帶',
  bendSinister: '反斜帶',
  chevron: '人字帶',
  cross: '十字',
  saltire: '交叉帶',
  chief: '頂帶',
  base: '底帶',
  pile: '倒三角',
  canton: '左上方塊',
  bordure: '外框',
  orle: '內框',
};
export const PLACE_LABEL: Record<Place, string> = {
  center: '中間',
  chief: '上面一排',
  base: '底部',
  dexter: '左邊',
  sinister: '右邊',
  canton: '左上角',
  q1: '四分的左上',
  q2: '四分的右上',
  q3: '四分的左下',
  q4: '四分的右下',
  around: '繞一圈',
};
export const PALETTE_LABEL = { classic: '傳統', muted: '褪色', bright: '鮮豔' } as const;
export const CROWN_LABEL = {
  none: '沒有',
  coronet: '冠冕',
  imperial: '皇冠',
  mural: '城牆冠',
} as const;
export const SIDE_LABEL = { none: '沒有', laurel: '桂冠', swords: '交叉的劍' } as const;

export const S = {
  name: '紋章產生器',
  usage: [
    '按「隨機一面」先抽一個，再到各分頁改；抽到的一定符合顏色規則。',
    '「盾」分頁選盾形、分割與條帶；「圖案」分頁最多放 4 組，每組可以放好幾個。',
    '「盾外」分頁加冠冕、桂冠與寫著格言的飾帶。',
    '顏色規則：金、銀是淺的，其他是深的；淺的不疊淺的、深的不疊深的，遠遠看才分得出來。不照也可以。',
    '「匯出」可以一次抽 12 面存成 ZIP，給各個家族、騎士團、傭兵團用。',
  ],
} as const;
