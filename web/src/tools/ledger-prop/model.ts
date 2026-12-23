import { withPolish } from '@/core/polish';
import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'ledger-prop';
export const KINDS = ['library', 'hotel', 'visitor', 'punch', 'passenger'] as const;
export type Kind = (typeof KINDS)[number];
export interface LedgerDoc {
  kind: Kind;
  title: string;
  /** 標題下面的小字；一行一條 */
  sub: string;
  /** 欄位的名稱，用｜分開 */
  columns: string;
  /** 一行一筆；行首 - 劃掉、* 圈起來，格子開頭 ! 是紅字 */
  rows: string;
  /** 後來用筆寫在下面的話 */
  note: string;
  /** 圓章的字；空的不蓋 */
  stamp: string;
  paper: string;
  ink: string;
  accent: string;
  wear: number;
  seed: number;
}
type Preset = Omit<LedgerDoc, 'kind' | 'seed'>;
export const PRESET: Record<Kind, Preset> = {
  library: {
    title: '借書卡',
    sub: '書名：北谷鎮志（下冊）\n登錄號：0417　　架號：北 3-12',
    columns: '借出日期｜借閱人｜歸還日期',
    rows: [
      '58.09.03｜林志明｜58.09.17',
      '58.10.09｜陳淑芬｜58.10.20',
      '61.02.14｜夏目澄｜61.02.28',
      '61.03.01｜王大同｜61.03.11',
      '-72.10.09｜林阿水｜72.10.23',
      '75.06.30｜張秀美｜75.07.12',
      '*98.10.09｜夏目澄｜',
    ].join('\n'),
    note: '同一個人？字跡一模一樣。',
    stamp: '北谷鎮立圖書館',
    paper: '#ecd9a8',
    ink: '#2b2a3a',
    accent: '#b03027',
    wear: 40,
  },
  hotel: {
    title: '住客登記簿',
    sub: '渡鴉旅館　RAVENMOOR INN',
    columns: '日期｜姓名｜從哪裡來｜房間｜退房',
    rows: [
      '10/7｜Arthur Pell｜波士頓｜201｜10/8',
      '10/7｜Pell 夫人｜波士頓｜201｜10/8',
      '10/8｜M. Crane｜阿卡漢｜105｜10/9',
      '-10/9｜R. Blackwood｜不願透露｜304｜',
      '10/9｜伊蓮諾・惠特洛克｜南極｜302｜!還沒',
      '*10/9｜伊蓮諾・惠特洛克｜南極｜303｜!還沒',
      '10/10｜約翰・史密斯｜紐約｜108｜10/11',
    ].join('\n'),
    note: '302 和 303 是同一個人登記的，兩個人都有下來吃早餐。',
    stamp: '',
    paper: '#f3ead2',
    ink: '#1f2f5c',
    accent: '#a8332c',
    wear: 35,
  },
  visitor: {
    title: '訪客登記',
    sub: '灰塔療養院　探病請先登記，晚上八點以後謝絕訪客。',
    columns: '日期｜時間｜姓名｜找誰｜關係｜離開',
    rows: [
      '3/2｜14:10｜九條薰｜210 房 九條宗一郎｜女兒｜15:00',
      '3/2｜14:35｜陳文德｜214 房 林志明｜老師｜14:50',
      '3/5｜10:20｜九條薰｜210 房 九條宗一郎｜女兒｜11:05',
      '3/9｜23:47｜九條宗一郎｜210 房｜本人｜',
      '3/10｜09:30｜九條薰｜!210 房已經沒有人｜女兒｜09:32',
    ].join('\n'),
    note: '3/9 那天晚上是誰值班？',
    stamp: '灰塔療養院服務臺',
    paper: '#fbfaf3',
    ink: '#24303f',
    accent: '#2f6b5a',
    wear: 18,
  },
  punch: {
    title: '出勤卡',
    sub: '姓名：王大同　　編號：0099\n部門：夜間保全　　民國 98 年 10 月',
    columns: '日｜上班｜下班',
    rows: [
      '1｜21:58｜06:01',
      '2｜21:55｜06:03',
      '3｜!22:14｜06:00',
      '4｜21:57｜06:02',
      '5｜21:59｜',
      '6｜｜',
      '7｜｜06:00',
      '8｜｜06:00',
      '9｜!00:00｜!00:00',
    ].join('\n'),
    note: '5 號之後沒有人看過他。',
    stamp: '',
    paper: '#f1dfb0',
    ink: '#33357a',
    accent: '#c0392b',
    wear: 22,
  },
  passenger: {
    title: 'PASSENGER MANIFEST',
    sub: 'S.S. RAVENMOOR　　BOSTON – LIVERPOOL　　OCT. 9, 1928\n旅客名單（二等艙）',
    columns: 'NO.｜NAME｜AGE｜OCCUPATION｜CABIN',
    rows: [
      '1｜WHITLOCK, ELEANOR｜34｜GEOLOGIST｜B-12',
      '2｜PELL, ARTHUR｜58｜PROFESSOR｜B-14',
      '3｜CRANE, M.｜41｜SECRETARY｜B-15',
      '-4｜BLACKWOOD, R.｜—｜NONE GIVEN｜B-17',
      '5｜NATSUME, SUMI｜19｜STUDENT｜B-18',
      '*6｜NATSUME, SUMI｜19｜STUDENT｜B-18',
      '7｜HALE, THOMAS｜27｜JOURNALIST｜B-20',
    ].join('\n'),
    note: '上船時點過，是七個人。下船時是八個。',
    stamp: 'EMBARKED BOSTON',
    paper: '#ece2c8',
    ink: '#26221c',
    accent: '#7d2a24',
    wear: 45,
  },
};
export const initialDoc = (): LedgerDoc => ({ kind: 'library', seed: 1, ...PRESET.library });
export const MAX_ROWS = 40;
export function normalize(raw: unknown): LedgerDoc {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, KINDS, 'library');
  const f = PRESET[kind];
  return {
    kind,
    title: asText(d.title, f.title, 40),
    sub: asText(d.sub, f.sub, 200),
    columns: asText(d.columns, f.columns, 120),
    rows: asText(d.rows, f.rows, 4000),
    note: asText(d.note, f.note, 120),
    stamp: asText(d.stamp, f.stamp, 24),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<LedgerDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
