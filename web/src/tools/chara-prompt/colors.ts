/** 提示詞裡的顏色名稱（中英文）：自訂的顏色取最接近的（規格 3.4）。純資料與計算。 */
import { type Oklab, oklabDistance, parseColor, rgbToOklab } from '@/core/color';

export interface Tint {
  zh: string;
  en: string;
  hex: string;
}
const t = (hex: string, zh: string, en: string): Tint => ({ hex, zh, en });
/** 衣服、配件 */
export const TINTS: readonly Tint[] = [
  t('#fdfdfc', '白色', 'white'),
  t('#f3ecda', '米白色', 'cream'),
  t('#dcc9a3', '米色', 'beige'),
  t('#c3a273', '卡其色', 'khaki'),
  t('#b0855a', '駝色', 'camel'),
  t('#7c5238', '棕色', 'brown'),
  t('#4b3225', '深棕色', 'dark brown'),
  t('#2a282e', '黑色', 'black'),
  t('#474b55', '炭灰色', 'charcoal gray'),
  t('#8f949c', '灰色', 'gray'),
  t('#cfd3d8', '淺灰色', 'light gray'),
  t('#b3bcc8', '銀色', 'silver'),
  t('#d3a84a', '金色', 'gold'),
  t('#ad7f35', '黃銅色', 'brass'),
  t('#f1c93f', '黃色', 'yellow'),
  t('#f6e39c', '淡黃色', 'pale yellow'),
  t('#e78a36', '橘色', 'orange'),
  t('#c0683f', '磚橘色', 'terracotta'),
  t('#c8363c', '紅色', 'red'),
  t('#7f2636', '酒紅色', 'burgundy'),
  t('#e58c86', '珊瑚粉色', 'coral pink'),
  t('#efc3cd', '粉紅色', 'pink'),
  t('#d8538a', '桃紅色', 'magenta pink'),
  t('#cbb8dc', '淡紫色', 'lavender'),
  t('#8a65ac', '紫色', 'purple'),
  t('#443463', '深紫色', 'deep purple'),
  t('#26304f', '海軍藍', 'navy blue'),
  t('#35599c', '藍色', 'blue'),
  t('#5f86b5', '灰藍色', 'dusty blue'),
  t('#a9cbe6', '淺藍色', 'light blue'),
  t('#3f6170', '藍灰色', 'slate blue'),
  t('#2f8f93', '藍綠色', 'teal'),
  t('#a5d3cb', '薄荷綠', 'mint green'),
  t('#3d8a55', '綠色', 'green'),
  t('#2b4b3d', '墨綠色', 'dark green'),
  t('#8fae86', '灰綠色', 'sage green'),
  t('#66683f', '軍綠色', 'olive green'),
  t('#8b7663', '灰褐色', 'taupe'),
];
/** 頭髮 */
export const HAIR_TINTS: readonly Tint[] = [
  t('#29262c', '黑色', 'black'),
  t('#4b352d', '深棕色', 'dark brown'),
  t('#8a5a3c', '棕色', 'chestnut brown'),
  t('#b98a5a', '淺棕色', 'light brown'),
  t('#e3c274', '金色', 'blonde'),
  t('#f1e4bd', '淡金色', 'platinum blonde'),
  t('#dfe2e8', '銀白色', 'silver-white'),
  t('#9ea3ad', '灰色', 'gray'),
  t('#a5432f', '紅褐色', 'auburn'),
  t('#d13f3a', '紅色', 'bright red'),
  t('#e78a4a', '橘色', 'ginger orange'),
  t('#efb0c3', '粉紅色', 'pastel pink'),
  t('#b69ad6', '淡紫色', 'lavender'),
  t('#6f4f9c', '紫色', 'purple'),
  t('#33508f', '深藍色', 'dark blue'),
  t('#84b6e2', '水藍色', 'light blue'),
  t('#3f9b98', '藍綠色', 'teal'),
  t('#6fae72', '綠色', 'green'),
];
/** 眼睛 */
export const EYE_TINTS: readonly Tint[] = [
  t('#6b4a34', '棕色', 'brown'),
  t('#2f2b30', '黑色', 'black'),
  t('#b98237', '琥珀色', 'amber'),
  t('#e0b72f', '金色', 'golden'),
  t('#5f8a4b', '綠色', 'green'),
  t('#3f7a8c', '藍綠色', 'teal'),
  t('#4b86c8', '藍色', 'blue'),
  t('#9cc7e8', '淺藍色', 'pale blue'),
  t('#8b8f9b', '灰色', 'gray'),
  t('#7c57b5', '紫色', 'violet'),
  t('#d77fa3', '粉紅色', 'pink'),
  t('#c2333b', '紅色', 'red'),
];
/** 膚色（寫法是一整句） */
export const SKINS: readonly Tint[] = [
  t('#fbe6da', '白皙的皮膚', 'fair skin'),
  t('#f3d3bd', '自然的膚色', 'light natural skin'),
  t('#e3b48f', '健康的小麥膚色', 'tan skin'),
  t('#b67c55', '古銅色的皮膚', 'bronze skin'),
  t('#86563b', '棕色的皮膚', 'brown skin'),
  t('#573a2c', '黝黑的皮膚', 'dark brown skin'),
  t('#e9eaf2', '毫無血色的皮膚', 'deathly pale skin'),
  t('#b9bfb2', '灰綠色的皮膚', 'grayish-green skin'),
  t('#8fa86a', '綠色的皮膚', 'green skin'),
  t('#8d7a93', '灰紫色的皮膚', 'dusky purple skin'),
  t('#a9c9dc', '淺藍色的皮膚', 'pale blue skin'),
  t('#c96a5c', '紅色的皮膚', 'red skin'),
];

