/** Flash 播放與轉檔：讀寫 SWF、取出素材、時鐘、找檔案、接聲音、剪輯（播放器本身在 e2e 測） */
import { zlibSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  type Clip,
  type Cut,
  cropOf,
  cutAudio,
  findLoopEnd,
  fitBox,
  fpsChoices,
  frameLimit,
  growContent,
  MAX_FRAMES,
  printOf,
} from '@/tools/flash-player/clip';
import { isSilent, joinChunks } from '@/tools/flash-player/engine/audio';
import { captureTime, PlayerClock } from '@/tools/flash-player/engine/clock';
import { describeRequest, findFile } from '@/tools/flash-player/engine/files';
import { SAMPLE_IDS, sampleSwf, sampleThumb } from '@/tools/flash-player/samples';
import { DEFAULT_SETTINGS, repairSettings } from '@/tools/flash-player/store';
import { buildSwf, SWF_SOUND_RATE, type SwfShape } from '@/tools/flash-player/swf/build';
import { ByteReader, ByteWriter, signedBits } from '@/tools/flash-player/swf/bytes';
import {
  cleanJpeg,
  decodeAdpcm,
  extractSwf,
  losslessPixels,
} from '@/tools/flash-player/swf/extract';
import { readSwf, readSwfHeader, type SwfTag, unwrapSwf } from '@/tools/flash-player/swf/parse';

const u16 = (n: number) => [n & 255, n >> 8];
const u32 = (n: number) => [...u16(n & 0xffff), ...u16(n >>> 16)];
const bytes = (...n: number[]) => Uint8Array.from(n);

describe('位元讀寫', () => {
  it('有號、無號、對齊、字串讀回來一樣', () => {
    const w = new ByteWriter();
    w.bits(5, 3);
    w.bits(-7, 6);
    w.u16(40000);
    w.u32(4_000_000_000);
    w.string('光');
    w.bits(1, 1);
    const r = new ByteReader(w.done());
    expect(r.bits(3)).toBe(5);
    expect(r.sbits(6)).toBe(-7);
    expect(r.u16()).toBe(40000);
    expect(r.u32()).toBe(4_000_000_000);
    expect(r.string()).toBe('光');
    expect(r.bits(1)).toBe(1);
  });
  it('需要幾個位元', () => {
    expect(signedBits([0])).toBe(1);
    expect(signedBits([1])).toBe(2);
    expect(signedBits([-1])).toBe(1);
    expect(signedBits([127, -128])).toBe(8);
    expect(signedBits([128])).toBe(9);
  });
  it('資料不夠時丟錯，不會一直讀', () => {
    expect(() => new ByteReader(bytes(1)).u16()).toThrow(RangeError);
  });
});

const square: SwfShape = {
  outlines: [
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ],
  ],
  color: [255, 0, 0, 1],
};

describe('SWF', () => {
  const samples = Float32Array.from({ length: 2205 }, (_, i) => Math.sin(i / 5) * 0.5);
  const swf = buildSwf({
    width: 320,
    height: 200,
    fps: 12,
    background: [1, 2, 3],
    frames: [[{ shape: square }], [{ shape: square, x: -4.5, turn: 30, alpha: 0.5 }], []],
    sounds: [{ samples }],
    cues: [{ frame: 1, sound: 0 }],
  });

  it('寫出去再讀回來：大小、每秒格數、格數、背景色', () => {
    const info = readSwf(swf);
    expect(info).toMatchObject({ width: 320, height: 200, fps: 12, frames: 3, packing: 'zlib' });
    expect(info?.tags.find((t) => t.code === 9)?.body).toEqual(bytes(1, 2, 3));
    expect(info?.tags.filter((t) => t.code === 1)).toHaveLength(3);
    expect(readSwfHeader(swf)?.size).toBeGreaterThan(swf.length);
  });
  it('聲音取得回來', () => {
    const { sounds, pictures } = extractSwf(readSwf(swf) as { tags: SwfTag[] });
    expect(pictures).toHaveLength(0);
    expect(sounds).toHaveLength(1);
    const s = sounds[0];
    if (s?.kind !== 'pcm') throw new Error('應該是 PCM');
    expect(s.pcm.sampleRate).toBe(SWF_SOUND_RATE);
    expect(s.seconds).toBeCloseTo(0.1, 5);
    for (const i of [3, 700, 2000]) expect(s.pcm.channels[0]?.[i]).toBeCloseTo(samples[i] ?? 0, 3);
  });
  it('四個示範都讀得到，縮圖有圖形', () => {
    for (const id of SAMPLE_IDS) {
      const info = readSwf(sampleSwf(id));
      expect(info?.frames, id).toBeGreaterThan(1);
      expect(sampleThumb(id).parts.length, id).toBeGreaterThan(0);
      expect(sampleSwf(id), `${id} 每次都一樣`).toEqual(sampleSwf(id));
    }
  });
  it('從播放程式（.exe）切出來；不是 Flash 的回傳 null', () => {
    const exe = Uint8Array.from([
      0x4d,
      0x5a,
      ...Array(40).fill(7),
      ...swf,
      ...u32(0xfa123456),
      ...u32(swf.length),
    ]);
    expect(unwrapSwf(exe)).toEqual(swf);
    expect(unwrapSwf(swf)).toBe(swf);
    expect(unwrapSwf(exe.slice(0, -1))).toBeNull();
    expect(unwrapSwf(bytes(1, 2, 3))).toBeNull();
    expect(unwrapSwf(new TextEncoder().encode('這不是動畫，只是一段很長的文字'))).toBeNull();
  });
  it('壞掉或 LZMA 壓縮的回傳 null', () => {
    expect(readSwf(swf.slice(0, 12))).toBeNull();
    expect(readSwf(Uint8Array.from([0x5a, 0x57, 0x53, 13, ...u32(100), 0, 0, 0, 0]))).toBeNull();
  });
});

