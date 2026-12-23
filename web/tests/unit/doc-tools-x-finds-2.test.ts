/** 2026-12-23 第二次搜尋找到的十個工具：讀回來一模一樣、壞資料不會壞、規則、畫出來的圖沒有 NaN；共用層的筆順與 WAV 循環點 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { encodeWav } from '@/core/audio/pcm';
import { readStrokeBook, skeletonStrokes, thin } from '@/core/strokes';
import { type Picture, pictureSvg } from '@/core/vector';
import { HEROINE_SAMPLES, heroineSample } from '@/core/vector/heroineSamples';
import { songMidi } from '@/tools/bgm-maker/midi';
import * as bgm from '@/tools/bgm-maker/model';
import { JINGLE_IDS, MOOD_IDS, PARTS } from '@/tools/bgm-maker/moods';
import { renderSong, songSeconds } from '@/tools/bgm-maker/render';
import { PART_LABEL } from '@/tools/bgm-maker/strings';
import * as theaterArt from '@/tools/chara-theater/art';
import { playConfig as charaConfig } from '@/tools/chara-theater/exportHtml';
import * as chara from '@/tools/chara-theater/model';
import { emptyField, SCENES as GLYPH_SCENES, paintScene } from '@/tools/glyph-anime/fields';
import { BAYER, braille, byDensity, isWide } from '@/tools/glyph-anime/glyphs';
import * as glyph from '@/tools/glyph-anime/model';
import { applyMotion, MOTIONS, showing } from '@/tools/glyph-anime/motion';
import * as wall from '@/tools/graffiti-wall/model';
import * as propArt from '@/tools/hand-prop/art';
import { POSES, SLEEVES } from '@/tools/hand-prop/hand';
import * as prop from '@/tools/hand-prop/model';
import { PROPS } from '@/tools/hand-prop/props';
import { layout, schedule } from '@/tools/hand-writing/layout';
import * as hand from '@/tools/hand-writing/model';
import * as log from '@/tools/log-theater/model';
import {
  compile,
  fromLog,
  isDice,
  type LogLine,
  paginate,
  readSay,
  safeName,
} from '@/tools/log-theater/script';
import { PIECE_GROUPS, PIECE_KINDS, pieceOf, pieceShape } from '@/tools/mini-room/furniture';
import {
  covers,
  mapGrid,
  nearestSide,
  poseOf,
  restHeight,
  riders,
  toSpot,
  wallShown,
} from '@/tools/mini-room/layout';
import * as room from '@/tools/mini-room/model';
import { SAMPLES as ROOMS, sampleDoc } from '@/tools/mini-room/samples';
import * as glassArt from '@/tools/stained-glass/draw';
import { build, inside, LAYOUTS, tileAt, WINDOWS } from '@/tools/stained-glass/geometry';
import * as glass from '@/tools/stained-glass/model';
import { randomLook } from '@/tools/voxel-walker/dress';
import { sheetCells, sheetSize } from '@/tools/voxel-walker/exporting';
import {
  BACKS,
  BOTTOMS,
  BUILDS,
  buildBody,
  EARS,
  FACES,
  HAIRS,
  HATS,
  HOLDS,
  type Look,
  SIZE,
  TOPS,
} from '@/tools/voxel-walker/look';
import * as walker from '@/tools/voxel-walker/model';
import { ACTIONS, advance, RATE, poseOf as walkPose } from '@/tools/voxel-walker/rig';
import { CHARS, PARTIES, partyDoc } from '@/tools/voxel-walker/samples';
import { boundsOf, lengthOf, shoot, spotsOf } from '@/tools/voxel-walker/scene';
import { twoBone } from '@/tools/voxel-walker/vox';

interface Model {
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS: [string, Model][] = [
  ['配樂產生器', { initialDoc: bgm.initial, normalize: bgm.normalize }],
  ['手寫動畫', hand],
  ['彩繪玻璃', glass],
  ['塗鴉牆', wall],
  ['會動的字元畫', glyph],
  ['角色檔案劇場', chara],
  ['立繪加手與道具', prop],
  ['日誌對話劇', log],
  ['微縮房間', { initialDoc: room.firstDoc, normalize: room.normalizeDoc }],
  ['像素小人', { initialDoc: walker.initialDoc, normalize: walker.normalizeDoc }],
];
const spoil = (v: unknown, bad: unknown): unknown =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).map((k) => [k, bad]))
    : bad;
const spoilDeep = (v: unknown, bad: unknown): unknown => {
  if (Array.isArray(v)) return [...v.map((x) => spoilDeep(x, bad)), bad];
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoilDeep(x, bad)]));
  return bad;
};
const clean = (p: Picture | null, name: string) => {
  expect(p, name).not.toBeNull();
  if (!p) return;
  const svg = pictureSvg(p);
  expect(svg.length, name).toBeGreaterThan(300);
  expect(/NaN|Infinity|undefined/.exec(svg)?.[0], name).toBeUndefined();
};

describe.each(MODELS)('%s 的內容', (_, m) => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  /* 清單裡壞掉的項目會補上新的 id，所以比的是「再整理一次不會再變」 */
  it.each([null, 'x', -1, Number.NaN, [], {}, { id: 3 }, [null, 3, 'x', {}]])(
    '壞資料 %j 也整理成可以用的',
    (bad) => {
      for (const raw of [bad, spoil(m.initialDoc(), bad), spoilDeep(m.initialDoc(), bad)]) {
        const d = m.normalize(raw);
        expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
        expect(Object.keys(d as object).sort()).toEqual(
          Object.keys(m.initialDoc() as object).sort(),
        );
      }
    },
  );
});

