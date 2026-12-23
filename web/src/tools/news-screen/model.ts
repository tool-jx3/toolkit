import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'news-screen';
export interface NewsDoc {
  style: 'modern' | 'nineties' | 'mono';
  channel: string;
  /** 快訊、獨家…；空的＝不放 */
  tag: string;
  live: boolean;
  place: string;
  time: string;
  headline: string;
  sub: string;
  ticker: string;
  scene: 'city' | 'harbor' | 'forest' | 'podium';
  image: AssetImageRef | null;
  accent: string;
  /** 跑馬燈跑一輪幾秒 */
  loop: number;
  /** 收訊不良 */
  noise: number;
  seed: number;
}
export const initialDoc = (): NewsDoc => ({
  style: 'modern',
  channel: '北谷新聞',
  tag: '快訊',
  live: true,
  place: '北谷鎮 燈塔',
  time: '02:15',
  headline: '燈塔熄滅三日 看守人下落不明',
  sub: '附近居民：夜裡仍看得見光，只是不在塔上',
  ticker: '海巡單位呼籲漁船不要靠近北谷外海\n鎮上小學明日起停課三天\n氣象台：濃霧將持續到週末',
  scene: 'harbor',
  image: null,
  accent: '#c8141e',
  loop: 10,
  noise: 0,
  seed: 1,
});
export function normalize(raw: unknown): NewsDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    style: asOneOf(d.style, ['modern', 'nineties', 'mono'] as const, f.style),
    channel: asText(d.channel, f.channel, 14),
    tag: asText(d.tag, f.tag, 8),
    live: asBool(d.live, f.live),
    place: asText(d.place, f.place, 20),
    time: asText(d.time, f.time, 16),
    headline: asText(d.headline, f.headline, 40),
    sub: asText(d.sub, f.sub, 60),
    ticker: asText(d.ticker, f.ticker, 300),
    scene: asOneOf(d.scene, ['city', 'harbor', 'forest', 'podium'] as const, f.scene),
    image: asImageRef(d.image),
    accent: asHex(d.accent, f.accent),
    loop: asInt(d.loop, f.loop, 4, 30),
    noise: asInt(d.noise, f.noise, 0, 100),
    seed: asInt(d.seed, 1, 1, 9999),
  };
}
export const tool = createDocTool<NewsDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: NewsDoc) => [d.image?.id];
