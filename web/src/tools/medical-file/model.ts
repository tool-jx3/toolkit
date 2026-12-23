import { withPolish } from '@/core/polish';
import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'medical-file';
export const KINDS = ['chart', 'autopsy', 'lab', 'bag'] as const;
export type Kind = (typeof KINDS)[number];
/** 人體圖上的記號：外傷、瘀傷、燒燙傷、咬痕、手術或刺青、不明 */
export const WOUNDS = ['cut', 'bruise', 'burn', 'bite', 'mark', 'unknown'] as const;
export type Wound = (typeof WOUNDS)[number];
export const MAX_MARKS = 12;
export interface BodyMark {
  id: string;
  kind: Wound;
  /** 人體圖裡的位置（1000 × 900：左半正面、右半背面） */
  x: number;
  y: number;
  note: string;
}
export const BODY = { w: 1000, h: 900 };
export interface MedicalDoc {
  kind: Kind;
  hospital: string;
  title: string;
  number: string;
  /** 一行一格：欄位｜內容 */
  fields: string;
  /** 病歷、驗屍：段落（【標題】單獨一行）；檢驗：項目｜結果｜單位｜參考值；藥袋：藥名｜用法 */
  body: string;
  /** 最後的結論或備註 */
  result: string;
  doctor: string;
  date: string;
  /** 紅色的章（機密、已歿…）；空的不蓋 */
  stamp: string;
  marks: BodyMark[];
  paper: string;
  ink: string;
  accent: string;
  wear: number;
  seed: number;
}
type Preset = Omit<MedicalDoc, 'kind' | 'seed'>;
export const PRESET: Record<Kind, Preset> = {
  chart: {
    hospital: '北谷慈恩療養院',
    title: '入院病歷',
    number: '病歷號碼 0317',
    fields: '姓名｜林美惠\n性別｜女\n年齡｜二十七\n血型｜AB\n床號｜三樓 13\n入院日期｜58.10.09',
    body: '【主訴】\n病人自述連續九夜聽見牆內有人說話，內容為自己尚未發生之事。\n【現況】\n意識清楚，對答切題。拒絕接近任何鏡面。右手掌心有新癒合之環狀疤痕，病人稱「不知道什麼時候有的」。\n【處置】\n一、病房鏡子全部移除。\n二、夜間每兩小時巡視一次，務必兩人同行。\n三、病人說出的日期逐日記錄。',
    result: '10/12 病人說出的事情已有三件應驗。此頁不得抄送家屬。',
    doctor: '山本 肇',
    date: '民國五十八年十月九日',
    stamp: '機密',
    marks: [],
    paper: '#f5efdd',
    ink: '#22304e',
    accent: '#b3302a',
    wear: 34,
  },
  autopsy: {
    hospital: '北谷地方檢察署　法醫室',
    title: '驗屍報告書',
    number: '58 相字第 0909 號',
    fields:
      '姓名｜不詳（編號 7）\n性別｜男\n推定年齡｜35–45 歲\n身長｜172 公分\n發現地點｜北谷溪上游\n推定死亡時間｜約 48 小時前',
    body: '【外部所見】\n皮膚蒼白，屍斑不明顯。指甲縫內有深色土壤。\n【內部所見】\n肺部無積水，非溺斃。胃內容物無法辨識，已送驗。\n【附記】\n遺體體溫於解剖全程維持攝氏 21 度，與室溫不符。',
    result: '死因：無法判定。建議再驗。',
    doctor: '法醫　陳文德',
    date: '民國五十八年十月十一日',
    stamp: '不得外流',
    marks: [
      { id: 'm1', kind: 'bite', x: 292, y: 212, note: '頸側環狀齒痕，齒數三十六' },
      { id: 'm2', kind: 'cut', x: 246, y: 372, note: '縱向切口 14 公分，邊緣整齊' },
      { id: 'm3', kind: 'bruise', x: 138, y: 452, note: '腕部束縛痕，生前造成' },
      { id: 'm4', kind: 'mark', x: 750, y: 292, note: '不明符號，顏色於夜間加深' },
    ],
    paper: '#f8f5ea',
    ink: '#1f2328',
    accent: '#b3302a',
    wear: 22,
  },
  lab: {
    hospital: '市立中央醫院　檢驗科',
    title: '檢驗報告',
    number: '檢體編號 A-20391',
    fields:
      '姓名｜夏目澄\n病歷號｜884120\n檢體｜血液\n採檢時間｜2026/12/20 02:14\n科別｜急診\n醫師｜林育民',
    body: '白血球 WBC｜6.8｜10³/µL｜4.0–10.0\n紅血球 RBC｜2.1｜10⁶/µL｜4.2–6.1\n血紅素 Hb｜7.2｜g/dL｜13.0–17.0\n血糖 Glucose｜14｜mg/dL｜70–100\n鹽分 NaCl｜3.4｜%｜0.8–1.0\n血型｜無法判定｜｜\n凝固時間｜不凝固｜分｜4–10\n染色體數｜52｜條｜46',
    result: '複驗三次結果相同。請盡速聯絡病人。',
    doctor: '醫檢師　王心怡',
    date: '2026/12/20 03:40',
    stamp: '急件',
    marks: [],
    paper: '#ffffff',
    ink: '#22262d',
    accent: '#1f6f8b',
    wear: 0,
  },
  bag: {
    hospital: '山本內科診所',
    title: '內服藥',
    number: 'No. 13',
    fields: '姓名｜陳志明 先生\n用法｜每日三次　每次一包\n服用時間｜飯後三十分鐘\n天數｜七日份',
    body: '白色藥錠｜止痛，頭痛時才吃\n紅色膠囊｜睡前一粒，吃完請勿開窗\n無標示藥粉｜請依醫師當面指示',
    result: '服藥期間若夢見水，請立刻停藥並回診。',
    doctor: '山本 肇',
    date: '10 月 9 日',
    stamp: '',
    marks: [],
    paper: '#fbfaf5',
    ink: '#1d4a86',
    accent: '#c0392b',
    wear: 14,
  },
};
export const initialDoc = (): MedicalDoc => ({
  kind: 'autopsy',
  seed: 1,
  ...structuredClone(PRESET.autopsy),
});
export function normalize(raw: unknown): MedicalDoc {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, KINDS, 'autopsy');
  const f = PRESET[kind];
  return {
    kind,
    hospital: asText(d.hospital, f.hospital, 40),
    title: asText(d.title, f.title, 24),
    number: asText(d.number, f.number, 40),
    fields: asText(d.fields, f.fields, 400),
    body: asText(d.body, f.body, 1200),
    result: asText(d.result, f.result, 200),
    doctor: asText(d.doctor, f.doctor, 24),
    date: asText(d.date, f.date, 40),
    stamp: asText(d.stamp, f.stamp, 8),
    marks: Array.isArray(d.marks)
      ? asArray(d.marks)
          .slice(0, MAX_MARKS)
          .map((v, i) => {
            const m = asRecord(v);
            return {
              id: asText(m.id, '', 40) || `m${i + 1}`,
              kind: asOneOf(m.kind, WOUNDS, 'cut'),
              x: asInt(m.x, 250, 0, BODY.w),
              y: asInt(m.y, 400, 0, BODY.h),
              note: asText(m.note, '', 60),
            };
          })
      : structuredClone(f.marks),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<MedicalDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