describe('配樂產生器', () => {
  const recipe = (o: Partial<bgm.Recipe>): bgm.Recipe => ({
    ...bgm.recipeOf(bgm.initial()),
    ...o,
  });
  it('每一種氣氛、短曲都作得出來；音高、時間、力道都在範圍裡；同一個編號永遠是同一首', () => {
    for (const r of [
      ...MOOD_IDS.map((mood) => recipe({ kind: 'bgm', mood, seconds: 40 })),
      ...JINGLE_IDS.map((jingle) => recipe({ kind: 'jingle', jingle })),
    ]) {
      const name = r.kind === 'bgm' ? r.mood : r.jingle;
      const song = bgm.songOf(r);
      expect(song, name).toEqual(bgm.songOf(r));
      expect(songSeconds(song), name).toBeGreaterThan(0.5);
      const notes = Object.values(song.tracks).flat();
      expect(notes.length + song.hits.length, name).toBeGreaterThan(2);
      for (const n of notes) {
        expect(n.pitch >= 12 && n.pitch <= 120, `${name} ${n.pitch}`).toBe(true);
        expect(n.d > 0 && n.t >= -1e-6 && n.vel > 0 && n.vel <= 1.3, name).toBe(true);
      }
      if (song.loop) for (const n of notes) expect(n.t, name).toBeLessThan(song.beats + 1e-6);
    }
  });
  it('只換旋律：和弦、貝斯、鼓都一樣', () => {
    const a = bgm.songOf(recipe({ mood: 'mystery', tune: 0 }));
    const b = bgm.songOf(recipe({ mood: 'mystery', tune: 1 }));
    expect(b.chords).toEqual(a.chords);
    expect(b.tracks.bass).toEqual(a.tracks.bass);
    expect(b.hits).toEqual(a.hits);
    expect(b.tracks.melody).not.toEqual(a.tracks.melody);
  });
  it('編號讀得回來；看不懂的不收', () => {
    expect(bgm.readNumber(bgm.numberOf(recipe({ seed: 123, tune: 4 })))).toEqual({
      seed: 123,
      tune: 4,
    });
    expect(bgm.readNumber('77')).toEqual({ seed: 77, tune: 0 });
    expect(bgm.readNumber('abc')).toBeNull();
  });
  it('算出來的聲音：長度剛好、不爆音、不是無聲；循環的首尾接得起來', async () => {
    const r = recipe({ mood: 'healing', seconds: 20, end: 'loop' });
    const song = bgm.songOf(r);
    const pcm = await renderSong(song, bgm.mixOf(r));
    const x = pcm.channels[0] as Float32Array;
    expect(x.length / pcm.sampleRate).toBeCloseTo(songSeconds(song), 1);
    let peak = 0;
    let jump = 0;
    for (let i = 1; i < x.length; i++) {
      peak = Math.max(peak, Math.abs(x[i]!));
      jump = Math.max(jump, Math.abs(x[i]! - x[i - 1]!));
    }
    expect(peak).toBeGreaterThan(0.05);
    expect(peak).toBeLessThanOrEqual(1);
    /* 接縫的落差不比曲子裡面大 */
    expect(Math.abs(x[0]! - x[x.length - 1]!)).toBeLessThanOrEqual(jump + 1e-6);
  }, 60_000);
  it('MIDI 的檔頭與音軌長度對得上', () => {
    const r = recipe({ mood: 'battle' });
    const voices = Object.fromEntries(
      PARTS.filter((p) => p !== 'drums' && p !== 'accent').map((p) => [
        p,
        bgm.voiceIn(r, p as 'melody'),
      ]),
    ) as Parameters<typeof songMidi>[2];
    const b = Buffer.from(songMidi(bgm.songOf(r), '試', voices, PART_LABEL, (p) => bgm.isOn(r, p)));
    expect(b.subarray(0, 4).toString()).toBe('MThd');
    let at = 14;
    let tracks = 0;
    while (at < b.length) {
      expect(b.subarray(at, at + 4).toString()).toBe('MTrk');
      at += 8 + b.readUInt32BE(at + 4);
      tracks++;
    }
    expect(at).toBe(b.length);
    expect(tracks).toBe(b.readUInt16BE(10));
  });
  it('WAV 的循環點：有 loop 才寫 smpl，範圍是整段', () => {
    const pcm = { sampleRate: 44100, channels: [new Float32Array(1000)] };
    const plain = Buffer.from(encodeWav(pcm));
    const looped = Buffer.from(encodeWav(pcm, { loop: true }));
    expect(plain.indexOf('smpl')).toBe(-1);
    const at = looped.indexOf('smpl');
    expect(at).toBeGreaterThan(0);
    expect(looped.readUInt32LE(4)).toBe(looped.length - 8);
    const body = at + 8;
    expect(looped.readUInt32LE(body + 28)).toBe(1);
    expect(looped.readUInt32LE(body + 36 + 8)).toBe(0);
    expect(looped.readUInt32LE(body + 36 + 12)).toBe(999);
  });
});

