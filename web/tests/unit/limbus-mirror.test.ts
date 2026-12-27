/** 鏡牢攻略查詢：資料互相對得起來、搜尋與篩選、合成點數、計畫還缺什麼 */
import { describe, expect, it } from 'vitest';
import {
  EVENTS,
  eventById,
  eventPages,
  FUSIONS,
  GIFTS,
  GRACES,
  giftById,
  giftsIn,
  giftsOfEvent,
  mainEvents,
  materialsOf,
  PACKS,
  packById,
  packsOfEvent,
  SINS,
  STATUSES,
  sourcesOf,
  TRIALS,
} from '@/tools/limbus-mirror/data';
import {
  cheapest,
  choicesFor,
  findEvents,
  findGifts,
  findPacks,
  floorMode,
  fuse,
  keywordChance,
  packOn,
  stillNeeded,
} from '@/tools/limbus-mirror/lookup';
import { ANY, initialDoc, normalize } from '@/tools/limbus-mirror/model';
import { packFloors, planText, whereText } from '@/tools/limbus-mirror/strings';

const gift = (name: string) => {
  const g = GIFTS.find((x) => x.n === name);
  if (!g) throw new Error(`沒有 ${name}`);
  return g;
};
const pack = (name: string) => {
  const p = PACKS.find((x) => x.n === name);
  if (!p) throw new Error(`沒有 ${name}`);
  return p;
};
const HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/;

