/** 第七、八批（塔羅牌、論壇、儀器、藏寶圖、時刻表、分級表、計時器、輪盤、神諭、六角花、背包）的規則 */
import { describe, expect, it } from 'vitest';
import { parseWeighted, pickWeighted, totalWeight } from '@/core/weighted';
import {
  codeOf,
  initialDoc as forumDoc,
  parsePosts,
  parseTime,
  timesOf,
} from '@/tools/forum-thread/model';
import { DIRS, dirOf, HEXES, initialDoc as hexDoc, move, roll } from '@/tools/hex-flower/model';
import { newBlip, newVital } from '@/tools/instrument-screen/model';
import { beatsAt, blipAt, ecg, stateAt, sweptAt } from '@/tools/instrument-screen/signal';
import {
  initialDoc as bagDoc,
  bagText,
  type Coin,
  heldBy,
  money,
  purseOf,
  split,
  weightOf,
} from '@/tools/party-bag/model';
import {
  addTime,
  advance,
  forPlayers,
  idle,
  leftOf,
  pause,
  schedule,
  showLeft,
  start,
  initialDoc as timerDoc,
} from '@/tools/phase-timer/model';
import {
  ask,
  judge,
  logText,
  MAX_LOG,
  note,
  openScene,
  push,
  rollTable,
  initialDoc as soloDoc,
  twist,
} from '@/tools/solo-oracle/model';
import { NOUNS, VERBS } from '@/tools/solo-oracle/words';
import { playConfig as wheelConfig } from '@/tools/spin-wheel/exportHtml';
import { landing, onWheel, slices, under, initialDoc as wheelDoc } from '@/tools/spin-wheel/model';
import { draw, readingText, initialDoc as tarotDoc } from '@/tools/tarot-deck/model';
import { inTier, listText, nudge, place, initialDoc as tierDoc } from '@/tools/tier-list/model';
import { initialDoc as trainDoc } from '@/tools/train-timetable/model';
import { clock, departures, fastest, parseClock, trainsOf } from '@/tools/train-timetable/trains';
import { coast, inside, piecesOf } from '@/tools/treasure-map/island';
import { H, PIECES, W } from '@/tools/treasure-map/model';

/** 照順序給固定的數（骰子用） */
const dice = (...list: number[]) => {
  let i = 0;
  return () => list[i++ % list.length]!;
};

describe('塔羅牌', () => {
  it('抽五張不重複；同一個種子抽到一樣的', () => {
    for (let s = 1; s <= 100; s++) {
      const d = draw(s, 30);
      expect(new Set(d.map((x) => x.card)).size).toBe(5);
      expect(draw(s, 30)).toEqual(d);
    }
    expect(draw(3, 0).some((x) => x.reversed)).toBe(false);
    expect(draw(3, 100).every((x) => x.reversed)).toBe(true);
  });
  it('結果的文字：位置、牌名、正逆位', () => {
    const d = { ...tarotDoc(), spread: 'one' as const, drawn: [{ card: 0, reversed: true }] };
    expect(readingText(d)).toContain('愚者（逆位）\n走錯路、沒聽進警告');
  });
});

describe('匿名論壇', () => {
  it('同一個人同一串代號，不同人不一樣', () => {
    const d = forumDoc();
    d.posts = parsePosts('甲：一\n乙：二\n甲：三');
    expect(codeOf(d, 0)).toBe(codeOf(d, 2));
    expect(codeOf(d, 0)).not.toBe(codeOf(d, 1));
  });
  it('貼上：名字：內容、接著寫的行、空行、網址', () => {
    const p = parsePosts('版主：第一行\n第二行\n\n沒有名字的\nhttps://example.com/a\n乙: 好');
    expect(p.map((x) => [x.name || x.who, x.text])).toEqual([
      ['版主', '第一行\n第二行'],
      ['', '沒有名字的\nhttps://example.com/a'],
      ['乙', '好'],
    ]);
  });
  it('時間一樓比一樓晚；自己填的從那裡接下去', () => {
    const d = forumDoc();
    d.posts = parsePosts('一\n\n二\n\n三\n\n四');
    d.posts[2]!.time = '2003/10/12 03:00';
    const t = timesOf(d).map((x) => parseTime(x)!.getTime());
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]!);
    expect(timesOf(d)[2]).toBe('2003/10/12 03:00');
    d.posts[2]!.time = '昨天';
    expect(timesOf(d)[2]).toBe('昨天');
  });
});

