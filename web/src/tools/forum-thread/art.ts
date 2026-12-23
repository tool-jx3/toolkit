import {
  estimateTextWidth,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { circle, createRandom, fitSize, line, path, rect, text } from '@/core/vector/kit';
import { codeOf, type ForumDoc, type Post, timesOf } from './model';
import { DELETED, VOTE_LABEL } from './strings';

interface Cursor {
  items: Shape[];
  y: number;
}
const linesOf = (p: Post, d: ForumDoc, size: number, width: number): string[] =>
  p.deleted
    ? [DELETED[d.style]]
    : p.text.split('\n').flatMap((t) => (t ? wrapEstimated(t, size, width) : ['']));
const isReply = (t: string) => /^>>\d+/.test(t);
const isQuote = (t: string) => /^[>＞]/.test(t) && !isReply(t);

/** 黑底 BBS：第 1 樓是文章，後面是一行一行的推文 */
function bbs(d: ForumDoc, count: number, c: Cursor): void {
  const s = d.size;
  const lh = Math.round(s * 1.5);
  const W = d.width;
  const pad = 22;
  const times = timesOf(d);
  const [op, ...rest] = d.posts.slice(0, count);
  const mono = PICTURE_MONO;
  const head = (label: string, value: string, right?: [string, string]) => {
    c.items.push(rect(0, c.y, W, lh, { fill: '#1c2f8c' }));
    const w = estimateTextWidth(label, s) + 20;
    c.items.push(
      rect(0, c.y, w, lh, { fill: '#c5c9cc' }),
      text(label, 10, c.y + lh / 2, s, { fill: '#1c2f8c', family: mono }),
    );
    let room = W - w - 24;
    if (right) {
      const [k, v] = right;
      const vw = estimateTextWidth(v, s) + 20;
      const kw = estimateTextWidth(k, s) + 20;
      c.items.push(
        rect(W - vw - kw, c.y, kw, lh, { fill: '#c5c9cc' }),
        text(k, W - vw - kw + 10, c.y + lh / 2, s, { fill: '#1c2f8c', family: mono }),
        text(v, W - vw + 10, c.y + lh / 2, s, { fill: '#e8e8e8', family: mono }),
      );
      room -= vw + kw;
    }
    c.items.push(
      text(value, w + 12, c.y + lh / 2, fitSize(value, s, room), { fill: '#e8e8e8', family: mono }),
    );
    c.y += lh;
  };
  const author = (i: number) => d.posts[i]!.name.trim() || codeOf(d, i, 7);
  if (op) {
    head(
      ' 作者 ',
      `${author(0)}${d.anon.trim() && !op.name.trim() ? ` (${d.anon.trim()})` : ''}`,
      d.board.trim() ? [' 看板 ', d.board.trim()] : undefined,
    );
    head(' 標題 ', d.title.trim() || '（沒有標題）');
    head(' 時間 ', times[0] ?? '');
    c.y += lh * 0.8;
    for (const t of linesOf(op, d, s, W - pad * 2)) {
      c.items.push(
        text(t, pad, c.y + lh / 2, s, {
          family: mono,
          fill: op.deleted ? '#808080' : isReply(t) || isQuote(t) ? '#3fb8b8' : '#d6d6d6',
        }),
      );
      c.y += lh;
    }
    c.y += lh * 0.6;
    c.items.push(
      text('--', pad, c.y + lh / 2, s, { family: mono, fill: '#d6d6d6' }),
      text(
        `※ 發信站：${d.board.trim() || '本站'}（代號 ${codeOf(d, 0)}）`,
        pad,
        c.y + lh * 1.5,
        s,
        { family: mono, fill: '#2fa32f' },
      ),
    );
    c.y += lh * 2.4;
  }
  rest.forEach((p, k) => {
    const i = k + 1;
    const time = (times[i] ?? '').replace(/^\d{4}\//, '');
    const mark = VOTE_LABEL[p.vote];
    const who = author(i);
    const left = pad + s * 1.6;
    const whoW = estimateTextWidth(`${who}: `, s) + 8;
    const timeW = estimateTextWidth(time, s) + 14;
    const body = p.deleted
      ? [DELETED.bbs]
      : p.text
          .split('\n')
          .flatMap((t) => wrapEstimated(t || ' ', s, W - left - whoW - timeW - pad));
    body.forEach((t, n) => {
      const y = c.y + lh / 2;
      c.items.push(
        text(n ? VOTE_LABEL.none : mark, pad, y, s, {
          family: mono,
          weight: 700,
          fill: n || p.vote === 'none' ? '#c03030' : p.vote === 'up' ? '#ffffff' : '#ff5050',
        }),
        text(`${who}`, left, y, s, { family: mono, fill: p.deleted ? '#808080' : '#e6e64a' }),
        text(`: ${t}`, left + whoW - 14, y, s, {
          family: mono,
          fill: p.deleted ? '#808080' : '#c2b22c',
        }),
      );
      if (n === body.length - 1)
        c.items.push(text(time, W - pad, y, s, { family: mono, anchor: 'end', fill: '#b9b9b9' }));
      c.y += lh;
    });
  });
  if (d.footer.trim() && count === d.posts.length) {
    c.y += lh * 0.8;
    c.items.push(
      rect(0, c.y, W, lh, { fill: '#20787c' }),
      text(d.footer.trim(), pad, c.y + lh / 2, fitSize(d.footer.trim(), s, W - pad * 2), {
        family: mono,
        fill: '#ffffff',
      }),
    );
    c.y += lh;
  } else c.y += 18;
}

/** 老派匿名版：米色底、綠名字、ID */
function anon(d: ForumDoc, count: number, c: Cursor): void {
  const s = d.size;
  const lh = Math.round(s * 1.55);
  const W = d.width;
  const pad = 26;
  const times = timesOf(d);
  const title = wrapEstimated(d.title.trim() || '（沒有標題）', s * 1.3, W - pad * 2 - 20);
  c.items.push(
    rect(0, 0, W, 46, { fill: '#c8b79c' }),
    text(`■ ${d.board.trim() || '匿名版'} ■`, pad, 24, 18, { weight: 700, fill: '#5a2a17' }),
    text(`${Math.max(0, count - 1)} 則回覆`, W - pad, 24, 15, { anchor: 'end', fill: '#5a2a17' }),
  );
  c.y = 64;
  title.forEach((t) => {
    c.items.push(
      text(t, pad, c.y + s * 0.9, s * 1.3, { weight: 700, family: PICTURE_SERIF, fill: '#c41d1d' }),
    );
    c.y += s * 1.8;
  });
  c.y += 10;
  const codes = d.posts.slice(0, count).map((_, i) => codeOf(d, i));
  d.posts.slice(0, count).forEach((p, i) => {
    const small = Math.round(s * 0.84);
    const no = `${i + 1}`;
    const name = p.name.trim() || d.anon.trim() || '匿名';
    const y = c.y + small * 0.7;
    let x = pad;
    const put = (t: string, fill: string, weight = 400) => {
      c.items.push(text(t, x, y, small, { fill, weight }));
      x += estimateTextWidth(t, small) + 10;
    };
    put(`${no} ：`, '#1b1b1b');
    put(p.deleted ? '已刪除' : name, p.deleted ? '#8b8576' : '#12752e', 700);
    const n = codes.slice(0, i + 1).filter((k) => k === codes[i]).length;
    const all = codes.filter((k) => k === codes[i]).length;
    const meta = [
      times[i],
      ...(d.showId && !p.deleted ? [`ID:${codes[i]}${all > 1 ? `（${n}/${all}）` : ''}`] : []),
    ].filter(Boolean);
    const metaText = meta.join('  ');
    if (x + estimateTextWidth(metaText, small) > W - pad) {
      c.y += small * 1.5;
      c.items.push(
        text(metaText, pad + small * 1.6, c.y + small * 0.7, small, { fill: '#4b463c' }),
      );
    } else
      c.items.push(
        text(metaText, x, y, small, { fill: all > 2 && d.showId ? '#b0231c' : '#4b463c' }),
      );
    c.y += small * 1.75;
    for (const t of linesOf(p, d, s, W - pad * 2 - s * 1.6)) {
      c.items.push(
        text(t, pad + s * 1.6, c.y + lh / 2, s, {
          fill: p.deleted ? '#8b8576' : isReply(t) ? '#1a3fbf' : isQuote(t) ? '#5e7d22' : '#1b1b1b',
        }),
      );
      c.y += lh;
    }
    c.y += s * 0.9;
  });
  if (d.footer.trim() && count === d.posts.length) {
    c.items.push(
      line(pad, c.y, W - pad, c.y, { stroke: '#a08d6c', width: 1.5 }),
      text(d.footer.trim(), W / 2, c.y + 26, fitSize(d.footer.trim(), 17, W - pad * 2), {
        anchor: 'middle',
        fill: '#7c2f1a',
      }),
    );
    c.y += 50;
  }
  c.y += 6;
}

const AVATAR = [
  '#7a8ea6',
  '#a67a8b',
  '#7da68a',
  '#a6987a',
  '#8a7aa6',
  '#6fa0a6',
  '#a6806a',
  '#8f9b62',
];
/** 現代卡片：圓頭像、讚數 */
function modern(d: ForumDoc, count: number, c: Cursor): void {
  const s = d.size;
  const lh = Math.round(s * 1.6);
  const W = d.width;
  const pad = 24;
  const times = timesOf(d);
  const heart = (x: number, y: number, on: boolean): Shape =>
    path(
      `M${x} ${y + 8}C${x - 14} ${y - 2} ${x - 7} ${y - 11} ${x} ${y - 4}C${x + 7} ${y - 11} ${x + 14} ${y - 2} ${x} ${y + 8}Z`,
      {
        fill: on ? '#e0506a' : 'none',
        stroke: on ? '#e0506a' : '#8b93a0',
        width: 1.8,
      },
    );
  c.items.push(
    rect(0, 0, W, 58, { fill: '#2b5d73' }),
    circle(36, 29, 12, { fill: '#ffffff', opacity: 0.9 }),
  );
  c.items.push(
    path('M29 29h14M36 22v14', { stroke: '#2b5d73', width: 3 }),
    text(d.board.trim() || '匿名看板', 60, 29, 20, { weight: 700, fill: '#ffffff' }),
  );
  c.y = 76;
  const codes = d.posts.map((_, i) => codeOf(d, i, 4).toUpperCase());
  d.posts.slice(0, count).forEach((p, i) => {
    const top = c.y;
    const own = codes[i] === codes[0];
    const left = i ? pad + 62 : pad;
    const body = linesOf(p, d, s, W - left - pad - 14);
    const title = i
      ? []
      : wrapEstimated(d.title.trim() || '（沒有標題）', s * 1.35, W - pad * 2 - 14);
    const name = p.name.trim() || d.anon.trim() || '匿名';
    const h = (i ? 18 : 58) + title.length * s * 1.9 + 34 + body.length * lh + 46;
    c.items.push(
      rect(12, top, W - 24, h, { fill: '#ffffff', stroke: '#dfe3e8', width: 1.2, radius: 12 }),
    );
    const color = AVATAR[createRandom(codes[i]!).int(0, AVATAR.length - 1)]!;
    const ax = i ? 46 : 48;
    const ay = top + 36;
    c.items.push(circle(ax, ay, 21, { fill: p.deleted ? '#c9ced6' : color }));
    c.items.push(
      text(p.deleted ? '—' : codes[i]!.slice(0, 1), ax, ay + 1, 20, {
        anchor: 'middle',
        weight: 700,
        fill: '#ffffff',
      }),
    );
    let y = top + 26;
    c.items.push(
      text(p.deleted ? '已移除的使用者' : name, 80, y, 17, {
        weight: 700,
        fill: p.deleted ? '#8b93a0' : '#253041',
      }),
    );
    const nameW = estimateTextWidth(p.deleted ? '已移除的使用者' : name, 17);
    if (own && i && !p.deleted)
      c.items.push(
        rect(80 + nameW + 10, y - 11, 44, 22, { fill: '#2b5d73', radius: 11 }),
        text('原PO', 80 + nameW + 32, y, 12, { anchor: 'middle', weight: 700, fill: '#ffffff' }),
      );
    c.items.push(
      text(`B${i + 1}`, W - 34, y, 15, { anchor: 'end', weight: 700, fill: '#8b93a0' }),
      text(
        [times[i], ...(d.showId && !p.deleted ? [`#${codes[i]}`] : [])]
          .filter(Boolean)
          .join(' ・ '),
        80,
        y + 22,
        14,
        { fill: '#8b93a0' },
      ),
    );
    y = top + (i ? 34 + 16 : 74);
    for (const t of title) {
      c.items.push(text(t, left, y + s * 0.95, s * 1.35, { weight: 700, fill: '#1c2430' }));
      y += s * 1.9;
    }
    for (const t of body) {
      c.items.push(
        text(t, left + (i ? -6 : 0), y + lh / 2 + 6, s, {
          fill: p.deleted ? '#8b93a0' : isReply(t) ? '#2f7fb8' : isQuote(t) ? '#7b8390' : '#253041',
        }),
      );
      y += lh;
    }
    if (!p.deleted) {
      c.items.push(
        heart(left + 6, y + 26, p.likes > 0),
        text(String(p.likes), left + 22, y + 26, 15, { fill: '#5b6472' }),
        text('回覆', left + 84, y + 26, 15, { fill: '#5b6472' }),
      );
    }
    c.y = top + h + 12;
  });
  if (d.footer.trim() && count === d.posts.length) {
    c.items.push(
      text(d.footer.trim(), W / 2, c.y + 18, fitSize(d.footer.trim(), 16, W - 60), {
        anchor: 'middle',
        fill: '#6b7482',
      }),
    );
    c.y += 42;
  }
}
const DRAW = { bbs, anon, modern } as const;
const BACK = { bbs: '#000000', anon: '#efe6d2', modern: '#eef1f4' } as const;
/** count：畫到第幾樓（不給＝照設定） */
export function forumPicture(d: ForumDoc, count = d.shown || d.posts.length): Picture {
  const c: Cursor = { items: [], y: 0 };
  DRAW[d.style](d, Math.min(count, d.posts.length), c);
  return {
    width: d.width,
    height: Math.max(160, Math.ceil(c.y)),
    background: BACK[d.style],
    items: c.items,
  };
}
