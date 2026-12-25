/** 一鍵套用的東西：一整輪的姿勢（劇本）、配色（主題）、範例。 */
import type { AnimalId } from './animals';
import { ANIMALS } from './animals';
import { BACK_LIST, type BackId } from './backdrop';
import type { MoodId } from './face';
import { MOODS } from './face';
import type { Placed, Sticker, TextLook, Words } from './marks';
import { POSES } from './poses';
import { newAct, newBack, newCut, newDoll, outfit, SETS, type SetId, SHOT, wearOf } from './sets';
import { type FilterId, type LayoutId, MAX_CUTS, type PaperDoc } from './sheet';
import { STICKER_LIST, type StickerId } from './stickers';
import type { Act, CutDoc, DollDoc, Gaze, Grouping, Light, Shot } from './types';

/* ---------- 一輪的姿勢 ---------- */
interface Beat {
  /** 「姿勢:表情:視線」，一隻一個，用空白隔開；玩偶比較多就從頭輪 */
  do: string;
  shot?: Partial<Shot>;
  group?: Grouping;
}
export interface Script {
  label: string;
  note: string;
  beats: readonly [Beat, Beat, Beat, Beat, Beat, Beat];
}
const B = (what: string, shot?: Partial<Shot>, group?: Grouping): Beat => ({
  do: what,
  shot,
  group,
});
export const SCRIPT_LIST = {
  classic: {
    label: '經典款',
    note: '比耶、比心、捧臉、萬歲',
    beats: [
      B('peace:wink peace:happy'),
      B('heart:happy heart:calm'),
      B('cheeks:kiss cheek:tongue', { frame: 'half' }),
      B('banzai:laugh jump:happy'),
      B('wave:smile hips:smirk'),
      B('shy:shy bighug:happy'),
    ],
  },
  shy: {
    label: '從害羞到放開',
    note: '第一格很緊張，最後一格玩瘋了',
    beats: [
      B('stand:nervous shy:shy'),
      B('wave:smile peace:calm'),
      B('heart:happy cheek:wink', { frame: 'half' }),
      B('star:laugh jump:laugh'),
      B('d-hiphop:star d-cheer:laugh'),
      B('fall:dizzy lie:ko'),
    ],
  },
  silly: {
    label: '搞怪',
    note: '殭屍、倒立、嚇人、翻白眼',
    beats: [
      B('zombie:dizzy claws:fang'),
      B('handstand:tongue shrug:flat'),
      B('claws:rage eyes:shock'),
      B('fall:ko point:laugh'),
      B('hero:star run:shock'),
      B('roll:sleep sneak:smirk'),
    ],
  },
  friends: {
    label: '好朋友',
    note: '靠在一起、對看、抱抱',
    beats: [
      B('wave:happy:right wave:smile:left', { frame: 'half' }, 'close'),
      B('peace:wink peace:laugh', {}, 'close'),
      B('bighug:happy bighug:love', {}, 'close'),
      B('cheek:tongue mouth:happy', { frame: 'face' }, 'close'),
      B('banzai:laugh banzai:star', {}, 'close'),
      B('lean:closed stand:calm', { frame: 'half' }, 'close'),
    ],
  },
  close: {
    label: '大頭照',
    note: '四格都靠很近，看表情',
    beats: [
      B('stand:calm:camera stand:smile:camera', { frame: 'face' }, 'close'),
      B('cheeks:kiss cheeks:wink', { frame: 'face', roll: -5 }, 'close'),
      B('peek:wow peek:tongue', { frame: 'face', roll: 5 }, 'close'),
      B('mouth:laugh cheek:star', { frame: 'face' }, 'close'),
      B('think:pout think:smirk', { frame: 'face' }, 'close'),
      B('peaces:love heart:love', { frame: 'face' }, 'close'),
    ],
  },
  angles: {
    label: '各種角度',
    note: '從上面拍、從下面拍、廣角、回頭',
    beats: [
      B('wave:happy:camera peace:wink:camera', { pitch: 34, wide: true, frame: 'half' }),
      B('hips:smirk:camera arms:smirk:camera', { pitch: -9, yaw: -12 }),
      B('back:wink back:smile', { yaw: 0 }),
      B('peace:laugh:camera heart:happy:camera', { yaw: 30, roll: 7, frame: 'half' }),
      B('cheeks:wow:camera cheeks:kiss:camera', { pitch: 26, frame: 'face', wide: true }),
      B('side:calm:camera side:smile:camera', { yaw: -26 }),
    ],
  },
  dance: {
    label: '跳舞',
    note: '存成動圖時每一格都在跳',
    beats: [
      B('d-sway:happy d-bounce:laugh'),
      B('d-cheer:star d-hiphop:smirk'),
      B('d-twist:wink d-clap:happy'),
      B('d-jump:laugh d-spin:star'),
      B('d-beat:love d-beat:happy'),
      B('d-arms:happy d-step:tongue'),
    ],
  },
  cool: {
    label: '耍帥',
    note: '抱胸、敬禮、出拳、看旁邊',
    beats: [
      B('arms:smirk hips:flat', { yaw: -14 }),
      B('salute:calm point:smirk', { frame: 'half' }),
      B('punch:angry cast:fang', { pitch: -6 }),
      B('side:closed:right think:flat:left', { frame: 'half' }),
      B('hero:star hero:fang'),
      B('hips:fang arms:closed', { frame: 'face' }),
    ],
  },
  lazy: {
    label: '懶懶的',
    note: '坐著、趴著、打瞌睡',
    beats: [
      B('sit:calm sit:closed'),
      B('lie:smile lie:calm'),
      B('kneehug:sleep stretch:closed'),
      B('roll:sleep sit:tongue'),
      B('stretch:cry kneehug:pout'),
      B('sit:sleep lie:sleep'),
    ],
  },
  moods: {
    label: '喜怒哀樂',
    note: '一格一種心情',
    beats: [
      B('banzai:laugh peaces:happy', { frame: 'half' }),
      B('hips:angry arms:pout', { frame: 'half' }),
      B('eyes:cry kneehug:tear', { frame: 'half' }),
      B('cheeks:love heart:love', { frame: 'half' }),
      B('ears:shock cheek:nervous', { frame: 'half' }),
      B('stand:flat shrug:flat', { frame: 'half' }),
    ],
  },
  adventure: {
    label: '出發冒險',
    note: '集合、偷偷前進、開打、打贏',
    beats: [
      B('salute:smile wave:happy think:calm hips:fang'),
      B('sneak:nervous sneak:wow sneak:calm sneak:shock', { yaw: 24 }),
      B('cast:fang punch:angry punch:rage cast:star', { pitch: -4 }),
      B('banzai:laugh jump:star star:happy peace:wink'),
      B('fall:dizzy point:laugh shrug:tongue cheek:happy'),
      B('lie:sleep sit:closed roll:sleep sit:smile'),
    ],
  },
  walk: {
    label: '走進走出',
    note: '跑進來、站好、轉身、偷看',
    beats: [
      B('run:happy run:laugh', { yaw: 14 }),
      B('stand:smile stand:calm'),
      B('back:wink side:tongue'),
      B('peek:happy sneak:smirk', { frame: 'half' }),
      B('plane:laugh tiptoe:star'),
      B('bow:closed wave:happy'),
    ],
  },
} as const satisfies Record<string, Script>;
export type ScriptId = keyof typeof SCRIPT_LIST;
export const SCRIPTS = Object.keys(SCRIPT_LIST) as ScriptId[];

