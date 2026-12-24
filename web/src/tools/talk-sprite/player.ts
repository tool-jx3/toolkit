/**
 * 會跟著聲音說話的立繪：編輯器的試用、匯出的 HTML（一般瀏覽器與 OBS）用同一份。
 * 匯出時用 `toString()` 放進 HTML，所以 `mountTalk`、`paintTalk` 裡面**不可以**用到函式外面的東西（規則等從 libs 進來）。
 */
import type {
  Meter,
  pickMeter,
  readMeters,
  shaBase64,
  TalkMotion,
  TalkPose,
  talkRules,
} from './core';

/** 一個表情的圖（網址；空的＝沒有） */
export interface FaceUrls {
  name: string;
  /** 閉嘴、半開、張嘴、閉眼閉嘴、閉眼張嘴 */
  pics: string[];
}
export interface TalkLook {
  /** 沒說話時變暗多少 0～100 */
  dim: number;
  /** 說話時的光暈；空的＝沒有 */
  glow: string;
  glowSize: number;
  mirror: boolean;
  /** 角色占畫面高度的 % */
  scale: number;
}
export interface TalkConfig {
  id: string;
  title: string;
  width: number;
  height: number;
  motion: TalkMotion;
  look: TalkLook;
  faces: FaceUrls[];
  /** 大聲時換成第幾個表情；-1＝不換 */
  loudFace: number;
  obs: { port: number; input: string; password: string };
  /** 編輯器載入的聲音（物件網址） */
  sound: string;
}
export interface TalkMemo {
  source: string;
  face: number;
  stream: MediaStream | null;
  keep: number;
}
export interface TalkLibs {
  rules: typeof talkRules;
  paint: typeof paintTalk;
  sha: typeof shaBase64;
  meters: typeof readMeters;
  pick: typeof pickMeter;
  /** 編輯器：改設定後重新掛上時，麥克風接著用 */
  memo?: TalkMemo;
}

