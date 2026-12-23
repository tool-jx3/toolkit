/** 撥得通的電話（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
export interface PhoneConfig {
  title: string;
  intro: string;
  phone: 'rotary' | 'push' | 'booth';
  speak: boolean;
  wrong: string;
  lines: {
    number: string;
    kind: 'voice' | 'busy' | 'ring' | 'fax';
    text: string[];
    menu: { key: string; text: string }[];
  }[];
  labels: Record<string, string>;
}
export function mountPhone(root: HTMLElement, cfg: PhoneConfig): { destroy(): void } {
  const T = cfg.labels;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (cls: string, text: string, go: () => void) => {
    const b = make('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', go);
    return b;
  };
  root.replaceChildren();
  root.className = `pz ph-${cfg.phone}`;

  /* ---------- 聲音 ---------- */
  let audio: AudioContext | null = null;
  let playing: { stop: () => void }[] = [];
  const mute = make('input');
  mute.type = 'checkbox';
  mute.checked = true;
  const tone = (freqs: number[], from: number, len: number, gain = 0.06) => {
    if (!audio || !mute.checked) return;
    const t = audio.currentTime + from;
    const g = audio.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.setValueAtTime(gain, t + Math.max(0.02, len - 0.02));
    g.gain.linearRampToValueAtTime(0, t + len);
    g.connect(audio.destination);
    for (const f of freqs) {
      const o = audio.createOscillator();
      o.frequency.value = f;
      o.connect(g);
      o.start(t);
      o.stop(t + len);
      playing.push({
        stop: () => {
          try {
            o.stop();
          } catch {
            /* 已經停了 */
          }
        },
      });
    }
  };
  const hush = () => {
    for (const p of playing) p.stop();
    playing = [];
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* 沒有語音 */
    }
  };
  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  const dtmf = (k: string) => {
    const i = KEYS.indexOf(k);
    tone([[697, 770, 852, 941][Math.floor(i / 3)]!, [1209, 1336, 1477][i % 3]!], 0, 0.16, 0.05);
  };

  /* ---------- 畫面 ---------- */
  const body = make('div', 'ph-body');
  const screen = make('output', 'ph-screen');
  screen.setAttribute('aria-label', T.screen ?? '');
  const hook = button('pz-btn pz-go ph-hook', T.pickup ?? '', () => (up ? hang() : lift()));
  const pad = make('div', cfg.phone === 'rotary' ? 'ph-dial' : 'ph-pad');
  const said = make('div', 'ph-said');
  said.setAttribute('role', 'log');
  said.setAttribute('aria-live', 'polite');
  const line = make('p', 'pz-status', T.idle);
  line.setAttribute('role', 'status');
  const sound = make('label', 'ph-sound');
  sound.append(mute, T.mute ?? '');
  const history = make('ol', 'ph-log');
  const past = make('details', 'ph-past');
  past.append(make('summary', '', T.log), history);
  past.hidden = true;
  if (cfg.title) root.append(make('h1', 'pz-title ph-center', cfg.title));
  if (cfg.intro) root.append(make('p', 'pz-text ph-center', cfg.intro));
  body.append(screen, pad, hook);
  root.append(body, line, said, sound, past);

  let up = false;
  let dialed = '';
  let turning = false;
  /** 接通的那一支（通話中才有） */
  let talking: PhoneConfig['lines'][number] | null = null;
  let state: 'idle' | 'dial' | 'call' | 'talk' | 'over' = 'idle';
  let timers: number[] = [];
  const later = (ms: number, fn: () => void) => {
    timers.push(window.setTimeout(fn, ms));
  };
  const clear = () => {
    for (const t of timers) clearTimeout(t);
    timers = [];
  };
  const keys: HTMLButtonElement[] = [];
  const enable = () => {
    for (const k of keys) k.disabled = !up || turning || (state !== 'dial' && state !== 'talk');
    hook.textContent = up ? (T.hangup ?? '') : (T.pickup ?? '');
    root.dataset.up = up ? '1' : '';
  };
  const speak = (text: string) => {
    if (!cfg.speak || !mute.checked) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-TW';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch {
      /* 沒有語音，字還是會出現 */
    }
  };
  const say = (list: string[]) => {
    let at = 200;
    for (const text of list) {
      later(at, () => {
        said.append(make('p', '', text));
        speak(text);
      });
      at += Math.max(900, Math.min(5200, [...text].length * 190));
    }
  };
  const lift = () => {
    try {
      audio = audio ?? new AudioContext();
      void audio.resume();
    } catch {
      /* 沒有聲音也能玩 */
    }
    up = true;
    state = 'dial';
    dialed = '';
    screen.textContent = '';
    said.replaceChildren();
    line.textContent = T.ready ?? '';
    tone([350, 440], 0.1, 1.6, 0.03);
    enable();
  };
  const hang = () => {
    clear();
    hush();
    up = false;
    talking = null;
    state = 'idle';
    turning = false;
    line.textContent = T.idle ?? '';
    enable();
  };
  const over = (text: string) => {
    state = 'over';
    line.textContent = text;
    enable();
  };
  const call = () => {
    if (state !== 'dial' || !dialed) return;
    state = 'call';
    clear();
    enable();
    line.textContent = T.calling ?? '';
    const hit = cfg.lines.find((l) => l.number === dialed);
    past.hidden = false;
    history.append(make('li', '', dialed));
    if (!hit) {
      later(900, () => {
        for (const [i, f] of [950, 1400, 1800].entries()) tone([f], i * 0.33, 0.33, 0.05);
        over('');
        later(1100, () => say([cfg.wrong]));
      });
      return;
    }
    if (hit.kind === 'busy') {
      later(900, () => {
        for (let i = 0; i < 8; i++) tone([480, 620], i, 0.5, 0.04);
        over(T.busy ?? '');
      });
      return;
    }
    const ring = () => {
      line.textContent = T.ringing ?? '';
      tone([440, 480], 0, 1, 0.045);
    };
    later(700, ring);
    if (hit.kind === 'ring') {
      later(3100, ring);
      later(5500, ring);
      later(7600, () => over(T.noanswer ?? ''));
      return;
    }
    later(2600, () => {
      if (hit.kind === 'fax') {
        tone([2100], 0, 1.4, 0.03);
        for (let i = 0; i < 40; i++) tone([900 + ((i * 977) % 1400)], 1.5 + i * 0.05, 0.05, 0.02);
        over(T.fax ?? '');
        if (hit.text.length) later(1600, () => say(hit.text));
        return;
      }
      tone([180], 0, 0.05, 0.12);
      talking = hit;
      state = 'talk';
      line.textContent = '';
      enable();
      say(hit.text);
    });
  };
  const press = (k: string) => {
    if (!up || turning) return;
    if (state === 'talk') {
      const m = talking?.menu.find((x) => x.key === k);
      if (cfg.phone !== 'rotary') dtmf(k);
      if (!m) return;
      clear();
      hush();
      say([m.text]);
      return;
    }
    if (state !== 'dial' || dialed.length >= 20) return;
    dialed += k;
    screen.textContent = dialed;
    line.textContent = '';
    clear();
    /* 沒有更長的號碼以它開頭就馬上接，不然等一下看還有沒有要撥 */
    const exact = cfg.lines.some((l) => l.number === dialed);
    const longer = cfg.lines.some(
      (l) => l.number.length > dialed.length && l.number.startsWith(dialed),
    );
    later(exact && !longer ? 500 : 3000, call);
  };
  if (cfg.phone === 'rotary') {
    const plate = make('div', 'ph-plate');
    const wheel = make('div', 'ph-wheel');
    for (let i = 0; i < 10; i++) {
      const k = String((i + 1) % 10);
      /* 1 在右上，逆時針排到 0 */
      const a = -30 - i * 30;
      const rad = (a * Math.PI) / 180;
      const pos = (r: number) => ({
        left: `${50 + Math.cos(rad) * r}%`,
        top: `${50 + Math.sin(rad) * r}%`,
      });
      const num = make('span', 'ph-num', k);
      Object.assign(num.style, pos(36));
      plate.append(num);
      const hole = button('ph-hole', '', () => {
        if (!up || turning) return;
        turning = true;
        enable();
        /* 0 轉最多格 */
        const turn = (i + 1) * 30 + 40;
        const quick = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const go = quick ? 0 : 180 + i * 45;
        const back = quick ? 60 : 200 + i * 80;
        wheel.style.transition = `transform ${go}ms ease-in`;
        wheel.style.transform = `rotate(${turn}deg)`;
        later(go, () => {
          wheel.style.transition = `transform ${back}ms linear`;
          wheel.style.transform = 'rotate(0deg)';
          for (let n = 0; n <= i; n++) tone([90], (n * back) / 1000 / (i + 1), 0.02, 0.1);
          later(back, () => {
            turning = false;
            press(k);
            enable();
          });
        });
      });
      hole.setAttribute('aria-label', (T.digit ?? '').replace('{n}', k));
      hole.dataset.key = k;
      Object.assign(hole.style, pos(36));
      wheel.append(hole);
      keys.push(hole);
    }
    pad.append(plate, wheel, make('i', 'ph-stop'), make('i', 'ph-hub'));
  } else
    for (const k of KEYS) {
      const b = button('ph-key', k, () => {
        if (state === 'dial') dtmf(k);
        press(k);
      });
      b.setAttribute('aria-label', (T.digit ?? '').replace('{n}', k));
      b.dataset.key = k;
      keys.push(b);
      pad.append(b);
    }
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const b = keys.find((x) => x.dataset.key === e.key);
    if (!b || b.disabled) return;
    e.preventDefault();
    b.click();
  };
  root.addEventListener('keydown', onKey);
  enable();
  return {
    destroy() {
      clear();
      hush();
      root.removeEventListener('keydown', onKey);
      void audio?.close();
      audio = null;
    },
  };
}
