/** 密碼與符號謎題的文件：密碼的設定、版面、讀回時的整理、範例（範例的明文是本站寫的） */
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { CIPHERS, type CipherId, type CipherParams, NUMBER_MODES } from './ciphers';

export const TOOL_ID = 'cipher-maker';
export const PLAIN_MAX = 600;

export const FONTS = ['sans', 'serif', 'mono'] as const;
export const FRAMES = ['none', 'line', 'double', 'corner'] as const;

export interface CipherDoc {
  plain: string;
  params: CipherParams;
  title: string;
  /** 印在謎題上的說明（玩家看得到） */
  note: string;
  showKey: boolean;
  width: number;
  /** 圖形與密文的大小（px） */
  size: number;
  gap: number;
  font: (typeof FONTS)[number];
  frame: (typeof FRAMES)[number];
  paper: string;
  ink: string;
  accent: string;
  transparent: boolean;
  brailleEmpty: boolean;
}

export const LIMITS = {
  shift: [1, 25],
  rails: [2, 10],
  columns: [2, 20],
  grilleSize: [4, 20],
  group: [0, 10],
  width: [400, 3000],
  size: [24, 240],
  gap: [0, 120],
} as const;

/** 填滿格板用的字（常用字，本站挑的） */
export const DEFAULT_FILLER =
  '的一是在不了有和人這中大為上個國我以要他時來用們生到作地於出就分對成會可主發年動同工也能下過子說產種面而方後多定行學法所民得經十三之進等部度家電力裡如水化高自二理起小物現實加量都兩體制機當使點從業本去把性好應開它合還因由其些然前外天政四日那社義事平形相全表間樣與關各重新線內數正心反你明看原又麼利比或但質氣第向道命此變條只沒結解問意建月公無系軍很情者最立代想已通並提直題黨程展五果料象員革位入常文總次品式活設及管特件長求老頭基資邊流路級少圖山統接知較將組見計別她手角期根論運農指幾九區強放決西被幹做必戰先回則任取完舉科觸';

export const initialDoc = (): CipherDoc => ({
  plain: 'THE KEY IS UNDER THE CLOCK',
  params: {
    cipher: 'pigpen',
    shift: 3,
    key: 'ARKHAM',
    numberMode: 'a1z26',
    zhuyinMode: 'keys',
    telegraphBook: 'tw',
    rails: 3,
    columns: 5,
    grilleSize: 8,
    filler: DEFAULT_FILLER,
    seed: 1,
    group: 0,
  },
  title: '',
  note: '',
  showKey: false,
  width: 1200,
  size: 80,
  gap: 14,
  font: 'serif',
  frame: 'line',
  paper: '#f4ead2',
  ink: '#33261a',
  accent: '#a3261f',
  transparent: false,
  brailleEmpty: true,
});

export function normalizeDoc(raw: unknown): CipherDoc {
  const d = asRecord(raw);
  const p = asRecord(d.params);
  const f = initialDoc();
  const q = f.params;
  const int = (v: unknown, k: keyof typeof LIMITS, fallback: number) =>
    asInt(v, fallback, LIMITS[k][0], LIMITS[k][1]);
  return {
    plain: asText(d.plain, f.plain, PLAIN_MAX),
    params: {
      cipher: asOneOf(p.cipher, CIPHERS, q.cipher),
      shift: int(p.shift, 'shift', q.shift),
      key: asText(p.key, q.key, 30),
      numberMode: asOneOf(p.numberMode, NUMBER_MODES, q.numberMode),
      zhuyinMode: asOneOf(p.zhuyinMode, ['keys', 'zhuyin'], q.zhuyinMode),
      telegraphBook: asOneOf(p.telegraphBook, ['tw', 'cn'], q.telegraphBook),
      rails: int(p.rails, 'rails', q.rails),
      columns: int(p.columns, 'columns', q.columns),
      grilleSize: int(p.grilleSize, 'grilleSize', q.grilleSize),
      filler: asText(p.filler, q.filler, 1000),
      seed: asInt(p.seed, q.seed, 0, 1e9),
      group: int(p.group, 'group', q.group),
    },
    title: asText(d.title, f.title, 60),
    note: asText(d.note, f.note, 300),
    showKey: asBool(d.showKey, f.showKey),
    width: int(d.width, 'width', f.width),
    size: int(d.size, 'size', f.size),
    gap: int(d.gap, 'gap', f.gap),
    font: asOneOf(d.font, FONTS, f.font),
    frame: asOneOf(d.frame, FRAMES, f.frame),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    transparent: asBool(d.transparent, f.transparent),
    brailleEmpty: asBool(d.brailleEmpty, f.brailleEmpty),
  };
}

