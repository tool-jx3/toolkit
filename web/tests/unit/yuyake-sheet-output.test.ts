/**
 * 夕色染空角色卡的輸出與讀入（規格 3.7、2.2）：CCFOLIA 角色剪貼簿 JSON（欄位、狀態、參數、聊天面板、備註）、
 * fvtt-gss（Foundry VTT）匯出的角色 JSON 的欄位對應（v10 以後的 `system` 與以前的 `data`）、富文本轉純文字。
 */
import { describe, expect, it } from 'vitest';
import { parseCharacterClipboard } from '@/ccfolia';
import { exampleTable } from '@/tools/yuyake-sheet/example';
import { fromFvttGss, htmlToText, isFvttGssActor } from '@/tools/yuyake-sheet/fvtt';
import { defaultRules, newCharacter, settlement } from '@/tools/yuyake-sheet/model';
import {
  CCFOLIA_FIELDS,
  ccfoliaData,
  ccfoliaJson,
  ccfoliaMemo,
  chatPalette,
  outputTitle,
  pngFileName,
} from '@/tools/yuyake-sheet/output';

describe('CCFOLIA 角色資料（3.7）', () => {
  it('範例的栗栗：逐字的剪貼簿 JSON', () => {
    const a = exampleTable().characters[0];
    a.resources = { wonder: 7, feelings: 6, dreams: 3, memories: 1 };
    const text = ccfoliaJson(a);
    const parsed = JSON.parse(text);
    expect(Object.keys(parsed)).toEqual(['kind', 'data']);
    expect(Object.keys(parsed.data)).toEqual([...CCFOLIA_FIELDS]);
    expect(parsed.data).toEqual({
      name: '栗栗',
      initiative: 0,
      externalUrl: '',
      status: [
        { label: '奇妙', value: 7, max: 7 },
        { label: '思念', value: 6, max: 6 },
        { label: '夢', value: 3, max: 3 },
        { label: '回憶', value: 1, max: 1 },
      ],
      params: [
        { label: '變化值', value: '1' },
        { label: '野性值', value: '2' },
        { label: '成人值', value: '1' },
        { label: '孩童值', value: '3' },
      ],
      commands: [
        '【變化值】{變化值}',
        '【野性值】{野性值}',
        '【成人值】{成人值}',
        '【孩童值】{孩童值}',
        '《縮成一團》（花費 2）把身體縮成刺球，這個場景裡不會被抓起來。',
        ':奇妙-2',
        '《夜路的燈》（花費 4）在黑暗中讓背上的刺發出微光，照亮自己周圍。',
        ':奇妙-4',
        '《落葉被窩》（花費 3）把落葉堆成小被窩，讓一個人安心地睡著。',
        ':奇妙-3',
        '【弱點】《怕冷》 冬天的場景一開始就想睡，要有人叫醒才會行動。',
        'GETA 木屐占卜',
      ].join('\n'),
      memo: '真身：刺蝟\n年齡：外表約 8 歲\n性別：女\nPL：小安',
    });
    /* 共用的讀取：CCFOLIA 的格式 */
    const read = parseCharacterClipboard(text);
    expect(read.ok).toBe(true);
    expect(text.endsWith('}')).toBe(true);
    expect(text).toContain('\n  "data": {');
  });

  it('空白的角色：名字「無名的角色」、備註空白、聊天面板只有能力值與木屐占卜', () => {
    const c = newCharacter();
    expect(outputTitle(c)).toBe('無名的角色');
    expect(ccfoliaMemo(c)).toBe('');
    expect(chatPalette(c).split('\n')).toEqual([
      '【變化值】{變化值}',
      '【野性值】{野性值}',
      '【成人值】{成人值}',
      '【孩童值】{孩童值}',
      'GETA 木屐占卜',
    ]);
    expect(ccfoliaData(c).status?.every((s) => s.value === 0 && s.max === 0)).toBe(true);
  });

  it('特技：名稱空白的不輸出；花費不是數字時沒有扣奇妙的那一行；換行變成空白', () => {
    const c = newCharacter('x');
    c.powers = [
      { id: '1', name: '', cost: '3', effect: '沒有名字' },
      { id: '2', name: '變身', cost: '依時間帶', effect: '第一行\n第二行' },
      { id: '3', name: '  只有名字 ', cost: '', effect: '' },
      { id: '4', name: '沒有花費', cost: ' ', effect: '效果' },
      { id: '5', name: '全形', cost: '１２', effect: '' },
    ];
    c.extras = [
      { id: 'e', name: '', cost: '', effect: '', weakness: '只有弱點', weaknessEffect: '' },
    ];
    expect(chatPalette(c).split('\n').slice(4)).toEqual([
      '《變身》（花費 依時間帶）第一行 第二行',
      '《只有名字》',
      '《沒有花費》 效果',
      '《全形》（花費 １２）',
      ':奇妙-12',
      '【弱點】《只有弱點》',
      'GETA 木屐占卜',
    ]);
  });

  it('PNG 檔名：「名字_角色卡.png」，不能用的字換成 _', () => {
    expect(pngFileName(newCharacter('小紅'))).toBe('小紅_角色卡.png');
    expect(pngFileName(newCharacter('a/b'))).toBe('a_b_角色卡.png');
    expect(pngFileName(newCharacter('  '))).toBe('無名的角色_角色卡.png');
  });
});

