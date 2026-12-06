/**
 * 技能卡產生器的資料模型（規格第 3.1 節）：初始資料與範例、讀檔的整理（缺欄位、超出範圍、壞資料）、
 * 抗性的等級、數字的顯示、圖的參照。
 */
import { describe, expect, it } from 'vitest';
import { keywordIndex, parseMarks, resolveMark } from '@/tools/skill-card/markup';
import {
  ATTR_COUNT,
  CARD_LIMIT,
  cleanKeywordName,
  cleanRatio,
  currentCard,
  DATA_VERSION,
  defaultAttrs,
  docRefs,
  GRADE_CARD_COLORS,
  GRADE_UI_CLASSES,
  guardStrikes,
  initialDoc,
  KEYWORD_LIMIT,
  newCard,
  newSkill,
  normalizeDoc,
  PACK_SINS,
  RANGE,
  ratioText,
  refIds,
  resistGrade,
  SIZE,
  SKILL_LIMIT,
  signed,
  TRAIT_LIMIT,
  usesAttackType,
} from '@/tools/skill-card/model';

describe('初始資料', () => {
  it('一張範例角色卡、7 個屬性（依順序對應素材包）、範例關鍵字', () => {
    const d = initialDoc();
    expect(DATA_VERSION).toBe(1);
    expect(d.cards).toHaveLength(1);
    expect(currentCard(d).kind).toBe('character');
    expect(d.attrs.map((a) => a.pack)).toEqual([...PACK_SINS]);
    expect(d.attrs.map((a) => a.name)).toEqual(['火', '土', '雷', '風', '水', '冰', '闇']);
    expect(d.keywords.length).toBeGreaterThan(5);
    expect(normalizeDoc(d)).toEqual(d);
  });

  it('範例卡說明裡的標記都找得到（自己的關鍵字或硬幣）', () => {
    const d = initialDoc();
    const ctx = { keywords: d.keywords, packStatus: new Map() };
    const index = keywordIndex(d.keywords);
    for (const s of currentCard(d).skills)
      for (const t of parseMarks(s.desc))
        if (t.kind === 'mark') expect(resolveMark(t.name, ctx, index), t.name).not.toBeNull();
    const kwBlock = currentCard(d).skills.find((s) => s.kind === 'keyword');
    expect(d.keywords.some((k) => k.id === kwBlock?.keywordId)).toBe(true);
  });

  it('新的角色卡與奧義卡的預設技能', () => {
    expect(newCard('character').skills.map((s) => s.kind)).toEqual([
      'attack',
      'attack',
      'attack',
      'defense',
      'passive',
      'passive',
    ]);
    expect(newCard('ultimate').skills.map((s) => s.kind)).toEqual(['attack', 'attack', 'passive']);
    expect(newCard('ultimate').costs).toHaveLength(ATTR_COUNT);
    expect(newSkill('passive').reqs.map((r) => r.label)).toEqual(['持有', '共鳴']);
  });
});

