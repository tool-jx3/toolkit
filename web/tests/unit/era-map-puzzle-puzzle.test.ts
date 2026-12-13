/**
 * 雙時代地圖謎題：答案的整理、名稱的比對、路線（3～6 位數 × A／B 先開口 × 三種線索）、假的牌、重新洗牌、
 * 手動路線、檢算（錯誤與提醒）、配合圖片排列、FILE 代碼、讀回的整理、範例、GM 台本（規格 3.2～3.10）。
 */
import { describe, expect, it } from 'vitest';
import {
  CLUE_KINDS,
  type ClueKind,
  copyPins,
  type Doc,
  defaultPins,
  MAP_BOX,
  normalizeDoc,
  PLACE_INDEXES,
  type Side,
} from '../../src/tools/era-map-puzzle/model';
import {
  arrangeForImages,
  assignStep,
  buildCards,
  cardSize,
  checkPuzzle,
  cleanAnswer,
  clueText,
  cryptoRand,
  fileCodeOf,
  hintLines,
  isValidAnswer,
  nameKey,
  positionLabel,
  randomDecoys,
  readerOf,
  readsOf,
  reshuffleRoute,
  routeSteps,
  seededRand,
  sheetPlay,
  simulateRoute,
} from '../../src/tools/era-map-puzzle/puzzle';
import { blankDoc, firstSample, SAMPLES } from '../../src/tools/era-map-puzzle/samples';
import { scriptText } from '../../src/tools/era-map-puzzle/script';

/** 隨機的一份可以解的題目 */
function randomDoc(rand: (n: number) => number, digits: number, first: Side, clue: ClueKind): Doc {
  const d = firstSample();
  d.answer = Array.from({ length: digits }, () => String(rand(10))).join('');
  d.first = first;
  d.clue = clue;
  d.rooms = [PLACE_INDEXES.map((i) => `甲房${i}`), PLACE_INDEXES.map((i) => `乙房${i}`)];
  d.traces = [PLACE_INDEXES.map((i) => `舊物${i}`), PLACE_INDEXES.map((i) => `新物${i}`)];
  d.order = reshuffleRoute([0, 1, 2, 3, 4, 5], 6, rand);
  d.decoys = randomDecoys(rand);
  return d;
}

describe('答案的整理（3.2）', () => {
  it('全形、空白、數字之間的連字號自動整理', () => {
    expect(cleanAnswer('０４１７')).toBe('0417');
    expect(cleanAnswer(' 04 17 ')).toBe('0417');
    expect(cleanAnswer('04-17')).toBe('0417');
    expect(cleanAnswer('04－17')).toBe('0417');
    expect(cleanAnswer('04—1−7')).toBe('0417');
    expect(cleanAnswer('0417-')).toBe('0417-');
    expect(cleanAnswer('04a7')).toBe('04a7');
    expect(cleanAnswer('')).toBe('');
  });
  it('3～6 位數字才算對', () => {
    expect(isValidAnswer('12')).toBe(false);
    expect(isValidAnswer('123')).toBe(true);
    expect(isValidAnswer('123456')).toBe(true);
    expect(isValidAnswer('1234567')).toBe(false);
    expect(isValidAnswer('12a')).toBe(false);
  });
  it('房間名的比對鍵：全形半形、大小寫、空白、零寬字元不算差別', () => {
    expect(nameKey('Ｌｉｂｒａｒｙ')).toBe(nameKey('library'));
    expect(nameKey('書 房')).toBe(nameKey('書房'));
    expect(nameKey('書​房')).toBe(nameKey('書房'));
    expect(nameKey('書房️')).toBe(nameKey('書房'));
    expect(nameKey('書房')).not.toBe(nameKey('書屋'));
  });
});