/** 照劇本擺；道具、背景、燈光留著 */
export function playScript(cuts: CutDoc[], id: ScriptId, dolls: number): void {
  const { beats } = SCRIPT_LIST[id] as Script;
  for (const [i, beat] of beats.entries()) {
    const cut = cuts[i];
    if (!cut) continue;
    const each = beat.do.split(' ');
    for (const [j, act] of cut.acts.entries()) {
      const [pose = 'stand', mood = 'calm', gaze = 'front'] = (
        each[j % each.length] as string
      ).split(':');
      Object.assign(act, {
        pose,
        mood: mood as MoodId,
        gaze: gaze as Gaze,
        turn: 0,
        x: 0,
        y: 0,
        z: 0,
        moment: 0.25,
        flip: j % 2 === 1,
      } satisfies Partial<Act>);
    }
    cut.shot = { ...SHOT, ...beat.shot };
    cut.group = beat.group ?? (dolls >= 3 ? 'rows' : 'row');
  }
}

/* ---------- 配色 ---------- */
export interface Theme {
  label: string;
  /** 相紙：背景編號:色:色 */
  paper: string;
  ink: string;
  cuts: readonly string[];
  light?: Light;
  filter?: FilterId;
  trim?: PaperDoc['trim'];
  trimInk?: string;
}
export const THEME_LIST = {
  pastel: {
    label: '粉彩',
    paper: 'plain:fff4f7',
    ink: '#e0708f',
    cuts: ['plain:cfe6fb', 'plain:ffdbe6', 'plain:fff0bf', 'plain:d5efd9'],
  },
  white: {
    label: '白框',
    paper: 'plain:ffffff',
    ink: '#4a3f4c',
    cuts: ['plain:f1ecf4', 'plain:e4eef6', 'plain:f8eee4', 'plain:eaf2ea'],
  },
  black: {
    label: '黑框',
    paper: 'plain:2f2a35',
    ink: '#fff6ee',
    cuts: ['plain:d9d3df', 'plain:e8dfd8', 'plain:d5dce4', 'plain:e6dbe2'],
    filter: 'film',
    trim: 'film',
    trimInk: '#fff6ee',
  },
  strawberry: {
    label: '草莓牛奶',
    paper: 'gingham:ffd3dd:fff6f8',
    ink: '#d9476b',
    cuts: ['dots:ffc3d2:ffffff', 'plain:fff0f3', 'hearts:ffb0c4:ffe3ea', 'plain:ffdfe7'],
    filter: 'peach',
    trim: 'stitch',
    trimInk: '#ffffff',
  },
  mint: {
    label: '薄荷巧克力',
    paper: 'plain:c9eee2',
    ink: '#6a4a40',
    cuts: ['check:b9e6d8:e9faf4', 'plain:f6ead9', 'dots:bfe9dc:ffffff', 'plain:e8d5c4'],
    filter: 'mint',
    trim: 'line',
    trimInk: '#6a4a40',
  },
  sky: {
    label: '晴天',
    paper: 'plain:bfe0f7',
    ink: '#3a78b0',
    cuts: ['sky', 'meadow', 'sea', 'sunset'],
    light: 'warm',
  },
  sakura: {
    label: '櫻花',
    paper: 'plain:ffe3ec',
    ink: '#d9648a',
    cuts: ['sakura', 'plain:ffeef3', 'sakura', 'fade:ffd2e0:fff6ee'],
    filter: 'milk',
  },
  candy: {
    label: '糖果店',
    paper: 'stripes:ffd9e6:fff6cf',
    ink: '#e85f8d',
    cuts: [
      'rays:ffd45e:fff0b0',
      'dots:a9d9f7:ffffff',
      'stars:ffb7d0:ffffff',
      'confetti:fff6e6:ff8fb0',
    ],
  },
  party: {
    label: '生日派對',
    paper: 'confetti:fff8ea:ff8fb0',
    ink: '#e2655f',
    cuts: ['party', 'confetti:ffeef4:ff8fb0', 'party', 'rays:ffc9d9:fff0f5'],
    light: 'warm',
  },
  night: {
    label: '夜空',
    paper: 'stars:3b3a68:ffe58f',
    ink: '#ffe9a8',
    cuts: ['night', 'fade:4c4a86:c08ec9', 'night', 'fade:35346a:7d79c4'],
    light: 'night',
    trim: 'line',
    trimInk: '#ffe9a8',
  },
  neon: {
    label: '霓虹',
    paper: 'plain:2b2342',
    ink: '#ff8ad0',
    cuts: ['neon', 'stage', 'neon', 'stage'],
    light: 'neon',
    trim: 'line',
    trimInk: '#6fe6ff',
  },
  library: {
    label: '圖書館',
    paper: 'plain:efe2cc',
    ink: '#6e4f38',
    cuts: ['library', 'plain:d8c3a2', 'library', 'plain:c9b08c'],
    light: 'warm',
    filter: 'retro',
    trim: 'line',
    trimInk: '#a98356',
  },
  castle: {
    label: '城堡',
    paper: 'argyle:d6cbef:f3eefc',
    ink: '#5a4a86',
    cuts: ['castle', 'curtain', 'castle', 'curtain'],
    trim: 'line',
    trimInk: '#e9bd55',
  },
  xmas: {
    label: '聖誕節',
    paper: 'snow:c8404b:ffffff',
    ink: '#b52f3c',
    cuts: ['xmas', 'snow', 'xmas', 'snow'],
    light: 'warm',
    trim: 'line',
    trimInk: '#ffe08a',
  },
  halloween: {
    label: '萬聖節',
    paper: 'plain:f2954a',
    ink: '#4a2f5a',
    cuts: ['halloween', 'plain:c3a8e8', 'halloween', 'plain:ffc98a'],
    trim: 'stitch',
    trimInk: '#4a2f5a',
  },
  cafe: {
    label: '咖啡廳',
    paper: 'check:f3e4d2:fffaf2',
    ink: '#8a5a44',
    cuts: ['cafe', 'bedroom', 'cafe', 'plain:f0dcc6'],
    light: 'warm',
    filter: 'milk',
  },
} as const satisfies Record<string, Theme>;
export type ThemeId = keyof typeof THEME_LIST;
export const THEMES = Object.keys(THEME_LIST) as ThemeId[];
/** 「編號:色:色」→ 背景；沒有這個編號就用單色 */
export function backOf(code: string): CutDoc['back'] {
  const [id = 'plain', a, b] = code.split(':');
  const real = (id === 'gingham' ? 'check' : id === 'argyle' ? 'checker' : id) as BackId;
  return newBack(real in BACK_LIST ? real : 'plain', a && `#${a}`, b && `#${b}`);
}
export function wearTheme(d: { cuts: CutDoc[]; paper: PaperDoc }, id: ThemeId): void {
  const t: Theme = THEME_LIST[id];
  d.paper.back = backOf(t.paper);
  d.paper.ink = t.ink;
  d.paper.filter = t.filter ?? 'none';
  d.paper.trim = t.trim ?? 'none';
  d.paper.trimInk = t.trimInk ?? '#ffffff';
  for (const [i, cut] of d.cuts.entries()) {
    cut.back = backOf(t.cuts[i % t.cuts.length] as string);
    cut.light = t.light ?? 'soft';
  }
}
export const newPaper = (): PaperDoc => ({
  layout: 'strip4',
  back: newBack('plain', '#fff4f7'),
  shape: 'round',
  corner: 10,
  thick: 0,
  trim: 'none',
  trimInk: '#ffffff',
  filter: 'none',
  caption: '',
  note: '',
  ink: '#e0708f',
  size: 1,
});

