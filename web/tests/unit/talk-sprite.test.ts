import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { demoVoice, envelope } from '../../src/tools/talk-sprite/art';
import {
  pickMeter,
  readMeters,
  shaBase64,
  type TalkMotion,
  talkRules,
} from '../../src/tools/talk-sprite/core';
import { guessPic } from '../../src/tools/talk-sprite/files';
import {
  IDLES,
  initialDoc,
  LOUDS,
  motionOf,
  normalize,
  TALKS,
} from '../../src/tools/talk-sprite/model';
import { MOUTH_IDS, mouthShapes } from '../../src/tools/talk-sprite/mouth';

const base = (over: Partial<TalkMotion> = {}): TalkMotion => ({
  ...motionOf(initialDoc(), true),
  blink: 0,
  ...over,
});
/** 固定的音量走一段時間，回傳每一格 */
function run(m: TalkMotion, parts: [amp: number, seconds: number][]) {
  const r = talkRules(m);
  const s = r.start(3);
  return parts.flatMap(([amp, sec]) =>
    Array.from({ length: Math.round(sec * 60) }, () => {
      r.step(s, amp, 1 / 60);
      return { ...r.pose(s), level: s.level };
    }),
  );
}

describe('聽聲音', () => {
  it('分貝換成 0～100，放大會變大聲', () => {
    const r = talkRules(base());
    expect(r.loudness(0)).toBe(0);
    expect(r.loudness(10 ** (-54 / 20))).toBeCloseTo(0);
    expect(r.loudness(10 ** (-30 / 20))).toBeCloseTo(50);
    expect(r.loudness(1)).toBe(100);
    expect(talkRules(base({ gain: 2 })).loudness(0.05)).toBeGreaterThan(r.loudness(0.05));
  });
  it('安靜時閉嘴，說話時張嘴，停了一下才閉', () => {
    const f = run(base({ hold: 200 }), [
      [0, 0.3],
      [0.2, 0.5],
      [0, 1],
    ]);
    expect(f.slice(0, 18).every((p) => p.mouth === 0 && !p.talking)).toBe(true);
    expect(f[40]!.mouth).toBe(2);
    const stop = f.findIndex((p, i) => i > 48 && !p.talking);
    expect(stop).toBeGreaterThan(48 + 12);
    expect(stop).toBeLessThan(48 + 30);
    expect(f.at(-1)!.mouth).toBe(0);
  });
  it('有半開的圖時，小聲是半開；沒有時只有開和關', () => {
    const quiet = 10 ** ((-54 + 0.42 * 48) / 20);
    expect(run(base(), [[quiet, 0.5]]).at(-1)!.mouth).toBe(1);
    expect(run(base({ half: false }), [[quiet, 0.5]]).at(-1)!.mouth).toBe(2);
    const seen = new Set(run(base({ half: false, mouth: 'flap' }), [[0.2, 1]]).map((p) => p.mouth));
    expect([...seen].sort()).toEqual([0, 2]);
  });
  it('一直開合：聲音不變也會動', () => {
    const f = run(base({ mouth: 'flap' }), [[0.2, 1]]);
    let turns = 0;
    for (let i = 1; i < f.length; i++) if (f[i]!.mouth === 2 && f[i - 1]!.mouth !== 2) turns++;
    expect(turns).toBeGreaterThan(3);
  });
  it('大聲只算一次，變小聲後才會再算；關掉就不會', () => {
    const times = (m: TalkMotion, parts: [number, number][]) => {
      const f = run(m, parts);
      return f.filter((p, i) => p.loud && !f[i - 1]?.loud).length;
    };
    const m = base({ loudAt: 80 });
    expect(times(m, [[0.6, 3]])).toBe(1);
    expect(times(m, [[0.6, 0.3], [0, 1.2], [0.6, 0.3]])).toBe(2); // biome-ignore format: 一行比較好讀
    expect(times(motionOf({ ...initialDoc(), loudOn: false }, true), [[1, 2]])).toBe(0);
  });
  it('眨眼的次數大約照設定', () => {
    const f = run(base({ blink: 20 }), [[0, 120]]);
    const n = f.filter((p, i) => p.shut && !f[i - 1]?.shut).length;
    expect(n).toBeGreaterThan(28);
    expect(n).toBeLessThan(56);
  });
  it.each([...TALKS, ...IDLES, ...LOUDS])('動作「%s」不會跑出畫面', (id) => {
    for (const m of [
      base({ talk: id as TalkMotion['talk'], talkAmount: 100 }),
      base({ idle: id as TalkMotion['idle'], idleAmount: 100 }),
      base({ loud: id as TalkMotion['loud'], loudAt: 50 }),
    ])
      for (const p of run(m, [
        [0.5, 1.5],
        [0, 1],
      ])) {
        // biome-ignore format: 同上
        expect(Math.abs(p.x)).toBeLessThan(0.08);
        expect(Math.abs(p.y)).toBeLessThan(0.3);
        expect(p.sx).toBeGreaterThan(0.8);
        expect(p.sy).toBeLessThan(1.5);
      }
  });
  it('每個動作真的會動', () => {
    const still = run(base({ talk: 'none', idle: 'none', loud: 'none' }), [[0.5, 1]]);
    expect(still.every((p) => !p.x && !p.y && !p.turn && p.sx === 1 && p.sy === 1)).toBe(true);
    for (const talk of TALKS.filter((v) => v !== 'none')) {
      const f = run(base({ talk, idle: 'none', loud: 'none' }), [[0.5, 1]]);
      expect(
        f.some((p) => p.x || p.y || p.turn || p.sx !== 1),
        talk,
      ).toBe(true);
    }
  });
  it('放進網頁的函式沒有用到外面的東西', () => {
    for (const fn of [talkRules, shaBase64, readMeters, pickMeter]) {
      const own = new Function(`return (${fn.toString()})`)();
      expect(typeof own).toBe('function');
    }
    const own = new Function(`return (${talkRules.toString()})`)()(base());
    const s = own.start(1);
    own.step(s, 0.3, 1 / 60);
    expect(own.pose(s).talking).toBe(true);
  });
});