describe('儀器的訊號', () => {
  const list = [newVital(0), { ...newVital(5, 'flat'), rate: 0 }];
  it('心跳照每分鐘幾下累加；停止之後是直線', () => {
    list[0]!.rate = 60;
    expect(beatsAt(list, 3)).toBeCloseTo(3);
    expect(beatsAt(list, 9)).toBeCloseTo(5);
    expect(stateAt(list, 4.99)?.rhythm).toBe('normal');
    expect(stateAt(list, 5)?.rhythm).toBe('flat');
    for (let t = 5; t < 10; t += 0.01) expect(Math.abs(ecg(list, t))).toBeLessThan(0.05);
    expect(Math.max(...Array.from({ length: 500 }, (_, i) => ecg(list, i / 100)))).toBeGreaterThan(
      0.8,
    );
  });
  it('雷達：光點走近路；掃過去才更新', () => {
    const b = { ...newBlip(), at: 0, angle: 350, toAngle: 10, dist: 1, toDist: 0 };
    expect(blipAt(b, 5, 10)).toEqual({ angle: 360, dist: 0.5 });
    expect(sweptAt(90, 0.5, 4)).toBeNull();
    expect(sweptAt(90, 1.5, 4)).toBe(1);
    expect(sweptAt(90, 5.2, 4)).toBe(5);
  });
});

describe('藏寶圖', () => {
  it('撕開的每一片：面積加起來等於整張（多出的邊一樣多），相鄰的邊同一條線', () => {
    const area = (p: readonly (readonly [number, number])[]) =>
      Math.abs(
        p.reduce((a, [x, y], i) => {
          const [u, v] = p[(i + 1) % p.length]!;
          return a + x * v - u * y;
        }, 0) / 2,
      );
    for (const pieces of Object.keys(PIECES) as (keyof typeof PIECES)[]) {
      const list = piecesOf({ seed: 7, pieces });
      expect(list).toHaveLength(PIECES[pieces][0] * PIECES[pieces][1]);
      const all = list.reduce((a, p) => a + area(p), 0);
      expect(all).toBeCloseTo((W + 80) * (H + 80), 0);
    }
  });
  it('海岸線在紙裡面，島的中間是陸地', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const c = coast({ seed, rough: 100, land: 100 });
      for (const [x, y] of c) expect(x > 0 && y > 0 && x < W && y < H).toBe(true);
      expect(inside([W / 2, 440], c)).toBe(true);
    }
  });
});

describe('列車時刻表', () => {
  it('時間：好幾種寫法', () => {
    expect(parseClock('6:05')).toBe(365);
    expect(parseClock('２５：１０')).toBe(1510);
    expect(parseClock('6點05分')).toBe(365);
    expect(parseClock('31:00')).toBeNull();
    expect(clock(1510)).toBe('01:10');
  });
  it('車次不重複；每一班往前開、下行單數上行雙數', () => {
    const trains = trainsOf(trainDoc());
    expect(trains.length).toBeGreaterThan(10);
    expect(new Set(trains.map((t) => t.no)).size).toBe(trains.length);
    for (const t of trains) {
      expect(Number(t.no) % 2).toBe(t.dir === 'down' ? 1 : 0);
      for (let i = 1; i < t.path.length; i++)
        expect(t.path[i]!.arr).toBeGreaterThanOrEqual(t.path[i - 1]!.dep);
    }
  });
  it('誤點整班往後；停駛的不能搭；看板照開車時間排', () => {
    const d = trainDoc();
    d.changes = [];
    const no = trainsOf(d)[0]!.no;
    const before = trainsOf(d).find((t) => t.no === no)!;
    d.changes = [{ id: 'a', no, delay: 12, cancel: false, note: '' }];
    const late = trainsOf(d).find((t) => t.no === no)!;
    expect(late.stops.at(-1)!.arr).toBe(before.stops.at(-1)!.arr + 12);
    const list = departures(trainsOf(d), 0, 0).map((x) => x.stop.dep);
    expect(list).toEqual([...list].sort((a, b) => a - b));
    d.changes[0]!.cancel = true;
    const legs = fastest(trainsOf(d), before.stops[0]!.station, before.stops.at(-1)!.station, 0);
    expect(legs?.some((l) => l.train.no === no)).toBe(false);
  });
  it('最快的車：和一站一站慢慢試的結果一樣', () => {
    const d = trainDoc();
    const trains = trainsOf(d).filter((t) => !t.cancel);
    /** 照時間一分鐘一分鐘擴散（慢，但是簡單） */
    const slow = (from: number, to: number, at: number): number | null => {
      const best = new Map([[from, at]]);
      for (let changed = true; changed; ) {
        changed = false;
        for (const t of trains)
          for (const [i, a] of t.stops.entries()) {
            const ready = best.get(a.station);
            if (ready === undefined || ready + (a.station === from ? 0 : 1) > a.dep) continue;
            for (const b of t.stops.slice(i + 1))
              if (b.arr < (best.get(b.station) ?? Number.POSITIVE_INFINITY)) {
                best.set(b.station, b.arr);
                changed = true;
              }
          }
      }
      return best.get(to) ?? null;
    };
    const n = d.stations.length;
    for (let from = 0; from < n; from++)
      for (let to = 0; to < n; to++)
        for (const at of [0, 400, 700, 1000, 1300])
          if (from !== to) {
            const legs = fastest(trains, from, to, at);
            expect(legs?.at(-1)?.to.arr ?? null).toBe(slow(from, to, at));
            for (const [i, l] of (legs ?? []).entries()) {
              expect(l.from.station).toBe(i ? legs![i - 1]!.to.station : from);
              if (i) expect(l.from.dep).toBeGreaterThan(legs![i - 1]!.to.arr);
            }
          }
  });
});

