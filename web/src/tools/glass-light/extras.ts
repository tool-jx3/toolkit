/** 杯裡放的東西。kind 是著色器 item() 的編號。 */
export type Where = 'float' | 'sink' | 'mid' | 'rim' | 'stick' | 'floor';
export interface ExtraDef {
  id: string;
  name: string;
  kind: number;
  group: '冰與配料' | '線索與怪東西';
  color: string;
  color2: string;
  /** 半徑（公分）、幾個 */
  size: number;
  count: number;
  where: Where;
}
const e = (
  id: string,
  name: string,
  kind: number,
  group: ExtraDef['group'],
  where: Where,
  size: number,
  count: number,
  color: string,
  color2 = '#ffffff',
): ExtraDef => ({ id, name, kind, group, where, size, count, color, color2 });

export const EXTRAS: readonly ExtraDef[] = [
  e('ice', '冰塊', 0, '冰與配料', 'float', 1.55, 3, '#ffffff'),
  e('ice-ball', '冰球', 1, '冰與配料', 'float', 2.7, 1, '#ffffff'),
  e('ice-small', '碎冰', 0, '冰與配料', 'float', 0.72, 10, '#ffffff'),
  e('lemon', '檸檬片', 2, '冰與配料', 'rim', 2.3, 1, '#f6c81e', '#fae36a'),
  e('lime', '萊姆片', 2, '冰與配料', 'rim', 2, 1, '#4f9a1e', '#cfe487'),
  e('orange', '柳橙片', 2, '冰與配料', 'rim', 2.6, 1, '#ee7a10', '#ffb03a'),
  e('citrus-in', '泡著的檸檬片', 2, '冰與配料', 'mid', 1.9, 2, '#f6c81e', '#fae36a'),
  e('cherry', '櫻桃', 3, '冰與配料', 'float', 0.95, 1, '#b80f1c'),
  e('berry', '莓果', 4, '冰與配料', 'float', 0.75, 5, '#c0143c'),
  e('blueberry', '藍莓', 15, '冰與配料', 'float', 0.6, 6, '#27315f'),
  e('olive', '橄欖與籤子', 5, '冰與配料', 'stick', 1.1, 1, '#8a9a2e'),
  e('mint', '薄荷葉', 6, '冰與配料', 'float', 1.25, 3, '#3f8f2f'),
  e('straw', '吸管', 7, '冰與配料', 'stick', 2.9, 1, '#e23b3b', '#fbf7ef'),
  e('cinnamon', '肉桂棒', 21, '冰與配料', 'stick', 1.7, 1, '#8a4a20'),
  e('boba', '粉圓', 15, '冰與配料', 'sink', 0.5, 16, '#160a08'),
  e('jelly', '果凍塊', 16, '冰與配料', 'sink', 0.85, 7, '#f0508a'),
  e('petal', '花瓣', 13, '冰與配料', 'float', 0.95, 5, '#f7b8cb', '#d8446e'),

  e('eye', '眼珠', 8, '線索與怪東西', 'sink', 1.25, 2, '#4f8f3a'),
  e('coin', '金幣', 9, '線索與怪東西', 'floor', 1.25, 3, '#eab54a'),
  e('key', '鑰匙', 18, '線索與怪東西', 'floor', 2, 1, '#c79a4a'),
  e('gem', '寶石', 10, '線索與怪東西', 'floor', 1.1, 3, '#e02850'),
  e('skull', '骷髏頭', 11, '線索與怪東西', 'floor', 2, 1, '#e8dcc0'),
  e('bone', '骨頭', 14, '線索與怪東西', 'sink', 1.4, 3, '#eadfc6'),
  e('star', '星星', 12, '線索與怪東西', 'mid', 0.9, 6, '#ffd84a'),
  e('dice', '骰子', 20, '線索與怪東西', 'floor', 1.2, 2, '#f7f2e6', '#c01c2c'),
  e('pearl', '珍珠', 15, '線索與怪東西', 'floor', 0.8, 4, '#f4ece6'),
  e('marble', '彈珠', 1, '線索與怪東西', 'floor', 0.9, 1, '#3fa98f'),
  e('tentacle', '觸手', 17, '線索與怪東西', 'mid', 2.2, 1, '#5a2f6a', '#d8a0b0'),
  e('mushroom', '蘑菇', 19, '線索與怪東西', 'floor', 1.5, 2, '#c8281e', '#fbf3e4'),
  e('root', '曼德拉草根', 21, '線索與怪東西', 'mid', 1.5, 1, '#9a7448'),
];
export const extraOf = (id: string): ExtraDef | undefined => EXTRAS.find((x) => x.id === id);