describe('接 OBS', () => {
  it('SHA-256 和標準的一樣', () => {
    for (const t of ['', 'abc', '密碼 🔒', 'x'.repeat(55), 'x'.repeat(56), 'y'.repeat(200)])
      expect(shaBase64(t)).toBe(createHash('sha256').update(t, 'utf8').digest('base64'));
  });
  it('讀音量：取最大聲的聲道，壞的資料不管', () => {
    const list = readMeters({
      inputs: [
        { inputName: '桌面音訊', inputLevelsMul: [] },
        {
          inputName: 'Mic/Aux',
          inputLevelsMul: [
            [0.1, 0.3, 0.4],
            [0.2, 0.3, 0.4],
          ],
        },
        { inputLevelsMul: [[1, 1, 1]] },
        { inputName: '壞', inputLevelsMul: [['x']] },
      ],
    });
    expect(list).toEqual([
      { name: '桌面音訊', amp: 0 },
      { name: 'Mic/Aux', amp: 0.2 },
      { name: '壞', amp: 0 },
    ]);
    expect(readMeters(null)).toEqual([]);
    expect(readMeters({ inputs: 'x' })).toEqual([]);
  });
  it('聽哪一個：指定的、像麥克風的、第一個', () => {
    const list = [{ name: '桌面音訊' }, { name: '麥克風/輔助音訊' }];
    expect(pickMeter(list, '')).toBe(1);
    expect(pickMeter(list, ' 桌面音訊 ')).toBe(0);
    expect(pickMeter(list, '不存在')).toBe(-1);
    expect(pickMeter([{ name: '歌' }], '')).toBe(0);
    expect(pickMeter([], '')).toBe(-1);
  });
});

describe('放圖', () => {
  it.each([
    ['開心_張嘴.png', '開心', 'open'],
    ['開心_閉嘴.png', '開心', 'closed'],
    ['開心.png', '開心', 'closed'],
    ['開心_閉眼.png', '開心', 'shut'],
    ['開心-閉眼張嘴.webp', '開心', 'shutOpen'],
    ['生氣（半開）.png', '生氣', 'half'],
    ['angry-open.png', 'angry', 'open'],
    ['angry_mouth_open_blink.png', 'angry', 'shutOpen'],
    ['normal_eyes_closed.png', 'normal', 'shut'],
    ['笑顔_口開き.png', '笑顔', 'open'],
    ['笑顔_目閉じ.png', '笑顔', 'shut'],
    ['open.png', '', 'open'],
  ])('%s', (file, face, key) => {
    expect(guessPic(file)).toEqual({ face, key });
  });
  it('每一種嘴巴的三個樣子都畫得出來，而且不一樣', () => {
    for (const id of MOUTH_IDS) {
      const all = ([0, 1, 2] as const).map((g) =>
        JSON.stringify(mouthShapes(id, g, { line: '#000000', inside: '#aa3344' })),
      );
      expect(new Set(all).size, id).toBe(3);
      expect(all.join('')).not.toContain('NaN');
    }
  });
});

describe('動畫', () => {
  it('照聲音檔的大小聲', () => {
    const rate = 8000;
    const ch = new Float32Array(rate * 2);
    for (let i = rate; i < rate * 2; i++) ch[i] = Math.sin((i / rate) * 440 * Math.PI * 2) * 0.5;
    const e = envelope({ sampleRate: rate, channels: [ch] }, 0, 2);
    expect(e).toHaveLength(120);
    expect(e[30]).toBe(0);
    expect(e[90]).toBeCloseTo(0.5 / Math.SQRT2, 2);
    expect(envelope({ sampleRate: rate, channels: [ch] }, 1, 0.5)[5]).toBeGreaterThan(0.3);
  });
  it('示範的說話頭尾安靜、中間有大聲', () => {
    const v = demoVoice();
    expect(v.slice(0, 20).every((x) => x === 0)).toBe(true);
    expect(v.slice(-40).every((x) => x === 0)).toBe(true);
    expect(Math.max(...v)).toBeGreaterThan(0.4);
  });
});

describe('文件', () => {
  it('存了讀回來一樣', () => {
    const d = initialDoc();
    d.faces[0]!.pics.open = { id: 'a', name: 'x.png', width: 3, height: 4 } as never;
    d.loudFace = 'shock';
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('壞的資料整理成可以用的', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      faces: [{ id: 'a', mouth: { x: 999 } }, { id: 'a' }, ...Array(20).fill({})],
      loudFace: '沒有這個',
      motion: { gate: -5, talk: '飛', blink: 'x' },
      obs: { port: 99999999 },
    });
    expect(d.faces).toHaveLength(12);
    expect(new Set(d.faces.map((f) => f.id)).size).toBe(12);
    expect(d.faces[0]!.mouth.x).toBe(100);
    expect(d.loudFace).toBe('');
    expect(d.motion.gate).toBe(5);
    expect(d.motion.talk).toBe('bounce');
    expect(d.obs.port).toBe(65535);
  });
});
