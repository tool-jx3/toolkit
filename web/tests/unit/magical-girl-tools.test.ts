/** 2026-12-23 魔法少女題材的六個工具：讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN、各自的規則 */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import { CHARM_IDS, charm, METALS } from '@/core/vector/charms';
import { DRESSES, HAIRS, heroine, rearHair, WEAPONS } from '@/core/vector/heroine';
import { PROP_GROUPS } from '@/core/vector/papercutCatalog';
import { PROP_IDS, propShapes } from '@/core/vector/papercuts';
import { witchGlyph } from '@/core/vector/witchGlyphs';
import * as titleArt from '@/tools/anime-title/art';
import * as title from '@/tools/anime-title/model';
import * as henshin from '@/tools/henshin/model';
import { burst, flashAt, helix, PHASE, revealed, turnAt } from '@/tools/henshin/timeline';
import * as gemArt from '@/tools/magic-gem/art';
import * as gem from '@/tools/magic-gem/model';
import { ccfoliaGem, faceLabel } from '@/tools/magic-gem/strings';
import * as girlArt from '@/tools/magical-girl/art';
import * as girl from '@/tools/magical-girl/model';
import { ccfoliaGirl, girlText, teamText } from '@/tools/magical-girl/strings';
import { ART_PIECES, artOf, THEME_ARTS } from '@/tools/witch-barrier/arts';
import { arrange, artsIn, kindsIn, newPiece, piecesOf } from '@/tools/witch-barrier/layout';
import * as barrier from '@/tools/witch-barrier/model';
import { pieceName, placed, THEME_PROPS, themeSet } from '@/tools/witch-barrier/props';
import { autoScenery, itemsOf } from '@/tools/witch-barrier/scenery';
import * as witchArt from '@/tools/witch-file/art';
import * as witch from '@/tools/witch-file/model';
import { witchText } from '@/tools/witch-file/strings';
import { BUNDLES, NAMES } from '@/tools/witch-file/tables';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [title, henshin, gem, girl, barrier, witch] as unknown as Model[];
const spoil = (v: unknown, bad: unknown): unknown =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).map((k) => [k, bad]))
    : bad;
const spoilDeep = (v: unknown, bad: unknown): unknown => {
  if (Array.isArray(v)) return [...v.map((x) => spoilDeep(x, bad)), bad];
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoilDeep(x, bad)]));
  return bad;
};
describe.each(MODELS.map((m) => [m.TOOL_ID, m] as const))('%s 的內容', (_, m) => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, Number.NaN, [], {}, { id: 3 }, [null, 3, 'x', {}]])(
    '壞資料 %j 也整理成可以用的',
    (bad) => {
      for (const raw of [spoil(m.initialDoc(), bad), spoilDeep(m.initialDoc(), bad)]) {
        const d = m.normalize(raw);
        expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
        expect(Object.keys(d as object).sort()).toEqual(
          Object.keys(m.initialDoc() as object).sort(),
        );
      }
    },
  );
});

