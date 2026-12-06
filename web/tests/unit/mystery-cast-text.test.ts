/**
 * 謀殺之謎配役的文字與圖片的排版（text.ts、render.ts）與「貼上清單」的解讀（actions.ts）：
 * - 結果的文字：純文字與 Discord（粗體、名字裡的符號跳脫）、附不附第幾希望、觀眾、沒人演、摘要；
 * - 玩家的回覆：看得懂的內容＋回覆碼（讀回來和填的一樣）；
 * - 圖片的排版（量字寬用假的函式，不用 DOM）：每一列、徽章、放不下時加「…」；
 * - 貼上清單：「名字｜介紹」「名字：介紹」、玩家名單的分隔。
 */
import { describe, expect, it } from 'vitest';
import { parsePlayerNames, parseRoleLines } from '@/tools/mystery-cast/actions';
import { castResult } from '@/tools/mystery-cast/assign';
import { exampleData } from '@/tools/mystery-cast/example';
import { type CastData, normalizeData } from '@/tools/mystery-cast/model';
import { fitText, layoutImage, type MeasureFn } from '@/tools/mystery-cast/render';
import { decodeReplyBody, formOf, REPLY_PREFIX } from '@/tools/mystery-cast/share';
import { escapeDiscord, replyText, resultText } from '@/tools/mystery-cast/text';

function small(): CastData {
  return normalizeData({
    title: '雪夜',
    formId: 'form01',
    seed: 's',
    roles: [
      { id: 'a', name: '管家' },
      { id: 'b', name: '*女主人*' },
      { id: 'c', name: '' },
      { id: 'd', name: '園丁', required: true },
    ],
    players: [
      { id: 'x', name: '小林', prefs: ['a'] },
      { id: 'y', name: 'Ana_2', prefs: ['b', 'a'], ng: ['d'] },
      { id: 'z', name: '', lock: 'd' },
    ],
  });
}

describe('結果的文字', () => {
  it('純文字：玩家 → 角色（第幾希望）、沒人演、摘要；名字空白時「玩家 N」「角色 N」', () => {
    const d = small();
    const r = castResult(d);
    expect(resultText(d, r, { style: 'plain', showRank: true })).toBe(
      [
        '【配役結果】雪夜',
        '小林 → 管家（第 1 希望）',
        'Ana_2 → *女主人*（第 1 希望）',
        '玩家 3 → 園丁（沒排）',
        '沒人演：角色 3',
        '第 1 希望 2／3 人｜平均名次 1.0｜沒排 1 人',
      ].join('\n'),
    );
    expect(resultText(d, r, { style: 'plain', showRank: false })).toBe(
      [
        '【配役結果】雪夜',
        '小林 → 管家',
        'Ana_2 → *女主人*',
        '玩家 3 → 園丁',
        '沒人演：角色 3',
      ].join('\n'),
    );
  });

  it('Discord：標題與角色粗體、清單、名字裡的 markdown 符號跳脫', () => {
    const d = small();
    const text = resultText(d, castResult(d), { style: 'discord', showRank: true });
    expect(text.split('\n').slice(0, 3)).toEqual([
      '**【配役結果】雪夜**',
      '- 小林 → **管家**（第 1 希望）',
      '- Ana\\_2 → **\\*女主人\\***（第 1 希望）',
    ]);
    expect(escapeDiscord('<@123> [a](b) ~x~ |y| `z`')).toBe(
      '\\<@\u200b123\\> \\[a\\](b) \\~x\\~ \\|y\\| \\`z\\`',
    );
  });

  it('Discord：@everyone、@here、@名字 不會真的提及（@ 後面插零寬空格）；純文字不變', () => {
    const d = normalizeData({
      title: '@everyone 開團',
      roles: [{ id: 'a', name: '@here' }],
      players: [{ id: 'x', name: '小林@家', prefs: ['a'] }],
    });
    const r = castResult(d);
    const md = resultText(d, r, { style: 'discord', showRank: false });
    expect(md).toBe('**【配役結果】@\u200beveryone 開團**\n- 小林@\u200b家 → **@\u200bhere**');
    expect(md).not.toMatch(/@(?!\u200b)/);
    const plain = resultText(d, r, { style: 'plain', showRank: false });
    expect(plain).toBe('【配役結果】@everyone 開團\n小林@家 → @here');
    expect(escapeDiscord('<@123> @everyone')).toBe('\\<@\u200b123\\> @\u200beveryone');
  });

  it('觀眾；沒有角色或玩家時是空字串', () => {
    const d = normalizeData({
      roles: [{ id: 'a', name: 'A' }],
      players: [
        { id: 'x', name: 'X', prefs: ['a'] },
        { id: 'y', name: 'Y' },
      ],
    });
    const text = resultText(d, castResult(d), { style: 'plain', showRank: true });
    /* X 的第 1 希望和 Y 沒排的成本一樣（角色只有一個），誰當觀眾由種子決定 */
    expect(text).toMatch(/^[XY] → 觀眾$/m);
    expect(
      resultText({ ...d, roles: [] }, castResult({ ...d, roles: [] }), {
        style: 'plain',
        showRank: true,
      }),
    ).toBe('');
  });
});

