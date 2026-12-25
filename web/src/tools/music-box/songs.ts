/** 現成的曲子：全部是著作權已經過期的老曲子，旋律照記得的譜寫、伴奏是本站自己配的。 */
import { type Arp, accompany, beatsFor, chordOf, type Note, readScore, tidy } from './music';

export interface Song {
  id: string;
  name: string;
  /** 誰寫的 */
  by: string;
  bpm: number;
  bar: number;
  tune: string;
  /** 旋律整個移高幾個半音 */
  up?: number;
  /** 和弦名稱，各佔 per 拍 */
  chords?: string;
  per?: number;
  arp?: Arp;
  /** 弱起幾拍：和弦從這裡開始 */
  pickup?: number;
  /** 自己寫的其他聲部，用分號隔開 */
  low?: string;
  mood: '安靜' | '節慶' | '不安' | '古典';
}
const ELISE = 'E6:.5 D#6:.5 E6:.5 B5:.5 D6:.5 C6:.5';
const ELISE_L = 'A3:.5 E4:.5 A4:.5 _:1.5 | G#3:.5 E4:.5 G#4:.5 _:1.5 | A3:.5 E4:.5 A4:.5 _:1.5';
const JINGLE =
  'E5 E5 E5:2|E5 E5 E5:2|E5 G5 C5:1.5 D5:.5|E5:4|F5 F5 F5:1.5 F5:.5|F5 E5 E5 E5:.5 E5:.5|';
const SWAN =
  'F#5:2 B4:.5 C#5:.5 D5:.5 E5:.5|F#5:1.5 D5:.5 F#5:1.5 D5:.5|F#5:1.5 B4:.5 D5:.5 B4:.5 G4:.5 D5:.5|';
const trip = (a: string, n = 1) =>
  Array.from({ length: n }, () =>
    a
      .split(' ')
      .map((x) => `${x}:1/3`)
      .join(' '),
  ).join(' ');

