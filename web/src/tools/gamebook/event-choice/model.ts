import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asArray, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { CHECKS, type Check } from './rules';

export const TOOL_ID = 'event-choice';
export const assets = createAssetStore(TOOL_ID);
export const LOOKS = ['ember', 'clinic', 'story'] as const;
export type Look = (typeof LOOKS)[number];
export const HINTS = ['word', 'number', 'none'] as const;
export type Hint = (typeof HINTS)[number];
export const MAX_SCENES = 20;
export const MAX_CHOICES = 5;
/** 接下來：'' 是事件結束、'back' 是回到選項，其他是場面的 id */
export const BACK = 'back';
export interface Choice {
  id: string;
  text: string;
  /** 看哪一項能力 */
  skill: string;
  check: Check;
  okText: string;
  okTo: string;
  badText: string;
  badTo: string;
}
export interface Scene {
  id: string;
  name: string;
  text: string;
  emblem: EmblemId;
  image: AssetImageRef | null;
  choices: Choice[];
}
export interface EventDoc {
  title: string;
  intro: string;
  look: Look;
  hint: Hint;
  people: string;
  scenes: Scene[];
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newCheck = (): Check => ({
  kind: 'none',
  target: 10,
  base: 4,
  coin: 4,
  coins: 3,
  sanity: 0,
  n: 2,
  sides: 6,
  mod: 0,
});
export const newChoice = (): Choice => ({
  id: uid(),
  text: '新的選項',
  skill: '',
  check: newCheck(),
  okText: '',
  okTo: '',
  badText: '',
  badTo: '',
});
export const newScene = (): Scene => ({
  id: uid(),
  name: '新的場面',
  text: '',
  emblem: 'eye',
  image: null,
  choices: [newChoice()],
});
const coin = (target: number, base: number, c: number, coins: number): Check => ({
  ...newCheck(),
  kind: 'coin',
  target,
  base,
  coin: c,
  coins,
});
export const initialDoc = (): EventDoc => ({
  title: '會借東西的井',
  intro: '後院的井沒有標在任何一張地圖上。井邊放著一雙很小的鞋子，鞋尖朝著井。',
  look: 'ember',
  hint: 'word',
  people: '阿光：力氣 3、觀察 1\n小夜：觀察 4、口才 2\n老周：口才 5、力氣 1',
  scenes: [
    {
      id: 's1',
      name: '井邊',
      text: '你往井裡看，水面上映出的不是你的臉，而是一個正在往上看的孩子。\n\n「可以借我一樣東西嗎？」孩子說。「我會還的。」',
      emblem: 'eye',
      image: null,
      choices: [
        {
          id: 'c1',
          text: '把身上最不重要的東西丟下去',
          skill: '',
          check: newCheck(),
          okText:
            '沒有聽見水聲。孩子說了謝謝。你想不起來自己丟了什麼，也想不起來為什麼覺得它不重要。',
          okTo: '',
          badText: '',
          badTo: '',
        },
        {
          id: 'c2',
          text: '問他要借什麼、什麼時候還',
          skill: '口才',
          check: coin(13, 4, 4, 3),
          okText: '孩子想了很久，最後說：「那我先還你上一個人的。」一把生鏽的鑰匙浮了上來。',
          okTo: 's2',
          badText: '「你問太多了。」水面暗了下來，你的影子比剛才短了一截。',
          badTo: BACK,
        },
        {
          id: 'c3',
          text: '垂下繩子，把他拉上來',
          skill: '力氣',
          check: coin(15, 4, 4, 3),
          okText: '繩子很輕，輕得像是沒有拉到東西。爬上來的是你自己，全身濕透，對著你笑。',
          okTo: 's2',
          badText: '繩子的另一端開始往下拉。你鬆手的時候，手心多了一圈小小的指印。',
          badTo: '',
        },
      ],
    },
    {
      id: 's2',
      name: '鑰匙',
      text: '鑰匙上刻著這棟房子的門牌，但是房子裡沒有一扇門對得上。\n\n井裡的水正在一點一點往上升。',
      emblem: 'key',
      image: null,
      choices: [
        {
          id: 'c4',
          text: '把井蓋翻過來找鎖孔',
          skill: '觀察',
          check: coin(13, 3, 3, 4),
          okText: '鎖孔在井蓋的背面。轉動之後，水聲停了，屋子裡某個一直關著的房間傳來開門的聲音。',
          okTo: '',
          badText: '你找到的只有刻痕，一共十七道，最後一道還是新的。水已經漫過你的鞋子。',
          badTo: '',
        },
        {
          id: 'c5',
          text: '把鑰匙還給井',
          skill: '',
          check: newCheck(),
          okText: '「那是我的了。」孩子說。你們全員都恢復了一點精神，但是再也沒有人記得那扇門。',
          okTo: '',
          badText: '',
          badTo: '',
        },
      ],
    },
  ],
});
export function normalize(raw: unknown): EventDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const idOf = (v: unknown) => {
    let id = asText(v, '', 40);
    if (!id || id === BACK || seen.has(id)) id = uid();
    seen.add(id);
    return id;
  };
  const check = (v: unknown): Check => {
    const c = asRecord(v);
    const e = newCheck();
    return {
      kind: asOneOf(c.kind, CHECKS, e.kind),
      target: asInt(c.target, e.target, 0, 999),
      base: asInt(c.base, e.base, 0, 99),
      coin: asInt(c.coin, e.coin, 0, 99),
      coins: asInt(c.coins, e.coins, 1, 10),
      sanity: asInt(c.sanity, e.sanity, -45, 45),
      n: asInt(c.n, e.n, 1, 20),
      sides: asInt(c.sides, e.sides, 2, 100),
      mod: asInt(c.mod, e.mod, -99, 99),
    };
  };
  const scenes = Array.isArray(d.scenes)
    ? asArray(d.scenes)
        .slice(0, MAX_SCENES)
        .map((v): Scene => {
          const s = asRecord(v);
          return {
            id: idOf(s.id),
            name: asText(s.name, '', 20),
            text: asText(s.text, '', 600),
            emblem: asOneOf(s.emblem, EMBLEM_IDS, 'eye'),
            image: asImageRef(s.image),
            choices: asArray(s.choices)
              .slice(0, MAX_CHOICES)
              .map((w): Choice => {
                const c = asRecord(w);
                return {
                  id: idOf(c.id),
                  text: asText(c.text, '', 60),
                  skill: asText(c.skill, '', 10),
                  check: check(c.check),
                  okText: asText(c.okText, '', 400),
                  okTo: asText(c.okTo, '', 40),
                  badText: asText(c.badText, '', 400),
                  badTo: asText(c.badTo, '', 40),
                };
              }),
          };
        })
    : f.scenes;
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    look: asOneOf(d.look, LOOKS, f.look),
    hint: asOneOf(d.hint, HINTS, f.hint),
    people: asText(d.people, f.people, 600),
    scenes: scenes.length ? scenes : f.scenes,
  };
}
export const tool = createDocTool(
  withPolish<EventDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: EventDoc) => d.scenes.map((s) => s.image?.id);
/** 接到的場面被刪掉了＝結束 */
export const nextOf = (d: EventDoc, to: string): string =>
  to === BACK || d.scenes.some((s) => s.id === to) ? to : '';
