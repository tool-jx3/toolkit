/**
 * 玩家按的那一份（試玩與匯出的 HTML 共用）：畫布上面疊著透明的真的按鈕、選項、輸入欄，滑鼠、觸控、鍵盤、報讀軟體都能用。
 * 自給自足：畫布（pixelCore）、招式與聲音從 `libs` 帶進來。
 */
import type { CoreConfig, pixelCore } from './core';
import type { ChipSound } from './sound';
import type { MoveData, MoveMaker, Plan } from './types';

export interface PlayerConfig {
  title: string;
  core: CoreConfig;
  data: MoveData;
  sound: boolean;
  labels: { again: string; sound: string; stage: string };
}
export interface PlayerLibs {
  core: typeof pixelCore;
  move: MoveMaker;
  chip: ChipSound;
}

export function mountPlayer(root: HTMLElement, config: PlayerConfig, libs: PlayerLibs) {
  root.setAttribute('data-ready', '1');
  root.replaceChildren();
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const K = libs.core({ ...config.core, calm });
  const move = libs.move(K, config.data);
  const chip = config.sound ? libs.chip() : null;
  let loud = true;
  let s = move.start();
  let plan: Plan = move.plan(s);
  /** 演到第幾毫秒；-1 是還沒開始 */
  let e = -1;
  let playing = false;
  /** 按住蓄力中：1 按著、-1 放開往回退 */
  let press = 0;
  let said = '';

  const el = <T extends keyof HTMLElementTagNameMap>(tag: T, cls: string, text = '') => {
    const x = document.createElement(tag);
    x.className = cls;
    if (text) x.textContent = text;
    return x;
  };
  const stage = el('div', 'pm-stage');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', config.title || config.labels.stage);
  const canvas = el('canvas', 'pm-canvas');
  canvas.width = K.W;
  canvas.height = K.H;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  const image = new ImageData(new Uint8ClampedArray(K.data.buffer as ArrayBuffer), K.W, K.H);
  const layer = el('div', 'pm-layer');
  stage.append(canvas, layer);
  /* 訊息列畫在畫布上，另外放一份給報讀軟體；沒有訊息列時就直接顯示 */
  const status = el('p', config.core.bar ? 'pm-said pm-hidden' : 'pm-said');
  status.setAttribute('role', 'status');
  const foot = el('div', 'pm-foot');
  const again = el('button', 'pm-btn', config.labels.again);
  again.type = 'button';
  again.addEventListener('click', () => {
    s = move.start();
    plan = move.plan(s);
    e = -1;
    playing = false;
    press = 0;
    dirty = true;
  });
  foot.append(again);
  if (chip) {
    const label = el('label', 'pm-sound');
    const check = el('input', '');
    check.type = 'checkbox';
    check.checked = true;
    check.addEventListener('change', () => {
      loud = check.checked;
    });
    label.append(check, config.labels.sound);
    foot.append(label);
  }
  root.append(stage, status, foot);

  let dirty = true;
  const beep = (name: string, n?: number) => {
    if (loud) chip?.play(name, n);
  };
  const act = (id: string, value?: string) => {
    const r = move.act(id, s, e, plan.ms, value);
    if (!r) return;
    s = r.s;
    plan = move.plan(s);
    if (r.play) {
      e = 0;
      playing = true;
      cue(-1, 0);
    } else if (s.mode !== 'live') {
      e = -1;
      playing = false;
      if (value === undefined) beep('tick');
    }
    dirty = true;
  };
  const cue = (from: number, to: number) => {
    for (const [at, name, n] of plan.cues) if (at > from && at <= to) beep(name, n);
  };
  const down = (id: string) => {
    if (press === 1) return;
    if (e < 0) {
      const r = move.act(id, s, e, plan.ms);
      if (!r?.play) return;
      s = r.s;
      plan = move.plan(s);
      e = 0;
      cue(-1, 0);
    }
    press = 1;
    playing = true;
  };
  const up = () => {
    if (press === 1) press = -1;
  };

  /* 透明的控制項：照招式現在可以按的地方重排，焦點留在同一個 */
  let shown = '';
  /** 演出時控制項會先收起來：記住焦點原本在哪一個 */
  let lost: string | undefined;
  const place = () => {
    const hots = press ? null : move.hots(s, e, plan.ms);
    if (!hots) return;
    const key = JSON.stringify(hots);
    if (key === shown) return;
    const same =
      shown &&
      (JSON.parse(shown) as typeof hots).map((h) => h.id).join() === hots.map((h) => h.id).join();
    shown = key;
    const old = [...layer.children] as HTMLElement[];
    const focused =
      document.activeElement instanceof HTMLElement && layer.contains(document.activeElement)
        ? document.activeElement.dataset.hot
        : undefined;
    const list = hots.map((h, i) => {
      let x = same ? old[i]! : null;
      if (!x) {
        if (h.role === 'text' || h.role === 'range') {
          const input = el('input', `pm-hot pm-${h.role}`);
          input.type = h.role;
          if (h.role === 'text') {
            input.maxLength = 24;
            input.autocomplete = 'off';
            input.value = s.typed;
            input.addEventListener('keydown', (ev) => {
              if (ev.key === 'Enter' && !ev.isComposing) act('go');
            });
          } else {
            input.min = '0';
            input.max = '100';
          }
          input.addEventListener('input', () => act(h.id, input.value));
          x = input;
        } else {
          const b = el('button', 'pm-hot');
          b.type = 'button';
          if (h.role === 'hold') {
            b.addEventListener('pointerdown', (ev) => {
              b.setPointerCapture(ev.pointerId);
              down(h.id);
            });
            for (const n of ['pointerup', 'pointercancel', 'blur'] as const)
              b.addEventListener(n, up);
            b.addEventListener('contextmenu', (ev) => ev.preventDefault());
            b.addEventListener('keydown', (ev) => {
              if (ev.key !== ' ' && ev.key !== 'Enter') return;
              ev.preventDefault();
              down(h.id);
            });
            b.addEventListener('keyup', up);
          } else {
            if (h.role !== 'button')
              b.setAttribute('role', h.role === 'check' ? 'checkbox' : 'radio');
            b.addEventListener('click', () => act(h.id));
          }
          x = b;
        }
        x.dataset.hot = h.id;
      }
      x.setAttribute('aria-label', h.label);
      if (h.role === 'radio' || h.role === 'check')
        x.setAttribute('aria-checked', String(!!h.checked));
      else if (h.checked !== undefined) x.setAttribute('aria-pressed', String(h.checked));
      if (h.value !== undefined && x instanceof HTMLInputElement) x.value = String(h.value);
      const pc = (v: number, all: number) => `${(v / all) * 100}%`;
      Object.assign(x.style, {
        left: pc(h.x + K.OX, K.W),
        top: pc(h.y + K.OY, K.H),
        width: pc(h.w, K.W),
        height: pc(h.h, K.H),
      });
      return x;
    });
    if (!same) {
      layer.replaceChildren(...list);
      const want = focused ?? (document.activeElement === document.body ? lost : undefined);
      lost = list.length ? undefined : want;
      if (want)
        (list.find((x) => x.dataset.hot === want) ?? list[0])?.focus({ preventScroll: true });
    }
  };

  const born = performance.now();
  let last = born;
  let painted = 0;
  let raf = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(100, now - last);
    last = now;
    if (playing) {
      const was = e;
      if (press < 0) {
        e -= dt * 1.6;
        if (e <= 0) {
          e = -1;
          press = 0;
          playing = false;
          dirty = true;
        }
      } else {
        e += dt;
        if (press && e >= (plan.hold ?? 0)) press = 0;
        cue(was, e);
      }
    } else if (!dirty && now - painted < 33) return;
    painted = now;
    dirty = false;
    const T = (now - born) / 1000;
    K.begin();
    plan.draw(e, T);
    if (config.core.bar) K.bar(e, plan.says, T);
    ctx?.putImageData(image, 0, 0);
    let line = '';
    if (e >= 0) for (const [at, words] of plan.says) if (e >= at) line = words;
    if (line !== said) {
      said = line;
      status.textContent = line;
    }
    root.dataset.state = !playing ? 'rest' : e >= plan.ms ? 'done' : 'play';
    place();
  };
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      cancelAnimationFrame(raf);
      chip?.stop();
      root.removeAttribute('data-ready');
      root.replaceChildren();
    },
  };
}