describe('路線（3.3）', () => {
  it('第一位由先開口的人的對方念，之後輪流', () => {
    for (const first of [0, 1] as Side[]) {
      const other = first === 0 ? 1 : 0;
      expect([0, 1, 2, 3, 4, 5].map((k) => readerOf(first, k))).toEqual([
        other,
        first,
        other,
        first,
        other,
        first,
      ]);
    }
  });

  it('3～6 位數 × A／B 先開口 × 三種線索：照名字解一遍，答案與路線都對上', () => {
    const rand = seededRand(42);
    for (const digits of [3, 4, 5, 6])
      for (const first of [0, 1] as Side[])
        for (const clue of CLUE_KINDS)
          for (let t = 0; t < 40; t++) {
            const d = randomDoc(rand, digits, first, clue);
            const steps = routeSteps(d);
            expect(steps).toHaveLength(digits);
            expect(steps.map((s) => s.place)).toEqual(d.order.slice(0, digits));
            const run = simulateRoute(d);
            expect(run.read).toBe(d.answer);
            expect(run.path).toEqual(d.order.slice(0, digits));
            const check = checkPuzzle(d);
            expect(check.errors).toBe(0);
            expect(check.verified).toBe(true);
            /* 念的位數兩邊加起來剛好是全部 */
            expect([...readsOf(d, 0), ...readsOf(d, 1)].sort()).toEqual(
              Array.from({ length: digits }, (_, k) => k + 1),
            );
          }
  });

  it('路線上的牌：念的那一邊寫答案的數字、「下一個」指向下一站；最後一站的「下一個」是假的', () => {
    const d = randomDoc(seededRand(7), 5, 1, 'emblem');
    const cards = buildCards(d);
    const steps = routeSteps(d);
    steps.forEach((st, k) => {
      const face = cards[st.side][st.place];
      expect(face.digit).toBe(d.answer[k]);
      if (k + 1 < steps.length) expect(face.next).toBe(steps[k + 1].place);
      else expect(face.next).toBe(d.decoys[st.side][st.place].next);
    });
  });

  it('假的「下一個」不會指向自己（含路線上的牌）', () => {
    for (let t = 0; t < 500; t++) {
      const rand = seededRand(1000 + t);
      for (const row of randomDecoys(rand))
        row.forEach((x, i) => {
          expect(x.next).not.toBe(i);
          expect(x.digit).toMatch(/^[0-9]$/);
        });
      const d = randomDoc(rand, 3 + (t % 4), (t % 2) as Side, CLUE_KINDS[t % 3]);
      for (const row of buildCards(d))
        row.forEach((x, i) => {
          expect(x.next).not.toBe(i);
        });
    }
    for (let t = 0; t < 200; t++)
      for (const row of randomDecoys(cryptoRand))
        row.forEach((x, i) => {
          expect(x.next).not.toBe(i);
        });
  });

  it('重新洗牌：前面要念的幾站一定和原本不同（3～6 位數）', () => {
    for (const digits of [3, 4, 5, 6]) {
      let order = [0, 1, 2, 3, 4, 5];
      for (let t = 0; t < 300; t++) {
        const rand = t % 2 ? cryptoRand : seededRand(t);
        const next = reshuffleRoute(order, digits, rand);
        expect([...next].sort()).toEqual([0, 1, 2, 3, 4, 5]);
        expect(next.slice(0, digits).join()).not.toBe(order.slice(0, digits).join());
        order = next;
      }
    }
  });

  it('重新洗牌：亂數一直給同樣的順序時也會換（轉一格）', () => {
    const stuck = () => 0;
    const once = reshuffleRoute([0, 1, 2, 3, 4, 5], 4, stuck);
    const twice = reshuffleRoute(once, 4, stuck);
    expect(twice.slice(0, 4).join()).not.toBe(once.slice(0, 4).join());
  });

  it('手動指定：第 k 站換成指定的地點（和原本的那一站對調），解一遍照樣對上', () => {
    const rand = seededRand(99);
    for (let t = 0; t < 100; t++) {
      const d = randomDoc(rand, 3 + (t % 4), (t % 2) as Side, CLUE_KINDS[t % 3]);
      const k = rand(d.answer.length);
      const place = rand(6);
      d.order = assignStep(d.order, k, place);
      expect(d.order[k]).toBe(place);
      expect([...d.order].sort()).toEqual([0, 1, 2, 3, 4, 5]);
      const run = simulateRoute(d);
      expect(run.read).toBe(d.answer);
      expect(run.path).toEqual(d.order.slice(0, d.answer.length));
    }
  });
});

describe('線索（3.4）', () => {
  it('紋章兩邊相同、痕跡各自的、位置在預設位置時是「左上」等', () => {
    const d = firstSample();
    expect(clueText(d, 0, 2)).toBe(clueText(d, 1, 2));
    d.clue = 'trace';
    d.traces = [PLACE_INDEXES.map((i) => `舊${i}`), PLACE_INDEXES.map((i) => `新${i}`)];
    expect(clueText(d, 0, 3)).toBe('舊3');
    expect(clueText(d, 1, 3)).toBe('新3');
    d.clue = 'position';
    expect(positionLabel(d, 0)).toBe('左上');
    expect(positionLabel(d, 4)).toBe('中下');
    d.pins.a[4] = [0.9, 0.4];
    expect(positionLabel(d, 4)).toBe('右中（X 90%、Y 40%）');
  });
});