describe('玩家的回覆', () => {
  it('看得懂的內容＋回覆碼；回覆碼讀回來和填的一樣', () => {
    const form = formOf(small());
    const reply = {
      formId: 'form01',
      replyId: 'abcd1234',
      name: '阿哲',
      prefs: ['b', 'c'],
      ng: ['d'],
      message: '都可以\n謝謝',
    };
    const text = replyText(form, reply);
    const lines = text.split('\n');
    expect(lines.slice(0, 6)).toEqual([
      '【配役希望】雪夜',
      '名字：阿哲',
      '第 1 希望：*女主人*',
      '第 2 希望：角色 3',
      '不想要：園丁',
      '給 GM 的話：都可以 謝謝',
    ]);
    const code = /回覆碼：`(MCR1-[^`]+)`/.exec(lines[6])?.[1] ?? '';
    expect(decodeReplyBody(code.slice(REPLY_PREFIX.length))).toEqual(reply);
    expect(replyText(form, { ...reply, prefs: [], ng: [], message: '' }).split('\n')[2]).toBe(
      '希望：沒有排（哪個角色都可以）',
    );
  });

  it('劇本名、名字、角色名、給 GM 的話裡的反引號換成「｀」，只剩包住回覆碼的兩個；回覆碼裡是原文', () => {
    const form = formOf(
      normalizeData({ title: '`劇本`', formId: 'form01', roles: [{ id: 'a', name: 'A`1' }] }),
    );
    const reply = {
      formId: 'form01',
      replyId: 'abcd1234',
      name: '`小青',
      prefs: ['a'],
      ng: [],
      message: '用 `code` 寫的``話',
    };
    const text = replyText(form, reply);
    expect(text.split('`')).toHaveLength(3);
    expect(text).toContain('【配役希望】｀劇本｀');
    expect(text).toContain('名字：｀小青');
    expect(text).toContain('第 1 希望：A｀1');
    expect(text).toContain('給 GM 的話：用 ｀code｀ 寫的｀｀話');
    const code = /`(MCR1-[^`]+)`/.exec(text)?.[1] ?? '';
    expect(decodeReplyBody(code.slice(REPLY_PREFIX.length))).toEqual(reply);
  });
});

describe('圖片的排版', () => {
  /* 假的量字：每個字 size 寬 */
  const measure: MeasureFn = (t, size) => Array.from(t).length * size;

  it('一列一位玩家、徽章、沒人演與摘要；不附第幾希望時沒有徽章', () => {
    const d = exampleData({ formId: 'form01', seed: 'img', method: 'optimal' });
    const r = castResult(d);
    const l = layoutImage(d, r, { showRank: true }, measure);
    const texts = l.ops.flatMap((o) => (o.kind === 'text' ? [o.text] : []));
    expect(texts[0]).toBe('霧雨山莊的晚餐會');
    expect(texts[1]).toBe('配役結果｜總名次最小');
    expect(texts.filter((t) => /^第 \d 希望$/.test(t)).length).toBe(
      r.summary.playing - r.summary.unranked - r.summary.ng,
    );
    expect(texts.at(-1)).toMatch(/^第 1 希望 \d／5 人/);
    expect(l.width).toBe(720);
    const plain = layoutImage(d, r, { showRank: false }, measure);
    expect(plain.ops.some((o) => o.kind === 'text' && /希望/.test(o.text))).toBe(false);
    expect(plain.height).toBeLessThan(l.height);
  });

  it('放不下時從後面截掉加「…」', () => {
    expect(fitText('一二三四五', 100, 20, false, measure)).toBe('一二三四五');
    expect(fitText('一二三四五六', 100, 20, false, measure)).toBe('一二三四…');
    expect(fitText('一二三', 10, 20, false, measure)).toBe('…');
  });
});

describe('貼上清單', () => {
  it('角色：「名字｜介紹」「名字：介紹」、tab、只有名字；空行略過', () => {
    expect(parseRoleLines('管家｜在山莊三十年\n\n女主人：主辦人\n記者\tA|B\n  園丁  \n')).toEqual([
      { name: '管家', intro: '在山莊三十年' },
      { name: '女主人', intro: '主辦人' },
      { name: '記者', intro: 'A|B' },
      { name: '園丁', intro: '' },
    ]);
  });

  it('玩家：換行、「、」「，」「,」都能分隔', () => {
    expect(parsePlayerNames('小林、阿哲\n小雨,米米，大熊\n\n')).toEqual([
      '小林',
      '阿哲',
      '小雨',
      '米米',
      '大熊',
    ]);
  });
});
