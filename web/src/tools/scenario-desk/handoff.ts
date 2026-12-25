/** 資訊卡片 → 主持台：做成一頁送出卡片。卡片裡的文字和「複製」拿到的一樣，貼到聊天欄不會變。 */
import { type CardKind, type Doc, newId, newPage, newScenario, type Page } from './model';
import { type Card, type CardType, cardText, outputTitle, TYPE_INFO } from './scenario-cards/logic';

const KIND_OF: Record<CardType, CardKind> = {
  scene: 'desc',
  location: 'info',
  document: 'info',
  npc: 'info',
  skill: 'info',
  memo: 'secret',
  item: 'info',
  rule: 'info',
  ho1: 'secret',
  ho2: 'secret',
  ho3: 'secret',
  ho4: 'secret',
};
const paragraph = (line: string): Doc =>
  line ? { type: 'paragraph', content: [{ type: 'text', text: line }] } : { type: 'paragraph' };

/** 一行一段：主持台複製時段落之間只換行 */
export const cardNode = (card: Card): Doc => ({
  type: 'sendCard',
  attrs: {
    id: newId('d'),
    kind: KIND_OF[card.type],
    title: outputTitle(card).slice(0, 200),
    speaker: '',
    channel: '',
  },
  content: cardText(card).trimEnd().split(/\r?\n/).map(paragraph),
});

/** 同一種類型的放在一起，前面一個小標題 */
export function cardsDoc(cards: readonly Card[]): Doc {
  const types = [...new Set(cards.map((c) => c.type))];
  const content = types.flatMap((type): Doc[] => [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: TYPE_INFO[type].label }],
    },
    ...cards.filter((c) => c.type === type).map(cardNode),
  ]);
  return { type: 'doc', content: [...content, { type: 'paragraph' }] };
}

/** 全文照空行分段，段裡的換行留著 */
export const textDoc = (text: string): Doc => ({
  type: 'doc',
  content: text.split(/\n{2,}/).map((block) => {
    const content = block
      .split('\n')
      .flatMap((line, i): Doc[] => [
        ...(i ? [{ type: 'hardBreak' }] : []),
        ...(line ? [{ type: 'text', text: line }] : []),
      ]);
    return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
  }),
});

export interface Bundle {
  name: string;
  text: string;
  cards: readonly Card[];
}

/** 這些東西要變成哪幾頁；有全文時卡片放在它底下 */
export function pagesOf({ name, text, cards }: Bundle, base = 0): { page: Page; doc: Doc }[] {
  const out: { page: Page; doc: Doc }[] = [];
  const script = text.trim();
  if (script) out.push({ page: newPage(name || '劇本內文', base), doc: textDoc(script) });
  if (cards.length)
    out.push({
      page: newPage(script || !name ? '資訊卡片' : `${name}：資訊卡片`, base + (script ? 1 : 0)),
      doc: cardsDoc(cards),
    });
  return out;
}

/** 主持台現在開著哪一份（第一次用時會先開範例） */
export async function deskTitle(): Promise<{ title: string; sample: boolean }> {
  const { start, workNow } = await import('./store');
  await start();
  const { sampleScenario } = await import('./sample');
  const { title } = workNow();
  return { title, sample: title === sampleScenario().work.title };
}

/** 放進主持台：加在開著的那一份最後，或另外開一份；傳回加了幾頁（0＝放不下） */
export async function toDesk(bundle: Bundle, where: 'open' | 'new'): Promise<number> {
  const { addScenario, editWork, openPage, setDoc, start, workNow } = await import('./store');
  const { LIMITS } = await import('./model');
  await start();
  const made = pagesOf(bundle);
  const [first] = made;
  if (!first) return 0;
  if (where === 'new') {
    const s = newScenario(bundle.name || '新的劇本');
    s.work.pages = made.map((m) => m.page);
    s.docs = Object.fromEntries(made.map((m) => [m.page.id, m.doc]));
    s.page = first.page.id;
    await addScenario(s);
    return made.length;
  }
  if (workNow().pages.length + made.length > LIMITS.pages) return 0;
  for (const m of made) setDoc(m.page.id, m.doc);
  editWork((d) => {
    d.pages.push(...made.map((m) => m.page));
  });
  openPage(first.page.id);
  return made.length;
}