describe('檢算（3.5）', () => {
  it('範例都檢算通過', () => {
    for (const s of SAMPLES) {
      const d = s.make();
      const c = checkPuzzle(d);
      expect(c.errors, s.id).toBe(0);
      expect(c.verified, s.id).toBe(true);
      expect(d.answer).toHaveLength(s.digits);
    }
  });

  it('錯誤：答案、標題、時代名、房間名重複、痕跡空白', () => {
    const d = firstSample();
    d.answer = '12';
    d.title = ' ';
    d.eras[1] = '';
    d.rooms[0][3] = '修復 工作室';
    d.clue = 'trace';
    const c = checkPuzzle(d);
    const codes = c.issues.filter((x) => x.level === 'error').map((x) => x.code);
    expect(codes).toEqual(expect.arrayContaining(['answer', 'title', 'era', 'rooms', 'traces']));
    expect(c.badPlaces.has(0)).toBe(true);
    expect(c.badPlaces.has(3)).toBe(true);
    expect(c.verified).toBe(false);
    /* 訊息寫出是哪一個 */
    const msg = (code: string) => c.issues.find((x) => x.code === code)?.message ?? '';
    expect(msg('answer')).toContain('「12」');
    expect(msg('era')).toContain('B');
    expect(msg('rooms')).toContain('「修復工作室」（地點 1、4）');
    expect(msg('traces')).toContain('地點 1');
    /* 錯誤排在提醒前面 */
    const levels = c.issues.map((x) => x.level);
    expect(
      levels.indexOf('warning') < 0 || levels.lastIndexOf('error') < levels.indexOf('warning'),
    ).toBe(true);
  });

  it('錯誤：牌超出地圖、重疊（連動時兩邊都標）', () => {
    const d = firstSample();
    d.pins.a[0] = [0.01, 0.5];
    d.pins.a[1] = [d.pins.a[2][0] - 0.05, d.pins.a[2][1]];
    const c = checkPuzzle(d);
    const codes = c.issues.map((x) => x.code);
    expect(codes).toContain('outside');
    expect(codes).toContain('overlap');
    /* 一種問題一則，寫出地點 */
    expect(codes.filter((x) => x === 'overlap')).toHaveLength(1);
    expect(c.issues.find((x) => x.code === 'outside')?.message).toContain('地點 1');
    expect(c.issues.find((x) => x.code === 'overlap')?.message).toContain('地點 2 和 3');
    expect([...c.badPins[0]].sort()).toEqual([0, 1, 2]);
    expect([...c.badPins[1]].sort()).toEqual([0, 1, 2]);
    /* 各自移動時只標那一邊 */
    d.pins.b = copyPins(defaultPins());
    const c2 = checkPuzzle(d);
    expect(c2.badPins[1].size).toBe(0);
  });

  it('重疊的判斷留 3 px', () => {
    const d = firstSample();
    const [w] = cardSize(d);
    const x0 = d.pins.a[0][0] * MAP_BOX.w;
    d.pins.a[1] = [(x0 + w + 2) / MAP_BOX.w, d.pins.a[0][1]];
    expect(checkPuzzle(d).issues.map((x) => x.code)).toContain('overlap');
    d.pins.a[1] = [(x0 + w + 4) / MAP_BOX.w, d.pins.a[0][1]];
    expect(checkPuzzle(d).issues.map((x) => x.code)).not.toContain('overlap');
  });

  it('提醒：字太小、只有一邊有圖、長寬比不同、公開文字有答案、同樣的痕跡', () => {
    const d = firstSample();
    d.pins.size = 60;
    d.map.images = [{ id: 'a1', name: 'a.png', width: 1600, height: 1000 }, null];
    d.title = '密碼是 27-19 的房間';
    let codes = checkPuzzle(d).issues.map((x) => x.code);
    expect(codes).toEqual(expect.arrayContaining(['small', 'oneImage', 'answerShown']));
    const issues = checkPuzzle(d).issues;
    expect(issues.find((x) => x.code === 'small')?.message).toContain('60%');
    expect(issues.find((x) => x.code === 'oneImage')?.message).toContain('地圖 B');
    expect(issues.find((x) => x.code === 'answerShown')?.message).toContain('標題');
    d.map.images = [
      { id: 'a1', name: 'a.png', width: 1600, height: 1000 },
      { id: 'b1', name: 'b.png', width: 1000, height: 1000 },
    ];
    d.clue = 'trace';
    d.traces = [PLACE_INDEXES.map((i) => `舊${i}`), PLACE_INDEXES.map((i) => `新${i}`)];
    d.traces[1][4] = '舊1';
    codes = checkPuzzle(d).issues.map((x) => x.code);
    expect(codes).toEqual(expect.arrayContaining(['aspect', 'sameTrace', 'traceMeaning']));
    expect(checkPuzzle(d).issues.find((x) => x.code === 'sameTrace')?.message).toContain(
      '「舊1」同時是 A 地點 2 和 B 地點 5',
    );
    expect(checkPuzzle(d).errors).toBe(0);
  });

  it('房間名超過 7 個字時提醒字太小', () => {
    const d = firstSample();
    d.rooms[1][2] = '一二三四五六七八';
    const small = checkPuzzle(d).issues.find((x) => x.code === 'small');
    expect(small?.message).toContain('「一二三四五六七八」有 8 個字');
  });
});