describe('資料', () => {
  it('筆數', () => {
    expect([GIFTS.length, PACKS.length, FUSIONS.length, GRACES.length, TRIALS.length]).toEqual([
      486, 132, 61, 10, 105,
    ]);
    expect(mainEvents.length).toBe(195);
  });

  it('編號不重複，互相指到的都存在', () => {
    for (const list of [GIFTS, PACKS, EVENTS])
      expect(new Set<number>(list.map((x) => x.id)).size).toBe(list.length);
    const missing: string[] = [];
    const known = (has: boolean, what: string) => {
      if (!has) missing.push(what);
    };
    for (const f of FUSIONS) {
      known(giftById.has(f.g), `合成 ${f.g}`);
      for (const m of materialsOf(f)) known(giftById.has(m), `材料 ${m}`);
    }
    for (const p of PACKS) {
      for (const g of [...p.g, ...(p.r ?? [])]) known(giftById.has(g), `${p.n} 的飾品 ${g}`);
      for (const e of p.e) known(eventById.has(e), `${p.n} 的事件 ${e}`);
    }
    for (const e of EVENTS) {
      for (const p of e.p ?? []) known(packById.has(p), `${e.id} 的卡包 ${p}`);
      for (const o of e.o) {
        if (o.x) known(eventById.has(o.x), `${e.id} 接著 ${o.x}`);
        for (const g of [...giftsIn(o.y), ...giftsIn(o.f)])
          known(giftById.has(g), `${e.id} 的飾品 ${g}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('畫面上的文字都是中文，沒有留下遊戲的標記', () => {
    const shown = [
      ...GIFTS.flatMap((g) => [g.n, ...g.d]),
      ...PACKS.flatMap((p) => [p.n, ...p.b.map((b) => b.n)]),
      ...EVENTS.flatMap((e) => [
        e.n ?? '',
        e.d,
        ...e.o.flatMap((o) => [o.m, o.w ?? '', o.h ?? '', ...(o.y ?? []), ...(o.f ?? [])]),
        ...e.o.flatMap((o) => (o.b ?? []).map(([who]) => who)),
      ]),
      ...GRACES.flatMap((g) => [g.n, ...g.l.flat()]),
      ...TRIALS.flatMap(([, n, d]) => [n, d]),
      ...[...STATUSES].flat(),
    ];
    expect(shown.filter((s) => HANGUL.test(s))).toEqual([]);
    expect(shown.filter((s) => /<\/?(?:style|color|sprite|link|b|u|i)\b/i.test(s))).toEqual([]);
    expect(shown.filter((s) => /https?:|www\./.test(s))).toEqual([]);
  });

  it('說明裡 [狀態] 的名字都有中文，不是遊戲內部的代號', () => {
    const tags = GIFTS.flatMap((g) => g.d.flatMap((d) => d.match(/\[[^\]]+\]/g) ?? []));
    expect(tags.length).toBeGreaterThan(300);
    expect([...new Set(tags)].filter((t) => /^\[[A-Za-z_]+\]$/.test(t))).toEqual([]);
  });

  it('路上的事件，每個選項都有結果，或接著下一頁', () => {
    const blank = EVENTS.filter((e) => !e.z).flatMap((e) =>
      e.o.filter((o) => !o.y?.length && !o.f?.length && !o.x).map((o) => `${e.id} ${o.m}`),
    );
    expect(blank).toEqual([]);
  });

  it('有判定的選項，優勢罪孽都認得', () => {
    for (const e of EVENTS)
      for (const o of e.o)
        for (const s of o.c?.slice(1) ?? []) expect(SINS[s], `${e.id}`).toBeTruthy();
  });

  it('接著的頁跟著原本的事件一起，不單獨列', () => {
    const listed = new Set(mainEvents.map((e) => e.id));
    for (const e of mainEvents)
      for (const page of eventPages(e).slice(1)) expect(listed.has(page.id)).toBe(false);
  });
});

describe('查飾品、卡包、事件', () => {
  const all = initialDoc();

  it('名稱、效果、別的語言都找得到，名稱有的排前面', () => {
    expect(findGifts(all.gift, '')).toHaveLength(486);
    expect(findGifts(all.gift, '鎮魂')[0]?.n).toBe('鎮魂');
    expect(findGifts(all.gift, 'soothe the dead').map((g) => g.n)).toContain('鎮魂');
    expect(findGifts(all.gift, '진혼').map((g) => g.n)).toContain('鎮魂');
    expect(findGifts(all.gift, '燒傷 完全共鳴').length).toBeGreaterThan(1);
    expect(findGifts(all.gift, '不存在的飾品')).toEqual([]);
  });

  it('關鍵字、等級、罪孽、來源可以一起篩', () => {
    const list = findGifts({ keyword: 0, tier: 4, sin: 0, source: 'all' }, '');
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((g) => g.k === 0 && g.t === 4 && g.s === 0)).toBe(true);
    for (const g of findGifts({ ...all.gift, source: 'pack' }, ''))
      expect(sourcesOf(g.id).packs.length + sourcesOf(g.id).rewards.length).toBeGreaterThan(0);
    /* 殘片會在商店賣，是一般飾品；殘影是合成．出售專用 */
    const common = findGifts({ ...all.gift, source: 'common' }, '').map((g) => g.n);
    expect(common).toContain('業火殘片');
    expect(common).not.toContain('月之殘影');
    expect(findGifts({ ...all.gift, source: 'fusion' }, '')).toHaveLength(61);
    const id = gift('鎮魂').id;
    expect(findGifts({ ...all.gift, source: 'wish' }, '', [id]).map((g) => g.id)).toEqual([id]);
  });

  it('卡包照難度與樓層篩，也能用飾品與頭目找', () => {
    for (const p of findPacks({ difficulty: 'H', floor: 5 }, '')) expect(p.H).toContain(5);
    const outcast = pack('身無所屬');
    expect(findPacks(all.pack, '黑檀胸針')).toContain(outcast);
    expect(findPacks(all.pack, '終末日曆')).toContain(outcast);
    expect(packFloors(outcast)).toEqual(['普通 1 層', '困難 1 層']);
  });

  it('事件照種類與優勢罪孽篩，也能用會給的飾品找', () => {
    const own = findEvents({ kind: 'pack', sin: ANY }, '');
    expect(own.length).toBeGreaterThan(0);
    expect(own.every((e) => e.p?.length)).toBe(true);
    const found = findEvents(all.event, '塵歸塵');
    expect(found.length).toBeGreaterThan(0);
    expect(giftsOfEvent(found[0]!.id)).toContain(gift('塵歸塵').id);
    expect(packsOfEvent(found[0]!).length).toBeGreaterThan(0);
    const wrath = findEvents({ kind: 'all', sin: 0 }, '');
    expect(wrath.length).toBeGreaterThan(0);
    expect(wrath.length).toBeLessThan(195);
  });
});

describe('合成', () => {
  it('點數與等級的分界', () => {
    expect(fuse([1, 1], false)).toEqual({ points: 6, tier: 1 });
    expect(fuse([3, 3], false)).toEqual({ points: 20, tier: 3 });
    expect(fuse([2, 3], false)).toEqual({ points: 16, tier: 2 });
    expect(fuse([2, 3], true)).toEqual({ points: 16, tier: 3 });
    expect(fuse([4, 4], false).tier).toBe(4);
    expect([1, 2, 3, 4, 6].map(keywordChance)).toEqual([0, 60, 90, 99, 99]);
  });

  it('最省的材料真的合得出那一級，也不會叫人用更高級的', () => {
    for (const shop of [false, true])
      for (const tier of [1, 2, 3, 4])
        for (const list of cheapest(tier, shop)) {
          expect(fuse(list, shop).tier).toBe(tier);
          expect(Math.max(...list)).toBeLessThanOrEqual(tier);
        }
    expect(cheapest(3, false)).toEqual([
      [3, 3],
      [2, 2, 2],
    ]);
  });
});

describe('我的計畫', () => {
  const target = gift('鎮魂').id;

  it('想要的連材料一起列；拿到的不再列', () => {
    const need = stillNeeded({ wish: [target], own: [] });
    expect([...need][0]).toBe(target);
    expect(need.size).toBeGreaterThan(3);
    expect(stillNeeded({ wish: [target], own: [target] }).size).toBe(0);
  });

  it('兩組配方時用湊得最多的那一組', () => {
    const [short, long] = FUSIONS.find((f) => f.g === target)!.r!;
    const extra = long!.filter((id) => !short!.includes(id));
    const need = stillNeeded({ wish: [target], own: long! });
    expect([...need]).toEqual([target]);
    expect(extra.length).toBeGreaterThan(0);
    const only = short!.filter((id) => !long!.includes(id));
    expect(only.some((id) => stillNeeded({ wish: [target], own: extra }).has(id))).toBe(false);
  });

  it('選幾個的配方，湊夠的那一組不用再找', () => {
    const f = FUSIONS.find((x) => x.need)!;
    const [count, ...ids] = f.need![0]!;
    const need = stillNeeded({ wish: [f.g], own: ids.slice(0, count) });
    expect(ids.some((id) => need.has(id))).toBe(false);
    expect(whereText(f.g)).toContain('選 2 個：');
  });

  it('兩組配方寫成「或」', () => {
    expect(whereText(target)).toBe(
      '合成（塵歸塵＋土歸土＋烹飪秘訣書 或 塵歸塵＋土歸土＋融化的石蠟＋萬年燉鍋）',
    );
  });

  it('選卡包時，拿得到要找的排最前面，而且那一層真的會出現', () => {
    const plan = { ...initialDoc().plan, wish: [gift('黑檀胸針').id] };
    const list = choicesFor(plan, 1);
    expect(list[0]?.pack.n).toBe('身無所屬');
    expect(list[0]?.wanted).toEqual([gift('黑檀胸針').id]);
    expect(list.every((c) => packOn(c.pack, 'H', 1))).toBe(true);
    /* 已經排在別層的放到最後 */
    plan.route = [0, list[0]!.pack.id, ...plan.route.slice(2)];
    expect(choicesFor(plan, 1).at(-1)).toMatchObject({ usedAt: 2 });
  });

  it('第 6 層起是平行疊加，第 11 層起是極限', () => {
    expect([1, 5, 6, 10, 11, 15].map((n) => floorMode('X', n))).toEqual([
      'H',
      'H',
      'I',
      'I',
      'X',
      'X',
    ]);
    expect(floorMode('N', 3)).toBe('N');
    expect(choicesFor({ ...initialDoc().plan, difficulty: 'X' }, 12).length).toBeGreaterThan(0);
  });

  it('打完卡包一定會給的、由詛咒飾品變成的，都寫得出來哪裡拿', () => {
    expect(whereText(gift('燃燒的命運').id)).toBe('打完卡包「背負重擔的人們」');
    expect(whereText(gift('黃金時間').id)).toBe('帶著「褪色的護手」打贏 6 場');
    expect([...stillNeeded({ wish: [gift('黃金時間').id], own: [] })]).toContain(
      gift('褪色的護手').id,
    );
    expect(whereText(gift('業火殘片').id)).toBe('商店、戰鬥獎勵');
    const plan = { ...initialDoc().plan, difficulty: 'X' as const };
    plan.wish = [gift('燃燒的命運').id];
    expect(choicesFor(plan, 12)[0]?.pack.n).toBe('背負重擔的人們');
  });

  it('整理成文字', () => {
    const plan = { ...initialDoc().plan, wish: [gift('黑檀胸針').id], note: '先拿經費' };
    plan.route = [pack('身無所屬').id, ...plan.route.slice(1)];
    const text = planText(plan);
    expect(text).toContain('【鏡牢計畫】困難');
    expect(text).toContain('☐ 黑檀胸針');
    expect(text).toContain('1. 身無所屬（黑檀胸針）');
    expect(text).toContain('先拿經費');
  });
});

describe('存檔', () => {
  it('壞掉的內容補回預設，不認得的編號拿掉', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      mode: 'xx',
      gift: { keyword: 99, tier: 9 },
      fusion: { tiers: [9, 0, 2, 2, 2, 2, 2, 2] },
      plan: { wish: [9001, 1, 'a', 9001], route: [5, 'x'] },
    });
    expect(d.mode).toBe('gifts');
    expect(d.fusion.tiers).toHaveLength(6);
    expect(d.fusion.tiers.every((t) => t >= 1 && t <= 5)).toBe(true);
    expect(d.plan.wish).toEqual([9001]);
    expect(d.plan.route).toEqual(Array(15).fill(0));
    expect(normalize(d)).toEqual(d);
  });
});