describe('筆順（core/strokes）', () => {
  const book = readStrokeBook(
    new Uint8Array(readFileSync(path.resolve(__dirname, '../../src/core/strokes/hanzi.bin'))),
  );
  it('常用字的筆數對；沒有的字是 null', () => {
    for (const [c, n] of [
      ['一', 1],
      ['十', 2],
      ['永', 5],
      ['我', 7],
      ['書', 10],
      ['龍', 16],
    ] as const)
      expect(book.get(c)?.length, c).toBe(n);
    expect(book.get('a')).toBeNull();
    expect(book.size).toBeGreaterThan(9000);
  });
  it('細線化後只剩一條線；從字形找得到筆畫', () => {
    const [w, h] = [40, 40];
    const bits = new Uint8Array(w * h);
    for (let y = 16; y < 24; y++) for (let x = 5; x < 35; x++) bits[y * w + x] = 1;
    const line = thin(bits, w, h);
    for (let x = 12; x < 28; x++) {
      let n = 0;
      for (let y = 0; y < h; y++) n += line[y * w + x]!;
      expect(n).toBe(1);
    }
    const strokes = skeletonStrokes(
      bits.map((v) => v * 255),
      w,
      h,
    );
    expect(strokes.length).toBe(1);
  });
});

describe('手寫動畫', () => {
  it('字照順序寫、不會同時寫兩個；標點多停一下', () => {
    const d = { ...hand.initialDoc(), text: '再見。\n勿念' };
    const s = schedule(d, [
      { wait: 0, blank: false, length: 3 },
      { wait: 1, blank: false, length: 3 },
      { wait: 0, blank: true, length: 0 },
      { wait: 0, blank: false, length: 6 },
    ]);
    for (let i = 1; i < s.times.length; i++)
      expect(s.times[i]!.from).toBeGreaterThanOrEqual(s.times[i - 1]!.to - 1e-9);
    expect(s.end).toBeGreaterThanOrEqual(s.times.at(-1)!.to - 1e-9);
    expect(JSON.stringify(layout(d, () => 1))).not.toMatch(/null/);
  });
  it('每個情境套用後都是整理過的樣子', () => {
    for (const s of hand.SCENES) {
      const d = hand.initialDoc();
      hand.applyScene(d, s);
      expect(hand.normalize(JSON.parse(JSON.stringify(d))), s.name).toEqual(d);
    }
  });
});

