/** 亂數：用瀏覽器的密碼學亂數（擲骰、洗牌都由開房的人的瀏覽器決定，玩家改不了） */
export function secureRandom(): number {
  const [a = 0, b = 0] = crypto.getRandomValues(new Uint32Array(2));
  return ((a >>> 5) * 67108864 + (b >>> 6)) / 9007199254740992;
}
export function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';
export const uid = (n = 10): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => LETTERS[v % 32]).join('');
