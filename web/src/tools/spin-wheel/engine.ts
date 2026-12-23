/** 玩家轉的輪盤（匯出的 HTML）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
export interface WheelConfig {
  title: string;
  list: { text: string; weight: number }[];
  even: boolean;
  remove: boolean;
  seconds: number;
  palette: string[];
  accent: string;
  labels: Record<string, string>;
}
export function mountWheel(root: HTMLElement, cfg: WheelConfig): { destroy(): void } {
  const T = cfg.labels;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  root.replaceChildren();
  root.className = 'pz';
  root.style.setProperty('--pz-accent', cfg.accent);
  const box = make('div', 'sw-box');
  const canvas = make('canvas', 'sw-wheel');
  canvas.width = canvas.height = 1000;
  canvas.setAttribute('role', 'img');
  box.append(canvas, make('i', 'sw-pin'));
  const out = make('p', 'pz-status sw-result');
  out.setAttribute('role', 'status');
  const go = make('button', 'pz-btn pz-go sw-go', T.spin);
  const back = make('button', 'pz-btn', T.reset);
  go.type = 'button';
  back.type = 'button';
  const bar = make('div', 'pz-bar');
  bar.append(go, back);
  const past = make('ol', 'sw-past');
  past.setAttribute('aria-label', T.history ?? '');
  if (cfg.title) root.append(make('h1', 'pz-title sw-title', cfg.title));
  root.append(box, out, bar, past);

  let list = [...cfg.list];
  let turn = 0;
  let frame = 0;
  let audio: AudioContext | null = null;
  const tick = () => {
    if (!audio) return;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = 1500;
    o.type = 'triangle';
    g.gain.setValueAtTime(0.07, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.04);
    o.connect(g);
    g.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.05);
  };
  const size = (w: { weight: number }) => (cfg.even ? 1 : Math.max(0, w.weight));
  const cut = () => {
    const total = list.reduce((a, w) => a + size(w), 0) || 1;
    let at = 0;
    return list.map((w) => {
      const from = at;
      at += (size(w) / total) * 360;
      return { from, to: at };
    });
  };
  const light = (c: string) => {
    const n = Number.parseInt(c.slice(1), 16);
    return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255 > 0.55;
  };
  const draw = () => {
    const g = canvas.getContext('2d');
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 1000, 1000);
    g.translate(500, 500);
    g.beginPath();
    g.arc(0, 0, 496, 0, 7);
    g.fillStyle = cfg.accent;
    g.fill();
    g.rotate((turn * Math.PI) / 180);
    const parts = cut();
    parts.forEach((p, i) => {
      if (p.to <= p.from) return;
      const a = ((p.from - 90) * Math.PI) / 180;
      const b = ((p.to - 90) * Math.PI) / 180;
      const n = cfg.palette.length;
      const color =
        cfg.palette[list.length > 1 && i === list.length - 1 && i % n === 0 ? 2 : i % n]!;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 462, a, b);
      g.closePath();
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = cfg.accent;
      g.lineWidth = 3;
      g.stroke();
      g.save();
      g.rotate((a + b) / 2);
      const room = 2 * 310 * Math.sin(Math.min(Math.PI / 2, b - a) / 2);
      let px = Math.min(42, Math.max(13, room * 0.62));
      const face = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
      g.font = `700 ${px}px ${face}`;
      const word = list[i]!.text;
      const wide = g.measureText(word).width;
      if (wide > 330) px = Math.max(11, (px * 330) / wide);
      g.font = `700 ${px}px ${face}`;
      g.fillStyle = light(color) ? '#23252a' : '#fff8e6';
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      g.fillText(word, 436, 0, 350);
      g.restore();
    });
    g.beginPath();
    g.arc(0, 0, 70, 0, 7);
    g.fillStyle = cfg.accent;
    g.fill();
    g.strokeStyle = '#0006';
    g.lineWidth = 5;
    g.stroke();
    canvas.setAttribute('aria-label', (T.wheel ?? '').replace('{n}', String(list.length)));
  };
  const refresh = () => {
    const total = list.reduce((a, w) => a + Math.max(0, w.weight), 0);
    go.disabled = total <= 0;
    back.hidden = !cfg.remove || list.length === cfg.list.length;
    if (total <= 0) out.textContent = [out.textContent, T.empty].filter(Boolean).join(' ');
    draw();
  };
  go.addEventListener('click', () => {
    try {
      audio = audio ?? new AudioContext();
      void audio.resume();
    } catch {
      /* 沒有聲音也能轉 */
    }
    const total = list.reduce((a, w) => a + Math.max(0, w.weight), 0);
    let left = Math.random() * total;
    let hit = list.findIndex((w) => {
      const x = Math.max(0, w.weight);
      if (x && left < x) return true;
      left -= x;
      return false;
    });
    if (hit < 0) hit = 0;
    const parts = cut();
    const p = parts[hit]!;
    const aim = p.from + (p.to - p.from) * (0.12 + Math.random() * 0.76);
    const from = turn;
    const base = from + 360 * Math.round(cfg.seconds * 1.1 + Math.random() * 2);
    const end = base + ((((-aim - base) % 360) + 360) % 360);
    const ms = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 1
      : cfg.seconds * 1000;
    go.disabled = true;
    out.textContent = '';
    let t0 = 0;
    let last = -1;
    const step = (t: number) => {
      if (!t0) t0 = t;
      const k = Math.min(1, (t - t0) / ms);
      turn = from + (end - from) * (1 - (1 - k) ** 4);
      const a = ((-turn % 360) + 360) % 360;
      const now = parts.findIndex((x) => a >= x.from && a < x.to);
      if (now !== last && last >= 0) tick();
      last = now;
      draw();
      if (k < 1) {
        frame = requestAnimationFrame(step);
        return;
      }
      turn = end % 360;
      const won = list[hit]!;
      out.textContent = (T.result ?? '').replace('{x}', won.text);
      past.prepend(make('li', '', won.text));
      if (cfg.remove) {
        /* 停一下再拿掉，看得清楚停在哪裡 */
        window.setTimeout(() => {
          list = list.filter((x) => x !== won);
          refresh();
        }, 900);
      } else go.disabled = false;
    };
    frame = requestAnimationFrame(step);
  });
  back.addEventListener('click', () => {
    list = [...cfg.list];
    out.textContent = '';
    refresh();
  });
  refresh();
  return {
    destroy() {
      cancelAnimationFrame(frame);
      void audio?.close();
      audio = null;
    },
  };
}
