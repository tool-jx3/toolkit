import { asArray, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'forensic-match';
export const KINDS = ['print', 'dna', 'bullet'] as const;
export const LEVELS = ['easy', 'normal', 'hard'] as const;
export const MIN_SUSPECTS = 2;
export const MAX_SUSPECTS = 8;
export interface Suspect {
  id: string;
  name: string;
  note: string;
}
export interface ForensicDoc {
  kind: (typeof KINDS)[number];
  level: (typeof LEVELS)[number];
  title: string;
  caseNo: string;
  /** 證據哪裡來的 */
  evidence: string;
  suspects: Suspect[];
  /** 犯人的 id；空的＝都不是 */
  culprit: string;
  /** 殘缺、髒污、歪斜（%、%、度） */
  loss: number;
  dirt: number;
  tilt: number;
  seed: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const initialDoc = (): ForensicDoc => ({
  kind: 'print',
  level: 'normal',
  title: '鑑識比對報告',
  caseNo: '案號 1024-07',
  evidence: '書房拆信刀的刀柄',
  suspects: [
    { id: 's1', name: '周管家', note: '在宅邸工作二十年' },
    { id: 's2', name: '林醫師', note: '死者的主治醫師' },
    { id: 's3', name: '黎小姐', note: '死者的姪女' },
    { id: 's4', name: '高律師', note: '保管遺囑' },
  ],
  culprit: 's3',
  loss: 45,
  dirt: 30,
  tilt: 16,
  seed: 1,
});
export function normalize(raw: unknown): ForensicDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const list = asArray(d.suspects)
    .slice(0, MAX_SUSPECTS)
    .map((v) => {
      const s = asRecord(v);
      let id = asText(s.id, '', 40) || uid();
      if (seen.has(id)) id = uid();
      seen.add(id);
      return { id, name: asText(s.name, '', 16), note: asText(s.note, '', 24) };
    });
  const suspects = list.length >= MIN_SUSPECTS ? list : f.suspects;
  const culprit = asText(d.culprit, list.length >= MIN_SUSPECTS ? '' : f.culprit, 40);
  return {
    kind: asOneOf(d.kind, KINDS, f.kind),
    level: asOneOf(d.level, LEVELS, f.level),
    title: asText(d.title, f.title, 30),
    caseNo: asText(d.caseNo, f.caseNo, 30),
    evidence: asText(d.evidence, f.evidence, 40),
    suspects,
    culprit: suspects.some((s) => s.id === culprit) ? culprit : '',
    loss: asInt(d.loss, f.loss, 0, 80),
    dirt: asInt(d.dirt, f.dirt, 0, 100),
    tilt: asInt(d.tilt, f.tilt, 0, 60),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<ForensicDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const suspectName = (s: Suspect, i: number): string => s.name.trim() || `${i + 1} 號`;
