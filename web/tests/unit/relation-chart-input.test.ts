/**
 * @vitest-environment jsdom
 */
/*
 * 改編自 Relationship Chart Maker（© PaiTei4234，CC BY-NC-SA 4.0），見 web/src/tools/relation-chart/UPSTREAM_LICENSE。
 *
 * 畫布的輸入（2026-12-09，e2e「畫布：拖曳、碰撞推擠…」偶發失敗的兩個原因）：
 *
 * 一、滑過＝暫時聚焦（F070）：只有指標真的移動時的 pointerover／pointerout 才算滑進、滑出。
 * 指標停著不動時瀏覽器在原地補發的（按下時設了指標捕捉、放開時解除捕捉；整張 SVG 重畫、游標下的元素換掉）不算——
 * 以前補發的 pointerover 會在 0.15 秒後把 Esc、點一下清掉的暫時聚焦設回來（e2e「畫布：拖曳、碰撞推擠…」的偶發失敗）。
 * 事件的順序照 Chromium 實際送的（e2e 的暫時複本與驗證者記下來的）：跨過元素的邊界＝舊元素的 pointerout、新元素的 pointerover、
 * 再 pointermove，三個都在新的位置；
 * 點一下＝pointerdown、（捕捉）pointerout 舊元素＋pointerover 畫布、pointerup、（解除捕捉）pointerout 畫布＋pointerover 游標下的元素，
 * 後面這幾個都在同一個位置。
 *
 * 二、方向鍵連按（停 0.5 秒才記一步）還沒結束時按復原：先把這一串結束成一步再復原。以前復原退掉的是上一步（例如群組拖曳），
 * 這一串之後才被記成一步（機器忙、計時器比按鍵晚跑時 e2e 會碰到；使用者連按後馬上按 Ctrl＋Z 也會）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CanvasInput } from '@/tools/relation-chart/editor/canvasInput';
import { handleKeyDown, nudge } from '@/tools/relation-chart/editor/keys';
import { redo, undo } from '@/tools/relation-chart/editor/undo';
import { makeChar } from '@/tools/relation-chart/model/factory';
import { emptySheet, initialProject } from '@/tools/relation-chart/model/normalize';
import { setUi, updateProject, useProject, useUi } from '@/tools/relation-chart/state/store';

const SVG = 'http://www.w3.org/2000/svg';

let host: HTMLDivElement;
let input: CanvasInput;
let nodeEl: SVGGElement;
/** 空白處（背景）、第二位角色、一條關係線 */
let bgEl: SVGRectElement;
let node2El: SVGGElement;
let edgeEl: SVGGElement;

const group = (cls: string, attr: string, id: string) => {
  const g = document.createElementNS(SVG, 'g');
  g.setAttribute('class', cls);
  g.setAttribute(attr, id);
  g.appendChild(document.createElementNS(SVG, cls === 'edge' ? 'path' : 'circle'));
  return g;
};

/** 畫布：host > svg > rect.layer-bg、g.edge[data-relid=20]、g.node[data-id=1]、g.node[data-id=2] */
function mount(): void {
  host = document.createElement('div');
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'rc-chart');
  bgEl = document.createElementNS(SVG, 'rect');
  bgEl.setAttribute('class', 'layer-bg');
  edgeEl = group('edge', 'data-relid', '20');
  nodeEl = group('node', 'data-id', '1');
  node2El = group('node', 'data-id', '2');
  svg.append(bgEl, edgeEl, nodeEl, node2El);
  host.appendChild(svg);
  document.body.appendChild(host);
  input = new CanvasInput(host, { onBox: () => {} });
}

/** 整張重畫：游標下的角色換成新的元素 */
function rerender(): SVGGElement {
  const fresh = nodeEl.cloneNode(true) as SVGGElement;
  nodeEl.replaceWith(fresh);
  nodeEl = fresh;
  return fresh;
}

const at = (x: number, y: number) => ({
  clientX: x,
  clientY: y,
  pointerId: 1,
  pointerType: 'mouse',
  button: 0,
  buttons: 0,
  bubbles: true,
  cancelable: true,
});

function fire(
  target: Element,
  type: string,
  x: number,
  y: number,
  extra: Partial<PointerEventInit> = {},
) {
  target.dispatchEvent(new PointerEvent(type, { ...at(x, y), ...extra }));
}

/**
 * 滑鼠從 from 移到 el 上（真的移動）：Chromium 依序送 from 的 pointerout、el 的 pointerover、el 的 pointermove，位置都是新的。
 * from 預設是空白處（背景）；null＝從畫布外面進來（畫布收不到外面那個元素的 pointerout）。
 */
function moveOnto(el: Element, x: number, y: number, from: Element | null = bgEl) {
  if (from) fire(from, 'pointerout', x, y, { relatedTarget: el });
  fire(el, 'pointerover', x, y, { relatedTarget: from ?? document.body });
  fire(el, 'pointermove', x, y);
}

