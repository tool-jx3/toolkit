import { withPolish } from '@/core/polish';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { CHARM_IDS, METALS } from '@/core/vector/charms';
import { createRandom } from '@/core/vector/kit';
import {
  ITEM_FRAMES,
  ITEM_KINDS,
  ITEM_PALETTES,
  ITEM_WINGS,
  type ItemLook,
} from '@/core/vector/magicItems';

export const TOOL_ID = 'magic-wand';
export const MAX_NOTES = 5;
export interface Note {
  label: string;
  text: string;
}
export interface WandDoc extends ItemLook {
  name: string;
  owner: string;
  /** 變身的口令 */
  phrase: string;
  notes: Note[];
  /** 設定卡的底 */
  dark: boolean;
  seed: number;
}
export const initialDoc = (): WandDoc => ({
  kind: 'wand',
  frame: 'star',
  main: '#f2719f',
  sub: '#8b5fd6',
  gem: '#ff4f8b',
  metal: 'gold',
  charm: 'star',
  wings: 'feather',
  crown: true,
  ribbon: true,
  lit: true,
  name: '流星權杖',
  owner: '史黛拉',
  phrase: '星光啊，回應我的願望！',
  notes: [
    { label: '用法', text: '舉高，唸出口令，等寶石亮起來。' },
    { label: '能力', text: '射出流星；一天最多三次。' },
    { label: '來歷', text: '簽下契約的那一晚，掉在陽台上。' },
    { label: '代價', text: '每用一次，就會忘記一顆星星的名字。' },
  ],
  dark: false,
  seed: 1,
});
export function normalize(raw: unknown): WandDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    kind: asOneOf(d.kind, ITEM_KINDS, f.kind),
    frame: asOneOf(d.frame, ITEM_FRAMES, f.frame),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    gem: asHex(d.gem, f.gem),
    metal: asOneOf(d.metal, METALS, f.metal),
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    wings: asOneOf(d.wings, ITEM_WINGS, f.wings),
    crown: asBool(d.crown, f.crown),
    ribbon: asBool(d.ribbon, f.ribbon),
    lit: asBool(d.lit, f.lit),
    name: asText(d.name, f.name, 16),
    owner: asText(d.owner, f.owner, 16),
    phrase: asText(d.phrase, f.phrase, 40),
    notes: Array.isArray(d.notes)
      ? asArray(d.notes)
          .slice(0, MAX_NOTES)
          .map((v) => {
            const n = asRecord(v);
            return { label: asText(n.label, '', 6), text: asText(n.text, '', 60) };
          })
      : f.notes,
    dark: asBool(d.dark, f.dark),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<WandDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

/** 隨機配一個（種類留著，文字不動） */
export function shuffle(d: WandDoc): void {
  d.seed = (d.seed % 99999) + 1;
  const r = createRandom(`wand-${d.seed}`);
  const [, main, sub, gem, metal] = r.pick(ITEM_PALETTES);
  Object.assign(d, { main, sub, gem, metal });
  d.frame = r.pick(ITEM_FRAMES);
  d.charm = r.pick(CHARM_IDS);
  d.wings = r.pick(ITEM_WINGS);
  d.crown = r.next() < 0.6;
  d.ribbon = r.next() < 0.75;
}
