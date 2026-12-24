/** 影片交件檢查：切鏡頭、挑可疑的地方、響度、檔名、規格、檢查表、匯出、讀檔整理 */
import { describe, expect, it } from 'vitest';
import {
  checkSpec,
  type FileFacts,
  GROUPS,
  KITS,
  kitItems,
  PRESET,
  PRESETS,
} from '../../src/tools/video-check/checks';
import { type Code, lookAtPicture, lookAtSound } from '../../src/tools/video-check/findings';
import { LoudnessMeter } from '../../src/tools/video-check/loudness';
import { type Measures, Meter } from '../../src/tools/video-check/measure';
import {
  initialDoc,
  MAX_NOTES,
  type Note,
  normalize,
  type Video,
} from '../../src/tools/video-check/model';
import { checkNames } from '../../src/tools/video-check/names';
import { blankPages, notesCsv, notesSrt, notesText } from '../../src/tools/video-check/report';
import { findCuts, guessScenes, middleOf, statsOf } from '../../src/tools/video-check/shots';
import { itemStatus, verdictOf } from '../../src/tools/video-check/status';
import { FINDING } from '../../src/tools/video-check/strings';

type Rgb = [number, number, number];
interface Paint {
  back: Rgb;
  front?: Rgb;
  /** 方塊的左邊（0～96） */
  x?: number;
}
const FPS = 24;
/** 96 × 54 的假影片：一格一個底色加一個方塊；times 沒給就是固定 24 格 */
function film(frames: Paint[], times?: number[]): Measures {
  const m = new Meter(96, 54);
  for (const [i, f] of frames.entries()) {
    const px = new Uint8ClampedArray(96 * 54 * 4);
    for (let y = 0; y < 54; y++)
      for (let x = 0; x < 96; x++) {
        const at = f.x ?? -1000;
        const on = f.front && y > 15 && y < 40 && x >= at && x < at + 20;
        /* 邊緣有小數位置時照蓋到多少混色，慢慢移動也看得出來 */
        const cover = on ? 1 : f.front && y > 15 && y < 40 && x + 1 > at && x < at ? x + 1 - at : 0;
        for (let k = 0; k < 3; k++)
          px[(y * 96 + x) * 4 + k] = f.back[k]! * (1 - cover) + (f.front?.[k] ?? 0) * cover;
        px[(y * 96 + x) * 4 + 3] = 255;
      }
    m.add(px, times?.[i] ?? i / FPS);
  }
  return m.finish((times?.at(-1) ?? (frames.length - 1) / FPS) + 1 / FPS);
}
const NIGHT: Rgb = [30, 50, 90];
const LAMP: Rgb = [240, 220, 170];
const RUST: Rgb = [150, 80, 40];
const move = (n: number, back: Rgb = NIGHT, from = 5, step = 1.2): Paint[] =>
  Array.from({ length: n }, (_, i) => ({ back, front: LAMP, x: from + i * step }));
const blackout = (n: number): Paint[] => Array.from({ length: n }, () => ({ back: [0, 0, 0] }));

function look(m: Measures, sense = 6) {
  const cuts = findCuts(m, sense);
  const parts = cuts.map((from, i) => ({ from, to: cuts[i + 1] ?? m.count }));
  const stats = parts.map((p) => statsOf(m, p.from, p.to));
  const scenes = guessScenes(m, cuts);
  const shots = parts.map((p, i) => ({
    ...p,
    ...stats[i]!,
    start: m.times[p.from]!,
    end: p.to < m.count ? m.times[p.to]! : m.end,
    scene: scenes[i]!,
  }));
  return { cuts, list: lookAtPicture(m, shots, sense) };
}
const codes = (m: Measures): Code[] => look(m).list.map((f) => f.code);

describe('切鏡頭', () => {
  it('換畫面就切，方塊走動不切', () => {
    expect(findCuts(film([...move(30), ...move(30, RUST), ...move(20)]), 6)).toEqual([0, 30, 60]);
    expect(findCuts(film(move(60)), 10)).toEqual([0]);
  });
  it('閃一兩格又回來不算換鏡頭，列成「閃一格」', () => {
    for (const n of [1, 2]) {
      const a = move(48);
      for (let i = 0; i < n; i++) a[24 + i] = { back: [220, 30, 30] };
      const { cuts, list } = look(film(a));
      expect(cuts).toEqual([0]);
      expect(list.map((f) => [f.code, f.value])).toEqual([['flash', n]]);
      expect(list[0]!.start).toBeCloseTo(1);
    }
  });
  it('代表的那一格避開閃一下的地方', () => {
    const a = move(49);
    a[24] = { back: [220, 30, 30] };
    const m = film(a);
    expect(Math.abs(middleOf(m, 0, 49) - 24)).toBeGreaterThan(1);
    expect(middleOf(film(move(49)), 0, 49)).toBe(24);
  });
  it('回到同一個地方算同一場', () => {
    const m = film([...move(24), ...move(24, RUST), ...move(24)]);
    const s = guessScenes(m, findCuts(m, 6));
    expect(s[0]).toBe(s[2]);
    expect(s[1]).not.toBe(s[0]);
  });
});