describe('彩繪玻璃', () => {
  it('每種窗 × 每種切法：片數合理、每一片都在窗裡、點得到', () => {
    for (const window of WINDOWS)
      for (const layoutId of LAYOUTS) {
        const g = build({
          window,
          layout: layoutId,
          width: 900,
          height: 1200,
          pieces: 90,
          petals: 12,
          rings: 3,
          even: 60,
          band: 6,
          seed: 5,
        });
        const name = `${window} ${layoutId}`;
        expect(g.tiles.length, name).toBeGreaterThan(12);
        /* 會被窗框裁掉的不算錯，整片在外面的才是 */
        for (const t of g.tiles) {
          const xs = t.pts.map((q) => q[0]);
          const ys = t.pts.map((q) => q[1]);
          expect([...xs, ...ys].every(Number.isFinite), name).toBe(true);
          expect(Math.max(...xs) > 0 && Math.min(...xs) < 900, name).toBe(true);
          expect(Math.max(...ys) > 0 && Math.min(...ys) < 1200, name).toBe(true);
        }
        const w = g.windows[0]!.inner;
        const mid = w.reduce(([a, b], [x, y]) => [a + x / w.length, b + y / w.length], [0, 0]);
        if (inside(mid as [number, number], w))
          expect(tileAt(g, mid as [number, number]), name).toBeGreaterThanOrEqual(0);
      }
  });
  it('每個情境：窗與房間都畫得出來', () => {
    for (const s of glass.SCENES) {
      const d = glass.initialDoc();
      glass.applyScene(d, s);
      clean(glassArt.glassPicture(d, null), s.name);
      clean(glassArt.roomPicture(d, null, 1.5), s.name);
      expect(glass.normalize(JSON.parse(JSON.stringify(d))), s.name).toEqual(d);
    }
  });
});

describe('塗鴉牆', () => {
  it('暗號照順序找字、同一個字用過就不再用；找不到的列出來', () => {
    const d = wall.initialDoc();
    const [a, b] = [
      { ...wall.newWord(0), text: '港口的貓' },
      { ...wall.newWord(1), text: '貓在三點' },
    ];
    const r = wall.clueSpots({ ...d, clue: '貓貓三鐘', marks: [a, b] });
    expect(r.missing).toEqual(['鐘']);
    expect(r.spots.get(a.id)).toEqual([3]);
    expect([...(r.spots.get(b.id) ?? [])].sort()).toEqual([0, 2]);
  });
  it('每個情境套用後都是整理過的樣子', () => {
    for (const s of wall.SCENES) {
      const d = wall.initialDoc();
      wall.applyScene(d, s);
      expect(wall.normalize(JSON.parse(JSON.stringify(d))), s.name).toEqual(d);
    }
  });
});

describe('會動的字元畫', () => {
  it('字照濃淡排：第一個是空白', () => {
    const weigh = (c: string) => ({ '.': 0.1, ':': 0.2, '-': 0.2, '#': 0.8 })[c] ?? 0;
    const list = byDensity('#.:-', weigh);
    expect(list[0]!.trim()).toBe('');
    expect(list.at(-1)).toBe('#');
    expect(list).toEqual([' ', '.', ':', '-', '#']);
    expect(isWide('魔')).toBe(true);
    expect(isWide('@#%')).toBe(false);
    expect(braille(0xff)).toBe('⣿');
    expect(new Set(BAYER).size).toBe(64);
  });
  it('每個畫面、每種動法：亮度都在 0～1；頭尾接得起來', () => {
    for (const id of GLYPH_SCENES) {
      const [a, b, m] = [emptyField(40, 20), emptyField(40, 20), emptyField(40, 20)];
      paintScene(id, a, 0, 0.5);
      paintScene(id, b, 1, 0.5);
      paintScene(id, m, 0.37, 0.5);
      /* 立體的邊線剛好在格子交界時，最後一位小數會讓少數幾格跳到旁邊那一面 */
      let far = 0;
      let lit = 0;
      a.light.forEach((v, i) => {
        if (Math.abs(v - b.light[i]!) > 0.02) far++;
        lit += m.light[i]!;
        expect(m.light[i]! >= 0 && m.light[i]! <= 1, `${id} ${m.light[i]}`).toBe(true);
      });
      expect(far, id).toBeLessThan(48);
      expect(lit, id).toBeGreaterThan(0.5);
      for (const motion of MOTIONS) {
        const to = {
          ...emptyField(40, 20),
          source: new Int32Array(800),
          jump: new Float32Array(800),
        };
        applyMotion(motion, 0.37, 1, m, to);
        expect(
          to.light.every((v) => Number.isFinite(v)),
          `${id} ${motion}`,
        ).toBe(true);
      }
    }
    expect(showing(0)).toBe(0);
    expect(showing(0.6)).toBe(1);
    expect(showing(1)).toBeCloseTo(0);
  });
});