describe('配合圖片排列（3.6）', () => {
  it('橫長的圖 3 欄、直長的圖 2 欄；牌 48～70%；排完不重疊、不超出', () => {
    const wide = firstSample();
    wide.map.images = [{ id: 'w', name: 'w.png', width: 2400, height: 1200 }, null];
    arrangeForImages(wide);
    expect(wide.pins.size).toBeGreaterThanOrEqual(48);
    expect(wide.pins.size).toBeLessThanOrEqual(70);
    expect(new Set(wide.pins.a.map((p) => p[1].toFixed(4))).size).toBe(2);
    expect(
      checkPuzzle(wide).issues.filter((x) => x.code === 'overlap' || x.code === 'outside'),
    ).toEqual([]);

    const tall = firstSample();
    tall.map.images = [{ id: 't', name: 't.png', width: 900, height: 1600 }, null];
    arrangeForImages(tall);
    expect(new Set(tall.pins.a.map((p) => p[0].toFixed(4))).size).toBe(2);
    expect(tall.pins.size).toBe(59);
    expect(
      checkPuzzle(tall).issues.filter((x) => x.code === 'overlap' || x.code === 'outside'),
    ).toEqual([]);
    expect(tall.pins.homes[0]).toEqual(tall.pins.a);
  });
});

describe('地圖上的玩法與提示（3.8）', () => {
  it('先開口的人的那一張寫起點的房間，另一張寫等對方；四格流程、例子跟著線索的種類', () => {
    const d = firstSample();
    const a = sheetPlay(d, 0);
    const b = sheetPlay(d, 1);
    expect(a.role).toContain(d.rooms[0][d.order[0]]);
    expect(a.role).toContain('紋章');
    expect(b.role).toContain('由 A 起頭');
    expect(a.cycle).toHaveLength(4);
    expect(a.cycle.join('')).toContain('「下一個」');
    expect(a.example).toContain('王冠');
    expect(a.note).toContain('湊滿 4 位');
    d.clue = 'trace';
    expect(sheetPlay(d, 0).cycle[0]).toContain('痕跡');
  });

  it('4 段提示：誰念、自己的圖、線索、起點（最後一段可以自己寫）', () => {
    const d = firstSample();
    const h = hintLines(d);
    expect(h).toHaveLength(4);
    expect(h[0]).toContain('B 念第 1 位');
    expect(h[1]).toContain('「下一個」');
    expect(h[2]).toContain('紋章');
    expect(h[2]).not.toContain('擺得不一樣');
    expect(h[3]).toContain(d.rooms[0][d.order[0]]);
    expect(h[3]).toContain(d.rooms[1][d.order[0]]);
    d.pins.b = copyPins(defaultPins());
    expect(hintLines(d)[2]).toContain('擺得不一樣');
    d.story.hint = '看看鐘';
    expect(hintLines(d)[3]).toBe('看看鐘');
  });
});