describe('分級表', () => {
  it('放到某一級的第幾個；拿下來；鍵盤換級與換順序', () => {
    const d = tierDoc();
    const [a, b] = d.tiers;
    const id = d.items[0]!.id;
    const all = d.items.length;
    place(d, id, b!.id, 0);
    expect(inTier(d, b!.id)[0]!.id).toBe(id);
    nudge(d, id, 0, -1);
    expect(inTier(d, a!.id).some((i) => i.id === id)).toBe(true);
    const at = inTier(d, a!.id).findIndex((i) => i.id === id);
    nudge(d, id, at ? -1 : 1, 0);
    expect(inTier(d, a!.id).findIndex((i) => i.id === id)).toBe(at ? at - 1 : 1);
    for (let i = 0; i < 20; i++) nudge(d, id, 0, 1);
    expect(d.items.find((i) => i.id === id)!.tier).toBeNull();
    expect(d.items).toHaveLength(all);
    expect(listText(d).split('\n')).toHaveLength(d.tiers.length + 1);
  });
});

describe('階段計時器', () => {
  const d = { ...timerDoc(), auto: false };
  const min = 60000;
  it('開始、暫停、加時、到零停住', () => {
    let r = start(idle(d), 1000);
    expect(leftOf(r, 1000)).toBe(d.phases[0]!.minutes * min);
    r = pause(r, 1000 + min);
    expect(leftOf(r, 9e9)).toBe((d.phases[0]!.minutes - 1) * min);
    r = addTime(start(r, 0), 2 * min, 0);
    expect(leftOf(r, 0)).toBe((d.phases[0]!.minutes + 1) * min);
    r = advance(d, r, 99 * min);
    expect(r).toMatchObject({ state: 'done', at: 0, left: 0 });
    expect(addTime(r, min, 99 * min)).toMatchObject({ state: 'paused', left: min });
    expect(leftOf(addTime(start(idle(d), 0), -999 * min, 0), 0)).toBe(0);
  });
  it('自動進下一段：離開很久也算到對的那一段', () => {
    const auto = { ...d, auto: true };
    const gone = (auto.phases[0]!.minutes + auto.phases[1]!.minutes + 0.5) * min;
    const r = advance(auto, start(idle(auto), 0), gone);
    expect(r.at).toBe(2);
    expect(leftOf(r, gone)).toBe((auto.phases[2]!.minutes - 0.5) * min);
    expect(advance(auto, r, 1e12)).toMatchObject({ state: 'done', at: auto.phases.length - 1 });
  });
  it('玩家看不到備忘；不給看下一段時也不會送過去', () => {
    const p = { ...d, phases: d.phases.map((x, i) => ({ ...x, memo: '秘密', name: `第${i}段` })) };
    expect(JSON.stringify(forPlayers(p, idle(p)))).not.toContain('秘密');
    expect(JSON.stringify(forPlayers({ ...p, showNext: false }, idle(p)))).not.toContain('第1段');
  });
  it('時間的寫法與時程', () => {
    expect([0, 1, 1000, 65000, 3723000].map(showLeft)).toEqual([
      '0:00',
      '0:00',
      '0:01',
      '1:05',
      '1:02:03',
    ]);
    const s = schedule({ ...d, begin: '23:50' });
    expect(s[0]!.from).toBe('23:50');
    expect(s[1]!.from).toBe(s[0]!.to);
  });
});