const lab = new Map<string, Oklab>();
const labOf = (hex: string): Oklab => {
  let v = lab.get(hex);
  if (!v) {
    v = rgbToOklab(parseColor(hex) ?? { r: 0, g: 0, b: 0, a: 1 });
    lab.set(hex, v);
  }
  return v;
};
export function nearest(list: readonly Tint[], hex: string): Tint {
  const at = labOf(hex);
  let best = list[0]!;
  let far = Infinity;
  for (const v of list) {
    const d = oklabDistance(at, labOf(v.hex));
    if (d < far) {
      far = d;
      best = v;
    }
  }
  return best;
}

/** 一鍵換整套衣服的顏色：主色、第二色、第三色、深色、點綴 */
export interface Palette {
  id: string;
  name: string;
  c: readonly [string, string, string, string, string];
}
const pal = (
  id: string,
  name: string,
  ...c: [string, string, string, string, string]
): Palette => ({ id, name, c });
export const PALETTES: readonly Palette[] = [
  pal('noir', '黑白', '#2a282e', '#fdfdfc', '#474b55', '#1f1d22', '#cfd3d8'),
  pal('detective', '偵探的棕', '#7c5238', '#f3ecda', '#c3a273', '#3a2b24', '#d3a84a'),
  pal('navy', '深藍與金', '#26304f', '#fdfdfc', '#35599c', '#1b2236', '#d3a84a'),
  pal('wine', '酒紅', '#7f2636', '#f3ecda', '#4b3225', '#2a1c22', '#d3a84a'),
  pal('forest', '森林', '#2b4b3d', '#dcc9a3', '#66683f', '#4b3225', '#a9743c'),
  pal('ash', '灰階', '#8f949c', '#fdfdfc', '#474b55', '#2a282e', '#b3bcc8'),
  pal('lavender', '薰衣草', '#cbb8dc', '#fdfdfc', '#8a65ac', '#443463', '#b3bcc8'),
  pal('sakura', '櫻花', '#efc3cd', '#fdfdfc', '#e58c86', '#7c5238', '#7f2636'),
  pal('sea', '海邊', '#a9cbe6', '#fdfdfc', '#35599c', '#26304f', '#f1c93f'),
  pal('mint', '薄荷', '#a5d3cb', '#fdfdfc', '#2f8f93', '#3f6170', '#f6e39c'),
  pal('sunset', '夕陽', '#e78a36', '#f3ecda', '#c0683f', '#7f2636', '#f1c93f'),
  pal('ritual', '血與黑', '#2a282e', '#7f2636', '#443463', '#1f1d22', '#c8363c'),
  pal('holy', '聖職', '#fdfdfc', '#f3ecda', '#b3bcc8', '#5f86b5', '#d3a84a'),
  pal('neon', '霓虹', '#2a282e', '#d8538a', '#2f8f93', '#443463', '#f1c93f'),
  pal('earth', '大地', '#b0855a', '#f3ecda', '#66683f', '#4b3225', '#c0683f'),
  pal('ink', '水墨', '#fdfdfc', '#474b55', '#8fae86', '#2a282e', '#c8363c'),
];
