import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { SCENES, type SceneKind, type SceneTime, TIMES } from '@/core/vector/scenery';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'mail-prop';
export const KINDS = ['postcard', 'envelope', 'chinese', 'telegram'] as const;
export type Kind = (typeof KINDS)[number];
export interface MailDoc {
  kind: Kind;
  /** 收件人（電報是「致」），一行一行 */
  to: string;
  from: string;
  message: string;
  /** 明信片正面的地名、電報局、郵遞區號 */
  caption: string;
  stampEmblem: EmblemId;
  stampLand: string;
  stampPrice: string;
  /** 貼幾張 */
  stamps: number;
  markPlace: string;
  markDate: string;
  /** 另外蓋的章：航空、掛號、查無此人… */
  rubber: string;
  /** 封口的火漆 */
  wax: EmblemId | null;
  scene: SceneKind;
  time: SceneTime;
  image: AssetImageRef | null;
  paper: string;
  ink: string;
  accent: string;
  wear: number;
  seed: number;
}
type Preset = Omit<MailDoc, 'kind' | 'seed' | 'image'>;
export const PRESET: Record<Kind, Preset> = {
  postcard: {
    to: '夏目澄 收\n北谷鎮渡鴉街 17 號\n灰塔療養院 210 房',
    from: '',
    message:
      '小澄：\n這裡的海很安靜，燈塔的燈每天晚上會閃三下。旅館老闆說，那座燈塔二十年前就停用了。\n我明天要上去看看，回來再寫信給你。\n　　　　　　　　哥哥',
    caption: 'GREETINGS FROM RAVENMOOR',
    stampEmblem: 'raven',
    stampLand: 'RAVENMOOR',
    stampPrice: '3¢',
    stamps: 1,
    markPlace: 'RAVENMOOR',
    markDate: 'OCT 9 1928',
    rubber: '',
    wax: null,
    scene: 'sea',
    time: 'dusk',
    paper: '#f4ead2',
    ink: '#22305c',
    accent: '#a5332b',
    wear: 38,
  },
  envelope: {
    to: 'Dr. Eleanor Whitlock\nDept. of Geology\nMiskatonic University\nArkham, Mass.',
    from: 'A. Pell\n12 Harbor St.\nRavenmoor',
    message: '',
    caption: '',
    stampEmblem: 'ship',
    stampLand: 'U.S. POSTAGE',
    stampPrice: '5¢',
    stamps: 2,
    markPlace: 'RAVENMOOR',
    markDate: 'NOV 2 1928',
    rubber: 'RETURN TO SENDER',
    wax: 'octopus',
    scene: 'sea',
    time: 'night',
    paper: '#ead9b4',
    ink: '#2a2320',
    accent: '#9d2b25',
    wear: 48,
  },
  chinese: {
    to: '林志明 先生 啟',
    from: '北谷鎮渡鴉街十七號　陳寄',
    message: '',
    caption: '417-09',
    stampEmblem: 'mountain',
    stampLand: '北谷郵政',
    stampPrice: '貳圓',
    stamps: 1,
    markPlace: '北谷',
    markDate: '58.10.9',
    rubber: '限時專送',
    wax: null,
    scene: 'village',
    time: 'dawn',
    paper: '#fbf6e8',
    ink: '#1f1c1a',
    accent: '#c4342b',
    wear: 30,
  },
  telegram: {
    to: '北谷鎮渡鴉街 17 號　夏目澄',
    from: '渡鴉港　夏目湊',
    message: '勿來港口。燈塔已亮。\n若見我歸　切勿開門。',
    caption: '北谷電報局',
    stampEmblem: 'key',
    stampLand: '',
    stampPrice: '',
    stamps: 0,
    markPlace: '北谷電報局',
    markDate: '10.9 23:47',
    rubber: '急電',
    wax: null,
    scene: 'sea',
    time: 'storm',
    paper: '#f0dda6',
    ink: '#2a2622',
    accent: '#8b2f26',
    wear: 42,
  },
};
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: MailDoc) => [d.image?.id];
export const initialDoc = (): MailDoc => ({
  kind: 'postcard',
  seed: 1,
  image: null,
  ...PRESET.postcard,
});
export function normalize(raw: unknown): MailDoc {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, KINDS, 'postcard');
  const f = PRESET[kind];
  return {
    kind,
    to: asText(d.to, f.to, 200),
    from: asText(d.from, f.from, 200),
    message: asText(d.message, f.message, 500),
    caption: asText(d.caption, f.caption, 50),
    stampEmblem: asOneOf(d.stampEmblem, EMBLEM_IDS, f.stampEmblem),
    stampLand: asText(d.stampLand, f.stampLand, 20),
    stampPrice: asText(d.stampPrice, f.stampPrice, 8),
    stamps: asInt(d.stamps, f.stamps, 0, 3),
    markPlace: asText(d.markPlace, f.markPlace, 20),
    markDate: asText(d.markDate, f.markDate, 20),
    rubber: asText(d.rubber, f.rubber, 24),
    wax: d.wax === null ? null : asOneOf(d.wax, EMBLEM_IDS, f.wax ?? 'star5'),
    scene: asOneOf(d.scene, SCENES, f.scene),
    time: asOneOf(d.time, TIMES, f.time),
    image: asImageRef(d.image),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<MailDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
