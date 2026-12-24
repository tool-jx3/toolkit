/**
 * 貼上推特（X）貼文連結，讀出裡面的 GIF 與影片（規格 1.13）。
 * - 貼文裡有哪些檔案：問 FxTwitter 的公開 API（X 自己的 API 要登入，也不開放網頁跨網域讀取）。
 * - 影片檔：直接從 X 的伺服器下載。帶著別的網站的來源網址時 X 會回 403，所以不送來源網址。
 * 推特上的「GIF」其實是沒有聲音的 MP4，下載後和一般影片走同一套轉換。
 */

export type TweetErrorKind = 'link' | 'missing' | 'none' | 'network' | 'file';

export class TweetError extends Error {
  constructor(readonly kind: TweetErrorKind) {
    super(`tweet: ${kind}`);
    this.name = 'TweetError';
  }
}

export interface TweetMedia {
  /** 推特上標成 GIF 的（沒有聲音、循環播放） */
  gif: boolean;
  /** MP4 的網址 */
  url: string;
  /** 縮圖（沒有時空字串） */
  thumb: string;
}

export interface TweetPost {
  id: string;
  /** 貼文作者的帳號（不含 @） */
  author: string;
  media: TweetMedia[];
}

const API = 'https://api.fxtwitter.com/i/status/';
export const TWEET_TIMEOUT_MS = 20_000;
export const TWEET_VIDEO_TIMEOUT_MS = 120_000;
/** 影片有好幾種大小時，短邊不超過這個的裡面選最大的（動圖用不到更大的） */
const MAX_SHORT_SIDE = 720;

const LINK =
  /(?:^|[^\w.-])(?:(?:www|mobile)\.)?(?:x|twitter|fxtwitter|vxtwitter|fixupx|fixvx)\.com\/(?:i\/(?:web\/)?|\w{1,20}\/)status(?:es)?\/(\d{1,20})(?!\d)/i;

/** 一段文字裡第一個貼文連結的編號；沒有就是 null（可以夾著別的字，手機分享時常這樣） */
export const tweetIdOf = (text: string): string | null => LINK.exec(text)?.[1] ?? null;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter(isRecord) : [];
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** 只收 X 自己的檔案伺服器：回應裡的網址不會帶使用者去別的地方下載 */
const fromX = (url: string): boolean => /^https:\/\/(?:video|pbs)\.twimg\.com\//.test(url);

/** 影片網址裡寫的尺寸（…/vid/avc1/1280x720/…）的短邊；沒寫時 0 */
const shortSide = (url: string): number => {
  const m = /\/(\d+)x(\d+)\//.exec(url);
  return m ? Math.min(Number(m[1]), Number(m[2])) : 0;
};

function mp4Of(m: Record<string, unknown>): string {
  const all = list(m.variants)
    .filter((v) => v.content_type === 'video/mp4' && fromX(str(v.url)))
    .map((v) => ({ url: str(v.url), rate: Number(v.bitrate) || 0 }))
    .sort((a, b) => b.rate - a.rate);
  const fit = all.find((v) => shortSide(v.url) <= MAX_SHORT_SIDE);
  const own = str(m.url);
  return fit?.url ?? all.at(-1)?.url ?? (fromX(own) ? own : '');
}

const mediaOf = (tweet: Record<string, unknown>): TweetMedia[] =>
  list(isRecord(tweet.media) ? tweet.media.all : null)
    .filter((m) => m.type === 'gif' || m.type === 'video')
    .map((m) => {
      const thumb = str(m.thumbnail_url);
      return { gif: m.type === 'gif', url: mp4Of(m), thumb: fromX(thumb) ? thumb : '' };
    })
    .filter((m) => m.url);

/** API 的回應 → 貼文裡的 GIF 與影片；自己沒有、引用的貼文有時用引用的 */
export function tweetPostOf(data: unknown, id: string): TweetPost {
  const tweet = isRecord(data) && isRecord(data.tweet) ? data.tweet : null;
  if (!tweet) throw new TweetError('missing');
  for (const t of [tweet, tweet.quote]) {
    if (!isRecord(t)) continue;
    const media = mediaOf(t);
    if (!media.length) continue;
    const author = isRecord(t.author) ? str(t.author.screen_name) : '';
    return { id: str(t.id) || id, author, media };
  }
  throw new TweetError('none');
}

/** 檔名：<帳號>-<貼文編號>.mp4，一則有好幾個時加第幾個 */
export const tweetFileName = (post: TweetPost, index: number): string =>
  `${[post.author || 'x', post.id, ...(post.media.length > 1 ? [index + 1] : [])].join('-')}.mp4`;

const get = (url: string, ms: number) =>
  fetch(url, {
    mode: 'cors',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(ms),
  });

/** 讀貼文 */
export async function readTweet(text: string): Promise<TweetPost> {
  const id = tweetIdOf(text);
  if (!id) throw new TweetError('link');
  let data: unknown;
  try {
    const res = await get(API + id, TWEET_TIMEOUT_MS);
    if (res.status === 401 || res.status === 404) throw new TweetError('missing');
    if (!res.ok) throw new TweetError('network');
    data = await res.json();
  } catch (e) {
    throw e instanceof TweetError ? e : new TweetError('network');
  }
  return tweetPostOf(data, id);
}

/** 下載貼文裡的第 index 個 */
export async function fetchTweetVideo(post: TweetPost, index: number): Promise<File> {
  try {
    const res = await get(post.media[index].url, TWEET_VIDEO_TIMEOUT_MS);
    if (!res.ok) throw new TweetError('file');
    return new File([await res.blob()], tweetFileName(post, index), { type: 'video/mp4' });
  } catch {
    throw new TweetError('file');
  }
}
