/**
 * 玩家的播放器（工具的試玩與匯出的 HTML 是同一份）：播聲音，看頻譜圖。
 * 用 `toString()` 原樣放進 HTML：不可以用到函式外面的東西。
 */
export interface SpectroConfig {
  title: string;
  intro: string;
  /** data: 網址 */
  audio: string;
  /** live：邊播邊畫；button：按了才看得到；none：只有聲音 */
  view: 'live' | 'button' | 'none';
  maxHz: number;
  accent: string;
  labels: {
    open: string;
    close: string;
    bright: string;
    empty: string;
    failed: string;
    chart: string;
    khz: string;
    save: string;
    file: string;
  };
}

export function mountSpectro(root: HTMLElement, cfg: SpectroConfig): { destroy(): void } {
  const T = cfg.labels;
  const N = 2048;
  const COLS = 900;
  const ROWS = 360;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  root.textContent = '';
  root.classList.add('sp');
  root.style.setProperty('--sp-accent', cfg.accent);
  if (cfg.title) root.append(make('h1', 'sp-title', cfg.title));
  if (cfg.intro) root.append(make('p', 'sp-intro', cfg.intro));
  const audio = make('audio', 'sp-audio');
  audio.controls = true;
  audio.preload = 'auto';
  audio.src = cfg.audio;
  root.append(audio);
  let alive = true;
  let frame = 0;
  const destroy = () => {
    alive = false;
    cancelAnimationFrame(frame);
    audio.pause();
  };
  const bar = make('div', 'sp-bar');
  const save = make('a', 'sp-btn', T.save);
  save.href = cfg.audio;
  save.download = T.file;
  if (cfg.view === 'none') {
    bar.append(save);
    root.append(bar);
    root.setAttribute('data-ready', 'yes');
    return { destroy };
  }

  const box = make('div', 'sp-box');
  const canvas = make('canvas', 'sp-canvas');
  canvas.width = COLS;
  canvas.height = ROWS;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', T.chart);
  const head = make('span', 'sp-head');
  const scale = make('div', 'sp-scale');
  for (let i = 0; i <= 4; i++)
    scale.append(make('span', '', `${Math.round((cfg.maxHz * (4 - i)) / 400) / 10} ${T.khz}`));
  box.append(canvas, head, scale);
  const note = make('p', 'sp-note', cfg.view === 'live' ? T.empty : '');
  const range = make('input', 'sp-range');
  range.type = 'range';
  range.min = '30';
  range.max = '100';
  range.value = '70';
  const label = make('label', 'sp-label', T.bright);
  label.append(range);
  const toggle = make('button', 'sp-btn', T.open);
  toggle.type = 'button';
  bar.append(toggle, label, save);
  root.append(bar, box, note);
  let open = cfg.view === 'live';
  const show = () => {
    box.hidden = !open;
    label.hidden = !open;
    toggle.hidden = cfg.view === 'live';
    toggle.textContent = open ? T.close : T.open;
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => {
    open = !open;
    show();
    paint();
  });
  show();

  /* ---------- 頻譜 ---------- */
  let wave: Float32Array | null = null;
  let rate = 44100;
  /** 每一欄每一列的分貝；算過的才有 */
  const db = new Float32Array(COLS * ROWS);
  const done = new Uint8Array(COLS);
  let top = 1e-9;
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  const fft = () => {
    for (let i = 1, j = 0; i < N; i++) {
      let bit = N >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        const t = re[i] as number;
        re[i] = re[j] as number;
        re[j] = t;
      }
    }
    im.fill(0);
    for (let len = 2; len <= N; len <<= 1) {
      const a = (-2 * Math.PI) / len;
      for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(a * k);
        const s = Math.sin(a * k);
        for (let i = k; i < N; i += len) {
          const j = i + len / 2;
          const x = (re[j] as number) * c - (im[j] as number) * s;
          const y = (re[j] as number) * s + (im[j] as number) * c;
          re[j] = (re[i] as number) - x;
          im[j] = (im[i] as number) - y;
          re[i] = (re[i] as number) + x;
          im[i] = (im[i] as number) + y;
        }
      }
    }
  };
  const column = (c: number) => {
    if (!wave || done[c]) return;
    done[c] = 1;
    const from = Math.round(((c + 0.5) * wave.length) / COLS) - N / 2;
    for (let i = 0; i < N; i++)
      re[i] = (wave[from + i] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
    fft();
    for (let y = 0; y < ROWS; y++) {
      const hi = Math.ceil(((1 - y / ROWS) * cfg.maxHz * N) / rate) - 1;
      const lo = Math.floor(((1 - (y + 1) / ROWS) * cfg.maxHz * N) / rate);
      let v = 0;
      for (let b = Math.max(0, lo); b <= Math.max(lo, hi) && b < N / 2; b++)
        v = Math.max(v, Math.hypot(re[b] as number, im[b] as number));
      if (v > top) top = v;
      db[c * ROWS + y] = v;
    }
  };
  const ctx = canvas.getContext('2d');
  const stops = [
    [8, 8, 20],
    [44, 20, 86],
    [132, 32, 107],
    [221, 73, 72],
    [252, 159, 52],
    [252, 253, 191],
  ];
  const paint = () => {
    if (!ctx || !open) return;
    const img = ctx.createImageData(COLS, ROWS);
    const floor = Number(range.value);
    for (let c = 0; c < COLS; c++)
      for (let y = 0; y < ROWS; y++) {
        const v = done[c] ? 20 * Math.log10((db[c * ROWS + y] as number) / top + 1e-6) : -200;
        const t = Math.min(0.9999, Math.max(0, 1 + v / floor)) * 5;
        const k = Math.floor(t);
        const o = (y * COLS + c) * 4;
        for (let j = 0; j < 3; j++) {
          const a = stops[k]?.[j] ?? 0;
          img.data[o + j] = a + ((stops[k + 1]?.[j] ?? a) - a) * (t - k);
        }
        img.data[o + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
  };
  range.addEventListener('input', paint);
  /** live：播到哪裡畫到哪裡 */
  let reached = 0;
  const tick = () => {
    if (!alive) return;
    const total = audio.duration || 1;
    const at = Math.min(1, audio.currentTime / total);
    head.style.left = `${at * 100}%`;
    if (cfg.view === 'live' && wave) {
      const to = Math.min(COLS, Math.ceil(at * COLS));
      if (to > reached) {
        for (let c = reached; c < to; c++) column(c);
        reached = to;
        note.textContent = '';
        paint();
      }
    }
    if (!audio.paused) frame = requestAnimationFrame(tick);
  };
  for (const e of ['play', 'seeked', 'timeupdate', 'ended'])
    audio.addEventListener(e, () => {
      cancelAnimationFrame(frame);
      tick();
    });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    if (audio.duration) audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration;
  });

  const load = async () => {
    const raw = atob(cfg.audio.slice(cfg.audio.indexOf(',') + 1));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const off = new OfflineAudioContext(1, 1, 44100);
    const buf = await off.decodeAudioData(bytes.buffer);
    rate = buf.sampleRate;
    const samples = buf.getChannelData(0);
    wave = samples;
    if (cfg.view === 'button')
      for (let c = 0; c < COLS; c++) {
        column(c);
        if (c % 60 === 59) await new Promise((r) => setTimeout(r, 0));
        if (!alive) return;
      }
    paint();
    root.setAttribute('data-ready', 'yes');
  };
  load().catch(() => {
    note.textContent = T.failed;
    root.setAttribute('data-ready', 'failed');
  });
  paint();
  return { destroy };
}
