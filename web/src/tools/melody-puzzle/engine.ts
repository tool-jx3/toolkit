/** 玩家彈琴（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { openSealed, SealedText } from '@/core/interactive/seal';
import type { tone as Tone, Voice } from './tone';

export interface MelodyConfig {
  title: string;
  intro: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  voice: Voice;
  /** 鍵盤，從低到高 */
  keys: { midi: number; black: boolean; name: string; mark: string }[];
  /** 線索的譜（SVG；空的不放） */
  clue: string;
  /** 要彈幾個音 */
  size: number;
  count: boolean;
  /** 給玩家聽的旋律 [midi（0 是休止）, 秒]；空的不能聽 */
  demo: [number, number][];
  /** 只能聽一次 */
  once: boolean;
  /** 結尾：用彈的音當密碼鎖起來；試玩用 plain 直接比對 */
  sealed: SealedText | null;
  plain: { code: string; text: string } | null;
  labels: Record<string, string>;
}
export function mountMelody(
  root: HTMLElement,
  cfg: MelodyConfig,
  { kit, tone, open }: { kit: PlayerKit; tone: typeof Tone; open: typeof openSealed },
): { destroy(): void } {
  const k = kit(root, cfg);
  let audio: AudioContext | null = null;
  const cache: Record<number, AudioBuffer> = {};
  let sounding: AudioBufferSourceNode[] = [];
  const sound = (midi: number, wait = 0, seconds = 1.6) => {
    try {
      audio = audio ?? new AudioContext();
      void audio.resume();
      let b = cache[midi];
      if (!b) {
        const wave = tone(cfg.voice, midi, 1.6, audio.sampleRate);
        b = audio.createBuffer(1, wave.length, audio.sampleRate);
        b.getChannelData(0).set(wave);
        cache[midi] = b;
      }
      const s = audio.createBufferSource();
      const g = audio.createGain();
      const t = audio.currentTime + wait;
      s.buffer = b;
      s.connect(g);
      g.connect(audio.destination);
      if (cfg.voice === 'organ' && seconds < 1.6) {
        g.gain.setValueAtTime(1, t + seconds - 0.05);
        g.gain.linearRampToValueAtTime(0, t + seconds);
      }
      s.start(t);
      sounding.push(s);
      s.onended = () => {
        sounding = sounding.filter((x) => x !== s);
      };
    } catch {
      /* 沒有聲音也能玩 */
    }
  };
  const hush = () => {
    for (const s of sounding) s.stop();
    sounding = [];
  };
  let alive = true;
  let typed: ((e: KeyboardEvent) => void) | null = null;
  const unhook = () => {
    if (typed) document.removeEventListener('keydown', typed);
    typed = null;
  };
  const intro = () => {
    unhook();
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  };
  const play = () => {
    k.fresh();
    let played: number[] = [];
    let heard = false;
    let done = false;
    if (cfg.clue) {
      const c = k.make('div', 'mp-clue');
      c.innerHTML = cfg.clue;
      root.append(c);
    }
    const bar = k.make('div', 'pz-bar');
    const count = k.make('strong');
    bar.append(count);
    const board = k.make('div', 'mp-keys');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', k.say('keys'));
    const status = k.live();
    status.textContent = k.say('how');
    const show = () => {
      count.textContent = cfg.count
        ? k.say('count', { n: played.length, all: cfg.size })
        : k.say('played', { n: played.length });
    };
    const check = async (list: number[]) => {
      const code = list.join('-');
      const text = cfg.plain
        ? cfg.plain.code === code
          ? cfg.plain.text
          : null
        : cfg.sealed && (await open(code, cfg.sealed));
      if (text === null || done || !alive) return text;
      done = true;
      unhook();
      k.later(900, () => k.cover(text, [k.button('pz-btn', k.say('again'), intro)], 'win'));
      return text;
    };
    const press = (i: number) => {
      const key = cfg.keys[i];
      if (!key || done) return;
      sound(key.midi);
      const e = buttons[i]!;
      e.classList.add('mp-down');
      k.later(160, () => e.classList.remove('mp-down'));
      /* 彈滿了還接著彈：只看最後面的 */
      played = [...played, key.midi].slice(-cfg.size);
      show();
      if (played.length < cfg.size) return;
      const now = played;
      void check(now).then((t) => {
        if (t === null && played === now) status.textContent = k.say('wrong');
      });
    };
    const whites = cfg.keys.filter((x) => !x.black).length;
    let at = 0;
    const buttons = cfg.keys.map((key, i) => {
      const b = k.button(`mp-key ${key.black ? 'mp-black' : 'mp-white'}`, '', () => undefined);
      b.setAttribute('aria-label', k.say('key', { name: key.name }));
      b.style.width = `${(key.black ? 0.62 : 1) * (100 / whites)}%`;
      b.style.left = `${(key.black ? at - 0.31 : at) * (100 / whites)}%`;
      if (!key.black) at++;
      if (key.mark) {
        const m = k.make('span', 'mp-mark');
        m.innerHTML = key.mark;
        b.append(m);
      }
      b.addEventListener('pointerdown', (e) => {
        if (e.button) return;
        e.preventDefault();
        b.focus({ preventScroll: true });
        press(i);
      });
      b.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          press(i);
        }
      });
      return b;
    });
    board.append(...buttons);
    board.style.minWidth = `${whites * 34}px`;
    const rowW = "asdfghjkl;'";
    const rowB = 'wetyuop';
    typed = (e) => {
      const t = e.target as HTMLElement | null;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      const c = e.key.toLowerCase();
      const w = rowW.indexOf(c);
      const b = rowB.indexOf(c);
      if (c.length !== 1 || (w < 0 && b < 0)) return;
      let n = -1;
      const i = cfg.keys.findIndex((x) => {
        if (x.black === b >= 0) n++;
        return x.black === b >= 0 && n === (b >= 0 ? b : w);
      });
      if (i >= 0) press(i);
    };
    document.addEventListener('keydown', typed);
    if (cfg.demo.length) {
      const listen = k.button('pz-btn', k.say('listen'), () => {
        if (sounding.length) {
          hush();
          listen.textContent = k.say('listen');
          listen.disabled = cfg.once && heard;
          return;
        }
        heard = true;
        let t = 0.05;
        for (const [m, s] of cfg.demo) {
          if (m) sound(m, t, s);
          t += s;
        }
        listen.textContent = k.say('stop');
        k.later((t + 0.4) * 1000, () => {
          listen.textContent = k.say('listen');
          listen.disabled = cfg.once;
        });
      });
      bar.append(listen);
    }
    bar.append(
      k.button('pz-btn', k.say('clear'), () => {
        played = [];
        status.textContent = '';
        show();
      }),
    );
    const scroll = k.make('div', 'mp-scroll');
    scroll.append(board);
    root.append(bar, scroll, status);
    show();
  };
  intro();
  return {
    destroy() {
      alive = false;
      unhook();
      hush();
      k.clear();
      void audio?.close();
    },
  };
}
