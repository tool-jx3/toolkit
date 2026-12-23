/** 主題的符號：本站自己挑、自己分類的（原作沒有開放授權，素材不沿用） */
export const MOTIFS = [
  'heart',
  'star',
  'moon',
  'ribbon',
  'flower',
  'wing',
  'music',
  'sweet',
  'cat',
  'sea',
  'spring',
  'summer',
  'autumn',
  'winter',
  'newyear',
  'valentine',
  'birthday',
  'halloween',
  'xmas',
  'trpg',
  'fantasy',
  'horror',
  'mystery',
  'scifi',
] as const;
export type Motif = (typeof MOTIFS)[number];
export interface MotifRule {
  /** 主角 */
  main: readonly string[];
  /** 襯在旁邊的小符號 */
  small: readonly string[];
  /** 分隔線的線 */
  fill: readonly string[];
  /** 包在外面的一對 */
  wrap: readonly (readonly [string, string])[];
  /** 表情符號（可以不用） */
  emoji: readonly string[];
}
/** 空白分開寫；wrap 兩個一組 */
const motif = (
  main: string,
  small: string,
  fill: string,
  wrap: string,
  emoji: string,
): MotifRule => {
  const w = wrap.split(' ');
  return {
    main: main.split(' '),
    small: small.split(' '),
    fill: fill.split(' '),
    wrap: w.flatMap((l, i) => (i % 2 ? [] : [[l, w[i + 1] ?? ''] as const])),
    emoji: emoji ? emoji.split(' ') : [],
  };
};
export const MOTIF_RULES: Record<Motif, MotifRule> = {
  heart: motif('♡ ♥ ❤︎ ❥ ♡', '˚ ₊ · ˖ ｡', '･ ─ ┈ ︶', '꒰ ꒱ ʚ ɞ ♡ ♡ ( )', '💗 💕 🩷'),
  star: motif('☆ ★ ✦ ✧ ✩ ⟡', '˚ ₊ ⊹ ⋆ ｡ ･', '┈ ─ ･ ⋯', '✧ ✧ ⟡ ⟡ ꒰ ꒱', '⭐ 🌟 ✨'),
  moon: motif('☾ ☽ ☆ ⋆ ☾', '˚ ｡ · ⋆ ☁︎', '─ ⋯ ┈ ～', '☾ ☽ ⟢ ⟣', '🌙 ☁️ 🌌'),
  ribbon: motif('୨୧ ⋈ ୨୧ ♡ ౨ৎ', '˚ ₊ ˖ · ･', '┈ ─ ︶ ･', '୨ ୧ ꒰ ꒱ ʚ ɞ', '🎀 🩰 🧸'),
  flower: motif('✿ ❀ ✾ ❁ ⚘ ❃', '· ˖ ｡ ˚ ❧', '─ ～ ･ ︶', '❀ ❀ ❨ ❩ ꒰ ꒱', '🌷 🌼 🌿'),
  wing: motif('ʚɞ ✟ ♡ ʚ♡ɞ', '˚ ₊ ⊹ ⋆ ･', '┈ ─ ･ ⋯', 'ʚ ɞ ʚ ɞ ꒰ ꒱', '🪽 🕊️ 🤍'),
  music: motif('♪ ♫ ♬ ♩ 𝄞', '･ · ˖ ｡ ﾟ', '─ ～ ━ ┄', '♪ ♪ ♬ ♬ ( )', '🎵 🎧 🎹'),
  sweet: motif('♡ ◍ ⌑ ○ ✿', '･ ｡ ˚ ° ·', '･ ︶ ～ ◡', '꒰ ꒱ ( ) ⊂ ⊃', '🍰 🍓 🍬 🧁'),
  cat: motif('ฅ ᓚᘏᗢ ^._.^ ฅ', '･ ˚ ｡ · ⋆', '･ ─ ～ ︶', 'ฅ ฅ ( ) ꒰ ꒱', '🐾 🐈 🐟'),
  sea: motif('≋ ○ ◌ ∽ ☼', '° ｡ ˚ · o', '～ ∿ ︵ ﹏', '⊂ ⊃ ( ) ≋ ≋', '🐚 🌊 🐬 🫧'),
  spring: motif('❀ ✿ ❁ ❀ ☘', '･ ｡ ˚ ˖ ༶', '･ ～ ─ ︶', '❀ ❀ ꒰ ꒱ ❨ ❩', '🌸 🌱 🦋'),
  summer: motif('☀︎ ☼ ✺ ～ ○', '˚ ° ｡ · ⋆', '～ ﹏ ─ ･', '☼ ☼ ( ) ⊂ ⊃', '🌻 🍉 🎐 🎆'),
  autumn: motif('☘ ❧ ✾ ☽ ❦', '· ｡ ˖ ･ ༶', '─ ～ ┄ ･', '❧ ❧ ❨ ❩ ( )', '🍁 🍂 🌰'),
  winter: motif('❄︎ ❅ ❆ ✻ ❄︎', '· ˚ ｡ * ⋆', '┈ ･ ─ ⋯', '❆ ❆ ꒰ ꒱ ❅ ❅', '⛄ 🧣 🌨️'),
  newyear: motif('✿ ◎ ❀ ✦ ◇', '･ ｡ ˚ · ⋆', '─ ═ ～ ･', '【 】 ❀ ❀ ◇ ◇', '🎍 🧧 🎊 🌅'),
  valentine: motif('♡ ♥ ❥ ❣︎ ♡', '･ ˖ ｡ ₊ ˚', '･ ┈ ─ ︶', '♡ ♡ ʚ ɞ ꒰ ꒱', '🍫 💌 🌹'),
  birthday: motif('✩ ♡ ✿ ☆ ♪', '･ ｡ ﾟ * ·', '･ ～ ─ ┈', '꒰ ꒱ ☆ ☆ ( )', '🎂 🎈 🎁 🕯️'),
  halloween: motif('☽ ✟ ✢ ❖ ☾', '· ⋆ ｡ ˚ ×', '─ ┄ ～ ﹏', '⟅ ⟆ ( ) ☾ ☽', '🎃 🦇 👻 🕸️'),
  xmas: motif('❅ ★ ✟ ❆ ☃︎', '* · ˚ ⋆ ｡', '┈ ─ ･ ═', '★ ★ ❆ ❆ ꒰ ꒱', '🎄 🎁 🔔 🦌'),
  trpg: motif('⚅ ⚔︎ ◆ ⚂ ❖', '· ✦ ◇ ⋆ ˖', '─ ━ ═ ╌', '【 】 《 》 ⟦ ⟧', '🎲 📖 🖋️ 🗝️'),
  fantasy: motif('⚔︎ ♛ ❖ ✠ ⚜︎', '✧ · ⋆ ◇ ˖', '─ ═ ━ ⋯', '⟪ ⟫ ❨ ❩ ⚜︎ ⚜︎', '🗡️ 🛡️ 🐉 🏰'),
  horror: motif('✟ ☠︎ ✕ ◉ ☽', '· × ⋆ † ｡', '┄ ─ ﹏ ╌', '⟅ ⟆ † † 【 】', '🩸 🕯️ 👁️ 🐙'),
  mystery: motif('◆ ❖ ？ ◈ §', '· ◇ ･ ˖ ：', '─ ┄ ═ ╌', '【 】 〔 〕 「 」', '🔍 🗝️ 🕰️ 📜'),
  scifi: motif('◈ ⌬ ⏣ ◆ ⎔', '· ▪ ◇ : +', '─ ━ ═ ▬', '[ ] ⟦ ⟧ ⟨ ⟩', '🛰️ 🚀 🪐 🤖'),
};

/** 直接填的句子 */
export const PHRASES = [
  '第一幕',
  '場景轉換',
  '戰鬥開始',
  '中場休息',
  '感謝參加',
  'Session 1',
  'The End',
  'Happy Birthday',
] as const;