describe('畫面', () => {
  it('正常走動的影片什麼都不挑', () => {
    expect(codes(film(move(60)))).toEqual([]);
  });
  it('全黑與太短的鏡頭；黑的那一段不再說一次太短', () => {
    const { list } = look(film([...move(30), ...blackout(5), ...move(30, RUST)]));
    expect(list.map((f) => [f.code, f.level])).toEqual([['black', 'warning']]);
    expect(list[0]!.value).toBe(5);
    expect(codes(film([...move(30), ...move(6, RUST), ...move(30)]))).toContain('short');
  });
  it('停住：中間凍結的那一段；慢慢移動的不算', () => {
    const a = move(30);
    const { list } = look(film([...a, ...Array(20).fill(a.at(-1)), ...move(20, NIGHT, 41)]));
    expect(list.map((f) => f.code)).toEqual(['freeze']);
    expect(list[0]!.start).toBeCloseTo(29 / FPS);
    expect(codes(film(move(96, NIGHT, 5, 0.25)))).toEqual([]);
  });
  it('整個鏡頭都沒有動', () => {
    expect(codes(film(Array(60).fill({ back: NIGHT, front: LAMP, x: 30 })))).toEqual(['still']);
  });
  it('重複一格是卡一下；隔一格就重複是本來就比較少格', () => {
    const a = move(48);
    a[20] = a[19]!;
    const one = look(film(a)).list;
    expect(one.map((f) => [f.code, f.value])).toEqual([['stutter', 1]]);
    const twos = look(film(move(60).map((_, i) => move(60)[i - (i % 2)]!))).list;
    expect(twos.map((f) => [f.code, f.value])).toEqual([['repeat', 12]]);
  });
  it('擺動到盡頭慢下來不算卡住', () => {
    const swing = Array.from({ length: 96 }, (_, i) => ({
      back: NIGHT,
      front: LAMP,
      x: 38 + 14 * Math.sin((i / FPS) * 4),
    }));
    expect(codes(film(swing))).toEqual([]);
  });
  it('少格：時間中間空了一段', () => {
    const at = Array.from({ length: 48 }, (_, i) => (i + (i >= 20 ? 3 : 0)) / FPS);
    const { list } = look(film(move(48, NIGHT, 5, 0.9), at));
    expect(list.filter((f) => f.code === 'gap').map((f) => f.value)).toEqual([3]);
  });
  it('突然跳一下', () => {
    const a = [...move(30, NIGHT, 5, 0.3), ...move(30, NIGHT, 60, 0.3)];
    const { list } = look(film(a), 1);
    expect(list.map((f) => f.code)).toEqual(['jump']);
    expect(list[0]!.start).toBeCloseTo(30 / FPS);
  });
  it('一秒閃三次以上', () => {
    const a = Array.from({ length: 48 }, (_, i): Paint => {
      const on = Math.floor(i / 3) % 2;
      return { back: on ? [200, 200, 200] : [60, 60, 60] };
    });
    expect(codes(film(a))).toContain('strobe');
    expect(codes(film(move(48)))).not.toContain('strobe');
  });
  it('死白、死黑、上下黑邊', () => {
    const pale: Paint[] = move(40).map((f) => ({ ...f, back: [255, 255, 255], front: RUST }));
    expect(codes(film(pale))).toContain('bright');
    const m = new Meter(96, 54);
    for (let i = 0; i < 30; i++) {
      const px = new Uint8ClampedArray(96 * 54 * 4).fill(255);
      for (let y = 0; y < 54; y++)
        for (let x = 0; x < 96; x++)
          px.set(y < 7 || y > 46 ? [0, 0, 0] : [80 + ((x + i) % 60), 90, 120], (y * 96 + x) * 4);
      m.add(px, i / FPS);
    }
    expect(codes(m.finish(30 / FPS))).toContain('bars');
  });
});

