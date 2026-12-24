/** 影片轉動圖工具：推特貼文連結（規格 1.13）——認連結、讀 API 的回應、挑影片大小、檔名、錯誤的種類。 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchTweetVideo,
  readTweet,
  type TweetError,
  tweetFileName,
  tweetIdOf,
  tweetPostOf,
} from '@/tools/video-anim/tweet';

const GIF = {
  type: 'gif',
  url: 'https://video.twimg.com/tweet_video/a.mp4',
  thumbnail_url: 'https://pbs.twimg.com/tweet_video_thumb/a.jpg',
  variants: [
    {
      url: 'https://video.twimg.com/tweet_video/a.mp4',
      bitrate: 0,
      content_type: 'video/mp4',
    },
  ],
};
const vid = (size: string) => `https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/${size}/v.mp4`;
const VIDEO = {
  type: 'video',
  url: vid('1920x1080'),
  thumbnail_url: 'https://evil.example/x.jpg',
  variants: [
    { url: 'https://video.twimg.com/x.m3u8', content_type: 'application/x-mpegURL' },
    { url: vid('480x270'), bitrate: 256_000, content_type: 'video/mp4' },
    { url: vid('1920x1080'), bitrate: 10_368_000, content_type: 'video/mp4' },
    { url: vid('1280x720'), bitrate: 2_176_000, content_type: 'video/mp4' },
  ],
};
const reply = (all: unknown[], more: object = {}) => ({
  tweet: { id: '20', author: { screen_name: 'jack' }, media: { all }, ...more },
});
const kindOf = async (run: () => unknown): Promise<string> => {
  try {
    await run();
  } catch (e) {
    return (e as TweetError).kind;
  }
  return '沒有錯誤';
};

afterEach(() => vi.unstubAllGlobals());

describe('貼文連結', () => {
  it.each([
    ['https://x.com/i/status/2135858867175293042', '2135858867175293042'],
    ['https://twitter.com/jack/status/20?s=20&t=abc', '20'],
    ['http://mobile.twitter.com/jack/statuses/20', '20'],
    ['x.com/i/web/status/20/photo/1', '20'],
    ['https://fxtwitter.com/jack/status/20', '20'],
    ['看這個 https://www.x.com/jack/status/20 好好笑', '20'],
  ])('%s', (text, id) => expect(tweetIdOf(text)).toBe(id));

  it.each([
    '',
    'https://x.com/jack',
    'https://notx.com/jack/status/20',
    'https://evil-x.com/jack/status/20',
    'https://example.com/status/20',
    'https://x.com/jack/status/123456789012345678901',
  ])('不是貼文連結：%s', (text) => expect(tweetIdOf(text)).toBeNull());
});

describe('讀 API 的回應', () => {
  it('GIF 與影片照貼文的順序，圖片不列；影片選短邊 720 以內最大的 MP4；只收 X 的網址', () => {
    expect(tweetPostOf(reply([{ type: 'photo', url: 'p' }, GIF, VIDEO]), '20')).toEqual({
      id: '20',
      author: 'jack',
      media: [
        { gif: true, url: GIF.url, thumb: GIF.thumbnail_url },
        { gif: false, url: vid('1280x720'), thumb: '' },
      ],
    });
  });

  it('影片全都超過 720 時用最小的；沒有 variants 時用 url；別的網域的不收', () => {
    const big = { ...VIDEO, variants: VIDEO.variants.slice(2, 3) };
    expect(tweetPostOf(reply([big]), '20').media[0].url).toBe(vid('1920x1080'));
    expect(tweetPostOf(reply([{ type: 'gif', url: GIF.url }]), '20').media[0].url).toBe(GIF.url);
    const evil = { type: 'gif', url: 'https://video.twimg.com.evil.example/a.mp4' };
    expect(() => tweetPostOf(reply([evil]), '20')).toThrow();
  });

  it('自己沒有影片時用引用的貼文；都沒有是 none；沒有貼文是 missing', async () => {
    const quote = { id: '7', author: { screen_name: 'q' }, media: { all: [GIF] } };
    expect(tweetPostOf(reply([], { quote }), '20')).toMatchObject({ id: '7', author: 'q' });
    expect(await kindOf(() => tweetPostOf(reply([]), '20'))).toBe('none');
    expect(await kindOf(() => tweetPostOf({ tweet: null }, '20'))).toBe('missing');
    expect(await kindOf(() => tweetPostOf('壞掉', '20'))).toBe('missing');
  });

  it('檔名：帳號與貼文編號，有好幾個時加第幾個', () => {
    const one = tweetPostOf(reply([GIF]), '20');
    expect(tweetFileName(one, 0)).toBe('jack-20.mp4');
    expect(tweetFileName({ ...one, media: [...one.media, ...one.media] }, 1)).toBe('jack-20-2.mp4');
  });
});

describe('連線', () => {
  const stub = (f: (url: string, init: RequestInit) => Response | Promise<Response>) => {
    const spy = vi.fn(f);
    vi.stubGlobal('fetch', spy);
    return spy;
  };

  it('先問 API、再下載影片，兩次都不送來源網址（帶著來源網址時 X 回 403）', async () => {
    const spy = stub((url) =>
      url.includes('api.')
        ? new Response(JSON.stringify(reply([GIF])))
        : new Response(new Uint8Array([1, 2, 3])),
    );
    const file = await fetchTweetVideo(await readTweet('https://x.com/i/status/20'), 0);
    expect([file.name, file.type, file.size]).toEqual(['jack-20.mp4', 'video/mp4', 3]);
    expect(spy.mock.calls.map(([url]) => url)).toEqual([
      'https://api.fxtwitter.com/i/status/20',
      GIF.url,
    ]);
    for (const [, init] of spy.mock.calls)
      expect(init).toMatchObject({ referrerPolicy: 'no-referrer', credentials: 'omit' });
  });

  it('錯誤的種類', async () => {
    const link = 'https://x.com/i/status/20';
    expect(await kindOf(() => readTweet('哈囉'))).toBe('link');
    stub(() => new Response('{}', { status: 404 }));
    expect(await kindOf(() => readTweet(link))).toBe('missing');
    stub(() => new Response('', { status: 500 }));
    expect(await kindOf(() => readTweet(link))).toBe('network');
    stub(() => new Response('<html>'));
    expect(await kindOf(() => readTweet(link))).toBe('network');
    stub(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(await kindOf(() => readTweet(link))).toBe('network');
    stub(() => new Response('', { status: 403 }));
    expect(await kindOf(() => fetchTweetVideo(tweetPostOf(reply([GIF]), '20'), 0))).toBe('file');
  });
});