/* ---------- 貼紙 ---------- */
export const newId = (): string => Math.random().toString(36).slice(2, 10);
const place = (
  on: number,
  x: number,
  y: number,
  size: number,
  turn: number,
  c: string,
  id = newId(),
): Placed & { id: string } => ({ id, on, x, y, size, turn, flip: false, c });
export const sticker = (
  pic: StickerId,
  on = -1,
  x = 0,
  y = 0,
  size = 220,
  turn = 0,
  c?: string,
): Sticker => ({
  kind: 'pic',
  pic,
  image: null,
  ...place(on, x, y, size, turn, c ?? STICKER_LIST[pic].c),
});
export const phrase = (
  text: string,
  look: TextLook,
  c: string,
  on = -1,
  x = 0,
  y = 0,
  size = 90,
  turn = 0,
): Words => ({
  kind: 'text',
  text,
  look,
  ...place(on, x, y, size, turn, c),
});

/* ---------- 範例 ---------- */
export interface BoothContent {
  dolls: DollDoc[];
  cuts: CutDoc[];
  paper: PaperDoc;
  marks: (Sticker | Words)[];
}
interface Sample {
  label: string;
  /** 動物:造型:名字 */
  who: readonly string[];
  script: ScriptId;
  theme: ThemeId;
  layout: LayoutId;
  caption: string;
  note?: string;
  marks?: () => (Sticker | Words)[];
  /** 道具：每隻一個；空白＝不拿 */
  tweak?: (d: BoothContent) => void;
}
export const SAMPLE_LIST = {
  friends: {
    label: '最好的朋友',
    who: ['rabbit:sailor:奶油', 'bear:casual:可可'],
    script: 'classic',
    theme: 'pastel',
    layout: 'strip4',
    caption: '最好的朋友',
    note: '2026.12.25',
    marks: () => [
      sticker('bow', 0, -395, -245, 190, -14),
      sticker('hearts', 1, 385, -250, 190, 10),
      sticker('sparkle', 2, -390, 200, 170, 0),
      sticker('flower', 3, 390, 235, 180, 12),
      sticker('heart', 3, -400, -240, 130, -12, '#ff8fab'),
    ],
  },
  table: {
    label: '跑團小隊',
    who: ['fox:ranger:阿楓', 'bear:knight:大福', 'rabbit:wizard:米米', 'cat:cleric:小白'],
    script: 'adventure',
    theme: 'castle',
    layout: 'grid4',
    caption: '第一次冒險成功！',
    note: '新手冒險者小隊',
    marks: () => [
      sticker('d20', 0, -380, -520, 210, -10),
      sticker('sword', 2, 390, -540, 190, 8),
      phrase('大成功！', 'hollow', '#e2574c', 3, 190, -570, 120, -5),
      sticker('crown', -1, 400, 620, 120, 14),
    ],
  },
  detective: {
    label: '偵探與助手',
    who: ['shiba:detective:柴探長', 'hamster:reporter:小栗'],
    script: 'walk',
    theme: 'library',
    layout: 'strip4',
    caption: '洋館事件',
    note: '結案紀念',
    marks: () => [
      sticker('ask', 0, 390, -230, 170, 12),
      sticker('bang', 3, -390, -220, 170, -8),
      sticker('camera', 1, -390, 230, 170, -10, '#d9b48f'),
    ],
  },
  idol: {
    label: '偶像初舞台',
    who: ['cat:idol:奈奈'],
    script: 'dance',
    theme: 'neon',
    layout: 'strip3',
    caption: 'NANA',
    note: '第一次演唱會',
    marks: () => [
      sticker('note', 0, 380, -330, 190, 12, '#ff8ad0'),
      sticker('twinkle', 1, -330, -330, 260),
      sticker('star', 2, 380, 330, 190, 14),
    ],
  },
  xmas: {
    label: '聖誕快樂',
    who: ['deer:santagirl:', 'polar:santa:', 'penguin:winter:'],
    script: 'friends',
    theme: 'xmas',
    layout: 'grid4',
    caption: '聖誕快樂',
    marks: () => [
      sticker('bow', -1, -470, -720, 210, -18, '#e2574c'),
      sticker('star', -1, 465, 640, 130, 12),
      sticker('candy', -1, -440, 640, 130, -10, '#e2574c'),
    ],
  },
  tea: {
    label: '下午茶',
    who: ['sheep:maid:莓莓', 'mouse:butler:起司'],
    script: 'shy',
    theme: 'strawberry',
    layout: 'big',
    caption: '歡迎光臨',
    marks: () => [
      sticker('strawberry', 0, -430, -380, 170, -12),
      sticker('cake', 0, 425, 390, 170, 8),
      sticker('hearts', -1, 440, 660, 130, 12),
    ],
  },
  party: {
    label: '生日快樂',
    who: ['chick:birthday:啾啾', 'duck:party:', 'frog:rain:'],
    script: 'friends',
    theme: 'party',
    layout: 'square4',
    caption: '生日快樂！',
    marks: () => [
      sticker('cake', -1, -410, 380, 150, -10),
      sticker('candy', -1, 415, 385, 140, 14),
    ],
  },
  polaroid: {
    label: '夏日祭典',
    who: ['tabby:yukata:', 'panda:kimono:'],
    script: 'friends',
    theme: 'night',
    layout: 'polaroid',
    caption: '夏天的約定',
    marks: () => [
      sticker('sparkle', 0, 390, -380, 190, 0),
      phrase('好開心', 'bubble', '#e2655f', 0, -330, -390, 74, -6),
    ],
  },
  solo: {
    label: '手機桌布',
    who: ['axolotl:magical:'],
    script: 'classic',
    theme: 'candy',
    layout: 'phone',
    caption: '今天也很可愛',
    marks: () => [
      sticker('heartface', -1, -330, -620, 200, -12),
      sticker('sparkle', -1, 340, -500, 210, 0),
      sticker('rainbow', -1, 300, 560, 220, 8),
    ],
  },
} as const satisfies Record<string, Sample>;
export type SampleId = keyof typeof SAMPLE_LIST;
export const SAMPLES = Object.keys(SAMPLE_LIST) as SampleId[];