describe('聲音', () => {
  const RATE = 48000;
  const tone = (seconds: number, amp: (t: number) => number, sides: [number, number] = [1, 1]) => {
    const n = Math.round(seconds * RATE);
    const data = sides.map((k) =>
      Float32Array.from({ length: n }, (_, i) => {
        const t = i / RATE;
        return Math.max(-1, Math.min(1, k * amp(t) * Math.sin(2 * Math.PI * 1000 * t)));
      }),
    );
    const meter = new LoudnessMeter(RATE, 2);
    for (let i = 0; i < n; i += 4096)
      meter.add(
        data.map((d) => d.subarray(i, i + 4096)),
        Math.min(4096, n - i),
      );
    return meter.finish();
  };
  it('響度照 BS.1770：左右都是 −20 dB 的 1 kHz 正弦波約 −20 LUFS', () => {
    const s = tone(5, () => 0.1);
    expect(s.lufs).toBeGreaterThan(-20.4);
    expect(s.lufs).toBeLessThan(-19.6);
    expect(s.peak).toBeCloseTo(-20, 1);
    expect(lookAtSound(s, 5)).toEqual([]);
  });
  it('中間沒聲音、破音、只有一邊、太小聲、和影片不一樣長', () => {
    const found = (s: ReturnType<typeof tone>, end: number) =>
      lookAtSound(s, end).map((f) => f.code);
    const gap = lookAtSound(
      tone(8, (t) => (t < 2 || t > 5 ? 0.15 : 0)),
      8,
    );
    expect(gap.map((f) => f.code)).toEqual(['silence']);
    expect(gap[0]!.start).toBeCloseTo(2, 0);
    expect(gap[0]!.value).toBeCloseTo(3, 0);
    expect(
      found(
        tone(3, (t) => (t > 1 && t < 1.4 ? 6 : 0.1)),
        3,
      ),
    ).toContain('clip');
    expect(
      found(
        tone(3, () => 0.2, [1, 0]),
        3,
      ),
    ).toEqual(['oneside']);
    expect(
      found(
        tone(3, () => 0.02),
        3,
      ),
    ).toEqual(['quiet']);
    expect(
      found(
        tone(3, () => 0.9),
        3,
      ),
    ).toEqual(['loud']);
    expect(
      found(
        tone(3, () => 0),
        3,
      ),
    ).toEqual(['silence']);
    expect(
      found(
        tone(3, () => 0.15),
        4,
      ),
    ).toEqual(['length']);
  });
});

describe('檔名與規格', () => {
  const kinds = (names: string[], pattern = '') => checkNames(names, pattern).map((p) => p.kind);
  it('照格式找跳號、重複、不合的', () => {
    const p = '霧港_ep##_c###_v#';
    const name = (c: number, v = 1) => `霧港_ep01_c${String(c).padStart(3, '0')}_v${v}.mp4`;
    expect(checkNames([name(1), name(2), name(3)], p)).toEqual([]);
    expect(checkNames([name(1), name(4)], p)).toEqual([{ kind: 'missing', numbers: [2, 3] }]);
    expect(checkNames([name(1), name(1, 2)], p)).toEqual([
      { kind: 'same', files: [name(1), name(1, 2)], number: 1 },
    ]);
    expect(kinds(['霧港_01.mp4'], p)).toEqual(['pattern']);
    expect(kinds(['第3話 final.mp4'])).toEqual(expect.arrayContaining(['space', 'leftover']));
    expect(kinds(['cut_０１.mp4'])).toEqual(['letters']);
  });
  const facts: FileFacts = {
    name: 'a.mp4',
    size: 5e6,
    width: 1080,
    height: 1920,
    seconds: 30,
    fps: 30,
    even: true,
    sound: true,
    loop: 0.01,
    clear: 0,
  };
  it('比例、尺寸、長度、大小、格式、透明', () => {
    const keys = (f: Partial<FileFacts>, s = PRESET.tall.spec) =>
      checkSpec({ ...facts, ...f }, s).map((p) => p.key);
    expect(keys({})).toEqual([]);
    expect(keys({ width: 1920, height: 1080 })).toContain('ratio');
    expect(keys({ width: 720, height: 1280 }, { ...PRESET.tall.spec, ratioOnly: false })).toContain(
      'size',
    );
    expect(keys({}, { ...PRESET.tall.spec, maxSeconds: 20, maxMB: 1, alpha: true })).toEqual(
      expect.arrayContaining(['seconds', 'weight', 'alpha']),
    );
    expect(keys({ name: 'a.avi' })).toContain('format');
    for (const p of PRESETS) expect(PRESET[p].label).not.toBe('');
  });
});

