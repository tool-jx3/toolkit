import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { cleanAnswer, KINDS, type LockKind, SYMBOL_COUNT } from './answers';

export const TOOL_ID = 'lock-maker';
export const THEMES = ['iron', 'brass', 'wood', 'neon'] as const;
export const MAX_LOCKS = 8;

export interface LockDef {
  id: string;
  kind: LockKind;
  label: string;
  /** 玩家看得到的題目 */
  clue: string;
  /** 每一種鎖各記一份，換種類再換回來不會不見 */
  answers: Record<LockKind, string>;
  symbols: EmblemId[];
  /** 告訴玩家有幾位 */
  showLength: boolean;
  hint: string;
  /** 打開後看到的 */
  message: string;
  image: AssetImageRef | null;
}
export interface LocksDoc {
  title: string;
  intro: string;
  locks: LockDef[];
  hintAfter: number;
  wait: number;
  theme: (typeof THEMES)[number];
  accent: string;
}

export const LIMITS = { hintAfter: [0, 10], wait: [0, 60] } as const;

const SYMBOLS: EmblemId[] = [
  'eye',
  'key',
  'crescent',
  'octopus',
  'flame',
  'hand',
  'star5',
  'snake',
  'anchor',
];
const ANSWERS: Record<LockKind, string> = {
  digits: '0427',
  text: '',
  arrows: 'URDL',
  pattern: '0,1,2,4,6',
  dial: '12,34,5',
  symbols: 'octopus,eye,key',
};

let count = 0;
const newId = () => `k${Date.now().toString(36)}${(count++).toString(36)}`;

export const newLock = (part: Partial<LockDef> = {}): LockDef => ({
  id: newId(),
  kind: 'digits',
  label: '保險箱',
  clue: '',
  symbols: [...SYMBOLS],
  showLength: true,
  hint: '',
  message: '',
  image: null,
  ...part,
  answers: { ...ANSWERS, ...part.answers },
});

export const initialDoc = (): LocksDoc => ({
  title: '館長的辦公室',
  intro: '房間從外面反鎖了。桌上只有一個公事包，牆上有一個保險箱。',
  locks: [
    {
      ...newLock({
        label: '公事包',
        clue: '提把上刻著一行字：「我們相遇的那一天。」',
        answers: { ...ANSWERS, digits: '0427' },
        hint: '牆上的結婚照背面寫著日期：四月二十七日。',
        message: '公事包打開了。裡面是一張便條：「往北走到底，向東，再往南，最後回頭向西。」',
      }),
      id: 'k1',
    },
    {
      ...newLock({
        kind: 'arrows',
        label: '保險箱',
        clue: '保險箱沒有數字，只有一個四個方向的搖桿。',
        hint: '把便條上的方位換成上、下、左、右。',
        message: '保險箱裡只有一把生鏽的鑰匙，上面綁著標籤：「地下室」。',
      }),
      id: 'k2',
    },
  ],
  hintAfter: 3,
  wait: 0,
  theme: 'iron',
  accent: '#e0a83a',
});

export function normalize(raw: unknown): LocksDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const locks = asArray(d.locks)
    .slice(0, MAX_LOCKS)
    .map((v): LockDef => {
      const r = asRecord(v);
      const a = asRecord(r.answers);
      const i = asRecord(r.image);
      const base = newLock();
      let id = asText(r.id, base.id, 40) || base.id;
      if (seen.has(id)) id = base.id;
      seen.add(id);
      const symbols = [
        ...new Set(
          asArray(r.symbols).filter((x): x is EmblemId => EMBLEM_IDS.includes(x as EmblemId)),
        ),
      ].slice(0, SYMBOL_COUNT);
      for (const s of SYMBOLS)
        if (symbols.length < SYMBOL_COUNT && !symbols.includes(s)) symbols.push(s);
      return {
        id,
        kind: asOneOf(r.kind, KINDS, 'digits'),
        label: asText(r.label, '', 40),
        clue: asText(r.clue, '', 400),
        answers: Object.fromEntries(
          KINDS.map((k) => [k, cleanAnswer(k, asText(a[k], ANSWERS[k], 400))]),
        ) as Record<LockKind, string>,
        symbols,
        showLength: r.showLength !== false,
        hint: asText(r.hint, '', 300),
        message: asText(r.message, '', 1500),
        image:
          typeof i.id === 'string' && /^[\w-]{1,80}$/.test(i.id)
            ? {
                id: i.id,
                name: asText(i.name, '', 200),
                width: asInt(i.width, 1, 1, 20000),
                height: asInt(i.height, 1, 1, 20000),
              }
            : null,
      };
    });
  return {
    title: asText(d.title, f.title, 60),
    intro: asText(d.intro, f.intro, 600),
    locks: locks.length ? locks : f.locks,
    hintAfter: asInt(d.hintAfter, f.hintAfter, ...LIMITS.hintAfter),
    wait: asInt(d.wait, f.wait, ...LIMITS.wait),
    theme: asOneOf(d.theme, THEMES, f.theme),
    accent: asHex(d.accent, f.accent),
  };
}

export const tool = createDocTool<LocksDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const lockName = (l: LockDef, i: number): string => l.label.trim() || `第 ${i + 1} 道鎖`;