const sheet = (items: Picture['items']): Picture => ({ width: 1000, height: 1000, items });
const PICTURES: [string, () => Picture[]][] = [
  [
    '共用的象徵、小人、剪紙',
    () => [
      sheet(CHARM_IDS.map((id) => charm(id, 50, 50, 80, { fill: '#ff0000' }))),
      ...HAIRS.flatMap((hair) =>
        WEAPONS.map((weapon) =>
          sheet(
            heroine({
              hair,
              hairColor: '#334455',
              main: '#f0609a',
              sub: '#8a6be0',
              charm: 'moon',
              weapon,
            }),
          ),
        ),
      ),
      /* 每套服裝：三種姿勢（魔杖、劍、書）、很亮與很暗的顏色；從後面看的頭髮 */
      ...DRESSES.flatMap((dress) =>
        (['staff', 'sword', 'book'] as const).map((weapon, i) => {
          const look = {
            hair: HAIRS[i]!,
            hairColor: ['#ffffff', '#111111', '#7cba8c'][i]!,
            main: ['#ffffff', '#0a0a0a', '#ffe14d'][i]!,
            sub: ['#ffffff', '#1a1a1a', '#6a3fb0'][i]!,
            charm: 'star' as const,
          };
          return sheet([
            ...heroine({ ...look, weapon, dress }),
            ...rearHair(look),
            ...rearHair(look, true),
          ]);
        }),
      ),
      ...PROP_IDS.map((id) =>
        sheet(
          propShapes(id, { a: '#ff0000', b: '#00ff00', c: '#0000ff', p: '#ffffff', k: '#000000' }),
        ),
      ),
    ],
  ],
  [
    'magic-gem',
    () =>
      gem.CUTS.flatMap((cut) =>
        gem.FRAMES.flatMap((frame) => {
          const d = { ...gem.initialDoc(), cut, frame, chain: true };
          return [0, 45, 100].map((level) => gemArt.gemPicture(d, level));
        }),
      ).concat(
        METALS.map((metal) => gemArt.stagesPicture({ ...gem.initialDoc(), metal, stages: 11 })),
      ),
  ],
  [
    'magical-girl',
    () =>
      girl.TONES.flatMap((tone) =>
        [1, 2, 3, 5, 7].flatMap((size) => {
          const d = { ...girl.initialDoc(), tone, ...girl.rollTeam(tone, size, `t${size}`) };
          return [
            girlArt.teamPicture(d),
            girlArt.cardPicture(d.team[0]!, tone === 'dark', true),
            girlArt.cardPicture(d.team[0]!, tone === 'dark', false),
          ];
        }),
      ),
  ],
  [
    'witch-file',
    () => [
      ...witch.STYLES.flatMap((style) =>
        (['player', 'keeper'] as const).flatMap((side) =>
          [true, false].map((silhouette) =>
            witchArt.witchPicture({ ...witch.initialDoc(), style, silhouette }, side, null),
          ),
        ),
      ),
      ...witch.HEADS.flatMap((head) =>
        witch.BODIES.map((body, i) => {
          const d = witch.initialDoc();
          return witchArt.figurePicture({
            ...d,
            figure: {
              ...d.figure,
              head,
              body,
              arms: witch.ARMS[i % witch.ARMS.length]!,
              deco: witch.DECOS[i % witch.DECOS.length]!,
              seed: i + 1,
            },
          });
        }),
      ),
      witchArt.witchPicture(
        { ...witch.initialDoc(), runes: '', number: '', text: witch.normalize({}).text },
        'player',
        null,
      ),
    ],
  ],
  [
    'anime-title',
    () =>
      title.STYLES.flatMap((style) =>
        titleArt.CARDS.flatMap((id) => [
          titleArt.cardPicture({ ...title.initialDoc(), style }, id, null),
          titleArt.cardPicture(
            {
              ...title.initialDoc(),
              style,
              title: '',
              english: '',
              subtitle: '',
              eyecatch: '',
              nextTitle: '',
              nextText: '',
              ending: '',
              endText: '',
            },
            id,
            null,
          ),
        ]),
      ),
  ],
];
describe('畫出來的圖', () => {
  it.each(PICTURES)('%s：大小正常，沒有 NaN、Infinity、undefined', (_, make) => {
    for (const p of make()) {
      expect(p.width).toBeGreaterThan(10);
      expect(p.height).toBeGreaterThan(10);
      expect(p.items.length).toBeGreaterThan(0);
      const s = JSON.stringify(p, (k, v) => {
        if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${k} 是 ${v}`);
        return v;
      });
      expect(s).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});

describe('henshin 的流程', () => {
  it('由下往上現身：一直往上、不會退回去，最後整個人都出來', () => {
    let last = 0;
    for (let i = 0; i <= 100; i++) {
      const v = revealed(i / 100);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
    expect(revealed(PHASE.reveal - 0.01)).toBe(0);
    expect(revealed(1)).toBeGreaterThanOrEqual(1);
  });
  it('不轉圈時一直是正面；最後一定停在正面', () => {
    for (let i = 0; i <= 50; i++) expect(turnAt(i / 50, false)).toBe(1);
    expect(turnAt(1, true)).toBeCloseTo(1, 5);
  });
  it('閃白在 0～1 之間，最後一格沒有閃', () => {
    for (let i = 0; i <= 200; i++) {
      expect(flashAt(i / 200)).toBeGreaterThanOrEqual(0);
      expect(flashAt(i / 200)).toBeLessThanOrEqual(1);
    }
    expect(flashAt(1)).toBeLessThan(0.02);
    expect(burst(0.1)).toBeNull();
  });
  it('緞帶的點都是數字', () => {
    for (const u of [0, 0.2, 0.5, 0.9, 1]) {
      const h = helix(1, 3, u, { x: 100, top: 0, bottom: 300, radius: 80 });
      expect(h.pts).toHaveLength(h.depth.length);
      expect(h.pts.flat().every(Number.isFinite)).toBe(true);
    }
  });
});

describe('magic-gem 的階段', () => {
  it.each([2, 3, 5, 11])('分成 %i 階：從 0 到 100、每一階都不一樣', (n) => {
    const levels = gem.stageLevels(n);
    expect(levels).toHaveLength(n);
    expect(levels[0]).toBe(0);
    expect(levels.at(-1)).toBe(100);
    expect(new Set(levels).size).toBe(n);
  });
  it('棋子的資料：數值有上限，差分標籤和圖檔一樣', () => {
    const d = { ...gem.initialDoc(), gauge: '污濁' };
    const token = JSON.parse(ccfoliaGem(d));
    expect(token.kind).toBe('character');
    expect(JSON.stringify(token.data.status)).toContain('污濁');
    expect(faceLabel(d, 50)).toBe('污濁50');
  });
});

describe('magical-girl 的抽選', () => {
  it('同一個種子抽到同一隊；人數對；沒有空的欄位', () => {
    for (const tone of girl.TONES)
      for (let n = 1; n <= girl.MAX_TEAM; n++) {
        const t = girl.rollTeam(tone, n, `s${n}`);
        expect(girl.rollTeam(tone, n, `s${n}`)).toEqual(t);
        expect(t.team).toHaveLength(n);
        expect(t.bonds).toHaveLength(girl.bondCount(n));
        for (const g of t.team) for (const f of girl.FIELDS) expect(g[f].length).toBeGreaterThan(0);
      }
  });
  it('同一隊的代表色、象徵不重複，也不會有兩個一樣的代號', () => {
    for (let s = 0; s < 60; s++) {
      const { team } = girl.rollTeam('bright', 7, `dup${s}`);
      expect(new Set(team.map((g) => g.main)).size).toBe(7);
      expect(new Set(team.map((g) => g.charm)).size).toBe(7);
      expect(new Set(team.map((g) => g.title.split('的').at(-1))).size).toBe(7);
    }
  });
  it('留著的欄位重抽時不變', () => {
    const [a] = girl.rollTeam('dark', 1, 'keep').team;
    const b = girl.rollGirl('dark', 'other', [], { girl: a!, locks: ['name', 'wish', 'look'] });
    expect([b.name, b.wish, b.main, b.hair, b.charm]).toEqual([
      a!.name,
      a!.wish,
      a!.main,
      a!.hair,
      a!.charm,
    ]);
    expect(b.trait + b.item + b.move).not.toBe(a!.trait + a!.item + a!.move);
  });
  it('藏起願望與代價時，文字、棋子、圖上都找不到', () => {
    const d = girl.initialDoc();
    const g = d.team[0]!;
    for (const s of [
      girlText(g, false),
      ccfoliaGirl(g, false),
      JSON.stringify(girlArt.cardPicture(g, false, false)),
      teamText({ ...d, secrets: false }),
    ]) {
      expect(s).not.toContain(g.wish);
      expect(s).not.toContain(g.price);
    }
    expect(girlText(g, true)).toContain(g.wish);
  });
});

describe('witch-barrier 的主題', () => {
  it('每個主題三種位置都有東西，站著和吊著的不會是同一批', () => {
    for (const t of barrier.THEMES) {
      const p = THEME_PROPS[t];
      for (const list of [p.stand, p.hang, p.float]) {
        expect(list.length).toBeGreaterThanOrEqual(4);
        expect(new Set(list).size).toBe(list.length);
        for (const id of list) expect(PROP_IDS).toContain(id);
      }
    }
  });
  it('每一種剪紙都登記了名字、類別與位置，名字不重複', () => {
    const all = PROP_GROUPS.flatMap((g) => g.items);
    expect(all.map((q) => q.id).sort()).toEqual([...PROP_IDS].sort());
    expect(new Set(all.map((q) => q.label)).size).toBe(all.length);
    for (const q of all) {
      expect(q.places.length, q.id).toBeGreaterThan(0);
      expect(q.places.every(Boolean), q.id).toBe(true);
    }
  });
  it('自己挑：適合的放到適合的位置；沒有適合的就用全部的填', () => {
    const p = placed(['eye', 'chandelier', 'tent']);
    expect([p.stand, p.hang, p.float]).toEqual([['tent'], ['chandelier'], ['eye']]);
    expect(placed(['eye']).stand).toEqual(['eye']);
    expect(placed([]).hang).toEqual([]);
  });
  it('館藏圖：每個主題混進的都有、三種位置都分得到；沒開時和以前一樣', () => {
    for (const t of barrier.THEMES) {
      const arts = THEME_ARTS[t];
      expect(new Set(arts).size, t).toBe(arts.length);
      for (const id of arts) {
        expect(ART_PIECES, id).toContain(id);
        expect(pieceName(id), id).not.toBe('');
      }
      expect(themeSet(t, false)).toBe(THEME_PROPS[t]);
      const mixed = themeSet(t, true);
      for (const k of ['stand', 'hang', 'float'] as const)
        expect(
          mixed[k].some((id) => artOf(id)),
          `${t} ${k}`,
        ).toBe(true);
      const d = { ...barrier.initialDoc(), theme: t };
      d.back = { ...d.back, mix: true };
      expect(artsIn(d).length, t).toBeGreaterThan(5);
      expect(artsIn({ ...d, back: { ...d.back, mix: false } })).toEqual([]);
    }
  });
  it('館藏圖存了讀回來一樣；認不得的代號丟掉，不會和同名的剪紙混在一起', () => {
    const d = barrier.normalize({
      back: {
        mix: true,
        props: ['art:violin', 'violin', 'art:nope', 'plate:peaks:1', 'plate:nope:1'],
        pieces: [{ id: 'art:maskfox' }, { id: 'plate:city:7' }, { id: 'art:nope' }],
      },
    });
    expect(d.back.props).toEqual(['violin', 'art:violin', 'plate:peaks:1']);
    expect(d.back.pieces!.map((p) => p.id)).toEqual(['art:maskfox', 'plate:city:7']);
    expect(barrier.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(barrier.normalize({ theme: 'clock' }).back.mix).toBe(false);
  });
  it('存檔裡認不得的元素丟掉；花紋紙不會變成空的；舊的存檔用全部的花紋', () => {
    const d = barrier.normalize({ props: ['tent', 'x', 'eye', 'eye'], papers: ['x'], doodles: [] });
    expect(d.back.props).toEqual(['eye', 'tent']);
    expect(d.papers).toEqual([...barrier.PAPERS]);
    expect(d.back.doodles).toEqual([]);
    expect(barrier.normalize({ theme: 'clock' }).back.source).toBe('theme');
  });
  it('只有一層時的存檔：整張背景放到背景層，前景框放到前景層', () => {
    const old = { theme: 'clock', amount: 80, seed: 7, runes: 'TICK' };
    const scene = barrier.normalize({ ...old, layer: 'scene' });
    expect([scene.layer, scene.back.amount, scene.back.seed]).toEqual(['back', 80, 7]);
    expect(scene.front).toEqual(barrier.initialDoc().front);
    const frame = barrier.normalize({ ...old, layer: 'frame' });
    expect([frame.layer, frame.front.amount, frame.front.runes]).toEqual(['front', 80, 'TICK']);
  });
  it('自動排的剪紙：每種主題、空間、尺寸都排得出來，整理成自己擺的之後位置一樣', () => {
    for (const theme of barrier.THEMES)
      for (const canvas of barrier.SIZES)
        for (const which of barrier.LAYERS) {
          const d = { ...barrier.initialDoc(), theme, canvas };
          const auto = arrange(d, which).pieces;
          const fixed = piecesOf(d, which);
          expect(fixed.length).toBe(auto.length);
          expect(fixed.length).toBeGreaterThan(8);
          fixed.forEach((p, i) => {
            expect(Math.abs(p.x - auto[i]!.x)).toBeLessThan(0.01);
            expect(Math.abs(p.size - auto[i]!.size)).toBeLessThan(0.01);
          });
          /* 飄著的不蓋到中間 */
          for (const p of fixed)
            if (p.id === 'eye' && !p.hang)
              expect(Math.hypot(p.x - 50, p.y - 50)).toBeGreaterThan(15);
        }
  });
  it('自己擺的：換主題、換排法都不動；認不得的、超出範圍的整理好', () => {
    const d = barrier.initialDoc();
    d.back.pieces = [newPiece('eye'), newPiece('chandelier')];
    d.theme = 'space';
    d.back.seed = 9;
    expect(piecesOf(d, 'back')).toEqual(d.back.pieces);
    expect(d.back.pieces[1]!.hang).toBe(true);
    const bad = barrier.normalize({
      back: { pieces: [{ id: 'nope' }, { id: 'eye', x: 999, size: -1, turn: 270 }, 3] },
    });
    expect(bad.back.pieces).toHaveLength(1);
    expect(bad.back.pieces![0]).toMatchObject({ x: 130, size: 2, turn: -90 });
    expect(barrier.normalize({ back: { pieces: [] } }).back.pieces).toEqual([]);
  });
  it('拿掉一種剪紙：其他的位置都不變，清單裡還在、可以放回來', () => {
    const d = barrier.initialDoc();
    const all = piecesOf(d, 'back');
    expect(kindsIn(d, 'back')).toContain('eye');
    d.back.skip = ['eye'];
    expect(piecesOf(d, 'back')).toEqual(all.filter((p) => p.id !== 'eye'));
    expect(kindsIn(d, 'back')).toContain('eye');
    expect(autoScenery(d, 'back')).toEqual(autoScenery(barrier.initialDoc(), 'back'));
  });
  it('花紋紙、塗鴉、紙條：每一種空間都排得出來；存了讀回來一模一樣', () => {
    for (const layout of barrier.LAYOUTS)
      for (const canvas of barrier.SIZES) {
        const d = { ...barrier.initialDoc(), layout, canvas };
        const auto = autoScenery(d, 'back');
        expect(auto.sheets).toHaveLength({ tunnel: 8, stage: 12, float: 13 }[layout]);
        expect([auto.scribbles.length, auto.strips.length]).toEqual([18, 2]);
        for (const kind of ['sheets', 'scribbles', 'strips'] as const) {
          const list = itemsOf(d, 'back', kind);
          /* 範圍夠大，整理的時候不會被夾掉 */
          list.forEach((p, i) => {
            expect(Math.abs(p.size - auto[kind][i]!.size), `${layout} ${kind}`).toBeLessThan(0.01);
            expect(Math.abs(p.x - auto[kind][i]!.x)).toBeLessThan(0.01);
          });
          const saved = { ...d, back: { ...d.back, [kind]: list } };
          expect(barrier.normalize(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
        }
      }
    expect(autoScenery(barrier.initialDoc(), 'front').sheets).toEqual([]);
  });
  it('花紋紙可以一種都不要：背景只剩底色，房間的圓窗還在；認不得的開關與元素丟掉', () => {
    const d = barrier.normalize({ papers: [], back: { hide: ['floor', 'x'], skip: ['eye', 'x'] } });
    expect(d.papers).toEqual([]);
    expect([d.back.hide, d.back.skip]).toEqual([['floor'], ['eye']]);
    expect(autoScenery(d, 'back').sheets).toEqual([]);
    const room = autoScenery({ ...d, layout: 'stage' }, 'back').sheets;
    expect(room.map((q) => q.pale > 0)).toEqual([true, true, true]);
    const bad = barrier.normalize({
      back: {
        sheets: [{ shape: 'x' }, { shape: 'jag', size: 9999, a: 99 }],
        strips: [3],
        scribbles: 1,
      },
    }).back;
    expect(bad.sheets).toHaveLength(1);
    expect(bad.sheets![0]).toMatchObject({ size: 400, a: 7, paper: 'plain' });
    expect([bad.strips, bad.scribbles]).toEqual([[], null]);
  });
});

describe('witch-file', () => {
  it('整張重抽是同一組：文字與造型兜得起來，也不會連抽到同一位', () => {
    const now = witch.initialDoc();
    for (let i = 0; i < 80; i++) {
      const w = witch.rollWitch(`n${i}`, now);
      expect(w.text.title).not.toBe(now.text.title);
      const b = BUNDLES.find((x) => x.title === w.text.title)!;
      expect([w.text.habit, w.text.weak, w.figure.head]).toEqual([b.habit, b.weak, b.head]);
      Object.assign(now, w);
    }
  });
  it('沒公開的內容不在玩家版的圖和文字裡；主持人版都有', () => {
    for (const style of witch.STYLES) {
      const d = { ...witch.initialDoc(), style };
      /* 圖上會換行：比前六個字 */
      const has = (side: 'player' | 'keeper', f: witch.FieldId) =>
        JSON.stringify(witchArt.witchPicture(d, side, null)).includes(d.text[f].slice(0, 6));
      for (const f of witch.FIELDS) {
        expect(has('keeper', f), `${style} ${f}`).toBe(true);
        expect(has('player', f), `${style} ${f}`).toBe(d.open[f]);
        expect(witchText(d, false).includes(d.text[f])).toBe(d.open[f]);
      }
    }
  });
  it('蓋住的字跟內容無關：改了弱點，玩家版的圖不變', () => {
    const d = witch.initialDoc();
    const e = { ...d, text: { ...d.text, weak: '其實怕貓。' } };
    expect(witchArt.witchPicture(e, 'player', null)).toEqual(
      witchArt.witchPicture(d, 'player', null),
    );
  });
  it('重抽名字時魔女文字一起換；每個名字都寫得出來', () => {
    const d = witch.initialDoc();
    witch.rollField(d, 'name', 'r1');
    expect(NAMES.find((n) => n[1] === d.text.name)?.[0]).toBe(d.runes);
    for (const [latin] of NAMES)
      for (const ch of latin) expect(witchGlyph('archaic', ch), ch).not.toBeNull();
  });
});

describe('anime-title', () => {
  it('中文的話數', () => {
    expect([1, 10, 12, 20, 25, 100, 105, 110, 111, 999].map(title.hanNumber)).toEqual([
      '一',
      '十',
      '十二',
      '二十',
      '二十五',
      '一百',
      '一百零五',
      '一百一十',
      '一百一十一',
      '九百九十九',
    ]);
  });
  it('四種寫法', () => {
    expect(title.NUMBERINGS.map((n) => title.episodeText(3, n))).toEqual([
      '第三話',
      '第 3 話',
      '#03',
      'Episode 3',
    ]);
  });
  it('這一話演完了：話數加一、下一話的標題搬過來；沒寫下一話時副標題留著', () => {
    const d = title.initialDoc();
    const next = d.nextTitle;
    title.advance(d);
    expect([d.episode, d.subtitle, d.nextTitle, d.nextText]).toEqual([2, next, '', '']);
    title.advance(d);
    expect([d.episode, d.subtitle]).toEqual([3, next]);
  });
  it('五張卡各自寫著該有的字', () => {
    const d = { ...title.initialDoc(), title: '甲乙' };
    const words = (id: titleArt.CardId) => JSON.stringify(titleArt.cardPicture(d, id, null));
    expect(words('title')).toContain('"text":"甲"');
    expect(words('episode')).toContain('第一話');
    expect(words('eyecatch')).toContain(d.eyecatch);
    expect(words('preview')).toContain('第二話');
    expect(words('preview')).toContain(d.nextTitle);
    expect(words('ending')).toContain(d.endText);
  });
});

describe('小人的服裝', () => {
  const look = {
    hair: 'long',
    hairColor: '#334455',
    main: '#f0609a',
    sub: '#8a6be0',
    charm: 'moon',
    weapon: 'none',
  } as const;
  it('沒有指定＝照髮型搭配；指定了就換一套', () => {
    expect(heroine({ ...look, dress: 'auto' })).toEqual(heroine(look));
    expect(heroine({ ...look, dress: 'knight' })).toEqual(heroine(look));
    expect(heroine({ ...look, dress: 'sailor' })).not.toEqual(heroine(look));
  });
  it('舊的存檔沒有服裝：照髮型搭配', () => {
    const d = girl.initialDoc();
    const old = d.team.map(({ dress: _, ...rest }) => rest);
    expect(girl.normalize({ ...d, team: old }).team.every((g) => g.dress === 'auto')).toBe(true);
  });
});
