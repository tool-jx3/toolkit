/**
 * 地點關係圖：守住「未公開」（規格 D5、F22、3.3）。
 * 不碰「未公開」的開關、也不是直接拖那個符號的動作，都不能讓玩家版多出原本看不到的東西。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addDoodle,
  addMark,
  addPlace,
  addPlaceWithRoute,
  addRoute,
  applyMove,
  arrangePage,
  duplicateItems,
  duplicatePage,
  type MoveBase,
  moveBase,
  movePage,
  movePlaceToPage,
  nudge,
  removeItems,
  removePage,
  reorderPlace,
  restackMark,
  setCorners,
  setMarkSize,
  setPlaceBox,
  setRouteKind,
  setShape,
  setSheet,
  toPolygon,
} from '../../src/tools/point-map/actions';
import { drawnIn, editionOf, seenByPlayers } from '../../src/tools/point-map/edition';
import { contains, outlineOf } from '../../src/tools/point-map/geometry';
import {
  blankDoc,
  type Doc,
  type Doodle,
  KINDS,
  type Mark,
  newPage,
  newPlace,
  newRoute,
  normalizeDoc,
  type Page,
  type Place,
  SHAPES,
} from '../../src/tools/point-map/model';
import {
  docNow,
  gesture,
  patchView,
  sayNow,
  uiNow,
  useDoc,
  useUi,
} from '../../src/tools/point-map/store';

const mark = (id: string, x: number, y: number, more: Partial<Mark> = {}): Mark => ({
  id,
  symbol: 'skull',
  x,
  y,
  size: 40,
  turn: 0,
  ink: 'ink',
  secret: false,
  ...more,
});
const doodle = (id: string, pts: number[], more: Partial<Doodle> = {}): Doodle => ({
  id,
  pts,
  width: 4,
  ink: 'ink',
  secret: false,
  ...more,
});

/** 1F：公開的大廳、未公開的藏屍間（裡面有骷髏和一筆塗鴉），外面一個腳印；B1：公開的地窖 */
const base = (): Doc => ({
  ...blankDoc('1F'),
  pages: [
    newPage('1F', {
      id: 'g1',
      places: [
        newPlace({ id: 'hall', name: '大廳', x: 100, y: 200, w: 200, h: 120 }),
        newPlace({ id: 'morgue', name: '藏屍間', x: 600, y: 400, w: 200, h: 120, secret: true }),
      ],
      marks: [mark('skull', 700, 460), mark('steps', 420, 700, { symbol: 'footprints' })],
      doodles: [doodle('cross', [620, 420, 780, 500])],
    }),
    newPage('B1', {
      id: 'g2',
      places: [newPlace({ id: 'cellar', name: '地窖', x: 900, y: 600 })],
    }),
  ],
  routes: [newRoute('hall', 'morgue', { id: 'r1' })],
});

const load = (d: Doc) => {
  useDoc.getState().replace(d);
  useDoc.temporal.getState().clear();
  patchView({ pageId: d.pages[0].id, audience: 'gm', snap: false });
  useUi.setState({ sel: [], notice: null });
};
beforeEach(() => load(base()));

const seen = () => seenByPlayers(docNow());
const page = (id: string) => docNow().pages.find((p) => p.id === id) as Page;
const markAt = (id: string) =>
  docNow()
    .pages.flatMap((p) => p.marks)
    .find((m) => m.id === id) as Mark;
const undo = () => useDoc.temporal.getState().undo();
const flush = () => new Promise<void>((r) => queueMicrotask(() => queueMicrotask(r)));