describe('FILE 代碼（3.10）', () => {
  it('5 個字；同一份相同，內容一改就換', () => {
    const d = firstSample();
    const code = fileCodeOf(d);
    expect(code).toMatch(/^[ACDEFGHJKMNPQRTUVWXY234679]{5}$/);
    expect(fileCodeOf(firstSample())).toBe(code);
    d.pins.a[0] = [d.pins.a[0][0] + 0.001, d.pins.a[0][1]];
    expect(fileCodeOf(d)).not.toBe(code);
  });

  it('任何題目的代碼都只用那 26 個字（範例、空白、隨機的 500 份）', () => {
    const rand = seededRand(5);
    const docs = [...SAMPLES.map((x) => x.make()), blankDoc()];
    for (let t = 0; t < 500; t++)
      docs.push(randomDoc(rand, 3 + (t % 4), (t % 2) as Side, CLUE_KINDS[t % 3]));
    const codes = new Set<string>();
    for (const d of docs) {
      const c = fileCodeOf(d);
      expect(c).toMatch(/^[ACDEFGHJKMNPQRTUVWXY234679]{5}$/);
      codes.add(c);
    }
    expect(codes.size).toBeGreaterThan(495);
  });
});

describe('讀回的整理（3.1）', () => {
  it('亂七八糟的輸入整理成一份完整的題目', () => {
    const fb = firstSample();
    const d = normalizeDoc(
      {
        title: 'x\ny',
        answer: 1234,
        first: 3,
        clue: 'position',
        rooms: [['a'], 5],
        order: [0, 0, 1, 2, 3, 4],
        decoys: [[{ digit: '12', next: 0 }], []],
        pins: { size: 500, a: [[2, -1]], b: defaultPins() },
        map: { plan: 'castle', tint: 200, images: [{ id: 'bad id!', width: 3, height: 3 }, null] },
        paper: { theme: 9 },
      },
      fb,
    );
    expect(d.title).toBe('x y');
    expect(d.answer).toBe(fb.answer);
    expect(d.first).toBe(0);
    expect(d.rooms[0]).toEqual(['a', '', '', '', '', '']);
    expect(d.rooms[1]).toEqual(fb.rooms[1]);
    expect(d.order).toEqual([0, 1, 2, 3, 4, 5]);
    expect(d.decoys[0][0]).toEqual({ digit: '0', next: 1 });
    d.decoys.flat().forEach((x, i) => {
      expect(x.next).not.toBe(i % 6);
    });
    expect(d.pins.size).toBe(110);
    expect(d.pins.a).toEqual(fb.pins.a);
    /* 只看位置一定連動 */
    expect(d.pins.b).toBeNull();
    expect(d.map.plan).toBe('manor');
    expect(d.map.tint).toBe(90);
    expect(d.map.images).toEqual([null, null]);
    expect(d.paper.theme).toBe(2);
    expect(normalizeDoc(d, fb)).toEqual(d);
  });

  it('範例與空白題目整理後不變', () => {
    for (const s of SAMPLES) {
      const d = s.make();
      expect(normalizeDoc(JSON.parse(JSON.stringify(d)), firstSample())).toEqual(d);
    }
    const b = blankDoc();
    expect(normalizeDoc(JSON.parse(JSON.stringify(b)), firstSample())).toEqual(b);
    expect(checkPuzzle(b).errors).toBeGreaterThan(0);
  });
});

describe('GM 台本（3.10）', () => {
  it('段落依序是備忘、一覽、開場、每一步、卡住時、結束後', () => {
    const d = SAMPLES[1].make();
    const text = scriptText(d, 'ABCDE');
    expect(text).toContain('FILE ABCDE');
    expect(text).toContain(`答案：${d.answer}（5 位）`);
    const heads = [
      '【GM 備忘】',
      '【一覽：六組地點與路線】',
      '【開場】',
      '【每一步】',
      '【卡住時】',
      '【結束後】',
    ];
    const at = heads.map((h) => text.indexOf(h));
    expect(at.every((x) => x >= 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
    /* 一覽：每一組一行，路線上的寫第幾位、誰念、數字 */
    for (const st of routeSteps(d))
      expect(text).toContain(
        `地點 ${st.place + 1}｜A ${d.rooms[0][st.place]}｜B ${d.rooms[1][st.place]}｜`,
      );
    expect(text).toContain(`第 1 位：A 念 ${d.answer[0]}`);
    /* 每一步：誰找到哪一間、念什麼 */
    for (const st of routeSteps(d))
      expect(text).toContain(
        `第 ${st.k + 1} 位　${st.side ? 'B' : 'A'} 找到「${d.rooms[st.side][st.place]}」→ 念「${st.digit}」`,
      );
    for (const h of hintLines(d)) expect(text).toContain(h);
    for (const e of d.story.endings) expect(text).toContain(e);
    expect(text).toContain(d.story.notes);
    expect(text).not.toContain('\r');
  });
});