export const tool = createDocTool<CipherDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});

export const THEMES: readonly {
  id: string;
  label: string;
  paper: string;
  ink: string;
  accent: string;
}[] = [
  { id: 'old', label: '舊信紙', paper: '#f4ead2', ink: '#33261a', accent: '#a3261f' },
  { id: 'white', label: '白紙', paper: '#ffffff', ink: '#16181d', accent: '#c2251d' },
  { id: 'kraft', label: '牛皮紙', paper: '#c9a878', ink: '#2a1b0e', accent: '#7a1d12' },
  { id: 'blue', label: '藍曬圖', paper: '#123a6b', ink: '#e8f1ff', accent: '#ffd45c' },
  { id: 'terminal', label: '終端機', paper: '#0c1511', ink: '#7dffb0', accent: '#ffc857' },
  { id: 'stone', label: '石碑', paper: '#8b8f92', ink: '#1f2326', accent: '#5c1512' },
];

export interface Sample {
  id: string;
  label: string;
  cipher: CipherId;
  plain: string;
  title: string;
  note: string;
  theme: string;
  params?: Partial<CipherParams>;
  size?: number;
  font?: CipherDoc['font'];
}
export const SAMPLES: readonly Sample[] = [
  {
    id: 'grave',
    label: '墓碑上的符號',
    cipher: 'pigpen',
    plain: 'THE KEY IS UNDER THE CLOCK',
    title: '',
    note: '',
    theme: 'stone',
  },
  {
    id: 'wire',
    label: '斷線前的電報',
    cipher: 'morse',
    plain: 'DO NOT OPEN THE DOOR',
    title: '第 17 號電報',
    note: '收訊時間 23:40，訊號中斷。',
    theme: 'old',
  },
  {
    id: 'ship',
    label: '桅杆上的旗',
    cipher: 'flags',
    plain: 'PLAGUE',
    title: '',
    note: '',
    theme: 'white',
    size: 140,
  },
  {
    id: 'typo',
    label: '忘了切換輸入法',
    cipher: 'zhuyin',
    plain: 'ㄐㄧㄡˋ ㄨㄛˇ',
    title: '新訊息（1）',
    note: '',
    theme: 'white',
    font: 'mono',
  },
  {
    id: 'code',
    label: '名冊背面的數字',
    cipher: 'telegraph',
    plain: '午夜在碼頭見',
    title: '',
    note: '',
    theme: 'old',
    font: 'mono',
  },
  {
    id: 'letter',
    label: '普通的家書',
    cipher: 'grille',
    plain: '別相信管家',
    title: '',
    note: '',
    theme: 'old',
    params: { grilleSize: 8 },
    size: 60,
  },
  {
    id: 'door',
    label: '門牌上的點',
    cipher: 'braille',
    plain: 'ROOM 13',
    title: '',
    note: '',
    theme: 'stone',
    size: 110,
  },
  {
    id: 'diary',
    label: '日記的最後一頁',
    cipher: 'vigenere',
    plain: 'THEY COME FROM THE SEA',
    title: '',
    note: '鑰匙是我出生的城市。',
    theme: 'old',
    params: { key: 'ARKHAM' },
  },
];

export function applySample(s: Sample): void {
  const t = THEMES.find((x) => x.id === s.theme);
  tool.edit((d) => {
    const f = initialDoc();
    Object.assign(d, f, {
      plain: s.plain,
      title: s.title,
      note: s.note,
      size: s.size ?? f.size,
      font: s.font ?? f.font,
    });
    Object.assign(d.params, { cipher: s.cipher }, s.params);
    if (t) Object.assign(d, { paper: t.paper, ink: t.ink, accent: t.accent });
  });
}
