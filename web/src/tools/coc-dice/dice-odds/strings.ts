export const S = {
  name: '骰子機率',
  usage: [
    '寫算式，例如 2d6+3、4d6kh3（取最高三顆）、2d20kl1（取最低一顆）。',
    '3d6! 是骰到最大就再骰一顆加上去；6d10>=7 是骰六顆、數有幾顆 7 以上。',
    '可以加減乘和用括號：(1d6+2)*2。最多四個算式疊在一起比。',
    '結果是精確算出來的，不是擲很多次估計的。再骰的部分算到機率小到可以忽略為止。',
    '「CoC 7 版」看獎勵骰、懲罰骰和對抗檢定的成功率。',
  ],
} as const;
export const VIEW_LABEL = { each: '每個結果', least: '至少這麼多', most: '最多這麼多' } as const;
export const LEVEL_LABEL = {
  critical: '大成功',
  extreme: '極限成功',
  hard: '困難成功',
  regular: '一般成功',
  failure: '失敗',
  fumble: '大失敗',
} as const;
