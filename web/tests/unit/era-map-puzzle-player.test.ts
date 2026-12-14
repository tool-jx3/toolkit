// @vitest-environment jsdom
/**
 * 雙時代地圖謎題第二批：號碼鎖（Web Crypto 的加密與解開、明文不出現）、玩家的 HTML（內容、不放的東西、
 * 程式自給自足：原始碼在乾淨的函式範圍裡重建後照樣能開鎖、點牌、開提示）、開鎖的演出 6 種、對照頁、
 * 帶團進行的診斷（每一種錯）、結局空白的錯誤（D13）。規格 F100～F108、3.12～3.15。
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { mountCompare } from '../../src/tools/era-map-puzzle/compareEngine';
import { diagnoseStep } from '../../src/tools/era-map-puzzle/diagnose';
import {
  fromBase64,
  LOCK_ITERATIONS,
  openSealed,
  sealText,
} from '../../src/tools/era-map-puzzle/lock';
import {
  type Doc,
  EFFECT_KINDS,
  normalizeDoc,
  PLACE_INDEXES,
  type Side,
} from '../../src/tools/era-map-puzzle/model';
import { mountPlayer } from '../../src/tools/era-map-puzzle/playerEngine';
import {
  buildAfterHtml,
  buildPlayerHtml,
  playerHints,
  spotLabel,
} from '../../src/tools/era-map-puzzle/playerHtml';
import { buildCards, checkPuzzle, routeSteps } from '../../src/tools/era-map-puzzle/puzzle';
import { playReveal } from '../../src/tools/era-map-puzzle/reveal';
import { firstSample, SAMPLES } from '../../src/tools/era-map-puzzle/samples';
import { S } from '../../src/tools/era-map-puzzle/strings';

/** 放進 HTML 的函式在乾淨的範圍裡重建（和 <script> 一樣：不能引用模組裡的任何東西） */
const clean = <T>(fn: T): T => new Function(`return (${String(fn)})`)() as T;
const player = clean(mountPlayer);
const reveal = clean(playReveal);
const compare = clean(mountCompare);

const FAKE_PNG = 'data:image/png;base64,AAAA';
/** 測試用的少次數（引擎照設定裡的次數；正式的 120,000 次另外測） */
const FAST = 1000;
const demo = (): Doc => SAMPLES[3].make();

/** 從 HTML 拿出根元素與設定，放進目前的 document */
function load(html: string): { root: HTMLElement; cfg: Parameters<typeof mountPlayer>[1] } {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const root = parsed.querySelector('.ep, .ec') as HTMLElement;
  document.body.innerHTML = '';
  document.body.appendChild(document.importNode(root, true));
  const script = (parsed.querySelector('script')?.textContent ?? '').trim();
  const m = script.match(/mount\(root, (\{[\s\S]*\})(?:, reveal)?\);\n\}\)\(\);$/);
  if (!m) throw new Error('找不到設定');
  return {
    root: document.body.firstElementChild as HTMLElement,
    cfg: JSON.parse(m[1]),
  };
}