/** fvtt-gss 的角色（照 template.json 的欄位；Foundry v10 以後的「匯出資料」） */
function fvttActor(key: 'system' | 'data' = 'system') {
  return {
    name: 'こがね',
    type: 'character',
    img: 'icons/svg/mystery-man.svg',
    [key]: {
      trueform: '狐',
      age: '10',
      gender: '女',
      raceimg: 'systems/gss/templates/img/fox.png',
      deletelock: false,
      biography: '<p>神社の<strong>狐</strong>。</p><p>好物：油揚げ&amp;お団子</p>',
      player: 'ミナ',
      isdreamed: false,
      visabledream: true,
      originalconnection: false,
      resources: {
        wonder: { value: 7, add: 0 },
        feelings: { value: '5', add: 0 },
        dream: { value: 3 },
      },
      attributes: {
        henge: { value: 4 },
        animal: { value: 2 },
        adult: { value: '1' },
        child: { value: 3 },
      },
      town: { contents: '愛情', value: 2, by: '2' },
    },
    items: [
      {
        name: 'ひかりのたま',
        type: 'power',
        [key]: { description: '光る玉を出す', for: '狐', cost: 4 },
      },
      {
        name: 'New Additionals',
        type: 'additionals',
        [key]: {
          for: '狐',
          cost: '6',
          addi: { name: 'きつねび', description: '青い火' },
          weak: { name: 'おあげ', description: '油揚げに弱い' },
        },
      },
      {
        name: 'たろう',
        type: 'connection',
        [key]: {
          to: { contents: '保護', value: '3' },
          by: { contents: '憧れ', value: 9 },
          memo: '近所の子',
          isthread: false,
        },
      },
      { name: 'ignored', type: 'other', [key]: {} },
      'bad',
    ],
    effects: [],
    flags: {},
  };
}

describe('讀入 fvtt-gss 的角色（2.2）', () => {
  for (const key of ['system', 'data'] as const)
    it(`欄位的對應（${key}）`, () => {
      const c = fromFvttGss(fvttActor(key));
      expect(c).not.toBeNull();
      if (!c) return;
      expect(c).toMatchObject({
        name: 'こがね',
        trueForm: '狐',
        age: '10',
        gender: '女',
        player: 'ミナ',
        intro: '神社の狐。\n好物：油揚げ&お団子',
        dreamShare: false,
        stats: { henge: 4, kemono: 2, otona: 1, kodomo: 3 },
        resources: { wonder: 7, feelings: 5, dreams: 3, memories: 0 },
      });
      expect(c.connections[0]).toMatchObject({
        town: true,
        mine: { content: '愛情', depth: 2 },
        theirs: { content: '接納', depth: 2 },
      });
      expect(c.connections[1]).toMatchObject({
        town: false,
        name: 'たろう',
        targetId: null,
        mine: { content: '保護', depth: 3 },
        theirs: { content: '憧れ', depth: 5 },
        memo: '近所の子',
      });
      expect(c.connections).toHaveLength(2);
      expect(c.powers).toEqual([
        { id: expect.any(String), name: 'ひかりのたま', cost: '4', effect: '光る玉を出す' },
      ]);
      expect(c.extras).toEqual([
        {
          id: expect.any(String),
          name: 'きつねび',
          cost: '6',
          effect: '青い火',
          weakness: 'おあげ',
          weaknessEffect: '油揚げに弱い',
        },
      ]);
      expect(c.log).toEqual([]);
    });

  it('和原作的計算相同：奇妙＝Σ to.value＋town.value、思念＝Σ by.value＋town.by（actor.mjs）', () => {
    const actor = fvttActor();
    const sys = actor.system as Record<string, unknown>;
    const town = sys.town as { value: number; by: string };
    const conns = actor.items.filter(
      (
        i,
      ): i is {
        name: string;
        type: string;
        system: { to: { value: string }; by: { value: number } };
      } => typeof i === 'object' && i.type === 'connection',
    );
    /* 原作的寫法（parseInt 加總；深度 9 照原作不夾） */
    const tos = conns.reduce((n, i) => n + Number.parseInt(String(i.system.to.value), 10), 0);
    const bys = conns.reduce((n, i) => n + Number.parseInt(String(i.system.by.value), 10), 0);
    const add = { wonder: tos + town.value, feelings: bys + Number.parseInt(town.by, 10) };
    const c = fromFvttGss(actor);
    if (!c) throw new Error('讀不到');
    const s = settlement(c, defaultRules());
    expect(s.wonder).toBe(add.wonder);
    /* 原作的深度沒有上限：9 → 本站夾到 5，差 4 */
    expect(s.feelings).toBe(add.feelings - 4);
    expect(s.bonus).toBe(0);
  });

  it('不是 fvtt-gss 的角色：null', () => {
    expect(isFvttGssActor(fvttActor())).toBe(true);
    for (const raw of [
      null,
      [],
      { name: 'x' },
      { name: 'x', type: 'character', system: { hp: 1 } },
      { name: 'x', type: 'item', system: { trueform: '' } },
      { kind: 'character', data: { name: 'x' } },
    ]) {
      expect(isFvttGssActor(raw)).toBe(false);
      expect(fromFvttGss(raw)).toBeNull();
    }
  });

  it('只有 NPC 的欄位（type: npc）也讀得到基本資料', () => {
    const c = fromFvttGss({
      name: '神主さん',
      type: 'npc',
      system: { trueform: '人間', age: '', gender: '', biography: '' },
    });
    expect(c).toMatchObject({ name: '神主さん', trueForm: '人間', powers: [], extras: [] });
    expect(c?.connections).toHaveLength(1);
  });

  it('富文本轉純文字', () => {
    expect(htmlToText('<p>a<br>b</p><p>c&nbsp;&lt;d&gt; &#x41;&#66;</p>')).toBe('a\nb\nc <d> AB');
    expect(htmlToText('<div>x</div>\n\n\n\n<div>y</div>')).toBe('x\n\ny');
    expect(htmlToText('')).toBe('');
    expect(htmlToText('&unknown; &#0;')).toBe('&unknown; &#0;');
  });
});