describe('哪些符號、塗鴉在未公開的地點裡（D5）', () => {
  const veiledOf = (marks: Mark[], doodles: Doodle[], places?: Place[]) => {
    const d = base();
    Object.assign(d.pages[0], { marks, doodles }, places ? { places } : {});
    const list = [...drawnIn(d.pages[0]).veiled];
    const shown = editionOf(d, 'player').pages[0];
    for (const x of [...shown.marks, ...shown.doodles]) expect(list).not.toContain(x.id);
    return list;
  };

  it('符號：中心在裡面，或四分之一以上在裡面', () => {
    expect(veiledOf([mark('in', 610, 410)], [])).toEqual(['in']);
    /* 中心在外面：左右各超出，裡面剩一半、三成、一成 */
    expect(veiledOf([mark('half', 599, 460)], [])).toEqual(['half']);
    expect(veiledOf([mark('third', 592, 460)], [])).toEqual(['third']);
    expect(veiledOf([mark('bit', 584, 460)], [])).toEqual([]);
    /* 壓在角上 */
    expect(veiledOf([mark('corner', 599, 399)], [])).toEqual([]);
  });

  it('圓的外形照圓算：方框的角落不算在裡面', () => {
    const round = newPlace({
      id: 'pit',
      shape: 'ellipse',
      x: 600,
      y: 400,
      w: 200,
      h: 200,
      secret: true,
    });
    const open = newPlace({ id: 'hall', x: 0, y: 0 });
    expect(veiledOf([mark('corner', 610, 410)], [], [open, round])).toEqual([]);
    expect(veiledOf([mark('edge', 598, 500)], [], [open, round])).toEqual(['edge']);
  });

  it('塗鴉：看整條線有多長在裡面，不看存了哪幾個點', () => {
    /* 兩端都在外面、斜穿過去的叉 */
    expect(veiledOf([], [doodle('x', [560, 380, 840, 540])])).toEqual(['x']);
    /* 很多點擠在裡面，但線幾乎都在外面 */
    const dots = Array.from({ length: 20 }, (_, i) => [610 + i, 430]).flat();
    expect(veiledOf([], [doodle('long', [...dots, 610, 1400])])).toEqual([]);
    /* 一點 */
    expect(veiledOf([], [doodle('dot', [700, 450])])).toEqual(['dot']);
  });

  it('同時也在公開的地點裡時照樣藏', () => {
    const open = newPlace({ id: 'hall', x: 500, y: 300, w: 500, h: 400 });
    const secret = newPlace({ id: 'morgue', x: 600, y: 400, w: 200, h: 120, secret: true });
    expect(veiledOf([mark('skull', 700, 460)], [], [secret, open])).toEqual(['skull']);
  });

  it('GM 版標得出來：自己沒有關掉的也在清單裡；玩家版沒有這份清單', () => {
    expect([...editionOf(base(), 'gm').veiled].sort()).toEqual(['cross', 'skull']);
    expect(editionOf(base(), 'player').veiled.size).toBe(0);
  });
});

describe('搬地點：裡面的東西一起走', () => {
  it('搬到別頁：骷髏與塗鴉跟著去，玩家版哪一頁都看不到', () => {
    expect(movePlaceToPage('morgue', 'g2')).toBeNull();
    expect(page('g1').marks.map((m) => m.id)).toEqual(['steps']);
    expect(page('g1').doodles).toEqual([]);
    expect(page('g2').marks.map((m) => m.id)).toEqual(['skull']);
    expect(seen().has('skull') || seen().has('cross')).toBe(false);
    expect(uiNow().notice).toBeNull();
    undo();
    expect(page('g1').marks).toHaveLength(2);
  });

  it('X、Y 欄打字：照開始打的時候算，打到一半經過別的符號也不會帶走', async () => {
    const box = { x: 600, y: 400, w: 200, h: 120 };
    const type = gesture.live((x: number) => setPlaceBox('morgue', { ...box, x, y: 640 }));
    /* 打「360」：3、36、360；36 的時候蓋到腳印 */
    for (const x of [3, 360, 3]) type(x);
    gesture.commit();
    await flush();
    expect([markAt('skull').x, markAt('skull').y]).toEqual([103, 700]);
    expect([markAt('steps').x, markAt('steps').y]).toEqual([420, 700]);
    expect(page('g1').doodles[0].pts).toEqual([23, 660, 183, 740]);
    undo();
    expect(markAt('skull').x).toBe(700);
  });

  it('符號跟著它那一個地點走，不會動兩次；不是它的地點走開時留著', () => {
    /* 公開的地點蓋住骷髏的一半：骷髏還是藏屍間的 */
    const d = base();
    d.pages[0].places.push(newPlace({ id: 'over', x: 690, y: 300, w: 200, h: 200 }));
    load(d);
    applyMove(moveBase(['over']) as MoveBase, 300, 0);
    expect(markAt('skull').x).toBe(700);
    applyMove(moveBase(['over', 'morgue']) as MoveBase, -50, 0);
    expect(markAt('skull').x).toBe(650);
  });

  it('自動排列、紙縮小：骷髏還在藏屍間的同一個位置', () => {
    const at = () => {
      const p = page('g1').places[1];
      return [markAt('skull').x - p.x, markAt('skull').y - p.y];
    };
    expect(arrangePage()).toBeNull();
    expect(at()).toEqual([100, 60]);
    setSheet('g1', 500, 400);
    expect(at()).toEqual([100, 60]);
  });

  it('自動排列放不下時不動，說明原因', () => {
    const d = base();
    for (const p of d.pages[0].places) Object.assign(p, { w: 3000, h: 3000 });
    load(d);
    expect(arrangePage()).toContain('排不下');
    expect(docNow()).toBe(d);
  });
});

