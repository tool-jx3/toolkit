/**
 * 資料摘要（2026-12-07 補充，規格 F79）：「證據」分頁最上面的小表——主題、證據小物幾個、塗黑條幾條、本文塗黑幾段、
 * UV 下才看得到的東西幾個、撕成幾片，以及解讀後會變的東西。數法和 GM 用文字（gmtext.ts）一致。
 */
import { tearActive } from './evidence';
import { parseBody } from './markup';
import { type Handout, THEME_FIELDS, type ThemeId } from './model';
import { chatMessages } from './render/chat';
import { tearGeometry } from './tear';

export interface EvidenceSummary {
  theme: ThemeId;
  /** 證據小物（全部） */
  marks: number;
  /** 塗黑條 */
  bars: number;
  /** 本文的 ||塗黑||（幾段；簡訊的 || 是「自己發的」，這時 null） */
  censor: number | null;
  /** UV 下才看得到：隱形墨水、UV 印章・魔法陣、擦掉的血跡 */
  uv: number;
  /** 撕成幾片（不撕時 0） */
  pieces: number;
  /** 解讀後會變的東西 */
  decoded: {
    /** 本文塗黑顯示原文的段數（設定成保留塗黑時 0） */
    censor: number;
    /** 解讀後拿掉的塗黑條 */
    bars: number;
    /** 損壞的訊息（還原原文） */
    corrupt: number;
    /** 收回的訊息（還原原文） */
    recalled: number;
  };
}

export function evidenceSummary(
  h: Pick<
    Handout,
    'theme' | 'body' | 'marks' | 'keepCensor' | 'chat' | 'tear' | 'width' | 'height'
  >,
): EvidenceSummary {
  const marks = h.marks ?? [];
  const bars = marks.filter((m) => m.kind === 'redact');
  const sms = THEME_FIELDS[h.theme].marker === 'sent';
  const censor = sms
    ? null
    : parseBody(h.body).reduce((n, line) => n + line.filter((s) => s.censored).length, 0);
  const msgs = sms ? chatMessages(h) : [];
  return {
    theme: h.theme,
    marks: marks.length,
    bars: bars.length,
    censor,
    uv: marks.filter(
      (m) => m.kind === 'uvink' || m.kind === 'uvseal' || (m.kind === 'blood' && m.wiped),
    ).length,
    pieces: tearActive(h.tear) ? tearGeometry(h.tear, h.width, h.height).count : 0,
    decoded: {
      censor: censor && !h.keepCensor ? censor : 0,
      bars: bars.filter((m) => !m.keep).length,
      corrupt: msgs.filter((m) => m.corrupt && !m.recalled).length,
      recalled: msgs.filter((m) => m.recalled).length,
    },
  };
}