const until = async (cond: () => boolean, ms = 8000) => {
  const end = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > end) throw new Error('逾時');
    await new Promise((r) => setTimeout(r, 10));
  }
};

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('號碼鎖（3.13）', () => {
  it('正確的號碼解得開，錯的解不開；鹽 16 位元組、IV 12 位元組、次數 120,000', async () => {
    const sealed = await sealText('3086', '寄件盒打開了');
    expect(sealed.iterations).toBe(LOCK_ITERATIONS);
    expect(LOCK_ITERATIONS).toBe(120_000);
    expect(fromBase64(sealed.salt)).toHaveLength(16);
    expect(fromBase64(sealed.iv)).toHaveLength(12);
    expect(await openSealed('3086', sealed)).toBe('寄件盒打開了');
    expect(await openSealed('3087', sealed)).toBeNull();
    expect(await openSealed('308', sealed)).toBeNull();
  });

  it('加密的內容裡看不到結局的明文；每次加密的鹽與 IV 都不同', async () => {
    const text = 'ENDING-PLAINTEXT 結局的明文';
    const a = await sealText('2719', text, { iterations: FAST });
    const b = await sealText('2719', text, { iterations: FAST });
    const json = JSON.stringify(a);
    expect(json).not.toContain('ENDING');
    expect(json).not.toContain('結局');
    expect(atob(a.data)).not.toContain('ENDING');
    expect(a.salt).not.toBe(b.salt);
    expect(a.data).not.toBe(b.data);
    /* 內容被改過就解不開 */
    const bad = { ...a, data: a.data.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')) };
    expect(await openSealed('2719', bad)).toBeNull();
  });
});

describe('玩家的 HTML（F100、3.13）', () => {
  it('放自己的地圖、6 張牌的內容、怎麼玩、號碼鎖、2 段提示；不放結局明文、答案、對方的房間、GM 備忘', async () => {
    const d = demo();
    const sealed = await sealText(d.answer, d.story.endings[0], { iterations: FAST });
    const html = buildPlayerHtml({ doc: d, side: 0, code: 'ABCDE', sheetSrc: FAKE_PNG, sealed });
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('lang="zh-Hant-TW"');
    for (const i of PLACE_INDEXES) expect(html).toContain(d.rooms[0][i]);
    for (const room of d.rooms[1]) expect(html).not.toContain(room);
    expect(html).not.toContain(d.story.endings[0].slice(0, 12));
    expect(html).not.toContain(d.story.endings[1].slice(0, 12));
    expect(html).not.toContain(d.story.notes.slice(0, 10));
    const { cfg } = load(html);
    expect(JSON.stringify(cfg)).not.toContain(d.answer);
    expect(cfg.n).toBe(4);
    expect(cfg.effect).toBe('envelope');
    for (const h of playerHints(d)) expect(html).toContain(h.slice(0, 10));
    /* 沒有外部資源 */
    expect(html).not.toMatch(/(src|href)="https?:/);
    expect(html).not.toMatch(/url\(\s*['"]?https?:/);
    expect(html).not.toContain('@import');
  });

  it('沒有號碼鎖時不放加密的內容，請玩家把號碼交給 GM', () => {
    const d = demo();
    d.story.autoUnlock = false;
    const html = buildPlayerHtml({
      doc: d,
      side: 1,
      code: 'ABCDE',
      sheetSrc: FAKE_PNG,
      sealed: null,
    });
    const { cfg } = load(html);
    expect(cfg.lock).toBeNull();
    expect(html).toContain(S.player.noLock(4));
    expect(html).not.toContain('data-ep="lock"');
  });

  it('程式自給自足：位數不對先擋、號碼不對、號碼對了顯示自己的結局（全形與連字號也認）', async () => {
    const d = demo();
    const sealed = await sealText(d.answer, d.story.endings[1], { iterations: FAST });
    const { root, cfg } = load(
      buildPlayerHtml({ doc: d, side: 1, code: 'ABCDE', sheetSrc: FAKE_PNG, sealed }),
    );
    cfg.effect = 'none';
    player(root, cfg, reveal);
    const q = (n: string) => root.querySelector(`[data-ep="${n}"]`) as HTMLElement;
    const input = q('code') as HTMLInputElement;
    const submit = () =>
      (q('lock') as HTMLFormElement).dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );
    input.value = '30';
    submit();
    expect(q('msg').textContent).toBe(S.player.lockLength(4));
    input.value = '1234';
    submit();
    await until(() => q('msg').textContent === S.player.lockWrong);
    expect(q('ending').hidden).toBe(true);
    input.value = '３０－８６';
    submit();
    await until(() => !q('ending').hidden);
    expect(input.value).toBe('3086');
    expect(q('endingText').textContent).toBe(d.story.endings[1]);
    expect(q('lock').hidden).toBe(true);
    expect(q('msg').textContent).toBe(S.player.lockOpened);
  });

  it('點牌寫出牌上的內容；提示要先開第 1 段才能開第 2 段；縮放按鈕', () => {
    const d = firstSample();
    const { root, cfg } = load(
      buildPlayerHtml({ doc: d, side: 0, code: 'ABCDE', sheetSrc: FAKE_PNG, sealed: null }),
    );
    player(root, cfg, reveal);
    const spot = root.querySelector('[data-ep-spot="4"]') as HTMLButtonElement;
    spot.click();
    const face = buildCards(d)[0][4];
    expect(root.querySelector('[data-ep="read"]')?.textContent).toBe(spotLabel(d, 0, 4));
    expect(spotLabel(d, 0, 4)).toContain(`數字 ${face.digit}`);
    expect(spot.getAttribute('aria-pressed')).toBe('true');
    const [h1, h2] = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-ep-hint]'));
    expect(h2.disabled).toBe(true);
    h1.click();
    expect(h1.getAttribute('aria-expanded')).toBe('true');
    expect(h2.disabled).toBe(false);
    (root.querySelector('[data-ep="zin"]') as HTMLButtonElement).click();
    expect(root.querySelector('[data-ep="zval"]')?.textContent).toBe('150%');
    (root.querySelector('[data-ep="zfit"]') as HTMLButtonElement).click();
    expect(root.querySelector('[data-ep="zval"]')?.textContent).toBe('100%');
  });

  it('牌的位置照地圖上的牌（各自移動時用那一邊的位置）', () => {
    const d = firstSample();
    d.pins.b = d.pins.a.map(([u, v]) => [u, Math.min(0.8, v + 0.02)]);
    const a = buildPlayerHtml({ doc: d, side: 0, code: 'X', sheetSrc: FAKE_PNG, sealed: null });
    const b = buildPlayerHtml({ doc: d, side: 1, code: 'X', sheetSrc: FAKE_PNG, sealed: null });
    const tops = (html: string) => Array.from(html.matchAll(/top:([\d.]+)%/g), (m) => m[1]);
    expect(tops(a)).not.toEqual(tops(b));
  });
});

describe('開鎖的演出（F101、3.14）', () => {
  it('6 種都畫得出來，寫出結局，按關閉呼叫 onClose；「不演出」沒有動畫的舞台', () => {
    for (const kind of EFFECT_KINDS) {
      const host = document.createElement('div');
      let closed = 0;
      const box = reveal(host, {
        kind,
        head: '鎖打開了',
        body: '<b>結局</b>',
        close: '關閉',
        onClose: () => {
          closed++;
        },
      });
      expect(box.className).toBe(`er er-is-${kind}`);
      expect(box.querySelector('.er-body')?.textContent).toBe('<b>結局</b>');
      expect(box.querySelector('.er-body b')).toBeNull();
      expect(!!box.querySelector('.er-stage')).toBe(kind !== 'none');
      (box.querySelector('.er-close') as HTMLButtonElement).click();
      expect(closed).toBe(1);
    }
  });
});

describe('對照頁（F108、3.15）', () => {
  it('三種看法、滑桿、標出路線換成解答圖；附兩人的結局', () => {
    const d = demo();
    const html = buildAfterHtml({
      doc: d,
      code: 'ABCDE',
      sheets: ['data:a', 'data:b'],
      keys: ['data:ka', 'data:kb'],
    });
    expect(html).toContain(d.story.endings[0]);
    expect(html).toContain(d.story.endings[1]);
    const { root, cfg } = load(html);
    compare(root, cfg as never);
    const q = (n: string) => root.querySelector(`[data-ec="${n}"]`) as HTMLElement;
    const imgB = q('b') as HTMLImageElement;
    expect(imgB.getAttribute('src')).toBe('data:b');
    const range = q('range') as HTMLInputElement;
    range.value = '30';
    range.dispatchEvent(new Event('input'));
    expect(imgB.style.clipPath).toBe('inset(0 0 0 30%)');
    (root.querySelector('[data-ec-mode="fade"]') as HTMLElement).click();
    expect(q('stage').getAttribute('data-mode')).toBe('fade');
    expect(imgB.style.opacity).toBe('0.3');
    (root.querySelector('[data-ec-mode="side"]') as HTMLElement).click();
    expect(q('stage').getAttribute('data-mode')).toBe('side');
    const route = q('route') as HTMLInputElement;
    route.checked = true;
    route.dispatchEvent(new Event('change'));
    expect(imgB.getAttribute('src')).toBe('data:kb');
  });
});

describe('診斷（F106、3.12）', () => {
  const d = firstSample();
  const steps = routeSteps(d);
  const cards = buildCards(d);
  const st = steps[1];
  const other: Side = st.side === 0 ? 1 : 0;
  const wrongPlace = PLACE_INDEXES.find((i) => i !== st.place) ?? 0;
  it('念的人反了、房間不對、念到對方圖上的數字、數字不對', () => {
    expect(diagnoseStep(d, { k: 1, side: other, place: st.place, digit: st.digit })?.kind).toBe(
      'reader',
    );
    expect(diagnoseStep(d, { k: 1, side: st.side, place: wrongPlace, digit: st.digit })?.kind).toBe(
      'room',
    );
    const otherDigit = cards[other][st.place].digit;
    if (otherDigit !== st.digit)
      expect(
        diagnoseStep(d, { k: 1, side: st.side, place: st.place, digit: otherDigit })?.kind,
      ).toBe('otherMap');
    const wrong = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].find(
      (x) => x !== st.digit && x !== otherDigit,
    ) as string;
    expect(diagnoseStep(d, { k: 1, side: st.side, place: st.place, digit: wrong })?.kind).toBe(
      'digit',
    );
  });
  it('沒有錯：只填數字、只填房間、兩項都對（最後一位標出來）；都沒填不判斷', () => {
    expect(diagnoseStep(d, { k: 1, side: st.side, place: -1, digit: '' })?.kind).toBe('empty');
    expect(diagnoseStep(d, { k: 1, side: st.side, place: -1, digit: st.digit })?.kind).toBe(
      'digitOnly',
    );
    expect(diagnoseStep(d, { k: 1, side: st.side, place: st.place, digit: '' })?.kind).toBe(
      'roomOnly',
    );
    const ok = diagnoseStep(d, {
      k: 1,
      side: st.side,
      place: st.place,
      digit: `０${''}`.replace('０', st.digit),
    });
    expect(ok?.kind).toBe('ok');
    expect(ok?.matched).toBe(true);
    expect(ok?.last).toBe(false);
    const n = steps.length - 1;
    const last = steps[n];
    expect(
      diagnoseStep(d, { k: n, side: last.side, place: last.place, digit: last.digit })?.last,
    ).toBe(true);
    expect(diagnoseStep(d, { k: 9, side: 0, place: 0, digit: '1' })).toBeNull();
  });
  it('全形數字也認；每個範例每一位照正解填都是「都對」', () => {
    expect(
      diagnoseStep(d, {
        k: 1,
        side: st.side,
        place: st.place,
        digit: String.fromCharCode(0xff10 + Number(st.digit)),
      })?.kind,
    ).toBe('ok');
    for (const s of SAMPLES) {
      const x = s.make();
      for (const p of routeSteps(x))
        expect(
          diagnoseStep(x, { k: p.k, side: p.side, place: p.place, digit: p.digit })?.kind,
        ).toBe('ok');
    }
  });
});

describe('結局空白（D13、F102）', () => {
  it('號碼鎖開著時結局不能空白（各自的結局時每一邊各報一則）；關掉就不報', () => {
    const d = firstSample();
    d.story.ending = ' ';
    expect(checkPuzzle(d).issues.filter((x) => x.code === 'ending')).toHaveLength(1);
    d.story.separateEndings = true;
    d.story.endings = ['A 的結局', ''];
    const list = checkPuzzle(d).issues.filter((x) => x.code === 'ending');
    expect(list).toHaveLength(1);
    expect(list[0].message).toContain('B 的結局');
    expect(list[0].target).toEqual({ kind: 'field', id: 'emp-ending-1' });
    d.story.autoUnlock = false;
    expect(checkPuzzle(d).issues.some((x) => x.code === 'ending')).toBe(false);
  });

  it('開鎖的演出：讀回時不認得的值變成「不演出」', () => {
    const d = firstSample();
    const raw = JSON.parse(JSON.stringify(d));
    raw.story.effect = 'explode';
    expect(normalizeDoc(raw, firstSample()).story.effect).toBe('none');
    raw.story.effect = 'door';
    expect(normalizeDoc(raw, firstSample()).story.effect).toBe('door');
  });
});
