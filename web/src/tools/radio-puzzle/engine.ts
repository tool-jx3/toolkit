/**
 * 玩家的收音機（試玩與匯出的 HTML 是同一份）。
 * 用 `toString()` 原樣放進 HTML：mountRadio 不可以用到函式外面的東西。
 */
import type { Loop } from './sound';

export interface PlayStation {
  freq: number;
  name: string;
  kind: 'voice' | 'morse' | 'numbers' | 'melody' | 'eerie';
  /** 螢幕上的字（沒有字幕時是空的） */
  caption: string;
  /** 要唸出來的字 */
  speech: string;
  loop: Loop | null;
}
export interface RadioConfig {
  title: string;
  intro: string;
  theme: string;
  start: number;
  /** 離多遠就完全聽不到 */
  width: number;
  band: {
    min: number;
    max: number;
    step: number;
    digits: number;
    unit: string;
    major: number;
    name: string;
  };
  stations: PlayStation[];
  labels: Record<string, string>;
}

export function mountRadio(root: HTMLElement, cfg: RadioConfig): { destroy(): void } {
  const T = cfg.labels;
  const B = cfg.band;
  const NS = 'http://www.w3.org/2000/svg';
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const draw = (tag: string, a: Record<string, string | number>, text = '') => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v));
    if (text) e.textContent = text;
    return e;
  };
  const button = (cls: string, text: string, label: string, go: () => void) => {
    const b = make('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', go);
    return b;
  };
  const show = (f: number) => `${f.toFixed(B.digits)} ${B.unit}`;
  let freq = cfg.start;
  let on = false;
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let hiss: GainNode | null = null;
  const voices: ({ gain: GainNode; at: number; stop: () => void } | null)[] = cfg.stations.map(
    () => null,
  );

  root.replaceChildren();
  root.className = 'rd';
  root.dataset.theme = cfg.theme;
  if (cfg.title) root.append(make('h1', 'rd-title', cfg.title));
  if (cfg.intro) root.append(make('p', 'rd-intro', cfg.intro));
  const body = make('div', 'rd-body');
  root.append(body);

  /* 刻度 */
  const X = (f: number) => 30 + ((f - B.min) / (B.max - B.min)) * 740;
  const dial = draw('svg', { viewBox: '0 0 800 110', class: 'rd-dial', 'aria-hidden': 'true' });
  dial.append(draw('text', { x: 14, y: 22, class: 'rd-band' }, `${B.name}  ${B.unit}`));
  const small = B.major / 5;
  for (let i = Math.ceil(B.min / small - 1e-6); i * small <= B.max + 1e-6; i++) {
    const f = i * small;
    const big = i % 5 === 0;
    dial.append(
      draw('line', {
        x1: X(f),
        x2: X(f),
        y1: big ? 58 : 70,
        y2: 84,
        class: big ? 'rd-tick rd-big' : 'rd-tick',
      }),
    );
    if (big)
      dial.append(draw('text', { x: X(f), y: 50, class: 'rd-num' }, String(Number(f.toFixed(1)))));
  }
  const needle = draw('line', { y1: 38, y2: 100, class: 'rd-needle' });
  dial.append(needle);

  const screen = make('div', 'rd-screen');
  const read = make('strong', 'rd-freq');
  const bars = make('span', 'rd-bars');
  bars.setAttribute('role', 'img');
  for (let i = 0; i < 5; i++) bars.append(make('i'));
  const name = make('span', 'rd-name');
  const line = make('p', 'rd-line');
  const heard = make('p', 'rd-sr');
  heard.setAttribute('role', 'status');
  screen.append(read, bars, name, line, heard);

  /* 旋鈕 */
  const knob = make('div', 'rd-knob');
  knob.tabIndex = 0;
  knob.setAttribute('role', 'slider');
  knob.setAttribute('aria-label', T.tune ?? '');
  knob.setAttribute('aria-valuemin', String(B.min));
  knob.setAttribute('aria-valuemax', String(B.max));
  knob.append(make('i'));
  /* 轉一圈走全長的八分之一 */
  const TURN = (B.max - B.min) / 8;
  let raw = freq;
  const set = (f: number) => {
    raw = Math.min(B.max, Math.max(B.min, f));
    freq = Number((Math.round(raw / B.step) * B.step).toFixed(B.digits));
    update();
  };
  let last: number | null = null;
  const angle = (e: PointerEvent) => {
    const r = knob.getBoundingClientRect();
    return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
  };
  knob.addEventListener('pointerdown', (e) => {
    last = angle(e);
    knob.setPointerCapture(e.pointerId);
  });
  knob.addEventListener('pointermove', (e) => {
    if (last === null) return;
    const a = angle(e);
    let d = a - last;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    last = a;
    set(raw + (d / (Math.PI * 2)) * TURN);
  });
  const release = () => {
    last = null;
  };
  knob.addEventListener('pointerup', release);
  knob.addEventListener('pointercancel', release);
  knob.addEventListener('keydown', (e) => {
    const by = (
      {
        ArrowRight: 1,
        ArrowUp: 1,
        ArrowLeft: -1,
        ArrowDown: -1,
        PageUp: 10,
        PageDown: -10,
      } as Record<string, number>
    )[e.key];
    if (e.key === 'Home') set(B.min);
    else if (e.key === 'End') set(B.max);
    else if (by) set(freq + by * B.step);
    else return;
    e.preventDefault();
  });
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    set(freq + (e.deltaY > 0 ? 1 : -1) * B.step);
  };
  knob.addEventListener('wheel', wheel, { passive: false });
  const scrub = (e: PointerEvent) => {
    const r = dial.getBoundingClientRect();
    set(B.min + ((((e.clientX - r.left) / r.width) * 800 - 30) / 740) * (B.max - B.min));
  };
  dial.addEventListener('pointerdown', (e) => {
    (dial as SVGElement).setPointerCapture((e as PointerEvent).pointerId);
    scrub(e as PointerEvent);
  });
  dial.addEventListener('pointermove', (e) => {
    if ((e as PointerEvent).buttons & 1) scrub(e as PointerEvent);
  });

  const volume = make('input', 'rd-volume');
  volume.type = 'range';
  volume.min = '0';
  volume.max = '100';
  volume.value = '60';
  volume.addEventListener('input', () => {
    if (master && ctx)
      master.gain.setTargetAtTime(Number(volume.value) / 100, ctx.currentTime, 0.03);
  });
  const vol = make('label', 'rd-vol', T.volume);
  vol.append(volume);
  const memos = make('div', 'rd-memos');
  const kept = new Set<number>();
  const keep = button('rd-btn', T.memo ?? '', '', () => {
    if (kept.has(freq) || kept.size >= 12) return;
    const f = freq;
    kept.add(f);
    if (kept.size === 1) memos.append(make('span', '', `${T.memos}：`));
    memos.append(
      button('rd-btn rd-chip', show(f), (T.goTo ?? '').replace('{f}', show(f)), () => set(f)),
    );
  });
  const power = button('rd-btn rd-power', T.power ?? '', T.off ?? '', () => (on ? off() : start()));
  const controls = make('div', 'rd-controls');
  const left = make('div', 'rd-col');
  left.append(power, vol, keep);
  const right = make('div', 'rd-tune');
  right.append(
    button('rd-btn rd-fine', '◀', T.fineDown ?? '', () => set(freq - B.step)),
    knob,
    button('rd-btn rd-fine', '▶', T.fineUp ?? '', () => set(freq + B.step)),
  );
  controls.append(left, right);
  body.append(dial, screen, controls, memos);

  /* ---------- 收訊 ---------- */
  const near = (s: PlayStation) => {
    const d = Math.abs(freq - s.freq) / cfg.width;
    if (d >= 1) return 0;
    const v = 1 - d;
    return Math.min(1, v * v * 1.25);
  };
  const best = () => {
    let k = -1;
    let v = 0;
    cfg.stations.forEach((s, i) => {
      const n = near(s);
      if (n > v) {
        v = n;
        k = i;
      }
    });
    return { k, v };
  };

  /* ---------- 聲音 ---------- */
  let spoken = -1;
  const hush = () => {
    if (spoken >= 0 && 'speechSynthesis' in window) speechSynthesis.cancel();
    spoken = -1;
  };
  const speak = (i: number, v: number) => {
    const s = cfg.stations[i];
    if (!s?.speech || !('speechSynthesis' in window)) return;
    spoken = i;
    const u = new SpeechSynthesisUtterance(s.speech);
    u.lang = /[\u3400-\u9fff]/.test(s.speech)
      ? 'zh-TW'
      : /[\u3040-\u30ff]/.test(s.speech)
        ? 'ja-JP'
        : 'en-US';
    u.rate = 0.88;
    u.pitch = 0.8;
    u.volume = Math.min(1, v) * (Number(volume.value) / 100);
    u.onend = () => {
      if (spoken === i) spoken = -2 - i;
      setTimeout(() => {
        if (spoken === -2 - i) spoken = -1;
      }, 1600);
    };
    speechSynthesis.speak(u);
  };
  const murmur = (gain: GainNode, eerie: boolean): (() => void) => {
    const c = ctx as AudioContext;
    const nodes: OscillatorNode[] = [];
    const osc = (f: number, type: OscillatorType, to: AudioNode | AudioParam, amount = 1) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.value = amount;
      o.connect(g);
      if (to instanceof AudioParam) g.connect(to);
      else g.connect(to);
      o.start();
      nodes.push(o);
      return o;
    };
    if (eerie) {
      const swell = c.createGain();
      swell.gain.value = 0.5;
      swell.connect(gain);
      osc(0.13, 'sine', swell.gain, 0.45);
      osc(55, 'sine', swell, 0.5);
      osc(58.3, 'sine', swell, 0.4);
      const high = osc(311, 'sine', swell, 0.1);
      osc(0.21, 'sine', high.frequency, 26);
      const high2 = osc(466, 'triangle', swell, 0.05);
      osc(0.17, 'sine', high2.frequency, 40);
    } else {
      /* 兩個共鳴峰＋兩種不同步的起伏，聽起來像隔著牆說話 */
      const talk = c.createGain();
      talk.gain.value = 0.35;
      talk.connect(gain);
      osc(3.1, 'sine', talk.gain, 0.3);
      osc(1.27, 'triangle', talk.gain, 0.25);
      for (const [f, q, depth, rate] of [
        [480, 5, 170, 2.3],
        [1250, 8, 420, 1.7],
      ] as const) {
        const b = c.createBiquadFilter();
        b.type = 'bandpass';
        b.frequency.value = f;
        b.Q.value = q;
        b.connect(talk);
        osc(rate, 'sine', b.frequency, depth);
        const v = osc(118, 'sawtooth', b, 0.9);
        osc(0.7, 'sine', v.frequency, 14);
      }
    }
    return () => {
      for (const o of nodes) o.stop();
    };
  };
  const beepAt = (
    when: number,
    len: number,
    hz: number,
    wave: OscillatorType,
    to: GainNode,
    bell: boolean,
  ) => {
    const c = ctx as AudioContext;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = wave;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(0.34, when + 0.008);
    if (bell) g.gain.exponentialRampToValueAtTime(0.001, when + len);
    else {
      g.gain.setValueAtTime(0.34, when + Math.max(0.01, len - 0.01));
      g.gain.linearRampToValueAtTime(0, when + len);
    }
    o.connect(g).connect(to);
    o.start(when);
    o.stop(when + len + 0.02);
  };
  const born = Date.now() / 1000;
  const audio = () => {
    if (!ctx || !master || !hiss) return;
    const now = ctx.currentTime;
    let top = 0;
    cfg.stations.forEach((s, i) => {
      const v = near(s);
      top = Math.max(top, v);
      let n = voices[i];
      if (v <= 0) {
        if (n) {
          n.stop();
          n.gain.disconnect();
          voices[i] = null;
        }
        return;
      }
      if (!n) {
        const gain = (ctx as AudioContext).createGain();
        gain.gain.value = 0;
        gain.connect(master as GainNode);
        n = {
          gain,
          at: now,
          stop: s.loop ? () => {} : murmur(gain, s.kind === 'eerie'),
        };
        voices[i] = n;
      }
      /* 唸得出來時，含糊的說話聲讓開 */
      const clear = s.kind === 'voice' && s.speech && v > 0.8 && 'speechSynthesis' in window;
      n.gain.gain.setTargetAtTime(clear ? 0.03 : v, now, 0.05);
      if (s.loop) {
        /* 電台一直在播：轉過來時從播到一半的地方接上 */
        const base = now - (Date.now() / 1000 - born);
        const p = s.loop.period;
        const until = now + 0.4;
        for (let k = Math.floor((n.at - base) / p); base + k * p < until; k++)
          for (const b of s.loop.beeps) {
            const when = base + k * p + b[0];
            if (when >= n.at && when < until)
              beepAt(when, b[1], b[2], s.loop.wave, n.gain, s.kind === 'melody');
          }
        n.at = Math.max(n.at, until);
      }
    });
    hiss.gain.setTargetAtTime(0.02 + 0.26 * (1 - top) ** 1.4, now, 0.05);
    const b = best();
    if (spoken >= 0 && (b.k !== spoken || b.v < 0.7)) hush();
    else if (spoken === -1 && b.v > 0.8) speak(b.k, b.v);
  };
  const start = () => {
    on = true;
    try {
      ctx = ctx ?? new AudioContext();
      void ctx.resume();
      if (!master) {
        master = ctx.createGain();
        master.gain.value = Number(volume.value) / 100;
        master.connect(ctx.destination);
        const len = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 2400;
        f.Q.value = 0.4;
        hiss = ctx.createGain();
        hiss.gain.value = 0;
        src.connect(f).connect(hiss).connect(master);
        src.start();
      }
    } catch {
      /* 沒有聲音也看得到字 */
    }
    update();
  };
  const off = () => {
    on = false;
    hush();
    void ctx?.suspend();
    update();
  };

  /* ---------- 螢幕 ---------- */
  const DUST = '▒░·:．⋯∴▓';
  let tick = 0;
  let told = '';
  const update = () => {
    const x = X(raw);
    needle.setAttribute('x1', String(x));
    needle.setAttribute('x2', String(x));
    knob.style.setProperty('--turn', `${((raw - B.min) / TURN) * 360}deg`);
    knob.setAttribute('aria-valuenow', String(freq));
    knob.setAttribute('aria-valuetext', show(freq));
    read.textContent = show(freq);
    root.dataset.on = on ? '1' : '';
    power.setAttribute('aria-label', (on ? T.on : T.off) ?? '');
    power.setAttribute('aria-pressed', String(on));
    const { k, v } = on ? best() : { k: -1, v: 0 };
    const level = Math.round(v * 5);
    bars.setAttribute('aria-label', `${T.signal} ${level} / 5`);
    Array.from(bars.children).forEach((b, i) => {
      (b as HTMLElement).dataset.on = i < level ? '1' : '';
    });
    const s = cfg.stations[k];
    /* 每個字有自己的門檻：訊號夠強才看得清楚，邊緣的字會閃 */
    const blur = (t: string) =>
      [...t]
        .map((c, i) => {
          if (c === '\n') return c;
          const need = (((i * 7919 + t.length * 31) % 97) / 97) * 0.72 + 0.12;
          const flick = v < 0.86 ? (((i * 13 + tick * 29) % 17) / 17 - 0.5) * 0.16 : 0;
          return v + flick >= need ? c : (DUST[(i * 5 + tick * 3) % DUST.length] as string);
        })
        .join('');
    name.textContent = s?.name && v > 0.2 ? blur(s.name) : '';
    line.textContent = !on
      ? (T.silent ?? '')
      : s?.caption && v > 0.05
        ? blur(s.caption)
        : v > 0.3
          ? '♪'
          : (T.noise ?? '');
    const say = s && v > 0.86 ? [s.name, s.caption].filter(Boolean).join('：') : '';
    if (say !== told) {
      told = say;
      heard.textContent = say;
    }
  };
  update();
  const timer = setInterval(() => {
    if (!on) return;
    tick++;
    update();
    audio();
  }, 120);
  return {
    destroy() {
      clearInterval(timer);
      hush();
      void ctx?.close();
      ctx = null;
      on = false;
    },
  };
}