describe('取出圖片', () => {
  it('32 位元（預乘）還原成原本的顏色', () => {
    const p = losslessPixels(
      Uint8Array.from([5, ...u16(2), ...u16(1), ...zlibSync(bytes(128, 64, 0, 128, 255, 9, 8, 7))]),
      true,
    );
    expect([...(p?.rgba ?? [])]).toEqual([128, 0, 255, 128, 9, 8, 7, 255]);
  });
  it('索引色：每列補到 4 的倍數', () => {
    const palette = [255, 0, 0, 0, 255, 0];
    const rows = [0, 1, 1, 0, /* 第二列 */ 1, 0, 0, 0];
    const p = losslessPixels(
      Uint8Array.from([
        3,
        ...u16(3),
        ...u16(2),
        1,
        ...zlibSync(Uint8Array.from([...palette, ...rows])),
      ]),
      false,
    );
    const colors = Array.from({ length: 6 }, (_, i) => (p?.rgba[i * 4] === 255 ? 'r' : 'g'));
    expect(colors.join('')).toBe('rgggrr');
  });
  it('太大或沒有大小的跳過', () => {
    expect(losslessPixels(Uint8Array.from([5, ...u16(0), ...u16(9)]), true)).toBeNull();
    expect(losslessPixels(Uint8Array.from([5, ...u16(60000), ...u16(60000)]), true)).toBeNull();
  });
  it('JPEG 多出來的「結尾＋開頭」拿掉', () => {
    const good = bytes(0xff, 0xd8, 0xff, 0xdb, 1, 2, 0xff, 0xda, 3, 0xff, 0xd9);
    expect(cleanJpeg(bytes(0xff, 0xd9, 0xff, 0xd8, ...good))).toEqual(good);
    expect(
      cleanJpeg(
        bytes(0xff, 0xd8, 0xff, 0xdb, 1, 2, 0xff, 0xd9, 0xff, 0xd8, 0xff, 0xda, 3, 0xff, 0xd9),
      ),
    ).toEqual(good);
    expect(cleanJpeg(good)).toEqual(good);
  });
  it('用作者取的名字；壞掉的那一張不影響其他', () => {
    const pixels = [5, ...u16(1), ...u16(1), ...zlibSync(bytes(255, 1, 2, 3))];
    const { pictures } = extractSwf({
      tags: [
        { code: 36, body: Uint8Array.from([...u16(7), 5, ...u16(4), ...u16(4), 99, 99]) },
        { code: 36, body: Uint8Array.from([...u16(8), ...pixels]) },
        {
          code: 56,
          body: Uint8Array.from([...u16(1), ...u16(8), ...new TextEncoder().encode('hero'), 0]),
        },
      ],
    });
    expect(pictures.map((p) => p.name)).toEqual(['hero']);
  });
});