describe('藏著它的地點不在了：改成未公開並說一句', () => {
  it('刪掉未公開的地點', () => {
    removeItems(['morgue']);
    expect([markAt('skull').secret, page('g1').doodles[0].secret]).toEqual([true, true]);
    expect(markAt('steps').secret).toBe(false);
    expect(uiNow().notice?.text).toContain('符號與塗鴉 2 個');
    undo();
    expect(markAt('skull').secret).toBe(false);
  });

  it('刪掉公開的地點：裡面的符號照舊', () => {
    const d = base();
    d.pages[0].marks.push(mark('key', 200, 260));
    load(d);
    removeItems(['hall']);
    /* 整頁只剩未公開的地點，這一頁跟著看不到；符號自己沒有改 */
    expect(markAt('key').secret).toBe(false);
  });

  it('整頁還沒公開時刪掉也算：之後公開這一頁才不會跑出來', () => {
    const d = base();
    d.pages[0].secret = true;
    load(d);
    removeItems(['morgue']);
    expect(markAt('skull').secret).toBe(true);
  });

  it('刪掉、搬走那一頁最後一個（未公開的）地點：整頁改成未公開', () => {
    const d = base();
    d.pages[0].places = [d.pages[0].places[1]];
    d.routes = [];
    load(d);
    expect(seen().has('g1')).toBe(false);
    movePlaceToPage('morgue', 'g2');
    expect(page('g1').secret).toBe(true);
    expect(uiNow().notice?.text).toContain('「1F」整頁');
    load(d);
    removeItems(['morgue']);
    expect(page('g1').secret).toBe(true);
    expect(seen().has('steps')).toBe(false);
  });

  it('改小、換外形：放開才算，拖過頭再拖回來不留痕跡', async () => {
    const box = { x: 600, y: 400, w: 200, h: 120 };
    const drag = gesture.live((w: number) => setPlaceBox('morgue', { ...box, w }));
    drag(40);
    expect(markAt('skull').secret).toBe(true);
    expect(uiNow().notice).toBeNull();
    drag(200);
    gesture.commit();
    await flush();
    expect(markAt('skull').secret).toBe(false);
    expect(uiNow().notice).toBeNull();
    drag(60);
    gesture.commit();
    await flush();
    expect(markAt('skull').secret).toBe(true);
    expect(uiNow().notice?.text).toContain('符號與塗鴉');
  });

  it('從未公開的頁搬出來的地點還是未公開；直接拖符號不管', () => {
    const d = base();
    d.pages[1].secret = true;
    load(d);
    movePlaceToPage('cellar', 'g1');
    expect(page('g1').places[2].secret).toBe(true);
    patchView({ pageId: 'g1' });
    applyMove(moveBase(['skull']) as MoveBase, -300, 0);
    expect(markAt('skull').secret).toBe(false);
    expect(seen().has('skull')).toBe(true);
  });

  it('整頁都看不到的頁放上公開的地點：頁會出現，外面的符號不會', () => {
    const d = base();
    d.pages[0].places = [d.pages[0].places[1]];
    d.routes = [];
    load(d);
    addPlace({ x: 100, y: 100 });
    expect(seen().has('g1')).toBe(true);
    expect(seen().has('steps')).toBe(false);
  });
});