export const SONGS: readonly Song[] = [
  {
    id: 'silent',
    name: '平安夜',
    by: '葛魯伯，1818',
    bpm: 84,
    bar: 3,
    mood: '節慶',
    tune: 'G5:1.5 A5:.5 G5|E5:3|G5:1.5 A5:.5 G5|E5:3|D6:2 D6|B5:3|C6:2 C6|G5:3|A5:2 A5|C6:1.5 B5:.5 A5|G5:1.5 A5:.5 G5|E5:3|A5:2 A5|C6:1.5 B5:.5 A5|G5:1.5 A5:.5 G5|E5:3|D6:2 D6|F6:1.5 D6:.5 B5|C6:3|E6:3|C6 G5 E5|G5:1.5 F5:.5 D5|C5:3|_:3',
    chords: 'C C C C G G C C F F C C F F C C G G C C C G C C',
    per: 3,
    arp: 'roll',
  },
  {
    id: 'twinkle',
    name: '小星星',
    by: '法國民謠',
    bpm: 96,
    bar: 4,
    mood: '安靜',
    tune: 'C5 C5 G5 G5|A5 A5 G5:2|F5 F5 E5 E5|D5 D5 C5:2|G5 G5 F5 F5|E5 E5 D5:2|G5 G5 F5 F5|E5 E5 D5:2|C5 C5 G5 G5|A5 A5 G5:2|F5 F5 E5 E5|D5 D5 C5:2',
    up: 12,
    chords: 'C C F C F C G C C F C G C F C G C C F C F C G C',
    per: 2,
    arp: 'alberti',
  },
  {
    id: 'lullaby',
    name: '搖籃曲',
    by: '布拉姆斯，1868',
    bpm: 80,
    bar: 3,
    mood: '安靜',
    pickup: 1,
    tune: 'E5:.5 E5:.5|G5:1.5 E5:.5 E5|G5:2 E5:.5 G5:.5|C6 B5:1.5 A5:.5|A5 G5 D5:.5 E5:.5|F5 D5 D5:.5 E5:.5|F5:2 D5:.5 F5:.5|B5:.5 A5:.5 G5 B5|C6:2 C5:.5 C5:.5|C6:2 A5:.5 F5:.5|G5:2 E5:.5 C5:.5|F5 G5 A5|G5:2 C5:.5 C5:.5|C6:2 A5:.5 F5:.5|G5:2 E5:.5 C5:.5|F5 E5 D5|C5:2',
    chords: 'C C C C G G G C F C G C F C G C',
    per: 3,
    arp: 'waltz',
  },
  {
    id: 'elise',
    name: '給愛麗絲',
    by: '貝多芬，1810',
    bpm: 132,
    bar: 3,
    mood: '古典',
    pickup: 1,
    tune: `E6:.5 D#6:.5|${ELISE}|A5 _:.5 C5:.5 E5:.5 A5:.5|B5 _:.5 E5:.5 G#5:.5 B5:.5|C6 _:.5 E5:.5 E6:.5 D#6:.5|${ELISE}|A5 _:.5 C5:.5 E5:.5 A5:.5|B5 _:.5 E5:.5 C6:.5 B5:.5|A5 _:.5 B5:.5 C6:.5 D6:.5|E6:1.5 G5:.5 F6:.5 E6:.5|D6:1.5 F5:.5 E6:.5 D6:.5|C6:1.5 E5:.5 D6:.5 C6:.5|B5 _:.5 E5:.5 E6:.5 _:.5|_:.5 E6:.5 E7:.5 _ D#6:.5|E6:.5 _ D#6:.5 E6:.5 D#6:.5|${ELISE}|A5 _:.5 C5:.5 E5:.5 A5:.5|B5 _:.5 E5:.5 G#5:.5 B5:.5|C6 _:.5 E5:.5 E6:.5 D#6:.5|${ELISE}|A5 _:.5 C5:.5 E5:.5 A5:.5|B5 _:.5 E5:.5 C6:.5 B5:.5|A5:2`,
    low: `_ | _:3 | ${ELISE_L} | _:3 | ${ELISE_L} | C4:.5 G4:.5 C5:.5 _:1.5 | G3:.5 G4:.5 B4:.5 _:1.5 | A3:.5 E4:.5 A4:.5 _:1.5 | G#3:.5 E4:.5 _:2 | _:3 | _:3 | _:3 | ${ELISE_L} | _:3 | ${ELISE_L}`,
  },
  {
    id: 'moonlight',
    name: '月光',
    by: '貝多芬，1801',
    bpm: 52,
    bar: 4,
    mood: '古典',
    tune: `_:16|_:3 G#5:.75 G#5:.25|G#5:3 G#5:.75 G#5:.25|G#5:2 A5:2|G#5:2 F#5 B5|E5:4`,
    low: [
      trip('G#4 C#5 E5', 8),
      trip('A4 C#5 E5', 2),
      trip('A4 D5 F#5', 2),
      trip('G#4 C5 F#5'),
      trip('G#4 C#5 E5'),
      trip('G#4 C#5 D#5'),
      trip('F#4 C5 D#5'),
      trip('E4 G#4 C#5'),
      trip('G#4 C#5 E5', 3),
      trip('G#4 D#5 F#5', 4),
      trip('G#4 C#5 E5', 2),
      trip('A4 C#5 F#5', 2),
      trip('G#4 B4 E5', 2),
      trip('A4 B4 D#5', 2),
      trip('G#4 B4 E5', 2),
      'E4+B4:2',
      ';C#4:4|B3:4|A3:2 F#3:2|G#3:2 G#3:2|C#4:4|C4:4|C#4:2 F#3:2|B3:2 B3:2|E4:4',
    ].join(' '),
  },
  {
    id: 'canon',
    name: '卡農',
    by: '帕海貝爾，約 1680',
    bpm: 108,
    bar: 4,
    mood: '古典',
    tune: 'F#6:2 E6:2|D6:2 C#6:2|B5:2 A5:2|B5:2 C#6:2|D5 F#5 A5 G5|F#5 D5 F#5 E5|D5 B4 D5 A5|G5 B5 A5 G5|F#5 D5 E5 C#6|D6 F#6 A6 A5|B5 G5 A5 F#5|D5 D6 D6:1.5 C#6:.5|A6 F#6:.5 G6:.5 A6 F#6:.5 G6:.5|A6:.5 A5:.5 B5:.5 C#6:.5 D6:.5 E6:.5 F#6:.5 G6:.5|F#6 D6:.5 E6:.5 F#6 F#5:.5 G5:.5|A5:.5 B5:.5 A5:.5 G5:.5 A5:.5 F#5:.5 G5:.5 A5:.5|G5 B5:.5 A5:.5 G5 F#5:.5 E5:.5|F#5:.5 E5:.5 D5:.5 E5:.5 F#5:.5 G5:.5 A5:.5 B5:.5|G5 B5:.5 A5:.5 B5 C#6:.5 D6:.5|A5:.5 B5:.5 C#6:.5 D6:.5 E6:.5 F#6:.5 G6:.5 A6:.5|F#6:4',
    chords: `${'D A Bm F#m G D G A '.repeat(5)}D D`,
    per: 2,
    arp: 'alberti',
  },
  {
    id: 'swan',
    name: '天鵝湖',
    by: '柴可夫斯基，1876',
    bpm: 84,
    bar: 4,
    mood: '古典',
    tune: `${SWAN}B4:2.5 E5:.5 D5:.5 C#5:.5|${SWAN}B4:4`,
    up: 12,
    chords: 'Bm Bm Bm Bm Bm G Bm F# Bm Bm Bm Bm Bm G Bm Bm',
    per: 2,
    arp: 'roll',
  },
  {
    id: 'gymno',
    name: '吉姆諾佩第第一號',
    by: '薩提，1888',
    bpm: 72,
    bar: 3,
    mood: '安靜',
    tune: '_:12|_ F#6 A6|G6 F#6 C#6|B5 C#6 D6|A5:3|F#5:3|_:9|_ F#6 A6|G6 F#6 C#6|B5 C#6 D6|A5:3|C#6:3|F#6:3|E5:3|_:3',
    low: 'G3 B3+D4+F#4:2|D4 A3+C#4+F#4:2|'.repeat(10),
  },
  {
    id: 'greensleeves',
    name: '綠袖子',
    by: '英格蘭民謠，16 世紀',
    bpm: 116,
    bar: 3,
    mood: '古典',
    pickup: 1,
    tune: 'A4|C5:2 D5|E5:1.5 F#5:.5 E5|D5:2 B4|G4:1.5 A4:.5 B4|C5:2 A4|A4:1.5 G#4:.5 A4|B4:2 G#4|E4:2 A4|C5:2 D5|E5:1.5 F#5:.5 E5|D5:2 B4|G4:1.5 A4:.5 B4|C5:1.5 B4:.5 A4|G#4:1.5 F#4:.5 G#4|A4:3|A4:3|G5:3|G5:1.5 F#5:.5 E5|D5:2 B4|G4:1.5 A4:.5 B4|C5:2 A4|A4:1.5 G#4:.5 A4|B4:2 G#4|E4:3|G5:3|G5:1.5 F#5:.5 E5|D5:2 B4|G4:1.5 A4:.5 B4|C5:1.5 B4:.5 A4|G#4:1.5 F#4:.5 G#4|A4:3|A4:2',
    up: 12,
    chords: 'Am Am G G Am Am E E Am Am G G Am E Am Am C C G G Am Am E E C C G G Am E Am Am',
    per: 3,
    arp: 'roll',
  },
  {
    id: 'ode',
    name: '快樂頌',
    by: '貝多芬，1824',
    bpm: 112,
    bar: 4,
    mood: '節慶',
    tune: 'E5 E5 F5 G5|G5 F5 E5 D5|C5 C5 D5 E5|E5:1.5 D5:.5 D5:2|E5 E5 F5 G5|G5 F5 E5 D5|C5 C5 D5 E5|D5:1.5 C5:.5 C5:2|D5 D5 E5 C5|D5 E5:.5 F5:.5 E5 C5|D5 E5:.5 F5:.5 E5 D5|C5 D5 G4:2|E5 E5 F5 G5|G5 F5 E5 D5|C5 C5 D5 E5|D5:1.5 C5:.5 C5:2',
    up: 12,
    chords: 'C C G G C C C G C C G G C C G C G C G C G E Am G C C G G C C G C',
    per: 2,
    arp: 'alberti',
  },
  {
    id: 'jingle',
    name: '聖誕鈴聲',
    by: '皮爾彭特，1857',
    bpm: 160,
    bar: 4,
    mood: '節慶',
    tune: `${JINGLE}E5 D5 D5 E5|D5:2 G5:2|${JINGLE}G5 G5 F5 D5|C5:4`,
    up: 12,
    chords: 'C C C C F C D G C C C C F C G C',
    per: 4,
    arp: 'alberti',
  },
  {
    id: 'auld',
    name: '友誼萬歲（驪歌）',
    by: '蘇格蘭民謠',
    bpm: 96,
    bar: 4,
    mood: '節慶',
    pickup: 1,
    tune: 'G4|C5:1.5 C5:.5 C5 E5|D5:1.5 C5:.5 D5 E5|C5:1.5 C5:.5 E5 G5|A5:3 A5|G5:1.5 E5:.5 E5 C5|D5:1.5 C5:.5 D5 E5|C5:1.5 A4:.5 A4 G4|C5:3 A5|G5:1.5 E5:.5 E5 C5|D5:1.5 C5:.5 D5 A5|G5:1.5 E5:.5 E5 G5|A5:3 C6|G5:1.5 E5:.5 E5 C5|D5:1.5 C5:.5 D5 E5|C5:1.5 A4:.5 A4 G4|C5:3',
    up: 12,
    chords: 'C G C F C G F C C G C F C G F C',
    per: 4,
    arp: 'alberti',
  },
  {
    id: 'birthday',
    name: '生日快樂',
    by: '希爾姊妹，1893',
    bpm: 104,
    bar: 3,
    mood: '節慶',
    pickup: 1,
    tune: 'G4:.75 G4:.25|A4 G4 C5|B4:2 G4:.75 G4:.25|A4 G4 D5|C5:2 G4:.75 G4:.25|G5 E5 C5|B4 A4 F5:.75 F5:.25|E5 C5 D5|C5:2',
    up: 12,
    chords: 'C G G C C F C C',
    per: 3,
    arp: 'waltz',
  },
  {
    id: 'london',
    name: '倫敦鐵橋',
    by: '英國童謠',
    bpm: 88,
    bar: 4,
    mood: '不安',
    tune: 'G5:1.5 A5:.5 G5 F5|E5 F5 G5:2|D5 E5 F5:2|E5 F5 G5:2|G5:1.5 A5:.5 G5 F5|E5 F5 G5:2|D5:2 G5:2|E5 C5:3',
    up: 12,
    chords: 'C C G C C C G C',
    per: 4,
    arp: 'sparse',
  },
  {
    id: 'dies',
    name: '震怒之日',
    by: '葛利果聖歌，13 世紀',
    bpm: 76,
    bar: 4,
    mood: '不安',
    tune: 'F5 E5 F5 D5|E5 C5 D5 D5|F5 F5 G5 F5|E5 D5 C5 E5|F5 E5 D5:2|_:4',
    up: 12,
    chords: 'Dm Dm Am Dm Dm Bb C Am F Dm Dm Dm',
    per: 2,
    arp: 'sparse',
  },
];