describe('命運輪盤', () => {
  it('權重：*3、全形、小數、*0；沒寫是 1', () => {
    const w = parseWeighted('甲 *3\n\n乙＊０\n丙 x\n丁*0.5');
    expect(w.map((x) => x.weight)).toEqual([3, 0, 1, 0.5]);
    expect(w.map((x) => x.text)).toEqual(['甲', '乙', '丙 x', '丁']);
    expect(totalWeight(w)).toBe(4.5);
    for (let i = 0; i < 1000; i++) expect(pickWeighted(w, i / 1000)).not.toBe(1);
    expect(pickWeighted(w, 0.999999)).toBe(3);
    expect(pickWeighted([], 0.5)).toBe(-1);
  });
  it('停下來的角度，指針真的指到那一格', () => {
    const list = onWheel(wheelDoc());
    for (const even of [true, false]) {
      const parts = slices(list, even);
      expect(parts.at(-1)!.to).toBeCloseTo(360);
      for (const i of list.keys())
        for (const now of [0, 100, 1234.5])
          for (const at of [0.05, 0.5, 0.95]) {
            const end = landing(parts, i, now, 5, at);
            expect(end).toBeGreaterThan(now + 360 * 3);
            expect(under(parts, end)).toBe(i);
          }
    }
  });
  it('抽中就拿掉：同樣的字一次只少一個', () => {
    expect(onWheel({ list: '甲\n甲\n乙', gone: ['甲'] }).map((x) => x.text)).toEqual(['甲', '乙']);
  });
  it('玩家的 HTML 有全部的選項', () => {
    expect(wheelConfig({ ...wheelDoc(), list: '甲*2\n乙' }).list).toEqual([
      { text: '甲', weight: 2 },
      { text: '乙', weight: 1 },
    ]);
  });
});

describe('單人神諭', () => {
  it('每一種可能性：1～100 裡剛好那麼多個「是」', () => {
    for (const chance of [10, 30, 50, 70, 90]) {
      const all = Array.from({ length: 100 }, (_, i) => judge(chance, i + 1));
      expect(all.filter((v) => v.yes)).toHaveLength(chance);
      /* 「而且」離門檻遠，「但是」離門檻近，兩種都有 */
      for (const yes of [true, false])
        for (const extra of ['and', 'but'])
          expect(all.some((v) => v.yes === yes && v.extra === extra)).toBe(true);
      expect(all[0]!.extra).toBe('and');
      expect(all[99]!.extra).toBe('and');
      expect(all[chance - 1]!.extra).toBe('but');
      expect(all[chance]!.extra).toBe('but');
    }
  });
  it('緊張程度 0 沒有轉折；轉折從名單裡挑', () => {
    const d = { ...soloDoc(), tension: 0 };
    for (let i = 0; i < 200; i++) {
      expect(ask(d, '？', 'even').more).toBe('');
      expect(openScene(d, '').answer).toBe('照你想的開始。');
    }
    const d2 = { ...soloDoc(), people: '甲', threads: '乙事' };
    const all = new Set(Array.from({ length: 400 }, () => twist(d2, Math.random)));
    expect([...all].some((t) => t.includes('「甲」'))).toBe(true);
    expect([...all].some((t) => t.includes('「乙事」'))).toBe(true);
  });
  it('場景：變了樣、被打斷', () => {
    const d = { ...soloDoc(), tension: 6 };
    expect(openScene(d, '進門', dice(0)).answer).toBe('有點不一樣。');
    expect(openScene(d, '進門', dice(0.1, 0)).answer).toBe('還沒開始就被打斷。');
  });
  it('隨機表、日誌的文字與上限；靈感詞不重複', () => {
    expect(rollTable({ id: 'a', name: '表', list: '' })).toBeNull();
    expect(rollTable({ id: 'a', name: '表', list: '甲*0\n乙' })?.answer).toBe('乙');
    const d = soloDoc();
    for (let i = 0; i < MAX_LOG + 5; i++) push(d, note(`第 ${i} 則`));
    expect(d.log).toHaveLength(MAX_LOG);
    expect(logText(d)).toContain(`第 ${MAX_LOG + 4} 則`);
    for (const w of [VERBS, NOUNS]) expect(new Set(w).size).toBe(w.length);
  });
});