describe('取出聲音', () => {
  it('ADPCM：跟著編碼的波形走，資料提早結束時補靜音', () => {
    /* 4 位元；第一個取樣 1000、第 0 階，接著每次都往上一小階 */
    const w = new ByteWriter();
    w.bits(2, 2);
    w.bits(1000, 16);
    w.bits(0, 6);
    for (let i = 0; i < 5; i++) w.bits(0b0001, 4);
    const [ch] = decodeAdpcm(w.done(), false, 40);
    const v = [...(ch ?? [])].map((x) => Math.round(x * 32768));
    /* 第 0 階是 7：7 >> 3 ＋ 7 >> 2 ＝ 1 */
    expect(v.slice(0, 6)).toEqual([1000, 1001, 1002, 1003, 1004, 1005]);
    expect(v.at(-1)).toBe(0);
  });
  it('認得但解不開的聲音算進數量', () => {
    const { sounds, lockedSounds } = extractSwf({
      tags: [{ code: 14, body: Uint8Array.from([...u16(3), 0x6e, ...u32(100), 1, 2, 3, 4]) }],
    });
    expect(sounds).toHaveLength(0);
    expect(lockedSounds).toBe(1);
  });
  it('主時間軸的串流 MP3 接成一個檔', () => {
    const block = (n: number, ...d: number[]) => ({
      code: 19,
      body: Uint8Array.from([...u16(n), 0, 0, ...d]),
    });
    const { sounds } = extractSwf({
      tags: [{ code: 18, body: bytes(0, 0x2f, ...u16(1152)) }, block(22050, 1, 2), block(22050, 3)],
    });
    expect(sounds).toHaveLength(1);
    expect(sounds[0]).toMatchObject({ kind: 'mp3', data: bytes(1, 2, 3), seconds: 1 });
  });
});

describe('時鐘', () => {
  it('rAF 只在走的時候叫一次；取消的不叫', () => {
    const clock = new PlayerClock(() => 0);
    const seen: number[] = [];
    clock.request((t) => seen.push(t));
    clock.cancel(clock.request(() => seen.push(-1)));
    clock.tick(40);
    clock.tick(40);
    expect(seen).toEqual([40]);
    expect(clock.now()).toBe(80);
  });
  it('一次更新卡超過一秒才讓程式看到時間過去', () => {
    let real = 0;
    const clock = new PlayerClock(() => real);
    const seen: number[] = [];
    clock.request(() => {
      real = 900;
      seen.push(clock.now());
      real = 16000;
      seen.push(clock.now());
    });
    clock.tick(10);
    expect(seen).toEqual([10, 16010]);
    expect(clock.now()).toBe(10);
  });
  it('每一格取中間的時間', () => {
    expect(captureTime(0, 25)).toBe(20);
    expect(captureTime(3, 25)).toBe(140);
  });
});

describe('動畫要讀的檔案', () => {
  const page = 'https://example.com/toolkit/tools/flash-player/index.html';
  it('同一個資料夾是自己的，其他網站是外面的', () => {
    expect(describeRequest('Data/Part%201.swf', page)).toEqual({
      name: 'data/part 1.swf',
      outside: false,
    });
    expect(describeRequest('https://ads.example.net/a.swf', page).outside).toBe(true);
    expect(describeRequest('file:///C:/game/part.swf', page)).toEqual({
      name: 'part.swf',
      outside: false,
    });
  });
  it('路徑整個相同、結尾相同、檔名相同，依序找', () => {
    const files = [{ name: 'game/part.swf' }, { name: 'game/data/part.swf' }, { name: 'song.MP3' }];
    const find = (name: string) => findFile(files, { name, outside: false })?.name;
    expect(find('data/part.swf')).toBe('game/data/part.swf');
    expect(find('part.swf')).toBe('game/part.swf');
    expect(find('music/song.mp3')).toBe('song.MP3');
    expect(find('none.swf')).toBeUndefined();
    expect(findFile(files, { name: 'https://x.example/old/song.mp3', outside: true })?.name).toBe(
      'song.MP3',
    );
  });
});

describe('接聲音', () => {
  const one = (at: number, ...v: number[]) => ({ at, channels: [Float32Array.from(v)] });
  it('接縫不重疊、不漏；開始之前與結束之後切掉；單聲道放到兩邊', () => {
    const out = joinChunks(
      [one(-0.1, 9, 1, 2), one(0.19, 3, 4), one(0.71, 5), one(0.8, 6, 7, 8)],
      1,
      10,
    );
    const row = [1, 2, 3, 4, 0, 0, 0, 5, 6, 7];
    expect([...(out[0] ?? [])]).toEqual(row);
    expect([...(out[1] ?? [])]).toEqual(row);
  });
  it('分得出有沒有聲音', () => {
    expect(isSilent([new Float32Array(5)])).toBe(true);
    expect(isSilent([Float32Array.of(0, 0.01)])).toBe(false);
  });
});