/** 畫一格。pics 是這個表情的五張圖（沒有的是 null） */
export function paintTalk(
  g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  w: number,
  h: number,
  pics: readonly (CanvasImageSource | null)[],
  p: TalkPose,
  look: TalkLook,
): void {
  const open = p.mouth === 2 ? (pics[2] ?? pics[1]) : p.mouth === 1 ? (pics[1] ?? pics[2]) : null;
  const wink = p.shut ? (p.mouth ? pics[4] : pics[3]) : null;
  const pic = wink ?? open ?? pics[0] ?? pics[2];
  if (!pic) return;
  const size = pic as {
    naturalWidth?: number;
    naturalHeight?: number;
    width: number;
    height: number;
  };
  const iw = size.naturalWidth || Number(size.width) || 1;
  const ih = size.naturalHeight || Number(size.height) || 1;
  const k = Math.min((w * look.scale) / 100 / iw, (h * look.scale) / 100 / ih);
  g.save();
  g.translate(w / 2 + p.x * h, h + p.y * h);
  g.rotate((p.turn * Math.PI) / 180);
  g.scale(p.sx * (look.mirror ? -1 : 1), p.sy);
  g.imageSmoothingQuality = 'high';
  if (look.glow && p.lit > 0.02) {
    /* 陰影不吃 scale，要自己換成畫布的大小 */
    const t = g.getTransform();
    g.shadowColor = look.glow;
    g.shadowBlur = look.glowSize * p.lit * (Math.hypot(t.b, t.d) / p.sy);
    g.globalAlpha = p.lit;
    for (let i = 0; i < 2; i++) g.drawImage(pic, (-iw * k) / 2, -ih * k, iw * k, ih * k);
    g.globalAlpha = 1;
    g.shadowColor = 'transparent';
    g.shadowBlur = 0;
  }
  g.drawImage(pic, (-iw * k) / 2, -ih * k, iw * k, ih * k);
  g.restore();
  const dark = (look.dim / 100) * (1 - p.lit);
  if (dark > 0.004) {
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(8,10,20,${dark.toFixed(3)})`;
    g.fillRect(0, 0, w, h);
    g.restore();
  }
}

export function mountTalk(root: HTMLElement, c: TalkConfig, libs: TalkLibs) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const button = (text: string, go: () => void, cls = '') => {
    const b = make('button', `ts-btn ${cls}`.trim(), text);
    b.type = 'button';
    b.addEventListener('click', go);
    return b;
  };
  const query = new URLSearchParams(c.sound || libs.memo ? '' : location.search);
  /* OBS 的瀏覽器來源會有 window.obsstudio；停駐視窗也有，所以加 ?panel 才當控制面板 */
  const obs = !libs.memo && !query.has('panel') && ('obsstudio' in window || query.has('obs'));
  const memo = libs.memo;
  const rules = libs.rules(c.motion);
  const state = rules.start(Math.floor(Math.random() * 1e6) + 1);
  let dead = false;
  let amp = 0;
  let seen = 0;
  let face = Math.min(memo?.face ?? 0, c.faces.length - 1);
  const offs: (() => void)[] = [];
  root.replaceChildren();
  delete root.dataset.shown;
  root.classList.add('ts');
  root.classList.toggle('ts-obs', obs);

  const stage = make('div', 'ts-stage');
  const canvas = make('canvas', 'ts-view');
  canvas.width = c.width;
  canvas.height = c.height;
  canvas.setAttribute('role', 'img');
  stage.append(canvas);
  root.append(stage);
  const pics = c.faces.map((f) =>
    f.pics.map((src) => {
      if (!src) return null;
      const i = new Image();
      i.src = src;
      return i;
    }),
  );
  const ready = (list: (HTMLImageElement | null)[]) =>
    list.map((i) => (i?.complete && i.naturalWidth ? i : null));

  /* ---------- 聲音從哪裡來 ---------- */
  type Source = '' | 'mic' | 'obs' | 'file';
  let source: Source = '';
  let stopSource = () => {};
  const hear = (v: number) => {
    amp = v;
    seen = performance.now();
  };
  const say = (text: string) => {
    note.textContent = text;
    note.hidden = !text;
  };
  const note = make('p', 'ts-note');
  note.setAttribute('role', 'status');
  note.hidden = true;

  /** 從 WebAudio 的節點讀音量 */
  const listen = (ctx: AudioContext, node: AudioNode) => {
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    node.connect(an);
    const buf = new Float32Array(an.fftSize);
    const t = window.setInterval(() => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      hear(Math.sqrt(sum / buf.length));
    }, 16);
    return () => clearInterval(t);
  };
  const openMic = async (): Promise<boolean> => {
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
      say(
        obs
          ? '這裡不能用麥克風，請接上 OBS 的音量。'
          : '這個瀏覽器不能用麥克風。請用 Chrome 或 Edge 打開。',
      );
      return false;
    }
    let stream = memo?.stream ?? null;
    if (memo) clearTimeout(memo.keep);
    try {
      if (!stream?.active)
        stream = await media.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false },
        });
    } catch (e) {
      const why = (e as { name?: string }).name;
      say(
        why === 'NotAllowedError'
          ? '沒有拿到麥克風的權限。請按網址列的麥克風圖示，改成允許。'
          : why === 'NotFoundError'
            ? '找不到麥克風。'
            : '麥克風打不開，可能正被別的程式使用。',
      );
      return false;
    }
    const s = stream;
    const halt = () => {
      for (const t of s.getTracks()) t.stop();
    };
    if (dead) {
      halt();
      return false;
    }
    const ctx = new AudioContext();
    void ctx.resume();
    const off = listen(ctx, ctx.createMediaStreamSource(s));
    if (memo) memo.stream = s;
    stopSource = () => {
      off();
      void ctx.close();
      if (dead && memo) {
        /* 只是改了設定重新掛上：等一下還沒有人接手才真的關掉 */
        memo.keep = window.setTimeout(() => {
          halt();
          if (memo.stream === s) memo.stream = null;
        }, 1500);
      } else {
        halt();
        if (memo) memo.stream = null;
      }
    };
    say('');
    return true;
  };

  /* OBS 內建的 WebSocket（obs-websocket 5）：直接讀混音器裡的音量，不用麥克風的權限 */
  let socket: WebSocket | null = null;
  const openObs = () => {
    let again = 0;
    let quit = false;
    let refused = false;
    let names = '';
    const connect = () => {
      if (dead || quit) return;
      let ws: WebSocket;
      try {
        ws = new WebSocket(`ws://127.0.0.1:${c.obs.port}`);
      } catch {
        say('連不上 OBS。');
        return;
      }
      socket = ws;
      ws.onmessage = (e) => {
        let m: { op?: number; d?: Record<string, unknown> };
        try {
          m = JSON.parse(String(e.data));
        } catch {
          return;
        }
        const d = m.d ?? {};
        if (m.op === 0) {
          const a = d.authentication as { challenge: string; salt: string } | undefined;
          ws.send(
            JSON.stringify({
              op: 1,
              d: {
                rpcVersion: 1,
                /* 音量（1 << 16）與自訂事件（1） */
                eventSubscriptions: 65537,
                ...(a
                  ? { authentication: libs.sha(libs.sha(c.obs.password + a.salt) + a.challenge) }
                  : {}),
              },
            }),
          );
        } else if (m.op === 2) {
          root.dataset.linked = 'yes';
          say('');
        } else if (m.op === 5 && d.eventType === 'InputVolumeMeters') {
          const list: Meter[] = libs.meters(d.eventData);
          const n = libs.pick(list, c.obs.input);
          hear(list[n]?.amp ?? 0);
          const all = list.map((x) => x.name).join('、');
          if (n < 0 && all !== names)
            say(
              c.obs.input && all
                ? `OBS 裡沒有叫「${c.obs.input}」的聲音，現在有：${all}`
                : 'OBS 裡還沒有聲音來源。',
            );
          else if (n >= 0 && names !== all) {
            say('');
            root.dataset.input = list[n]!.name;
          }
          names = all;
        } else if (m.op === 5 && d.eventType === 'CustomEvent') {
          const data = (d.eventData ?? {}) as { talkSprite?: string; face?: number };
          if (data.talkSprite === c.id && typeof data.face === 'number') wear(data.face, false);
        }
      };
      ws.onclose = (e) => {
        delete root.dataset.linked;
        if (dead || quit) return;
        refused = e.code === 4009;
        say(
          refused
            ? 'OBS 的 WebSocket 密碼不對。'
            : '還沒接上 OBS。請在 OBS 的「工具 → WebSocket 伺服器設定」打開伺服器。',
        );
        if (!refused) again = window.setTimeout(connect, 2500);
      };
    };
    connect();
    stopSource = () => {
      quit = true;
      clearTimeout(again);
      socket?.close();
      socket = null;
      delete root.dataset.linked;
      delete root.dataset.input;
    };
  };
  const openFile = async () => {
    const a = new Audio(c.sound);
    const ctx = new AudioContext();
    void ctx.resume();
    const node = ctx.createMediaElementSource(a);
    node.connect(ctx.destination);
    const off = listen(ctx, node);
    a.addEventListener('ended', () => pick(''));
    stopSource = () => {
      off();
      a.pause();
      void ctx.close();
    };
    await a.play().catch(() => pick(''));
  };
  const sources: { id: Source; b: HTMLButtonElement }[] = [];
  const pick = (id: Source) => {
    stopSource();
    stopSource = () => {};
    amp = 0;
    source = id;
    if (memo) memo.source = id;
    for (const s of sources) s.b.setAttribute('aria-pressed', String(s.id === id));
    root.dataset.source = id;
    say('');
    if (id === 'obs') openObs();
    else if (id === 'file') void openFile();
    else if (id === 'mic')
      void openMic().then((ok) => {
        if (ok || dead || source !== 'mic') return;
        source = '';
        if (memo) memo.source = '';
        root.dataset.source = '';
        for (const s of sources) s.b.setAttribute('aria-pressed', 'false');
      });
  };

  /* ---------- 表情 ---------- */
  const chips: HTMLButtonElement[] = [];
  const wear = (n: number, tell = true) => {
    if (!c.faces[n]) return;
    face = n;
    if (memo) memo.face = n;
    chips.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === n));
    });
    root.dataset.face = String(n);
    if (tell && socket?.readyState === 1 && root.dataset.linked)
      socket.send(
        JSON.stringify({
          op: 6,
          d: {
            requestType: 'BroadcastCustomEvent',
            requestId: `face-${Date.now()}`,
            requestData: { eventData: { talkSprite: c.id, face: n } },
          },
        }),
      );
  };

  /* ---------- 操作 ---------- */
  let bar: HTMLElement | null = null;
  let gate: HTMLElement | null = null;
  let held = false;
  if (!obs) {
    const top = make('div', 'ts-row');
    const add = (id: Source, text: string) => {
      const b = button(text, () => pick(source === id ? '' : id));
      b.setAttribute('aria-pressed', 'false');
      sources.push({ id, b });
      top.append(b);
    };
    add('mic', '麥克風');
    if (c.sound) add('file', '播放聲音檔');
    add('obs', 'OBS 的音量');
    const push = button('按住說話', () => {}, 'ts-push');
    const hold = (on: boolean) => {
      held = on;
      push.classList.toggle('ts-down', on);
    };
    push.addEventListener('pointerdown', (e) => {
      push.setPointerCapture(e.pointerId);
      hold(true);
    });
    for (const t of ['pointerup', 'pointercancel', 'blur'])
      push.addEventListener(t, () => hold(false));
    push.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        hold(true);
      }
    });
    push.addEventListener('keyup', () => hold(false));
    push.addEventListener('contextmenu', (e) => e.preventDefault());
    top.append(push);
    const meter = make('div', 'ts-meter');
    meter.setAttribute('aria-hidden', 'true');
    bar = make('div', 'ts-level');
    gate = make('div', 'ts-gate');
    gate.style.left = `${c.motion.gate}%`;
    meter.append(bar, gate);
    const under = make('div', 'ts-panel');
    under.append(top, meter, note);
    if (c.faces.length > 1) {
      const row = make('div', 'ts-row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', '表情');
      c.faces.forEach((f, i) => {
        const b = button(f.name || `表情 ${i + 1}`, () => wear(i));
        if (i < 9) b.append(make('kbd', 'ts-key', String(i + 1)));
        chips.push(b);
        row.append(b);
      });
      under.append(row);
    }
    if (!memo) {
      const row = make('div', 'ts-row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', '背景');
      row.append(make('span', '', '背景'));
      const backs = [
        ['格子', ''],
        ['綠', '#00b140'],
        ['藍', '#0047bb'],
        ['黑', '#000000'],
        ['白', '#ffffff'],
      ] as const;
      for (const [name, color] of backs)
        row.append(
          button(name, () => {
            stage.style.background = color;
          }),
        );
      row.append(
        button('只留角色（按 Esc 回來）', () => {
          root.classList.add('ts-clean');
        }),
      );
      under.append(row);
    }
    root.append(under);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') root.classList.remove('ts-clean');
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName ?? ''))
        return;
      if (/^[1-9]$/.test(e.key) && (!memo || root.contains(t))) wear(Number(e.key) - 1);
    };
    document.addEventListener('keydown', onKey);
    offs.push(() => document.removeEventListener('keydown', onKey));
  } else {
    root.append(note);
    pick('obs');
  }
  wear(face, false);
  if (memo?.source === 'mic' && memo.stream?.active) pick('mic');
  else if (memo?.source === 'obs') pick('obs');

  /* ---------- 每一格 ---------- */
  const g = canvas.getContext('2d')!;
  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    let dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
    last = now;
    /* 沒有新的音量（斷線、來源不見）當成安靜 */
    if (now - seen > 400) amp = 0;
    const talk = held ? 0.1 + 0.16 * Math.abs(Math.sin(now / 95) * Math.sin(now / 310 + 1)) : amp;
    while (dt > 0) {
      rules.step(state, talk / (held ? c.motion.gain : 1), Math.min(dt, 1 / 60));
      dt -= 1 / 60;
    }
    const p = rules.pose(state);
    const n = p.loud && c.faces[c.loudFace] ? c.loudFace : face;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const five = ready(pics[n] ?? []);
    if (five.some(Boolean)) root.dataset.shown = 'yes';
    libs.paint(g, c.width, c.height, five, p, c.look);
    if (bar) {
      bar.style.width = `${state.level.toFixed(1)}%`;
      bar.classList.toggle('ts-on', p.talking);
    }
    const label = p.talking ? '說話中' : '沒有在說話';
    if (root.dataset.talk !== label) {
      root.dataset.talk = label;
      canvas.setAttribute('aria-label', `${c.title || '立繪'}：${label}`);
    }
    root.dataset.mouth = String(p.mouth);
  };
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      stopSource();
      for (const f of offs) f();
      root.classList.remove('ts-clean');
    },
  };
}