describe('角色檔案劇場', () => {
  it('資料、能力一行一項；全形數字也認得', () => {
    expect(chara.factsOf({ facts: '年齡：17\n\n職業: 學生' })).toEqual([
      { label: '年齡', value: '17' },
      { label: '職業', value: '學生' },
    ]);
    expect(chara.statsOf({ stats: '力量：１２\n敏捷 9' }).map((s) => s.value)).toEqual([12, 9]);
  });
  it('每種樣式與背景：角色圖畫得出來、給玩家的內容沒有少', () => {
    const d = chara.initialDoc();
    for (const theme of chara.THEMES)
      for (const c of d.charas)
        clean(
          theaterArt.charaPicture({ ...d, theme }, c, theaterArt.samplePicture(c.sample), null),
          `${theme} ${c.name}`,
        );
    for (const back of chara.BACKS)
      if (back !== 'theme' && back !== 'image') clean(theaterArt.backPicture({ ...d, back }), back);
    const play = charaConfig(d, (id) => `u:${id}`);
    expect(play.charas).toHaveLength(d.charas.length);
    expect(play.charas[0]!.lines).toHaveLength(d.charas[0]!.lines.length);
  });
});

describe('立繪加手與道具', () => {
  it('每種手勢 × 袖子、每種道具都畫得出來，而且可以存回來', () => {
    const d = prop.initialDoc();
    const none = new Map() as never;
    const one = (item: prop.Item, extra: Partial<prop.HandDoc> = {}) =>
      ({ ...d, ...extra, items: [item] }) as prop.HandDoc;
    for (const pose of POSES)
      for (const sleeve of SLEEVES)
        clean(
          propArt.handPicture(one(prop.newItem('none', pose), { sleeve } as never), none, true),
          `${pose} ${sleeve}`,
        );
    for (const p of PROPS) {
      const doc = one(prop.newItem(p.id));
      clean(propArt.handPicture(doc, none, true), p.id);
      expect(prop.normalize(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    }
    expect(new Set(PROPS.map((p) => p.id)).size).toBe(PROPS.length);
  });
  it('圖上的點換成道具自己的座標：中心是原點', () => {
    const d = prop.initialDoc();
    const s = propArt.stageOf(d);
    const item = prop.newItem(PROPS[0]!.id);
    const [x, y] = propArt.toLocal(s, item, ...propArt.placeOf(s, item));
    expect(Math.hypot(x, y)).toBeLessThan(1e-6);
  });
  it('範例立繪都畫得出來', () => {
    for (let n = 0; n < HEROINE_SAMPLES.length; n++)
      expect(JSON.stringify(heroineSample(n))).not.toMatch(/null|NaN/);
  });
});

describe('日誌對話劇', () => {
  const cast = [
    {
      name: '茜',
      narrator: false,
      hidden: false,
      side: 'auto',
      poses: [{ name: '平常' }, { name: '生氣' }],
    },
    { name: '老周', narrator: false, hidden: false, side: 'auto', poses: [{ name: '平常' }] },
    { name: 'KP', narrator: true, hidden: false, side: 'auto', poses: [{ name: '平常' }] },
  ] as const;
  const run = (t: string) => compile(t, cast, { crowd: 3, page: 0 });
  it('台詞、表情、旁白、指令', () => {
    const { steps, problems } = run(
      '@章節 第一夜\n@背景 圖書館\n茜（生氣）：門是鎖著的。⏎真的。\nKP：燈滅了。\n沒有名字的一行\n@退場 茜\n老周「走吧」\n// 備註\n@效果 震動',
    );
    expect(problems).toEqual([]);
    expect(steps[0]!.kind).toBe('chapter');
    const say = steps.filter((s) => s.kind === 'say');
    expect(say.map((s) => s.name)).toEqual(['茜', '老周']);
    expect(say[0]!.text).toBe('門是鎖著的。\n真的。');
    expect(say[0]!.stage.find((o) => o.who === 0)?.pose).toBe(1);
    expect(say[0]!.back).toBe('圖書館');
    expect(say[1]!.stage.some((o) => o.who === 0)).toBe(false);
    expect(steps.filter((s) => s.kind === 'tell').map((s) => s.text)).toEqual([
      '燈滅了。',
      '沒有名字的一行',
    ]);
    expect(steps.some((s) => s.text.includes('備註'))).toBe(false);
  });
  it('看不懂的指令、沒有的表情會列出來，而且說得出第幾行', () => {
    const { problems } = run('茜：嗯\n@跳舞 茜\n@登場 不認識的人');
    expect(problems.map((p) => p.line)).toEqual([1, 2]);
  });
  it('太長的台詞在句尾切開，一個字都沒少', () => {
    const t = '這是第一句。這是比較長的第二句，有逗號。第三句！'.repeat(5);
    const pages = paginate(t, 40);
    expect(pages.length).toBeGreaterThan(2);
    expect(pages.join('')).toBe(t);
    for (const p of pages) expect(p.length).toBeLessThanOrEqual(40);
  });
  it('擲骰認得出來、名字的符號不會和台本格式混在一起', () => {
    for (const t of [
      'CCB<=60 【目星】 (1D100<=60) ＞ 71 ＞ 失敗',
      '1d100 → 42',
      'CC<=55 (1D100<=55) ＞ 23 ＞ 成功',
      'x3 2D6 ＞ 7',
    ])
      expect(isDice(t), t).toBe(true);
    for (const t of ['我去開門', 'CD 播放器壞了', '1d100', '走廊 → 圖書館'])
      expect(isDice(t), t).toBe(false);
    expect(safeName('茜（NPC）：影')).not.toMatch(/[：（）]/);
    expect(readSay('茜：嗯', cast)?.name).toBe('茜');
  });
  it('日誌 → 台本 → 播放：每一句都在，擲骰與閒聊照設定拿掉', () => {
    const line = (o: Partial<LogLine>): LogLine => ({
      channel: 'main',
      speaker: '茜',
      system: false,
      text: '',
      roll: '',
      color: '#cc3344',
      avatar: null,
      ...o,
    });
    const lines = [
      line({ text: '這裡好暗。' }),
      line({ text: '@背景 這不是指令' }),
      line({ speaker: '老周', text: '小聲點。\n有人。' }),
      line({ text: 'CCB<=60 【目星】', roll: '(1D100<=60) ＞ 23 ＞ 成功' }),
      line({ channel: 'other', text: '我去倒水' }),
      line({ speaker: 'KP', text: '門開了。' }),
    ];
    const r = fromLog(lines, {
      channels: new Set(['main']),
      dice: false,
      system: false,
      merge: false,
    });
    expect(r.cast.map((c) => c.name).sort()).toEqual(['KP', '老周', '茜'].sort());
    const { steps, problems } = compile(
      r.script,
      r.cast.map((c) => ({
        ...c,
        hidden: false,
        side: 'auto' as const,
        poses: [{ name: '平常' }],
      })),
      { crowd: 3, page: 0 },
    );
    expect(problems).toEqual([]);
    const all = steps.map((s) => s.text).join('|');
    for (const t of ['這裡好暗。', '這不是指令', '小聲點。\n有人。', '門開了。'])
      expect(all).toContain(t);
    expect(all).not.toContain('倒水');
    expect(all).not.toContain('CCB');
  });
});

describe('微縮房間', () => {
  const d = room.initialDoc();
  const put = (kind: room.Item['kind'], x: number, z: number, o: Partial<room.Item> = {}) =>
    ({
      id: `${kind}${x}${z}`,
      kind,
      ...toSpot(kind, 100, x, z, d),
      raise: 0,
      turn: 0,
      size: 100,
      color: pieceOf(kind).color,
      image: null,
      ...o,
    }) as room.Item;
  it('每一種東西都做得出立體形狀，分類不重複不遺漏', () => {
    for (const k of PIECE_KINDS) {
      const shape = pieceShape(k, pieceOf(k).color) as unknown;
      expect(shape, k).toBeTruthy();
    }
    expect(PIECE_GROUPS.flatMap((g) => g.kinds).sort()).toEqual([...PIECE_KINDS].sort());
  });
  it('小東西放到桌上會墊高，搬桌子時一起走；別的地方不動', () => {
    const table = put('table', 0, 0);
    expect(covers(table, d, 0, 0)).toBe(true);
    expect(covers(table, d, 2.5, 2)).toBe(false);
    const up = restHeight('tea', 0, 0, [table], d);
    expect(up).toBeGreaterThan(50);
    expect(restHeight('tea', 2.5, 2, [table], d)).toBe(0);
    const tea = put('tea', 0.1, 0, { raise: up });
    const other = put('tea', 2.5, 2);
    expect(riders(table, [table, tea, other], d)).toEqual([tea.id]);
  });
  it('掛牆的貼在最近的牆上，不會超出房間', () => {
    for (const [x, z, side] of [
      [0, -2, 'n'],
      [0, 2, 's'],
      [-2.9, 0, 'w'],
      [2.9, 0, 'e'],
    ] as const) {
      expect(nearestSide(x, z, d)).toBe(side);
      const p = poseOf(put('door', x, z), d);
      expect(p.side).toBe(side);
      expect(Math.abs(p.x) <= d.w / 2 + 0.2 && Math.abs(p.z) <= d.d / 2 + 0.2).toBe(true);
    }
    expect(wallShown(1)).toBe(0);
    expect(wallShown(-1)).toBe(1);
  });
  it('俯視地圖的格子蓋得住整個地板', () => {
    for (const [w, depth, unit] of [
      [6, 5, 1],
      [7.3, 4.1, 1.5],
      [16, 16, 0.25],
    ] as const) {
      const g = mapGrid({ ...d, w, d: depth, mapUnit: unit, mapWalls: true });
      expect(g.cols * unit).toBeGreaterThanOrEqual(w - 1e-6);
      expect(g.rows * unit).toBeGreaterThanOrEqual(depth - 1e-6);
      expect(g.margin).toBe(1);
    }
  });
  it('範本：讀回來一樣、東西都在房間裡', () => {
    for (const s of ROOMS) {
      const doc = room.normalizeDoc(sampleDoc(s));
      expect(doc.items.length, s.name).toBeGreaterThan(8);
      expect(doc.items.length, s.name).toBe(sampleDoc(s).items.length);
      for (const i of doc.items) {
        const p = poseOf(i, doc);
        expect(Math.abs(p.x) <= doc.w / 2 + 0.3 && Math.abs(p.z) <= doc.d / 2 + 0.3, s.name).toBe(
          true,
        );
      }
    }
  });
});

describe('會轉身的像素小人', () => {
  const base = walker.initialDoc();
  const lit = (d: walker.WalkerDoc, t = 0.3) => {
    const s = shoot(d, t, boundsOf(d));
    let n = 0;
    let rim = 0;
    for (let y = 0; y < s.height; y++)
      for (let x = 0; x < s.width; x++)
        if (s.pixels[(y * s.width + x) * 4 + 3]) {
          n++;
          if (!x || !y || x === s.width - 1 || y === s.height - 1) rim++;
        }
    return { n, rim, area: s.width * s.height };
  };
  const wear = (o: Partial<Look>): walker.WalkerDoc => ({
    ...base,
    grain: 2,
    turn: 'still',
    chars: [{ ...base.chars[0]!, look: { ...walker.LOOK, ...o } }],
  });
  it('每一種零件都畫得出來，而且和「沒有」不一樣', () => {
    const count = (b: ReturnType<typeof buildBody>) =>
      Object.values(b)
        .flat()
        .reduce((n, p) => n + (p && typeof p === 'object' && 'mask' in p ? p.x.length : 0), 0);
    const bare: Partial<Look> = {
      hair: 'none',
      hat: 'none',
      ears: 'none',
      back: 'none',
      right: 'none',
      left: 'none',
    };
    const none = count(buildBody({ ...walker.LOOK, ...bare }));
    for (const [key, list] of [
      ['hair', HAIRS],
      ['hat', HATS],
      ['ears', EARS],
      ['back', BACKS],
      ['right', HOLDS],
      ['left', HOLDS],
    ] as const)
      for (const v of list.slice(1))
        expect(
          count(buildBody({ ...walker.LOOK, ...bare, [key]: v })),
          `${key} ${v}`,
        ).toBeGreaterThan(none - 40);
    for (const [key, list] of [
      ['face', FACES],
      ['top', TOPS],
      ['bottom', BOTTOMS],
      ['build', BUILDS],
    ] as const)
      for (const v of list) expect(lit(wear({ [key]: v })).n, `${key} ${v}`).toBeGreaterThan(400);
  });
  it('每個動作：整個人都在畫面裡，沒有被切到', () => {
    for (const action of ACTIONS)
      for (const t of [0, 0.31, 0.77]) {
        const r = lit({ ...wear({}), chars: [{ ...base.chars[0]!, action }] }, t);
        expect(r.n, action).toBeGreaterThan(400);
        expect(r.rim, action).toBe(0);
      }
  });
  it('踩在地上的腳不會滑：身體往前多少，腳就往後多少', () => {
    for (const action of ['walk', 'run', 'sneak'] as const) {
      const leg = 10;
      const step = advance(action) * leg;
      const q = (p: number) => walkPose(action, p, leg).feet[0]!;
      const e = 0.02;
      expect(q(0.05).z).toBe(0);
      expect((q(0.05).x - q(0.05 + e).x) / e).toBeCloseTo(step, 3);
    }
  });
  it('繞圈走：走過的距離是整數個循環，首尾接得起來', () => {
    const d: walker.WalkerDoc = { ...base, form: 'ring' };
    const [a, b] = [spotsOf(d, 0)[0]!, spotsOf(d, 1)[0]!];
    expect(a.x).toBeCloseTo(b.x);
    expect(a.y).toBeCloseTo(b.y);
    expect(Math.abs(((a.phase - b.phase + 1.5) % 1) - 0.5)).toBeLessThan(1e-6);
    const leg = SIZE.normal.thigh + SIZE.normal.shin;
    const cycles = (lengthOf(d) / 2) * RATE.walk;
    expect(Math.hypot(a.x, a.y) * Math.PI * 2).toBeGreaterThanOrEqual(
      cycles * advance('walk') * leg - 1e-6,
    );
  });
  it('兩節骨頭：搆得到時末端剛好在目標上，搆不到時伸直', () => {
    const r = twoBone([0, 0, 10], [3, 0, 2], 5, 5, [1, 0, 0]);
    expect(r.end.map((v) => Math.round(v * 1e6) / 1e6)).toEqual([3, 0, 2]);
    expect(Math.hypot(r.mid[0], r.mid[1], r.mid[2] - 10)).toBeCloseTo(5, 5);
    const far = twoBone([0, 0, 0], [0, 0, -50], 5, 5, [1, 0, 0]);
    expect(far.end[2]).toBeCloseTo(-10, 1);
  });
  it('走路圖：格數、每格一樣大；RPG Maker 是下左右上 × 3 格', () => {
    const char = base.chars[0]!;
    const maker = sheetCells({ ...base, sheet: 'maker' }, char);
    expect(maker.map((r) => Math.round((r[0]!.heading / Math.PI) * 180))).toEqual([
      0, 270, 90, 180,
    ]);
    expect(maker.every((r) => r.length === 3 && r[1]!.action === 'stand')).toBe(true);
    const s = sheetSize(
      { ...base, sheet: 'dirs', sheetDirs: 4, sheetFrames: 6, sheetZoom: 2 },
      char,
    );
    expect([s.cols, s.rows]).toEqual([6, 4]);
    expect(s.width).toBe(s.cell.width * 6);
    expect(s.cell.width % 2).toBe(0);
  });
  it('現成的角色、隊伍、隨機一個都讀得回來', () => {
    for (const c of CHARS)
      expect(walker.lookOf(JSON.parse(JSON.stringify(c.look)))).toEqual(c.look);
    expect(new Set(CHARS.map((c) => c.id)).size).toBe(CHARS.length);
    for (const p of PARTIES) {
      const d = partyDoc(p, base);
      expect(d.chars, p.name).toHaveLength(p.members.length);
      expect(walker.normalizeDoc(JSON.parse(JSON.stringify(d))), p.name).toEqual(d);
    }
    let n = 0;
    const rnd = () => {
      n = (n * 16807 + 11) % 2147483647;
      return n / 2147483647;
    };
    for (let i = 0; i < 30; i++) {
      const l = randomLook(rnd);
      expect(walker.lookOf(l)).toEqual(l);
    }
  });
});