describe('剪輯', () => {
  const W = 40;
  const H = 30;
  /** 一個 4 × 4 的紅點 */
  const dot = (x: number, y: number) => {
    const p = new Uint32Array(W * H);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) p[(y + j) * W + x + i] = 0xff0000ff;
    return p;
  };
  it('有東西的範圍一格一格長大；全透明是 null', () => {
    expect(growContent(new Uint32Array(W * H), W, H, null)).toBeNull();
    const a = growContent(dot(5, 6), W, H, null);
    expect(a).toEqual({ x: 5, y: 6, width: 4, height: 4 });
    expect(growContent(dot(20, 2), W, H, a)).toEqual({ x: 5, y: 2, width: 19, height: 8 });
    expect(growContent(dot(6, 7), W, H, { x: 0, y: 0, width: W, height: H })).toEqual({
      x: 0,
      y: 0,
      width: W,
      height: H,
    });
  });
  const cut: Cut = { from: 0, to: 4, crop: 'content', own: { x: 0, y: 0, width: 8, height: 8 } };
  it('裁切：留 2 px、不超出畫面；自己框夾在畫面裡', () => {
    const clip = { width: W, height: H, content: { x: 1, y: 6, width: 4, height: 4 } };
    expect(cropOf(clip, cut)).toEqual({ x: 0, y: 4, width: 7, height: 8 });
    expect(cropOf({ ...clip, content: null }, cut)).toEqual({ x: 0, y: 0, width: W, height: H });
    expect(cropOf(clip, { ...cut, crop: 'none' }).width).toBe(W);
    expect(fitBox({ x: 38, y: -5, width: 3, height: 99 }, W, H)).toEqual({
      x: 32,
      y: 0,
      width: 8,
      height: H,
    });
  });
  it('找接得起來的結尾：選最短的一圈', () => {
    /* 一圈 8 格，錄了 20 格 */
    const prints = Array.from({ length: 8 }, (_, i) => printOf(dot(i * 4, 10), W, H));
    const clip = { fps: 8, frames: Array.from({ length: 20 }, (_, i) => i % 8), prints };
    expect(findLoopEnd(clip, 0)).toBe(8);
    expect(findLoopEnd(clip, 3)).toBe(11);
  });
  it('不動的、不會回到開頭的找不到', () => {
    const still = { fps: 8, frames: Array(20).fill(0), prints: [printOf(dot(1, 1), W, H)] };
    expect(findLoopEnd(still, 0)).toBeNull();
    const away = {
      fps: 8,
      frames: Array.from({ length: 9 }, (_, i) => i),
      prints: Array.from({ length: 9 }, (_, i) => printOf(dot(i * 4, 10), W, H)),
    };
    expect(findLoopEnd(away, 0)).toBeNull();
  });
  it('減格只給整除得了的；太大的畫面能錄的格數變少', () => {
    expect(fpsChoices(24)).toEqual([6, 8, 12, 24]);
    expect(fpsChoices(25)).toEqual([5, 25]);
    expect(fpsChoices(3)).toEqual([3]);
    expect(frameLimit(100, 100)).toBe(MAX_FRAMES);
    expect(frameLimit(4000, 4000)).toBe(156);
  });
  it('聲音跟著剪', () => {
    const clip = {
      fps: 10,
      audio: { sampleRate: 100, channels: [Float32Array.from({ length: 100 }, (_, i) => i)] },
    } as unknown as Clip;
    const a = cutAudio(clip, { ...cut, from: 2, to: 5 });
    expect(a?.channels[0]).toHaveLength(30);
    expect(a?.channels[0]?.[0]).toBe(20);
    expect(cutAudio({ ...clip, audio: null }, cut)).toBeNull();
  });
});

it('存檔壞掉時夾回可以用的值', () => {
  expect(repairSettings({} as never)).toEqual(DEFAULT_SETTINGS);
  expect(
    repairSettings({
      ...DEFAULT_SETTINGS,
      volume: 999,
      scale: 77,
      fps: 13,
      seconds: -1,
      quality: 'x' as never,
    }),
  ).toEqual({ ...DEFAULT_SETTINGS, volume: 100, seconds: 0.2 });
});