describe('讀檔的整理', () => {
  it('看不懂的資料：放一張新卡、預設屬性與範例關鍵字', () => {
    for (const raw of [null, 1, 'x', [], {}]) {
      const d = normalizeDoc(raw);
      expect(d.cards).toHaveLength(1);
      expect(d.currentId).toBe(d.cards[0].id);
      expect(d.attrs).toEqual(defaultAttrs());
    }
  });

  it('數值夾在範圍內、種類不認得時用預設、文字限制長度與換行', () => {
    const d = normalizeDoc({
      cards: [
        {
          id: 'c1',
          kind: 'ultimate',
          layout: 'diagonal',
          height: 99999,
          width: 1,
          name: 'a\nb'.repeat(40),
          color: 'red',
          rarity: 9,
          grade: 7,
          hp: -5,
          resist: [0.123, 'x', 99],
          costs: [1, 2],
          traits: [{ text: '甲' }, { text: '甲' }, { text: '' }, ...Array(20).fill({ text: '乙' })],
          skills: [
            {
              id: 's1',
              kind: 'attack',
              coins: 999,
              basePower: -5000,
              coinPower: 1.6,
              frame: 4,
              attr: 'a9',
              image: 'javascript:alert(1)',
              keywordId: 'nope',
            },
            { id: 's1', kind: 'teleport' },
          ],
        },
      ],
      keywords: [{ id: 'k1', name: '[燃燒]', color: '#ABCDEF', desc: 'x\r\ny' }],
    });
    const c = d.cards[0];
    expect(c.kind).toBe('ultimate');
    expect(c.layout).toBe('horizontal');
    expect(c.height).toBe(SIZE.height.max);
    expect(c.width).toBe(SIZE.width.min);
    expect(c.name).not.toContain('\n');
    expect(c.name.length).toBeLessThanOrEqual(40);
    expect(c.color).toBe(newCard('ultimate').color);
    expect(c.rarity).toBe(1);
    expect(c.grade).toBe(1);
    expect(c.hp).toBe(RANGE.hp[0]);
    expect(c.resist).toEqual([0.12, 1, RANGE.resist[1]]);
    expect(c.costs).toEqual([1, 2, 0, 0, 0, 0, 0]);
    expect(c.traits.map((t) => t.text)).toEqual(['甲', '乙']);
    const [s1, s2] = c.skills;
    expect(s1.coins).toBe(RANGE.coins[1]);
    expect(s1.basePower).toBe(RANGE.basePower[0]);
    expect(s1.coinPower).toBe(2);
    expect(s1.frame).toBe(1);
    expect(s1.attr).toBe('a1');
    expect(s1.image).toBe('');
    expect(s1.keywordId).toBe('');
    expect(s2.kind).toBe('attack');
    expect(s2.id).not.toBe('s1');
    expect(d.keywords[0]).toMatchObject({ name: '燃燒', color: '#abcdef', desc: 'x\ny' });
  });

  it('上限：卡片、技能、特徵、關鍵字', () => {
    const many = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
    const d = normalizeDoc({
      cards: many(CARD_LIMIT + 5, (i) => ({
        id: `c${i}`,
        skills: many(SKILL_LIMIT + 3, (j) => ({ id: `s${j}`, kind: 'note' })),
        traits: many(TRAIT_LIMIT + 3, (j) => ({ text: `t${j}` })),
      })),
      keywords: many(KEYWORD_LIMIT + 3, (i) => ({ id: `k${i}`, name: `k${i}` })),
    });
    expect(d.cards).toHaveLength(CARD_LIMIT);
    expect(d.cards[0].skills).toHaveLength(SKILL_LIMIT);
    expect(d.cards[0].traits).toHaveLength(TRAIT_LIMIT);
    expect(d.keywords).toHaveLength(KEYWORD_LIMIT);
  });

  it('IconRef 只收認得的寫法', () => {
    const d = normalizeDoc({
      cards: [
        {
          icon: 'pack:sinner-icon/test_icon',
          portrait: { id: 'abcdef012345', place: { zoom: 2, x: 0.1, y: 0, turns: 1 } },
          skills: [
            { kind: 'attack', image: 'shape:flame' },
            { kind: 'attack', image: 'asset:0123456789abcdef01234567' },
            { kind: 'attack', image: 'mine:0123456789abcdef01234567' },
            { kind: 'attack', image: 'http://example.com/a.png' },
          ],
        },
      ],
    });
    const c = d.cards[0];
    expect(c.icon).toBe('pack:sinner-icon/test_icon');
    expect(c.portrait).toEqual({ id: 'abcdef012345', place: { zoom: 2, x: 0.1, y: 0, turns: 1 } });
    expect(c.skills.map((s) => s.image)).toEqual([
      'shape:flame',
      'asset:0123456789abcdef01234567',
      'mine:0123456789abcdef01234567',
      '',
    ]);
    const refs = docRefs(d);
    expect(refIds(refs, 'asset')).toEqual(['abcdef012345', '0123456789abcdef01234567']);
    expect(refIds(refs, 'mine')).toEqual(['0123456789abcdef01234567']);
  });

  it('屬性：名字空白時用預設、素材包的對應可以關掉', () => {
    const d = normalizeDoc({
      cards: [],
      attrs: [
        { id: 'a1', name: '  ', color: '#000000', pack: '' },
        { id: 'a2', pack: 'nope' },
      ],
    });
    expect(d.attrs[0]).toEqual({ id: 'a1', name: '火', color: '#000000', pack: '' });
    expect(d.attrs[1].pack).toBe('lust');
  });

  it('特徵：去頭尾空白，空的與去空白後重複的拿掉', () => {
    const d = normalizeDoc({
      cards: [{ traits: [{ text: ' a ' }, { text: 'a' }, { text: '' }, { text: '   ' }] }],
    });
    expect(d.cards[0].traits).toEqual([{ text: 'a', crossed: false }]);
  });

  it('關鍵字的名字不能有方括號', () => {
    expect(cleanKeywordName('[燃燒]')).toBe('燃燒');
    expect(cleanKeywordName('［護盾］')).toBe('護盾');
    expect(cleanKeywordName('a\nb')).toBe('a b');
  });
});

describe('顯示', () => {
  it('抗性的等級：0.5 以下無效、0.5～1 之間耐受、1 普通、1～1.5 之間弱點、1.5 以上致命', () => {
    expect([0, 0.5, 0.51, 0.99, 1, 1.25, 1.49, 1.5, 2].map(resistGrade)).toEqual([
      'immune',
      'immune',
      'endure',
      'endure',
      'normal',
      'weak',
      'weak',
      'fatal',
      'fatal',
    ]);
  });

  it('等級的顏色：卡上用 DESIGN 深色主題的語意色、介面用 token 類別，五級都不同', () => {
    expect(new Set(Object.values(GRADE_CARD_COLORS)).size).toBe(5);
    expect(new Set(Object.values(GRADE_UI_CLASSES)).size).toBe(5);
    expect(GRADE_UI_CLASSES.fatal).toBe('text-danger');
  });

  it('倍率的整理：兩位小數、夾在 0～9.99', () => {
    expect([0.75, 1.494, 9.99, 12, -1, 0.755].map(cleanRatio)).toEqual([
      0.75, 1.49, 9.99, 9.99, 0, 0.76,
    ]);
  });

  it('回擊型的防禦才要攻擊類型', () => {
    expect(
      ['guard', 'clash-guard', 'evade', 'counter', 'clash-counter'].map((g) =>
        guardStrikes(g as never),
      ),
    ).toEqual([false, false, false, true, true]);
    expect(usesAttackType({ kind: 'attack', defense: 'guard' })).toBe(true);
    expect(usesAttackType({ kind: 'defense', defense: 'evade' })).toBe(false);
    expect(usesAttackType({ kind: 'defense', defense: 'counter' })).toBe(true);
  });

  it('有正負號的數字與倍率', () => {
    expect([3, 0, -2].map(signed)).toEqual(['+3', '+0', '-2']);
    expect([1, 1.5, 0.25, 2.1].map(ratioText)).toEqual(['×1', '×1.5', '×0.25', '×2.1']);
  });
});