describe('六角花', () => {
  it('2d6 的每一個總和都有方向', () => {
    for (let s = 2; s <= 12; s++) expect(dirOf(s)).toBeGreaterThanOrEqual(0);
    expect(HEXES).toHaveLength(19);
  });
  it('走一格：在裡面時真的是隔壁，走出去時從對面回來或留在原地', () => {
    for (let at = 0; at < 19; at++)
      for (const [k, d] of DIRS.entries()) {
        const to = move(at, k, 'wrap');
        const [q, r] = HEXES[at]!;
        const next = HEXES.findIndex((h) => h[0] === q + d.q && h[1] === r + d.r);
        expect(to).toBeGreaterThanOrEqual(0);
        if (next >= 0) expect(to).toBe(next);
        else {
          expect(move(at, k, 'stay')).toBe(at);
          expect(to).not.toBe(at);
          /* 對面：再往回走一定走得到原本那一格 */
          let x = to;
          for (let i = 0; i < 4 && x !== at; i++) x = move(x, k, 'stay');
          expect(x).toBe(at);
        }
      }
  });
  it('走很多步也不會跑出去，常往下走', () => {
    const d = { ...hexDoc(), edge: 'stay' as const, at: 9 };
    const count = new Array<number>(19).fill(0);
    for (let i = 0; i < 4000; i++) {
      d.at = roll(d).to;
      count[d.at]!++;
    }
    expect(count.reduce((a, n) => a + n, 0)).toBe(4000);
    expect(count[18]!).toBeGreaterThan(count[0]!);
  });
});

describe('隊伍背包', () => {
  const coin = (name: string, value: number, count: number): Coin => ({
    id: name,
    name,
    value,
    count,
  });
  it('背多重：數量 × 重量，照拿著的人', () => {
    const d = bagDoc();
    expect(weightOf(heldBy(d, 'p2'))).toBe(26.5);
    expect(weightOf(heldBy(d, null))).toBe(16);
    expect(bagText(d)).toContain('【老葛】26.5 / 40 公斤');
  });
  it('錢的寫法', () => {
    const c = bagDoc().coins;
    expect(money(1234, c)).toBe('12 金幣 3 銀幣 4 銅幣');
    expect(money(0, c)).toBe('0 銅幣');
  });
  it('平分：不管哪一種，錢都沒有變多變少', () => {
    let seed = 1;
    const next = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    for (let i = 0; i < 500; i++) {
      const coins = [
        coin('金', 50 + next(3) * 50, next(200)),
        coin('銀', 10, next(300)),
        coin('銅', 1, next(500)),
      ];
      const n = 1 + next(8);
      const total = purseOf(coins);
      const fair = split(coins, n, true);
      expect(new Set(fair.shares.map((s) => s.total)).size).toBe(1);
      expect(fair.rest.total).toBeLessThan(n);
      expect(fair.shares.reduce((a, s) => a + s.total, fair.rest.total)).toBe(total);
      const hard = split(coins, n, false);
      expect(hard.shares.reduce((a, s) => a + s.total, 0)).toBe(total);
      hard.coins.forEach((c, k) => {
        expect(hard.shares.reduce((a, s) => a + s.counts[k]!, 0)).toBe(c.count);
      });
      const sums = hard.shares.map((s) => s.total);
      expect(Math.max(...sums) - Math.min(...sums)).toBeLessThanOrEqual(
        Math.max(...coins.filter((c) => c.count).map((c) => c.value), 0),
      );
    }
    expect(split([coin('金', 5, 3)], 0, true).shares).toEqual([]);
  });
});