/** 幾隻玩偶、還沒擺姿勢的六格 */
export function blankCuts(props: readonly Act['prop'][]): CutDoc[] {
  return Array.from({ length: MAX_CUTS }, () =>
    newCut(
      Array.from({ length: 4 }, (_, j) => newAct('stand', 'calm', { prop: props[j] ?? null })),
      newBack('plain'),
    ),
  );
}
export function makeSample(id: SampleId): BoothContent {
  const s: Sample = SAMPLE_LIST[id];
  const props: Act['prop'][] = [];
  const dolls = s.who.map((code) => {
    const [animal, set = '', name = ''] = code.split(':');
    const d = newDoll(animal as AnimalId, name);
    if (set in Object.fromEntries(SETS.map((v) => [v, 1]))) {
      const o = outfit(set as SetId);
      d.wear = o.wear;
      props.push(o.prop);
    } else {
      d.wear.head = wearOf('head', 'party');
      d.wear.top = wearOf('top', 'tee');
      props.push(null);
    }
    return d;
  });
  /* 道具只拿單數格，比較看得到手的動作 */
  const cuts = blankCuts(props);
  playScript(cuts, s.script, dolls.length);
  for (const [i, c] of cuts.entries()) if (i % 2) for (const a of c.acts) a.prop = null;
  const out: BoothContent = {
    dolls,
    cuts,
    paper: { ...newPaper(), layout: s.layout, caption: s.caption, note: s.note ?? '' },
    marks: s.marks?.() ?? [],
  };
  wearTheme(out, s.theme);
  s.tweak?.(out);
  return out;
}

