import type { Light } from './buildings';
import { type HouseDoc, layoutName, type Mood, tagsOf } from './model';
import type { Odd } from './plan';

export const S = {
  name: '架空租屋網',
  usage: [
    '按「換一間」就會編出一間房子：外觀、格局圖、租金、設備與房東的話，全部都可以再改。',
    '「想要什麼」選「有點怪」時，會多出告知事項，格局圖上也會有不對勁的地方，例如沒有門的房間。',
    '五張圖可以分開用：物件頁和搜尋結果像網站，傳單像貼在房仲櫥窗上的紙，格局圖可以當現場地圖。',
    '有自己的照片或插圖就放進「外觀」，會換掉畫的房子。',
    '房間的坪數是照總坪數和格局分的；地名、網站名稱都是編的，可以改成你的世界。',
  ],
} as const;
export const MOOD_LABEL: Record<Mood, string> = {
  plain: '普通',
  cozy: '溫馨',
  cheap: '便宜老舊',
  haunted: '有點怪',
};
export const LIGHT_LABEL: Record<Light, string> = {
  day: '白天',
  dusk: '黃昏',
  night: '夜晚',
  rain: '雨天',
};
export const ODD_LABEL: Record<Odd, string> = {
  sealed: '沒有門的房間',
  nowhere: '通往外面的門',
  stain: '地上的痕跡',
  talisman: '貼在門上的符',
  blind: '一扇窗都沒有',
};
export const money = (n: number): string => Math.round(n).toLocaleString('en-US');
export const depositLine = (n: number): string => (n ? `押金 ${n} 個月` : '免押金');
export const ageLine = (n: number): string => (n ? `屋齡 ${n} 年` : '新成屋');
export function houseText(d: HouseDoc): string {
  const notice = d.notice.trim();
  return [
    `【${d.site}】${d.name}`,
    `${layoutName(d)}　${d.area} 坪`,
    `租金 ${money(d.rent)} ${d.unit}／月${d.fee ? `（管理費 ${money(d.fee)} ${d.unit}）` : '（不用管理費）'}　${depositLine(d.deposit)}`,
    `地址：${d.address}`,
    `交通：${d.access}`,
    `樓層：${d.floor}　${ageLine(d.age)}`,
    tagsOf(d).length ? `設備與條件：${tagsOf(d).join('、')}` : '',
    d.agent.trim(),
    notice ? `※ 告知事項\n${notice}` : '',
    d.contact.trim(),
  ]
    .filter(Boolean)
    .join('\n');
}