export interface Tune {
  title: string;
  bpm: number;
  bar: number;
  /** 弱起幾拍 */
  pickup: number;
  beats: number;
  notes: Note[];
}
export function songTune(s: Song): Tune {
  const pickup = s.pickup ?? 0;
  /* 弱起的曲子前面補空白，小節線才對得齊 */
  const ahead = pickup ? s.bar - pickup : 0;
  const lead = ahead * 12;
  const main = readScore(s.tune, s.up);
  const notes = main.notes.map((n) => ({ t: n.t + lead, p: n.p }));
  for (const part of s.low?.split(';') ?? [])
    notes.push(...readScore(part).notes.map((n) => ({ t: n.t + lead, p: n.p })));
  s.chords
    ?.trim()
    .split(/\s+/)
    .forEach((name, i) => {
      const per = s.per ?? s.bar;
      const from = (pickup ? s.bar : 0) + i * per;
      notes.push(...accompany(chordOf(name), from, per, s.arp ?? 'alberti'));
    });
  const list = tidy(notes);
  const whole = Math.ceil((ahead + main.beats - 1e-6) / s.bar) * s.bar;
  return {
    title: s.name,
    bpm: s.bpm,
    bar: s.bar,
    pickup,
    beats: Math.max(whole, beatsFor(list, s.bar)),
    notes: list,
  };
}