const note = (n: Partial<Note>): Note => ({
  id: 'n1',
  time: 1.5,
  item: 'x',
  text: '',
  must: true,
  done: false,
  box: null,
  frame: null,
  version: 1,
  ...n,
});
const video = (v: Partial<Video> = {}): Video => ({
  id: 'v1',
  name: 'c001.mp4',
  size: 5e6,
  version: 1,
  info: {
    width: 1920,
    height: 1080,
    seconds: 6,
    fps: 24,
    even: true,
    codec: 'avc',
    sound: 'aac',
    loop: 0.5,
    clear: 0,
    rough: false,
  },
  loud: null,
  shots: [],
  findings: [],
  notes: [],
  checks: {},
  ...v,
});

describe('檢查表', () => {
  it('三套都有項目，編號不重複，每一種可疑的地方都有項目收', () => {
    const all = new Map<string, string>();
    for (const kit of KITS) {
      const items = kitItems(kit);
      expect(items.length).toBeGreaterThan(15);
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
      for (const i of items) {
        expect(GROUPS).toContain(i.group);
        all.set(i.id, i.text);
      }
    }
    const covered = new Set(kitItems('film').flatMap((i) => i.codes));
    expect((Object.keys(FINDING) as Code[]).filter((c) => !covered.has(c))).toEqual([]);
  });
  it('機器看得出來的自動過關，有要改的就不能交，全部看過才可以交', () => {
    const doc = initialDoc();
    const v = video();
    const names = doc.items.find((i) => i.machine === 'names')!;
    const state = (id: string, x = v) => itemStatus(doc, x).find((s) => s.item.id === id)?.state;
    doc.videos = [v];
    expect(state(names.id)).toBe('auto');
    expect(verdictOf(doc, v).ready).toBe(false);
    for (const i of doc.items) v.checks[i.id] = 'ok';
    expect(verdictOf(doc, v)).toMatchObject({ ready: true, left: 0, look: 0 });
    v.notes = [note({ item: names.id })];
    expect(state(names.id)).toBe('bad');
    expect(verdictOf(doc, v)).toMatchObject({ ready: false, must: 1 });
    v.notes[0]!.must = false;
    expect(verdictOf(doc, v)).toMatchObject({ ready: true, maybe: 1 });
  });
});

describe('匯出', () => {
  const doc = initialDoc();
  const item = doc.items[0]!;
  const v = video({
    notes: [
      note({ item: item.id, text: '帽子要一樣\n=1+1' }),
      note({ id: 'n2', time: 2, item: '', text: '=SUM(A1)', must: false }),
      note({ id: 'n3', time: 65.25, done: true }),
    ],
  });
  doc.videos = [v];
  it('文字清單可以帶或不帶改好了的', () => {
    const t = notesText(doc, [v], false);
    expect(t).toContain('要改 2 個地方');
    expect(t).toContain(`0:01.50（第 1 個鏡頭）${item.text}`);
    expect(t).toContain('〔可以的話〕其他');
    expect(notesText(doc, [v], true)).toContain('1:05.25（第 1 個鏡頭）〔改好了〕');
  });
  it('CSV：開頭是等號的不會變成算式', () => {
    const rows = notesCsv(doc, [v]).split('\r\n');
    expect(rows).toHaveLength(5);
    expect(rows[2]).toContain(`"'=SUM(A1)"`);
  });
  it('字幕檔：時間格式、不蓋到下一句', () => {
    const srt = notesSrt(doc, v);
    expect(srt).toContain('1\n00:00:01,500 --> 00:00:02,000\n');
    expect(srt).toContain('2\n00:00:02,000 --> 00:00:04,500\n');
    expect(srt).not.toContain('改好了');
  });
  it('現成的檢查表都放得進一張 A4', () => {
    for (const kit of KITS)
      expect([kit, blankPages({ ...initialDoc(), items: kitItems(kit) }).length]).toEqual([kit, 1]);
  });
});

describe('讀檔整理', () => {
  it('存了讀回來一樣', () => {
    const d = initialDoc();
    d.title = '霧港夜行';
    d.videos = [video({ notes: [note({ item: d.items[0]!.id, box: [0.1, 0.2, 0.3, 0.4] })] })];
    d.current = 'v1';
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it('亂七八糟的內容也讀得起來', () => {
    for (const raw of [null, 3, [], { videos: 5, items: 'x', spec: [] }, { videos: [null, {}] }])
      expect(() => normalize(raw)).not.toThrow();
    const many = normalize({
      sense: 99,
      videos: [
        {
          ...video(),
          notes: Array.from({ length: MAX_NOTES + 9 }, (_, i) => note({ id: `n${i}` })),
        },
      ],
    });
    expect(many.sense).toBe(10);
    expect(many.videos[0]!.notes).toHaveLength(MAX_NOTES);
  });
});