/** 在角色上點一下（沒有移動）；捕捉與解除捕捉的邊界事件都在原地 */
function clickNode(x: number, y: number, extra: Partial<PointerEventInit> = {}) {
  fire(nodeEl, 'pointerdown', x, y, { buttons: 1, ...extra });
  fire(nodeEl, 'pointerout', x, y, { relatedTarget: host, buttons: 1 });
  fire(host, 'pointerover', x, y, { relatedTarget: nodeEl, buttons: 1 });
  fire(host, 'pointerup', x, y, extra);
  fire(host, 'pointerout', x, y, { relatedTarget: nodeEl });
  fire(nodeEl, 'pointerover', x, y, { relatedTarget: host });
}

beforeEach(() => {
  vi.useFakeTimers();
  const s = emptySheet(1, 1);
  s.chars.push(makeChar(1, '甲', 250, 500, { defNo: 1 }));
  useProject.getState().replace({ ...initialProject(), sheets: [s], active: 0 });
  setUi({ focus: null, hover: null, sel: [], panel: null, link: null, readonly: false });
  mount();
});

afterEach(() => {
  input.dispose();
  host.remove();
  vi.useRealTimers();
});

describe('滑過＝暫時聚焦：只看指標真的移動（F070）', () => {
  it('滑進角色 0.15 秒後暫時聚焦', () => {
    fire(host, 'pointermove', 10, 10);
    moveOnto(nodeEl, 100, 100);
    expect(useUi.getState().hover).toBeNull();
    vi.advanceTimersByTime(200);
    expect(useUi.getState().hover).toEqual({ kind: 'node', id: 1 });
  });

  it('從空白處移到角色、角色移到角色、角色移到關係線：都算滑進來（2026-12-09 修正輪：跨界的 pointerout 不能吃掉 pointerover）', () => {
    fire(bgEl, 'pointermove', 10, 10);
    vi.advanceTimersByTime(200);
    moveOnto(nodeEl, 100, 100);
    vi.advanceTimersByTime(200);
    expect(useUi.getState().hover).toEqual({ kind: 'node', id: 1 });
    /* 角色 → 角色（已經在暫時聚焦：換人不用再等） */
    moveOnto(node2El, 300, 100, nodeEl);
    vi.advanceTimersByTime(50);
    expect(useUi.getState().hover).toEqual({ kind: 'node', id: 2 });
    /* 角色 → 關係線 */
    moveOnto(edgeEl, 200, 140, node2El);
    vi.advanceTimersByTime(50);
    expect(useUi.getState().hover).toEqual({ kind: 'edge', id: 20 });
    /* 移到空白處：暫時聚焦消失；再回到角色上照常 */
    fire(edgeEl, 'pointerout', 200, 300, { relatedTarget: bgEl });
    fire(bgEl, 'pointerover', 200, 300, { relatedTarget: edgeEl });
    fire(bgEl, 'pointermove', 200, 300);
    vi.advanceTimersByTime(200);
    expect(useUi.getState().hover).toBeNull();
    moveOnto(nodeEl, 100, 100);
    vi.advanceTimersByTime(200);
    expect(useUi.getState().hover).toEqual({ kind: 'node', id: 1 });
  });

  it('點角色聚焦、游標不動、0.15 秒內按 Esc（清掉聚焦與暫時聚焦）：之後不會自己回來', () => {
    fire(host, 'pointermove', 10, 10);
    moveOnto(nodeEl, 100, 100);
    /* Playwright 的 click：移過去馬上按，滑進的計時被按下取消 */
    clickNode(100, 100);
    expect(useUi.getState().focus).toEqual({ kind: 'node', id: 1 });
    /* Esc（keys.ts 的 escapeChain）：聚焦與暫時聚焦一起清掉 */
    setUi({ focus: null, hover: null });
    vi.advanceTimersByTime(400);
    expect(useUi.getState().focus).toBeNull();
    expect(useUi.getState().hover).toBeNull();
  });

  it('再點一次取消聚焦（游標不動）：不會變成暫時聚焦又淡回去', () => {
    fire(host, 'pointermove', 10, 10);
    moveOnto(nodeEl, 100, 100);
    clickNode(100, 100);
    vi.advanceTimersByTime(400);
    expect(useUi.getState().focus).toEqual({ kind: 'node', id: 1 });
    /* 按兩下的間隔（0.35 秒）之後再點 */
    clickNode(100, 100);
    expect(useUi.getState().focus).toBeNull();
    vi.advanceTimersByTime(400);
    expect(useUi.getState().hover).toBeNull();
  });

  it('Shift＋點之後 Esc 清的是選取：不會先冒出暫時聚焦擋在前面', () => {
    fire(host, 'pointermove', 10, 10);
    moveOnto(nodeEl, 100, 100);
    clickNode(100, 100, { shiftKey: true });
    expect(useUi.getState().sel).toEqual([1]);
    vi.advanceTimersByTime(400);
    expect(useUi.getState().hover).toBeNull();
  });

  it('游標停著時整張重畫（元素換掉、瀏覽器在原地補發 pointerover）：不算滑進來', () => {
    fire(host, 'pointermove', 10, 10);
    moveOnto(nodeEl, 100, 100);
    clickNode(100, 100);
    setUi({ focus: null, hover: null });
    const fresh = rerender();
    fire(fresh, 'pointerover', 100, 100);
    vi.advanceTimersByTime(400);
    expect(useUi.getState().hover).toBeNull();
    /* 之後真的移動（離開再回來）照常 */
    fire(fresh, 'pointerout', 300, 300, { relatedTarget: host });
    fire(host, 'pointermove', 300, 300);
    moveOnto(fresh, 101, 100);
    vi.advanceTimersByTime(200);
    expect(useUi.getState().hover).toEqual({ kind: 'node', id: 1 });
  });

  it('已經暫時聚焦時按住角色（設捕捉的邊界事件在原地）：暫時聚焦留著，不會被當成滑出', () => {
    fire(host, 'pointermove', 10, 10);
    moveOnto(nodeEl, 100, 100);
    vi.advanceTimersByTime(200);
    expect(useUi.getState().hover).toEqual({ kind: 'node', id: 1 });
    clickNode(100, 100, { shiftKey: true });
    vi.advanceTimersByTime(400);
    expect(useUi.getState().hover).toEqual({ kind: 'node', id: 1 });
  });

  it('滑出畫布再回到同一個點：照常算滑進來', () => {
    fire(host, 'pointermove', 10, 10);
    moveOnto(nodeEl, 100, 100);
    vi.advanceTimersByTime(200);
    /* 移到畫布外的按鈕（畫布收不到之後的 pointermove） */
    fire(nodeEl, 'pointerout', 900, 50, { relatedTarget: document.body });
    vi.advanceTimersByTime(200);
    expect(useUi.getState().hover).toBeNull();
    moveOnto(nodeEl, 100, 100, null);
    vi.advanceTimersByTime(200);
    expect(useUi.getState().hover).toEqual({ kind: 'node', id: 1 });
  });
});

