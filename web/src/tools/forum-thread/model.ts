import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom } from '@/core/vector/kit';

export const TOOL_ID = 'forum-thread';
export const STYLES = ['bbs', 'anon', 'modern'] as const;
export type Style = (typeof STYLES)[number];
export const VOTES = ['up', 'none', 'down'] as const;
export type Vote = (typeof VOTES)[number];
export const MAX_POSTS = 80;
export interface Post {
  id: string;
  /** 只有主持人看得到：同一個人就會有同一個代號 */
  who: string;
  /** 顯示的名字（空白＝用版面預設的） */
  name: string;
  text: string;
  /** 空白＝自動往後排 */
  time: string;
  vote: Vote;
  /** 現代卡片的讚數 */
  likes: number;
  deleted: boolean;
}
export interface ForumDoc {
  style: Style;
  board: string;
  title: string;
  /** 沒寫名字時叫什麼 */
  anon: string;
  posts: Post[];
  /** 第 1 樓的時間 */
  start: string;
  /** 平均幾分鐘一樓 */
  gap: number;
  showId: boolean;
  /** 只顯示到第幾樓（0＝全部） */
  shown: number;
  footer: string;
  width: number;
  size: number;
  seed: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newPost = (who = '', text = ''): Post => ({
  id: uid(),
  who,
  name: '',
  text,
  time: '',
  vote: 'none',
  likes: 0,
  deleted: false,
});
const post = (id: string, who: string, text: string, more: Partial<Post> = {}): Post => ({
  ...newPost(who, text),
  id,
  ...more,
});
export const initialDoc = (): ForumDoc => ({
  style: 'anon',
  board: '都市傳說版',
  title: '有人知道 27-0909 這個電話號碼嗎',
  anon: '匿名的居民',
  posts: [
    post(
      'p1',
      '樓主',
      '整理外婆的遺物時，照片背面寫著這個號碼。\n打過去響了三聲就接通了，可是對方沒有說話。\n背景好像有水聲。',
      { likes: 41, vote: 'up' },
    ),
    post('p2', '路人甲', '27 是北谷鎮的區碼，早就停用了吧', { likes: 12, vote: 'none' }),
    post('p3', '鎮民', '>>1\n不要再打了。', { likes: 88, vote: 'down' }),
    post('p4', '路人乙', '我剛剛也打了，是一個女的，說她在井邊等我\n這是什麼活動嗎？', {
      likes: 27,
      vote: 'up',
    }),
    post('p5', '鎮民', '', { deleted: true }),
    post('p6', '樓主', '>>4\n我這邊沒有人說話啊。\n你聽到的是幾歲的聲音？', { likes: 9 }),
    post('p7', '路人乙', '大概跟我女兒差不多\n奇怪，我什麼時候有女兒的', {
      likes: 156,
      vote: 'up',
    }),
  ],
  start: '2003/10/09 23:41',
  gap: 6,
  showId: true,
  shown: 0,
  footer: '這個討論串已經無法再回覆。',
  width: 760,
  size: 20,
  seed: 1,
});
export function normalize(raw: unknown): ForumDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  return {
    style: asOneOf(d.style, STYLES, f.style),
    board: asText(d.board, f.board, 30),
    title: asText(d.title, f.title, 80),
    anon: asText(d.anon, f.anon, 20),
    posts: Array.isArray(d.posts)
      ? asArray(d.posts)
          .slice(0, MAX_POSTS)
          .map((v): Post => {
            const p = asRecord(v);
            let id = asText(p.id, '', 40) || uid();
            if (seen.has(id)) id = uid();
            seen.add(id);
            return {
              id,
              who: asText(p.who, '', 30),
              name: asText(p.name, '', 24),
              text: asText(p.text, '', 1500),
              time: asText(p.time, '', 30),
              vote: asOneOf(p.vote, VOTES, 'none'),
              likes: asInt(p.likes, 0, 0, 999999),
              deleted: asBool(p.deleted, false),
            };
          })
      : f.posts,
    start: asText(d.start, f.start, 30),
    gap: asInt(d.gap, f.gap, 0, 1440),
    showId: asBool(d.showId, f.showId),
    shown: asInt(d.shown, 0, 0, MAX_POSTS),
    footer: asText(d.footer, f.footer, 80),
    width: asInt(d.width, f.width, 480, 1200),
    size: asInt(d.size, f.size, 14, 32),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<ForumDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 同一個人同一串代號；沒寫是誰＝每樓都不同 */
export function codeOf(d: ForumDoc, i: number, len = 8): string {
  const p = d.posts[i]!;
  const key = p.who.trim() || p.name.trim() || `#${p.id}`;
  const r = createRandom(`forum-${d.seed}-${key}`);
  const set = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  return Array.from({ length: len }, () => set[r.int(0, set.length - 1)]).join('');
}
export const parseTime = (t: string): Date | null => {
  const m = /^\s*(\d{4})\D(\d{1,2})\D(\d{1,2})\D+(\d{1,2})\D(\d{1,2})/.exec(t.normalize('NFKC'));
  if (!m) return null;
  const v = new Date(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!);
  return Number.isNaN(v.getTime()) ? null : v;
};
const two = (n: number) => String(n).padStart(2, '0');
export const formatTime = (v: Date): string =>
  `${v.getFullYear()}/${two(v.getMonth() + 1)}/${two(v.getDate())} ${two(v.getHours())}:${two(v.getMinutes())}`;
/** 每樓的時間：沒寫的從上一樓往後推；寫得出日期的就從那裡接下去，寫別的字照印 */
export function timesOf(d: ForumDoc): string[] {
  let at = parseTime(d.start);
  const r = createRandom(`time-${d.seed}`);
  return d.posts.map((p, i) => {
    const step = d.gap ? Math.max(1, Math.round(d.gap * r.range(0.3, 1.7))) : 0;
    if (p.time.trim()) {
      const v = parseTime(p.time);
      if (!v) return p.time.trim();
      at = v;
      return formatTime(v);
    }
    if (!at) return i ? '' : d.start.trim();
    if (i) at = new Date(at.getTime() + step * 60000);
    return formatTime(at);
  });
}
/** 貼上的對話：「名字：內容」開新的一樓，其他行接在上一樓後面，空行也分樓 */
export function parsePosts(text: string): Post[] {
  const out: Post[] = [];
  let open = false;
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([^：:\s][^：:]{0,19})\s*[：:]\s*(.*)$/.exec(line);
    const isUrl = m && /^https?$/i.test(m[1]!);
    if (m && !isUrl) {
      out.push(newPost(m[1]!.trim(), m[2]!.trim()));
      open = true;
    } else if (!line.trim()) open = false;
    else if (open) {
      const last = out.at(-1)!;
      last.text = last.text ? `${last.text}\n${line.trim()}` : line.trim();
    } else {
      out.push(newPost('', line.trim()));
      open = true;
    }
    if (out.length > MAX_POSTS) break;
  }
  return out.slice(0, MAX_POSTS);
}