describe('方向鍵：連續按的一段和拖曳一樣，只帶走開始時就在裡面的', () => {
  /** 按 n 次 Shift＋→（一次 5 格＝沒有對齊格線時 10 px，所以打開對齊） */
  const press = (id: string, n: number, from = 0, dx = 1) => {
    patchView({ snap: true });
    useUi.setState({ sel: [id] });
    for (let i = 0; i < n; i++) nudge(dx, 0, true, from + i * 100);
  };
  const withKey = (secret: boolean) => {
    const d = base();
    d.pages[0].places = [
      newPlace({ id: 'hall', name: '大廳', x: 100, y: 700 }),
      newPlace({ id: 'room', name: '房間', x: 100, y: 200, w: 200, h: 140, secret }),
    ];
    d.pages[0].marks = [mark('in', 200, 270), mark('key', 700, 270)];
    d.pages[0].doodles = [doodle('line', [640, 240, 760, 300])];
    d.routes = [];
    return d;
  };

  for (const secret of [true, false])
    it(`${secret ? '未公開' : '公開'}的地點路過鑰匙與塗鴉：都留在原地，裡面的一起走；一步復原`, () => {
      const d = withKey(secret);
      load(d);
      press('room', 10);
      expect(page('g1').places[1].x).toBe(1100);
      expect(markAt('in').x).toBe(1200);
      expect(markAt('key').x).toBe(700);
      expect(page('g1').doodles[0].pts).toEqual([640, 240, 760, 300]);
      expect(seen().has('key') && seen().has('line')).toBe(true);
      undo();
      expect(docNow()).toEqual(d);
    });

  it('撞到紙邊之後往回按馬上動；停一下再按是新的一段', () => {
    load(withKey(true));
    press('room', 20);
    expect(page('g1').places[1].x).toBe(1200);
    press('room', 1, 2000, -1);
    expect(page('g1').places[1].x).toBe(1100);
    /* 停在鑰匙上（已經藏起來）再按：和放開之後再拖一樣，它算在裡面 */
    press('room', 5, 2100, -1);
    expect(page('g1').places[1].x).toBe(600);
    press('room', 1, 9000, -1);
    expect([page('g1').places[1].x, markAt('key').x]).toEqual([500, 600]);
  });

  it('停下來才說蓋到了什麼；路過又離開就不說', () => {
    vi.useFakeTimers();
    try {
      load(withKey(true));
      press('room', 5);
      expect(uiNow().notice).toBeNull();
      vi.advanceTimersByTime(1000);
      expect(uiNow().notice?.text).toBe('被未公開的地點蓋到，玩家版看不到了：符號 1 個、塗鴉 1 個');
      load(withKey(true));
      press('room', 10);
      vi.advanceTimersByTime(1000);
      expect(uiNow().notice).toBeNull();
      /* 停下來之前就做別的事：先說，不會漏掉 */
      load(withKey(true));
      press('room', 5);
      addPlace({ x: 1200, y: 700 });
      expect(uiNow().notice?.text).toContain('符號 1 個、塗鴉 1 個');
      /* 還沒說就復原了 */
      load(withKey(true));
      press('room', 5);
      undo();
      vi.advanceTimersByTime(1000);
      expect(uiNow().notice).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('公開的東西被未公開的地點蓋到：說一句', () => {
  const COVERED = '被未公開的地點蓋到，玩家版看不到了：符號 1 個';
  const said = () => uiNow().notice?.text;
  const box = { x: 600, y: 400, w: 200, h: 120 };

  it('拖過去、打數字、改大小：放開才說，只說一次', async () => {
    const b = moveBase(['morgue']) as MoveBase;
    useDoc.beginGesture();
    applyMove(b, -280, 240);
    applyMove(b, -270, 240);
    expect(said()).toBeUndefined();
    useDoc.endGesture();
    sayNow();
    expect(said()).toBe(COVERED);
    useUi.setState({ notice: null });
    sayNow();
    expect(said()).toBeUndefined();

    load(base());
    const type = gesture.live((x: number) => setPlaceBox('morgue', { ...box, x, y: 640 }));
    type(3);
    type(330);
    gesture.commit();
    await flush();
    expect(said()).toBe(COVERED);

    load(base());
    setPlaceBox('morgue', { x: 350, y: 400, w: 450, h: 400 });
    expect(said()).toBe(COVERED);
    expect(markAt('steps').secret).toBe(false);
  });

  it('只是路過、直接拖符號進去、自動排列', () => {
    const b = moveBase(['morgue']) as MoveBase;
    useDoc.beginGesture();
    applyMove(b, -280, 240);
    applyMove(b, 300, 240);
    useDoc.endGesture();
    sayNow();
    expect(said()).toBeUndefined();

    load(base());
    applyMove(moveBase(['steps']) as MoveBase, 280, -240);
    expect(said()).toBe(COVERED);

    const d = base();
    d.pages[0].marks = Array.from({ length: 150 }, (_, i) =>
      mark(`k${i}`, 40 + (i % 15) * 90, 40 + Math.floor(i / 15) * 90),
    );
    load(d);
    const before = seen();
    arrangePage();
    const n = page('g1').marks.filter((m) => before.has(m.id) && !seen().has(m.id)).length;
    expect(n).toBeGreaterThan(0);
    expect(said()).toBe(`被未公開的地點蓋到，玩家版看不到了：符號 ${n} 個`);
  });

  it('同一個動作又蓋到、又露出原本藏著的：合成一句', () => {
    setPlaceBox('morgue', { x: 390, y: 520, w: 60, h: 220 });
    expect(said()).toBe(
      '玩家版原本看不到的，改成「未公開」：符號與塗鴉 2 個；被未公開的地點蓋到，玩家版看不到了：符號 1 個',
    );
  });

  it('最後一個公開的地點刪掉了、搬到未公開的頁：也說看不到了什麼', () => {
    removeItems(['hall']);
    expect(said()).toBe('玩家版看不到了：「1F」整頁');
    const d = base();
    d.pages[1].secret = true;
    d.pages[0].places.push(newPlace({ id: 'yard', x: 1000, y: 100 }));
    load(d);
    movePlaceToPage('yard', 'g2');
    expect(said()).toBe('玩家版看不到了：地點 1 個');
  });
});

/* ---------- 隨機的操作 ---------- */

/** 給每樣東西一個複製之後也認得出來的記號：地點、頁用文字，符號用角度，塗鴉用粗細 */
function randomDoc(R: () => number): Doc {
  const I = (a: number, b: number) => a + Math.floor(R() * (b - a + 1));
  let k = 0;
  const pages = Array.from({ length: I(1, 3) }, (_, g) => {
    const places = Array.from({ length: I(0, 5) }, (_, i) =>
      newPlace({
        id: `p${g}_${i}`,
        shape: SHAPES[I(0, 5)],
        text: `t${++k}`,
        x: I(0, 1000),
        y: I(0, 650),
        w: I(60, 320),
        h: I(50, 220),
        secret: R() < 0.45,
      }),
    );
    const near = () => {
      const p = places[I(0, places.length - 1)];
      return p && R() < 0.75
        ? { x: p.x + I(-30, p.w + 30), y: p.y + I(-30, p.h + 30) }
        : { x: I(0, 1400), y: I(0, 900) };
    };
    const inSheet = (q: { x: number; y: number }) => ({
      x: Math.min(1400, Math.max(0, q.x)),
      y: Math.min(900, Math.max(0, q.y)),
    });
    return newPage(`${g + 1}F`, {
      id: `g${g}`,
      text: `t${++k}`,
      secret: R() < 0.2,
      places,
      marks: Array.from({ length: I(0, 5) }, (_, i) => {
        const q = inSheet(near());
        return mark(`m${g}_${i}`, q.x, q.y, { size: I(20, 120), turn: ++k / 8, secret: R() < 0.2 });
      }),
      doodles: Array.from({ length: I(0, 4) }, (_, i) => {
        const [a, b, c] = [near(), near(), near()];
        const pts = R() < 0.5 ? [a.x, a.y, b.x, b.y] : [a.x, a.y, b.x, b.y, c.x, c.y];
        return doodle(`s${g}_${i}`, pts, { width: 1 + ++k / 32, secret: R() < 0.2 });
      }),
    });
  });
  const all = pages.flatMap((p) => p.places);
  const routes = Array.from({ length: all.length > 1 ? I(0, 6) : 0 }, (_, i) => {
    const a = I(0, all.length - 1);
    const b = (a + I(1, all.length - 1)) % all.length;
    return newRoute(all[a].id, all[b].id, { id: `r${i}`, kind: KINDS[I(0, 5)] });
  });
  return normalizeDoc({ ...blankDoc('1F'), pages, routes }, '1F');
}

/** 照規格另外寫一份「看得到的東西」：點一點數，不用 edition.ts 的算法。lean：臨界的時候當成看得到（1）或看不到（-1） */
function plainSeen(doc: Doc, lean: 1 | -1): Set<string> {
  const out = new Set<string>();
  const over = 0.25 + lean * 0.05;
  for (const p of doc.pages) {
    const open = p.places.filter((x) => !x.secret);
    if (p.secret || (p.places.length && !open.length)) continue;
    const dark = p.places.filter((x) => x.secret);
    const hit = (x: number, y: number) => dark.some((d) => contains(d, { x, y }));
    out.add(p.text);
    for (const x of open) out.add(x.text);
    for (const m of p.marks) {
      let n = 0;
      for (let i = 0; i < 24; i++)
        for (let j = 0; j < 24; j++)
          if (hit(m.x + ((i + 0.5) / 24 - 0.5) * m.size, m.y + ((j + 0.5) / 24 - 0.5) * m.size))
            n++;
      if (!m.secret && !hit(m.x, m.y) && n / 576 < over) out.add(`m${m.turn}`);
    }
    for (const s of p.doodles) {
      let [n, total] = [0, 0];
      for (let i = 0; i + 3 < s.pts.length; i += 2) {
        const [x, y, u, v] = s.pts.slice(i, i + 4);
        const steps = Math.ceil(Math.hypot(u - x, v - y));
        for (let t = 0; t < steps; t++) {
          total++;
          if (hit(x + ((u - x) * (t + 0.5)) / steps, y + ((v - y) * (t + 0.5)) / steps)) n++;
        }
      }
      if (!s.secret && n / Math.max(1, total) < over) out.add(`s${s.width}`);
    }
  }
  return out;
}

const keyOf = (doc: Doc) => {
  const out = new Map<string, string>();
  for (const p of doc.pages) {
    out.set(p.id, p.text);
    for (const x of p.places) out.set(x.id, x.text);
    for (const x of p.marks) out.set(x.id, `m${x.turn}`);
    for (const x of p.doodles) out.set(x.id, `s${x.width}`);
  }
  return out;
};

type Rand = {
  I: (a: number, b: number) => number;
  one: <T>(l: readonly T[]) => T;
  R: () => number;
};

/** 每一種動作；回傳直接拖的東西 */
const OPS: Record<string, (r: Rand, p: Page) => readonly string[] | undefined> = {
  拖曳: ({ I, one, R }, p) => {
    const all = [...p.places, ...p.marks, ...p.doodles].map((x) => x.id);
    if (!all.length) return;
    const sel = [...new Set(Array.from({ length: I(1, 3) }, () => one(all)))];
    const b = moveBase(sel);
    if (!b) return;
    useDoc.beginGesture();
    for (let i = I(1, 3); i > 0; i--) applyMove(b, I(-600, 600), I(-400, 400));
    useDoc.endGesture();
    if (R() < 0.3) {
      useUi.setState({ sel });
      const every = one([100, 10_000]);
      for (let i = 1; i < 6; i++) nudge(one([-1, 1]), one([-1, 0, 1]), true, i * every);
    }
    return sel;
  },
  位置欄: ({ I, one }, p) => {
    if (!p.places.length) return;
    const { id, w, h, y } = one(p.places);
    useDoc.beginGesture();
    for (let i = I(1, 3); i > 0; i--) setPlaceBox(id, { x: I(0, 1300), y, w, h });
    useDoc.endGesture();
  },
  改大小: ({ I, one }, p) => {
    if (!p.places.length) return;
    const { id, x, y } = one(p.places);
    useDoc.beginGesture();
    for (let i = I(1, 3); i > 0; i--) setPlaceBox(id, { x, y, w: I(40, 400), h: I(40, 300) });
    useDoc.endGesture();
  },
  搬頁: ({ one }, p) => {
    if (p.places.length) movePlaceToPage(one(p.places).id, one(docNow().pages).id);
  },
  刪除: ({ one }, p) => {
    const all = [...p.places, ...p.places, ...p.marks, ...p.doodles, ...docNow().routes];
    if (all.length) removeItems([one(all).id, one(all).id]);
  },
  複製: ({ one }, p) => {
    const all = [...p.places, ...p.marks, ...p.doodles];
    if (all.length) duplicateItems([one(all).id, one(all).id]);
  },
  外形: ({ I, one }, p) => {
    if (p.places.length) setShape(one(p.places).id, SHAPES[I(0, 5)] as 'rect');
  },
  多邊形: ({ I, one }, p) => {
    if (!p.places.length) return;
    const { id } = one(p.places);
    toPolygon(id);
    const live = page(p.id).places.find((x) => x.id === id) as Place;
    const pts = outlineOf(live).map((q) => ({ ...q }));
    pts[I(0, pts.length - 1)] = { x: I(0, 1400), y: I(0, 900) };
    setCorners(id, pts);
  },
  符號大小: ({ I, one }, p) => {
    if (p.marks.length) setMarkSize(one(p.marks).id, I(16, 200));
  },
  紙: ({ I }, p) => setSheet(p.id, I(400, 1600), I(400, 1200)) as undefined,
  排列: () => {
    arrangePage();
  },
  加地點: ({ I, one, R }, p) => {
    if (R() < 0.5 || !p.places.length)
      addPlace({ x: I(0, 1200), y: I(0, 700), text: `new${I(0, 1e9)}` });
    else addPlaceWithRoute(one(p.places).id, { x: I(0, 1400), y: I(0, 900) });
  },
  加別的: ({ I, one }, p) => {
    addMark({ x: I(0, 1400), y: I(0, 900) });
    addDoodle([
      { x: I(0, 1400), y: I(0, 900) },
      { x: I(0, 1400), y: I(0, 900) },
    ]);
    if (p.places.length > 1) addRoute(p.places[0].id, one(p.places).id);
  },
  順序: ({ I, one }, p) => {
    if (p.places.length) reorderPlace(I(0, p.places.length - 1), I(0, p.places.length - 1));
    if (p.marks.length) restackMark(one(p.marks).id, I(0, 1) === 0);
    const r = docNow().routes[0];
    if (r) setRouteKind(r.id, KINDS[I(0, 5)]);
  },
  頁: ({ I, one, R }) => {
    const { pages } = docNow();
    const { id } = one(pages);
    if (R() < 0.3) duplicatePage();
    else if (R() < 0.5) movePage(id, I(0, 1) ? 1 : -1);
    else if (pages.length > 2) removePage(id);
  },
};

describe('隨機的操作：玩家版不會多出原本看不到的東西', () => {
  const run = (from: number, to: number) => {
    const used = new Map<string, number>();
    for (let seed = from; seed < to; seed++) {
      let s = (seed * 2654435761) >>> 0;
      const R = () => {
        s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
        return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
      };
      const I = (a: number, b: number) => a + Math.floor(R() * (b - a + 1));
      const one = <T>(l: readonly T[]) => l[I(0, l.length - 1)];
      load(randomDoc(R));
      for (let step = 0; step < 14; step++) {
        const before = docNow();
        const cur = one(before.pages);
        patchView({ pageId: cur.id });
        const name = one(Object.keys(OPS));
        const direct = new Set(OPS[name]({ R, I, one }, cur) ?? []);
        const after = docNow();
        if (after === before) continue;
        used.set(name, (used.get(name) ?? 0) + 1);
        const where = `種子 ${seed} 第 ${step} 步 ${name}`;

        const was = seenByPlayers(before);
        const keys = keyOf(before);
        const had = new Set([...keys.keys(), ...before.routes.map((r) => r.id)]);
        /* 整頁都看不到的頁放上了公開的地點：頁自己可以出現 */
        const fresh = after.pages
          .filter((p) => {
            const old = new Set(before.pages.find((x) => x.id === p.id)?.places.map((x) => x.id));
            return p.places.some((x) => !x.secret && !old.has(x.id));
          })
          .map((p) => p.id);
        const allowed = new Set([...direct, ...fresh]);
        const extra = [...seenByPlayers(after)].filter(
          (id) => had.has(id) && !was.has(id) && !allowed.has(id),
        );
        expect(extra, where).toEqual([]);

        /* 另一份算法、認內容不認 id（複製出來的也算） */
        const wasKeys = plainSeen(before, 1);
        const free = new Set([...allowed].map((id) => keys.get(id)));
        /* 途中新加的沒有記號（空的文字、預設的角度與粗細），不比 */
        const known = new Set(keys.values());
        for (const k of ['', 'm0', 's4']) known.delete(k);
        const leaked = [...plainSeen(after, -1)].filter(
          (k) => known.has(k) && !wasKeys.has(k) && !free.has(k),
        );
        expect(leaked, where).toEqual([]);

        /* 存檔再打開也一樣 */
        expect(seenByPlayers(normalizeDoc(JSON.parse(JSON.stringify(after)), '1F')), where).toEqual(
          seenByPlayers(after),
        );
      }
    }
    return used;
  };

  it('120 份地圖、每份 14 個動作', () => {
    const used = run(1, 121);
    for (const name of Object.keys(OPS)) expect(used.get(name) ?? 0, name).toBeGreaterThan(10);
  });
});