/* ---------- 隨機 ---------- */
const pick = <T>(list: readonly T[], r: () => number): T =>
  list[Math.floor(r() * list.length)] as T;
export function rollDoll(r: () => number = Math.random): { doll: DollDoc; prop: Act['prop'] } {
  const doll = newDoll(pick(ANIMALS, r));
  const o = outfit(pick(SETS, r));
  doll.wear = o.wear;
  return { doll, prop: o.prop };
}
/** 每一格隨機一個姿勢與表情（開拍時的「隨機」也用這個） */
export function rollPoses(cuts: CutDoc[], r: () => number = Math.random): void {
  const poses = POSES.filter((p) => p !== 'stand' && p !== 'handstand');
  const moods = MOODS.filter((m) => m !== 'ko' && m !== 'cry' && m !== 'rage');
  const used = new Set<string>();
  for (const c of cuts) {
    c.shot = {
      ...SHOT,
      frame: r() < 0.55 ? 'full' : r() < 0.6 ? 'half' : 'face',
      roll: r() < 0.25 ? Math.round((r() - 0.5) * 14) : 0,
    };
    for (const a of c.acts) {
      let pose = pick(poses, r);
      for (let i = 0; i < 4 && used.has(pose); i++) pose = pick(poses, r);
      used.add(pose);
      Object.assign(a, {
        pose,
        mood: pick(moods, r),
        gaze: r() < 0.6 ? 'front' : 'camera',
        flip: r() < 0.5,
        turn: 0,
        x: 0,
        y: 0,
        z: 0,
      } satisfies Partial<Act>);
    }
  }
}
