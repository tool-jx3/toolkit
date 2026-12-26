/** 畫圖 AI 用的提示詞：照現在選的零件寫；風格的描述是本站自己寫的 */
import { emblemName } from '@/core/vector/emblems';
import { SIZES, type SizeId, type Totem } from './model';
import * as N from './names';

const has = (id: string) => id !== 'none';
export function promptOf(t: Totem, size: SizeId): string {
  const c = t.colors;
  const { bangs, mane, streak } = t.hair;
  const hairWords = [
    has(bangs) ? N.BANGS[bangs] : has(mane) ? '' : '光頭',
    has(mane) ? N.MANE[mane] : '',
    streak === 'none' ? '' : streak === 'tips' ? '髮尾換一個顏色' : '髮束中間有一道別的顏色',
  ].filter(Boolean);
  const lines = [
    '畫一張幾何圖騰風格的角色海報，像現代的品牌標誌，也像一枚徽章。',
    '',
    `角色：${t.name.trim() || '（在這裡寫角色是誰）'}，${N.VIEW[t.face.view]}的半身像，眼睛${N.EYE[t.face.eye]}。`,
    `頭髮：${hairWords.join('、')}。`,
    [
      `穿戴：${N.CLOTH[t.cloth.id]}`,
      has(t.head.id) ? N.HEAD[t.head.id] : '',
      has(t.extra.id) ? N.EXTRA[t.extra.id] : '',
    ]
      .filter(Boolean)
      .join('、')
      .concat('。'),
    has(t.gear.id) ? `手上的東西：${N.GEAR[t.gear.id]}，${N.PLACE[t.gear.place]}。` : '',
    has(t.power.id)
      ? `能力：身體周圍有${N.POWER[t.power.id]}，形狀和頭髮、衣服的線條接在一起。`
      : '',
    has(t.back.id)
      ? `背景：人物後面是${N.BACK[t.back.id]}${has(t.back.mark) ? `，正上方有小小的${N.MARK[t.back.mark]}記號` : ''}。`
      : '',
    has(t.base.id)
      ? `下方：${N.BASE[t.base.id]}${
          t.base.motif === 'emblem'
            ? `，裡面是${emblemName(t.base.emblem)}的圖案`
            : t.base.motif === 'char' && t.base.char
              ? `，裡面是「${t.base.char}」字`
              : ''
        }。`
      : '',
    has(t.bits.id) && t.bits.id !== 'motif' ? `四周散著幾個小小的${N.BIT[t.bits.id]}。` : '',
    '',
    '畫法：',
    '- 只用圓、圓弧、直線和流暢的曲線組成，臉只留最少的線條。',
    '- 線條一樣粗，頭和尾收圓；大塊的地方直接塗滿。',
    '- 重疊的形狀之間留一條細細的底色，不畫陰影、漸層、材質。',
    '- 頭髮、衣服、武器互相借用輪廓，空白的地方也看得出形狀。',
    `- 只用四個顏色：主色 ${c.ink}、副色 ${c.a} 和 ${c.b}、底色 ${c.paper}。背景是單一的底色，四周留白。`,
    `- ${SIZES[size].name}構圖，人物完整，圖上不要有文字。`,
  ];
  return lines
    .filter((l, i) => l || lines[i - 1])
    .join('\n')
    .trim();
}
