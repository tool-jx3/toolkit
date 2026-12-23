/**
 * 角色檔案的畫面（一覽 → 一個角色：立繪、資料、故事、技能、語音、造型）。
 * mountTheater 要自給自足：匯出玩家的 HTML 時整個函式放進去，不可以用到外面的東西。
 */
import type { ThemeId } from './model';

export interface PlayChara {
  name: string;
  latin: string;
  title: string;
  voice: string;
  stars: number;
  color: string;
  /** 標誌的 SVG（用 currentColor） */
  mark: string;
  quote: string;
  scale: number;
  dx: number;
  dy: number;
  mirror: boolean;
  /** face：小圖要往上移多少（圖高的 %），讓臉露出來 */
  poses: { name: string; note: string; src: string; face: number }[];
  facts: { label: string; value: string }[];
  stats: { label: string; value: number }[];
  skills: { name: string; kind: string; text: string; icon: string }[];
  stories: { title: string; text: string; need: number }[];
  lines: { title: string; text: string; need: number; sound: string }[];
}
export interface TheaterConfig {
  title: string;
  sub: string;
  theme: ThemeId;
  back: string;
  dim: number;
  statMax: number;
  love: number;
  loveName: string;
  bgm: string;
  charas: PlayChara[];
  /** 一打開就看哪個角色、哪一頁（編輯時的試玩用）；-1 是一覽 */
  start: number;
  panel: string;
}
export function mountTheater(root: HTMLElement, c: TheaterConfig): { destroy(): void } {
  const make = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    cls = '',
    text = '',
  ): HTMLElementTagNameMap[K] => {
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
  /** 圖示是我們自己產生的 SVG，不是使用者打的字 */
  const icon = (svg: string) => {
    const s = make('span', 'ct-icon');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = svg;
    return s;
  };
  const stars = (n: number) => {
    const s = make('span', 'ct-stars', '★'.repeat(n));
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', `${n} 星`);
    return s;
  };
  const love = c.charas.map(() => 0);
  const worn = c.charas.map(() => 0);
  const music = c.bgm ? new Audio(c.bgm) : null;
  if (music) {
    music.loop = true;
    music.volume = 0.5;
  }
  let voice: HTMLAudioElement | null = null;
  let typing = 0;
  let lastLine = -1;
  root.className = `ct ct-${c.theme}`;
  root.replaceChildren();
  const stage = make('div', 'ct-stage');
  root.append(stage);
  const back = make('div', 'ct-back');
  if (c.back) back.style.backgroundImage = `url("${c.back}")`;
  const shade = make('div', 'ct-shade');
  shade.style.opacity = c.back ? String(c.dim / 100) : '0';
  const scene = make('div', 'ct-scene');
  stage.append(back, shade, scene);

  const hush = () => {
    clearInterval(typing);
    voice?.pause();
    voice = null;
    if (music) music.volume = 0.5;
  };
  const musicButton = () => {
    if (!music) return null;
    const b = button('ct-round', '♪', () => {
      if (music.paused) void music.play().catch(() => undefined);
      else music.pause();
      paint();
    });
    const paint = () => {
      b.setAttribute('aria-pressed', String(!music.paused));
      b.setAttribute('aria-label', music.paused ? '播放音樂' : '停止音樂');
    };
    music.onplay = paint;
    music.onpause = paint;
    paint();
    return b;
  };
  const cover = (ch: PlayChara, i: number) => {
    const img = make('img', 'ct-art');
    img.src = ch.poses[worn[i]!]!.src;
    img.alt = '';
    img.draggable = false;
    img.style.setProperty('--f', String(ch.poses[worn[i]!]!.face));
    return img;
  };

  /* ---------- 一覽 ---------- */
  const showList = () => {
    hush();
    scene.replaceChildren();
    scene.className = 'ct-scene ct-list';
    root.style.setProperty('--c', c.charas[0]!.color);
    const head = make('header', 'ct-head');
    const box = make('div');
    if (c.sub) box.append(make('p', 'ct-sub', c.sub));
    box.append(make('h1', 'ct-title', c.title || '角色檔案'));
    head.append(box);
    const m = musicButton();
    if (m) head.append(m);
    const row = make('div', 'ct-row');
    row.style.setProperty('--k', String(c.charas.length));
    c.charas.forEach((ch, i) => {
      const card = button('ct-card', '', () => showOne(i));
      card.setAttribute('aria-label', ch.name);
      card.style.setProperty('--c', ch.color);
      card.style.setProperty('--n', String(i));
      const frame = make('span', 'ct-crop');
      frame.append(cover(ch, i));
      const plate = make('span', 'ct-plate');
      plate.append(icon(ch.mark), make('b', '', ch.name), stars(ch.stars));
      card.append(frame, plate);
      row.append(card);
    });
    scene.append(head, row);
  };

  /* ---------- 一個角色 ---------- */
  const showOne = (i: number, first = '') => {
    hush();
    lastLine = -1;
    const ch = c.charas[i]!;
    const open = (need: number) => !c.love || love[i]! >= need;
    root.style.setProperty('--c', ch.color);
    scene.replaceChildren();
    scene.className = 'ct-scene ct-one';
    const big = make('div', 'ct-big', ch.latin || ch.name);
    big.setAttribute('aria-hidden', 'true');
    const ring = make('div', 'ct-ring');
    ring.append(icon(ch.mark));
    const art = cover(ch, i);
    art.alt = `${ch.name}的立繪`;
    const wrap = button('ct-body', '', () => talk());
    wrap.setAttribute('aria-label', `和${ch.name}說話`);
    wrap.style.setProperty('--s', String(ch.scale / 100));
    wrap.style.setProperty('--x', `${ch.dx}%`);
    wrap.style.setProperty('--y', `${ch.dy}%`);
    wrap.style.setProperty('--m', ch.mirror ? '-1' : '1');
    wrap.append(art);

    const id = make('section', 'ct-id');
    if (ch.stars) id.append(stars(ch.stars));
    if (ch.title) id.append(make('p', 'ct-role', ch.title));
    id.append(make('h1', 'ct-name', ch.name));
    if (ch.latin) id.append(make('p', 'ct-latin', ch.latin));
    if (ch.quote) id.append(make('p', 'ct-quote', ch.quote));
    if (ch.voice) id.append(make('p', 'ct-voice', `聲音　${ch.voice}`));
    let meter: HTMLElement | null = null;
    let count: HTMLElement | null = null;
    let gauge: HTMLElement | null = null;
    if (c.love) {
      const m = make('div', 'ct-love');
      count = make('span', '', '');
      meter = make('i');
      const bar = make('span', 'ct-meter');
      bar.append(meter);
      m.append(make('span', '', c.loveName), bar, count);
      gauge = m;
    }

    const say = make('div', 'ct-say');
    say.hidden = true;
    const who = make('b', 'ct-who', ch.name);
    const words = make('p', 'ct-words');
    words.setAttribute('aria-live', 'polite');
    say.append(who, words);
    say.addEventListener('click', () => {
      if (words.textContent !== say.dataset.full) {
        clearInterval(typing);
        words.textContent = say.dataset.full ?? '';
      } else {
        hush();
        say.hidden = true;
        scene.classList.remove('ct-talk');
      }
    });

    const panel = make('section', 'ct-panel');
    const nav = make('nav', 'ct-nav');
    let tab = '';

    const fillLove = () => {
      if (meter) meter.style.width = `${love[i]!}%`;
      if (count) count.textContent = String(love[i]!);
    };
    const speak = (n: number) => {
      const l = ch.lines[n];
      if (!l) return;
      hush();
      lastLine = n;
      say.hidden = !l.text;
      scene.classList.toggle('ct-talk', !!l.text);
      say.dataset.full = l.text;
      words.textContent = '';
      const chars = Array.from(l.text);
      let k = 0;
      const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (calm) words.textContent = l.text;
      else
        typing = window.setInterval(() => {
          k++;
          words.textContent = chars.slice(0, k).join('');
          if (k >= chars.length) clearInterval(typing);
        }, 45);
      if (l.sound) {
        voice = new Audio(l.sound);
        if (music) music.volume = 0.15;
        voice.onended = () => {
          if (music) music.volume = 0.5;
        };
        void voice.play().catch(() => undefined);
      }
      art.classList.remove('ct-hop');
      void art.offsetWidth;
      art.classList.add('ct-hop');
    };
    const talk = () => {
      if (c.love) {
        const before = love[i]!;
        love[i] = Math.min(100, before + c.love);
        fillLove();
        const fresh = [...ch.stories, ...ch.lines].some(
          (s) => s.need > before && s.need <= love[i]!,
        );
        if (fresh && tab) show(tab);
      }
      const ready = ch.lines.map((l, n) => ({ l, n })).filter(({ l }) => open(l.need) && l.text);
      if (!ready.length) return;
      const others = ready.filter(({ n }) => n !== lastLine);
      const pick = (others.length ? others : ready)[
        Math.floor(Math.random() * (others.length || ready.length))
      ]!;
      speak(pick.n);
    };
    const locked = (need: number) => `${c.loveName}到 ${need} 才會公開`;

    const tabs: [string, string, () => HTMLElement[]][] = [];
    if (ch.facts.length || ch.stats.length)
      tabs.push([
        'facts',
        '資料',
        () => {
          const out: HTMLElement[] = [];
          if (ch.facts.length) {
            const dl = make('dl', 'ct-facts');
            for (const f of ch.facts) {
              const row = make('div');
              row.append(make('dt', '', f.label), make('dd', '', f.value || '—'));
              dl.append(row);
            }
            out.push(dl);
          }
          if (ch.stats.length) {
            const ul = make('ul', 'ct-stats');
            for (const s of ch.stats) {
              const li = make('li');
              const bar = make('span', 'ct-meter');
              const fill = make('i');
              fill.style.width = `${Math.min(100, (s.value / c.statMax) * 100)}%`;
              bar.append(fill);
              li.append(make('span', '', s.label), bar, make('b', '', String(s.value)));
              ul.append(li);
            }
            out.push(ul);
          }
          return out;
        },
      ]);
    if (ch.stories.some((s) => s.title || s.text))
      tabs.push([
        'story',
        '故事',
        () =>
          ch.stories.map((s, n) => {
            const d = make('details', 'ct-story');
            const ok = open(s.need);
            d.open = ok && n === 0;
            const head = make('summary', '', ok ? s.title || `檔案 ${n + 1}` : '？？？');
            if (!ok) d.dataset.locked = 'true';
            d.append(head, make('p', '', ok ? s.text : locked(s.need)));
            return d;
          }),
      ]);
    if (ch.skills.length)
      tabs.push([
        'skill',
        '技能',
        () =>
          ch.skills.map((s) => {
            const box = make('article', 'ct-skill');
            const right = make('div');
            const h = make('h3', '', s.name);
            if (s.kind) h.append(make('small', '', s.kind));
            right.append(h, make('p', '', s.text));
            box.append(icon(s.icon), right);
            return box;
          }),
      ]);
    if (ch.lines.some((l) => l.text || l.sound))
      tabs.push([
        'voice',
        '語音',
        () => {
          const ul = make('ul', 'ct-lines');
          ch.lines.forEach((l, n) => {
            const li = make('li');
            const ok = open(l.need);
            const b = button('', ok ? l.title || `語音 ${n + 1}` : '？？？', () => speak(n));
            b.disabled = !ok;
            if (!ok) b.title = locked(l.need);
            b.append(make('small', '', ok ? (l.sound ? '▶ 有聲音' : '▶') : locked(l.need)));
            li.append(b);
            ul.append(li);
          });
          return [ul];
        },
      ]);
    if (ch.poses.length > 1)
      tabs.push([
        'pose',
        '造型',
        () => {
          const box = make('div', 'ct-poses');
          ch.poses.forEach((p, n) => {
            const b = button('ct-pose', '', () => {
              worn[i] = n;
              art.src = p.src;
              show('pose');
            });
            b.setAttribute('aria-pressed', String(n === worn[i]));
            const img = make('img');
            img.src = p.src;
            img.alt = '';
            img.style.setProperty('--f', String(p.face));
            const crop = make('span', 'ct-crop');
            crop.append(img);
            b.append(crop, make('span', '', p.name));
            box.append(b);
          });
          const note = ch.poses[worn[i]!]!.note;
          return note ? [box, make('p', 'ct-note', note)] : [box];
        },
      ]);
    const show = (key: string) => {
      tab = key;
      panel.replaceChildren();
      panel.hidden = !key;
      stage.dataset.panel = key;
      for (const b of nav.querySelectorAll('button'))
        b.setAttribute('aria-pressed', String(b.dataset.tab === key));
      const t = tabs.find((x) => x[0] === key);
      if (!t) return;
      panel.append(make('h2', '', t[1]), ...t[2]());
      panel.scrollTop = 0;
    };
    for (const [key, label] of tabs) {
      const b = button('', label, () => show(tab === key ? '' : key));
      b.dataset.tab = key;
      nav.append(b);
    }
    const tools = make('div', 'ct-tools');
    if (c.charas.length > 1) {
      tools.append(button('ct-pill', '← 一覽', showList));
      const step = (by: number, label: string, text: string) => {
        const b = button('ct-round', text, () =>
          showOne((i + by + c.charas.length) % c.charas.length),
        );
        b.setAttribute('aria-label', label);
        return b;
      };
      tools.append(step(-1, '上一位', '‹'), step(1, '下一位', '›'));
    }
    const hide = button('ct-round', '◐', () => {
      const on = stage.classList.toggle('ct-bare');
      hide.setAttribute('aria-pressed', String(on));
      hide.setAttribute('aria-label', on ? '顯示介面' : '只看立繪');
    });
    hide.setAttribute('aria-label', '只看立繪');
    tools.append(hide);
    const m = musicButton();
    if (m) tools.append(m);
    stage.classList.remove('ct-bare');
    scene.append(big, ring, wrap, id, nav, panel, say, tools);
    if (gauge) scene.append(gauge);
    fillLove();
    show(tabs.some((t) => t[0] === first) ? first : (tabs[0]?.[0] ?? ''));
  };
  if (c.charas[c.start]) showOne(c.start, c.panel);
  else if (c.charas.length > 1) showList();
  else if (c.charas.length) showOne(0);
  return {
    destroy() {
      hush();
      music?.pause();
      root.replaceChildren();
      root.className = '';
    },
  };
}