export const talkCss = (s: string): string =>
  [
    `${s}{box-sizing:border-box;width:100%;max-width:900px;margin:0 auto;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:15px;line-height:1.6}`,
    `${s} *{box-sizing:border-box}${s} [hidden]{display:none!important}`,
    `${s} .ts-stage{display:grid;place-items:center;overflow:hidden;border-radius:12px;background:repeating-conic-gradient(#dfe3ea 0 25%,#f4f6fa 0 50%) 0 0/24px 24px}`,
    `${s} .ts-view{display:block;max-width:100%;max-height:min(56vh,680px);width:auto;height:auto}`,
    `${s} .ts-panel{display:flex;flex-direction:column;gap:10px;margin-top:12px;padding:12px;border-radius:12px;background:#1d212b;color:#eef0f5}`,
    `${s} .ts-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}`,
    `${s} .ts-btn{display:inline-flex;min-height:40px;align-items:center;gap:8px;padding:4px 14px;border:1px solid #69728a;border-radius:9px;background:#2a3040;color:inherit;font:inherit;cursor:pointer}`,
    `${s} .ts-btn:hover{border-color:#aab4cc}${s} .ts-btn[aria-pressed=true],${s} .ts-down{border-color:#8fb4ff;background:#2f5fc4;color:#fff}`,
    `${s} .ts-push{touch-action:none;user-select:none}`,
    `${s} .ts-key{padding:0 6px;border-radius:5px;background:rgba(255,255,255,.16);font:inherit;font-size:12px}`,
    `${s} .ts-meter{position:relative;height:14px;overflow:hidden;border-radius:7px;background:#0f1219}`,
    `${s} .ts-level{height:100%;width:0;background:#6d7891}${s} .ts-on{background:#59c98a}`,
    `${s} .ts-gate{position:absolute;top:0;bottom:0;width:2px;background:#ffd166}`,
    `${s} .ts-note{margin:0;color:#ffd9a0}`,
    `${s} :focus-visible{outline:3px solid #6f9bff;outline-offset:2px}`,
    `${s}.ts-obs,${s}.ts-clean{position:fixed;inset:0;z-index:9;max-width:none}`,
    `${s}.ts-obs .ts-stage,${s}.ts-clean .ts-stage{width:100%;height:100%;border-radius:0}${s}.ts-obs .ts-stage{background:transparent}`,
    `${s}.ts-obs .ts-view,${s}.ts-clean .ts-view{width:100%;height:100%;max-height:none;object-fit:contain;object-position:50% 100%}`,
    `${s}.ts-clean .ts-panel{display:none}`,
    `${s}.ts-obs .ts-note{position:fixed;top:8px;left:8px;padding:6px 12px;border-radius:8px;background:rgba(20,22,28,.85);color:#fff;font-size:18px}`,
  ].join('\n');
