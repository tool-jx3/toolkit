/**
 * GM 用文字（2026-12-07，規格 F73、3.18）：這一張發現時讀得到的文字、解讀後的原文（塗黑、損壞與收回的訊息）、
 * UV 下才看得到的東西、其他證據小物的字、撕法。純文字（換行 \n），證據包的 `GM 用文字.txt` 與「複製 GM 用文字」用同一段。
 */
import { garbledOf, MARK_KINDS, type MarkKind, tearActive } from './evidence';
import { parseBody, type Segment } from './markup';
import { type Handout, handoutName, THEME_FIELDS } from './model';
import { chatMessages } from './render/chat';
import { S } from './strings';
import { tearGeometry } from './tear';

/** 發現時的一行：塗黑寫成同樣字數的 ■ */
const foundLine = (segs: readonly Segment[]): string =>
  segs.map((s) => (s.censored ? '■'.repeat(Array.from(s.text).length) : s.text)).join('');

const clean = (t: string) => t.replace(/\s+/g, ' ').trim();

export function gmText(h: Handout): string {
  const out: string[] = [];
  const name = handoutName(h) || S.untitled;
  out.push(S.gm.head(name, S.themes[h.theme]), '');
  const fields = THEME_FIELDS[h.theme];
  const sms = fields.marker === 'sent';
  /* 發現時 */
  out.push(S.gm.found);
  if (fields.title && h.title.trim()) out.push(`${S.gm.title}：${h.title.trim()}`);
  for (const k of fields.extras) {
    const v = h.extra[k].trim();
    if (v) out.push(`${S.extras[k]}：${v}`);
  }
  /* 號數・版面（2026-12-07 補充；填了才有這一行） */
  if (h.theme === 'newspaper' && h.news?.issue?.trim())
    out.push(`${S.newsIssue}：${h.news.issue.trim()}`);
  if (h.theme === 'manuscript' && h.doc) {
    if (h.doc.tag.trim()) out.push(`${S.docTag}：${h.doc.tag.trim()}`);
    if (h.doc.date.trim()) out.push(`${S.docDate}：${h.doc.date.trim()}`);
    if (h.doc.signature.trim()) out.push(`${S.docSignature}：${h.doc.signature.trim()}`);
  }
  if (h.theme === 'newspaper' && h.vertical && h.news) {
    if (h.news.subhead.trim()) out.push(`${S.newsSubhead}：${h.news.subhead.trim()}`);
    if (h.news.caption.trim()) out.push(`${S.newsCaption}：${h.news.caption.trim()}`);
  }
  const lines = parseBody(h.body);
  if (!sms && lines.length) {
    out.push(`${S.gm.body}：`);
    for (const l of lines) out.push(foundLine(l));
  }
  /* 解讀後：塗黑的原文 */
  if (!sms) {
    out.push('', S.gm.decoded);
    const censored = lines.flatMap((l) => l.filter((s) => s.censored).map((s) => s.text));
    if (!censored.length) out.push(S.gm.noCensor);
    censored.forEach((t, i) => {
      out.push(`${i + 1}. 「${t}」`);
    });
    if (censored.length && h.keepCensor) out.push(S.gm.keepCensor);
  }
  /* 簡訊 */
  if (sms) {
    out.push('', S.gm.chat);
    if (h.extra.contact.trim()) out.push(`${S.gm.contact}：${h.extra.contact.trim()}`);
    chatMessages(h).forEach((m, i) => {
      const who =
        m.side === 'other' && m.name.trim()
          ? `${S.gm.side.other} ${m.name.trim()}`
          : S.gm.side[m.side];
      const text = clean(m.text);
      let line = `${i + 1}. ${who}：${text}`;
      if (m.corrupt) line = `${i + 1}. ${who}：${S.gm.corrupt(clean(garbledOf(m)), text)}`;
      if (m.recalled) line = `${i + 1}. ${who}：${S.gm.recalled(text)}`;
      out.push(line);
    });
  }
  /* UV */
  const marks = h.marks ?? [];
  out.push('', S.gm.uv);
  const uv: string[] = [];
  for (const m of marks) {
    if (m.kind === 'uvink' && m.text.trim()) uv.push(S.gm.uvInk(clean(m.text)));
    if (m.kind === 'uvseal') uv.push(S.gm.uvSeal(clean(m.text)));
  }
  const wiped = marks.filter((m) => m.kind === 'blood' && m.wiped).length;
  const blood = marks.filter((m) => m.kind === 'blood' && !m.wiped).length;
  if (wiped) uv.push(S.gm.luminol(wiped));
  if (blood && (wiped || uv.length)) uv.push(S.gm.bloodGlow(blood));
  out.push(...(uv.length ? uv.map((t) => `- ${t}`) : [S.gm.noUv]));
  /* 其他證據小物 */
  const others = marks.filter(
    (m) => !['uvink', 'uvseal'].includes(m.kind) && !(m.kind === 'blood' && m.wiped),
  );
  if (others.length) {
    out.push('', S.gm.marks);
    const bars = others.filter((m) => m.kind === 'redact');
    if (bars.length) out.push(`- ${S.gm.redacts(bars.length, bars.filter((m) => !m.keep).length)}`);
    for (const m of others) {
      if (m.kind === 'stamp' && m.text.trim()) out.push(`- ${S.gm.stampText(clean(m.text))}`);
      if (m.kind === 'note' && m.text.trim()) out.push(`- ${S.gm.noteText(clean(m.text))}`);
    }
    const counts = (MARK_KINDS as readonly MarkKind[])
      .filter((k) => ['circle', 'line', 'cross', 'blood', 'tape'].includes(k))
      .map((k) => [k, others.filter((m) => m.kind === k).length] as const)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => S.gm.count(S.markNames[k], n));
    if (counts.length) out.push(`- ${counts.join('、')}`);
  }
  /* 撕碎 */
  if (tearActive(h.tear)) {
    const g = tearGeometry(h.tear, h.width, h.height);
    out.push('', S.gm.tear, S.gm.tearLine(S.tearModes[h.tear.mode], g.count, h.tear.seed));
  }
  return `${out.join('\n')}\n`;
}