describe('方向鍵連按還沒結束就復原（2026-12-09）', () => {
  const key = (k: string, shiftKey = false) =>
    handleKeyDown(new KeyboardEvent('keydown', { key: k, shiftKey, cancelable: true }));
  const x = () => useProject.getState().data.sheets[0].chars[0].x;

  beforeEach(() => {
    useProject.temporal.getState().clear();
    /* 前一步：把甲搬到 300 */
    updateProject((p) => {
      p.sheets[0].chars[0].x = 300;
    });
    setUi({ sel: [1] });
  });

  it('0.5 秒內按復原：退掉的是這一串方向鍵（一步），再復原才是前一步', () => {
    key('ArrowRight');
    key('ArrowRight', true);
    expect(x()).toBe(311);
    vi.advanceTimersByTime(100);
    undo();
    expect(x()).toBe(300);
    /* 計時器之後才到：不會再記一步 */
    vi.advanceTimersByTime(1000);
    expect(x()).toBe(300);
    undo();
    expect(x()).toBe(250);
    redo();
    redo();
    expect(x()).toBe(311);
  });

  it('看按鍵的時間：每一下處理得慢（計時器先跑完）也併成一步；0.5 秒的邊界、換選取、中間有別的變更另算一步', () => {
    const steps = () => useProject.temporal.getState().pastStates.length;
    const before = steps();
    for (let i = 0; i < 12; i++) {
      nudge(1, 0, 1000 + i * 33);
      vi.advanceTimersByTime(700);
    }
    expect(x()).toBe(312);
    expect(steps()).toBe(before + 1);
    nudge(1, 0, 1363 + 500);
    expect(steps()).toBe(before + 1);
    nudge(1, 0, 1863 + 501);
    expect(steps()).toBe(before + 2);
    setUi({ sel: [1, 2] });
    nudge(0, 1, 2400);
    expect(steps()).toBe(before + 3);
    updateProject((p) => {
      p.sheets[0].chars[0].x = 400;
    });
    nudge(1, 0, 2433);
    expect(steps()).toBe(before + 5);
    for (let i = 0; i < 5; i++) undo();
    expect(x()).toBe(300);
  });

  it('停了 0.5 秒之後照舊：一串一步', () => {
    key('ArrowRight');
    key('ArrowRight');
    vi.advanceTimersByTime(600);
    key('ArrowLeft', true);
    vi.advanceTimersByTime(600);
    expect(x()).toBe(292);
    undo();
    expect(x()).toBe(302);
    undo();
    expect(x()).toBe(300);
  });
});
