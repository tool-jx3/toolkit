/** 玩家看到的故事（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerLibs } from '@/core/interactive/playerKit';
import type { PuzzleFrame } from '@/core/interactive/puzzleFrame';

export interface PlayConfig {
  title: string;
  author: string;
  accent: string;
  /** 編譯好的 ink JSON；空字串＝還有錯，沒辦法玩 */
  json: string;
  layout: 'scroll' | 'page' | 'chat';
  /** 上面顯示的變數 */
  show: string[];
  speakers: { name: string; color: string; right: boolean; image: string }[];
  pics: Record<string, string>;
  /** 「# 謎題: 名字」；gate＝解開才出現選項 */
  puzzles: Record<string, { html: string; title: string; gate: boolean }>;
  back: boolean;
  slow: boolean;
  cover: boolean;
  /** 空字串＝不記（試玩） */
  save: string;
  labels: Record<string, string>;
  /** 只有試玩有：改了原始碼之後照原本選過的再走一次；from 是從哪一節開始 */
  replay?: { picks: number[]; seed: number; from: string; used: unknown; solved: string[] };
}
interface InkStory {
  canContinue: boolean;
  asyncContinueComplete: boolean;
  currentText: string | null;
  currentTags: string[] | null;
  currentChoices: { text: string; index: number; tags: string[] | null }[];
  onError: ((message: string, type: number) => void) | null;
  variablesState: Record<string, unknown>;
  state: {
    ToJson(): string;
    LoadJson(json: string): void;
    storySeed: number;
    previousRandom: number;
  };
  ContinueAsync(ms: number): void;
  ChooseChoiceIndex(i: number): void;
  ChoosePathString(path: string): void;
}
export interface InkLibs extends PlayerLibs {
  frame: PuzzleFrame;
  ink: () => { Story: new (json: string) => InkStory };
}
export function mountInk(root: HTMLElement, cfg: PlayConfig, libs: InkLibs): { destroy(): void } {
  const k = libs.kit(root, cfg);
  if (!cfg.json) {
    k.cover(k.say('broken'), []);
    return { destroy: k.clear };
  }
  type Now = { title: string; image: string; ending: string; puzzle: string };
  interface Row {
    text: string;
    who: string;
    cls: string;
    image: string;
    kind: 'line' | 'pick' | 'title';
  }
  /** 一步之前的樣子：故事的狀態、畫面上的字 */
  interface Step {
    state: string;
    rows: Row[];
    now: Now;
    seen: number;
  }
  let story: InkStory;
  let rows: Row[] = [];
  let now: Now = { title: '', image: '', ending: '', puzzle: '' };
  let past: Step[] = [];
  let trouble = '';
  /** 前幾行已經看過（不再淡入） */
  let seen = 0;
  let found: string[] = [];
  /** 解開過的謎題（名字） */
  let solved: string[] = [];
  let frame: { destroy(): void } | null = null;
  const read = () => {
    try {
      return JSON.parse((cfg.save && localStorage.getItem(cfg.save)) || '{}') || {};
    } catch {
      return {};
    }
  };
  const keep = (over: boolean) => {
    if (!cfg.save) return;
    try {
      localStorage.setItem(
        cfg.save,
        JSON.stringify({
          found,
          solved,
          step: over ? null : { state: story.state.ToJson(), rows, now, seen },
        }),
      );
    } catch {
      /* 存不了就只記在這次 */
    }
  };
  const fresh = (seed: number) => {
    story = new (libs.ink().Story)(cfg.json);
    story.onError = (m, type) => {
      if (type !== 1) trouble ||= m;
    };
    story.state.storySeed = seed;
    story.state.previousRandom = 0;
    rows = [];
    now = { title: '', image: '', ending: '', puzzle: '' };
    past = [];
    trouble = '';
    seen = 0;
  };
  const value = (v: unknown): string => {
    if (v === true) return k.say('yes');
    if (v === false) return k.say('no');
    if (typeof v === 'number') return String(Math.round(v * 100) / 100);
    const t = String(v ?? '');
    return v && typeof v === 'object' ? t.split(', ').join('、') || k.say('none') : t;
  };
  /** 走到下一組選項 */
  const run = () => {
    const stop = Date.now() + 3000;
    let count = 0;
    while (story.canContinue && !trouble) {
      try {
        do {
          story.ContinueAsync(120);
          if (Date.now() > stop || count > 5000) throw new Error('loop');
        } while (!story.asyncContinueComplete);
      } catch (e) {
        trouble = e instanceof Error ? e.message : String(e);
        break;
      }
      count++;
      let text = (story.currentText || '').trim();
      let who = '';
      let cls = '';
      let image = '';
      for (const raw of story.currentTags || []) {
        const m = /^\s*([^:：]+?)\s*(?:[:：]\s*(.*?))?\s*$/.exec(raw);
        if (!m) continue;
        const key = m[1]!.toLowerCase();
        const v = m[2] || '';
        if (key === '標題' || key === 'title' || key === 'chapter') {
          now.title = v;
          rows.push({ text: v, who: '', cls: '', image: '', kind: 'title' });
        } else if (key === '圖' || key === 'image') image = cfg.pics[v] || '';
        else if (key === '背景圖' || key === 'background') now.image = cfg.pics[v] || '';
        else if (key === '謎題' || key === 'puzzle') now.puzzle = cfg.puzzles[v] ? v : '';
        else if (key === '結局' || key === 'ending') now.ending = v || k.say('end');
        else if (key === '清空' || key === 'clear') {
          rows = [];
          seen = 0;
        } else if (key === '說話' || key === 'speaker') who = v;
        else if (key === '震動' || key === 'shake') cls += ' is-shake';
        else if (key === '大字' || key === 'big') cls += ' is-big';
        else if (key === '小字' || key === 'small') cls += ' is-small';
        else if (key === '置中' || key === 'center') cls += ' is-center';
      }
      const m = /^([^：:]{1,30})[：:]\s*([\s\S]+)$/.exec(text);
      if (!who && m && (cfg.layout === 'chat' ? m[1]!.length < 13 : true)) {
        const name = m[1]!.trim();
        if (cfg.speakers.some((s) => s.name === name)) {
          who = name;
          text = m[2]!;
        }
      }
      if (text || image) rows.push({ text, who, cls, image, kind: 'line' });
    }
    const over = !trouble && !story.currentChoices.length;
    if (over) {
      const name = now.ending;
      if (name && !found.includes(name)) found.push(name);
    }
    keep(over || !!trouble);
    show(over);
  };
  const choose = (i: number, text: string) => {
    past.push({ state: story.state.ToJson(), rows: [...rows], now: { ...now }, seen });
    if (past.length > 100) past.shift();
    if (cfg.replay) cfg.replay.picks.push(i);
    if (cfg.layout === 'page') {
      rows = [];
      seen = 0;
    } else {
      seen = rows.length;
      if (text) rows.push({ text, who: '', cls: '', image: '', kind: 'pick' });
    }
    story.ChooseChoiceIndex(i);
    now.puzzle = '';
    run();
  };
  const back = () => {
    const p = past.pop();
    if (!p) return;
    cfg.replay?.picks.pop();
    trouble = '';
    story.state.LoadJson(p.state);
    rows = p.rows;
    now = p.now;
    seen = rows.length;
    keep(false);
    show(false);
  };
  const begin = () => {
    solved = [];
    if (cfg.replay) cfg.replay.solved = solved;
    const seed = Math.floor(Math.random() * 99999) + 1;
    if (cfg.replay) {
      cfg.replay.picks.length = 0;
      cfg.replay.seed = seed;
    }
    fresh(seed);
    jump();
    run();
  };
  const jump = () => {
    if (!cfg.replay?.from) return;
    try {
      story.ChoosePathString(cfg.replay.from);
    } catch {
      /* 這一節不見了：從頭開始 */
    }
  };
  /** **粗的字** */
  const write = (el: HTMLElement, text: string) => {
    text.split(/\*\*(.+?)\*\*/).forEach((t, i) => {
      if (t) el.append(i % 2 ? k.make('strong', '', t) : t);
    });
  };
  const show = (over: boolean) => {
    frame?.destroy();
    frame = null;
    k.fresh();
    root.classList.add(`is-${cfg.layout}`);
    if (cfg.show.length) {
      const bar = k.make('div', 'is-state');
      for (const name of cfg.show) {
        const v = story.variablesState[name];
        if (v === undefined || v === null) continue;
        const one = k.make('span', 'is-var', name);
        one.append(k.make('b', '', value(v)));
        bar.append(one);
      }
      if (bar.childNodes.length) root.append(bar);
    }
    const page = k.make('article', 'is-page');
    page.tabIndex = -1;
    if (now.image) {
      const img = k.make('img', 'is-back');
      img.src = now.image;
      img.alt = '';
      page.append(img);
    }
    let first: HTMLElement | null = null;
    let before = '';
    rows.forEach((r, i) => {
      const old = i < seen;
      const el = k.make(r.kind === 'title' ? 'h2' : 'div', `is-row is-${r.kind}${r.cls}`);
      if (old) el.classList.add('is-old');
      else {
        el.style.setProperty('--i', String(Math.min(12, i - seen)));
        if (cfg.slow) el.classList.add('is-new');
        first ??= el;
      }
      if (r.image) {
        const img = k.make('img', 'is-img');
        img.src = r.image;
        img.alt = '';
        el.append(img);
      }
      const s = cfg.speakers.find((x) => x.name === r.who);
      if (r.who) {
        el.classList.add('is-said');
        el.style.setProperty('--who', s?.color || cfg.accent);
        if (s?.right) el.classList.add('is-right');
        const again = before === r.who;
        if (again) el.classList.add('is-again');
        if (s?.image && !again) {
          const face = k.make('img', 'is-face');
          face.src = s.image;
          face.alt = '';
          el.append(face);
        }
        const box = k.make('div', 'is-talk');
        if (!again) box.append(k.make('span', 'is-who', r.who));
        const p = k.make('p', 'is-text');
        write(p, r.text);
        box.append(p);
        el.append(box);
      } else if (r.text) {
        const p = r.kind === 'line' ? k.make('p', 'is-text') : el;
        write(p, r.text);
        if (p !== el) el.append(p);
      }
      before = r.who;
      page.append(el);
    });
    const foot = k.make('div', 'is-foot');
    foot.style.setProperty('--i', String(Math.min(13, rows.length - seen)));
    if (cfg.slow) foot.classList.add('is-new');
    if (trouble) foot.append(k.make('p', 'is-trouble', k.say('trouble')));
    else if (over) {
      const end = k.make('div', 'is-end');
      end.append(k.make('strong', '', now.ending || k.say('end')));
      if (found.length > 1) end.append(k.make('span', '', k.say('found', { n: found.length })));
      foot.append(end);
    } else {
      const list = k.make('div', 'is-choices');
      const puzzle = cfg.puzzles[now.puzzle];
      const name = now.puzzle;
      const fill = () => {
        const closed = !!puzzle?.gate && !solved.includes(name);
        list.replaceChildren();
        if (closed) list.append(k.make('p', 'is-closed', k.say('unsolved')));
        for (const c of story.currentChoices)
          if (!closed || has(c.tags, /^\s*(先選|early)\s*$/i)) list.append(choice(c));
      };
      const has = (tags: string[] | null, re: RegExp) => (tags || []).some((t) => re.test(t));
      const choice = (c: InkStory['currentChoices'][number]) => {
        const off = has(c.tags, /^\s*(不能選|unclickable)\s*$/i);
        const b = k.button('is-choice', '', () => choose(c.index, c.text.trim()));
        write(b, c.text.trim() || k.say('next'));
        b.disabled = off;
        return b;
      };
      fill();
      if (puzzle && !solved.includes(name)) {
        const f = libs.frame({
          html: puzzle.html,
          title: puzzle.title,
          onSolved: () => {
            if (solved.includes(name)) return;
            solved.push(name);
            keep(false);
            const said = k.live('is-solved');
            foot.insertBefore(said, list);
            said.textContent = k.say('solved');
            fill();
          },
        });
        frame = f;
        foot.append(f.el);
      }
      foot.append(list);
    }
    page.append(foot);
    root.append(page);
    const tools = k.make('div', 'is-tools');
    if (cfg.back && past.length) tools.append(k.button('is-link', k.say('back'), back));
    tools.append(k.button('is-link', k.say('again'), begin));
    root.append(tools);
    if (!past.length) return;
    page.focus({ preventScroll: true });
    /* 新的一段捲到看得到的地方；整頁一次換掉時捲回最上面 */
    const to = cfg.layout === 'page' ? root : ((first as HTMLElement | null) ?? foot);
    to.scrollIntoView({
      block: cfg.layout === 'page' ? 'nearest' : cfg.replay ? 'nearest' : 'center',
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
    });
  };
  const saved = read();
  if (Array.isArray(saved.found)) found = saved.found.map(String);
  const resume = () => {
    if (Array.isArray(saved.solved)) solved = saved.solved.map(String);
    fresh(1);
    try {
      story.state.LoadJson(saved.step.state);
      rows = saved.step.rows;
      now = saved.step.now;
      seen = rows.length;
      show(false);
    } catch {
      begin();
    }
  };
  if (cfg.replay) {
    const r = cfg.replay;
    /* 同一份內容又掛一次＝按了「重來」 */
    if (r.used === cfg) {
      r.picks.length = 0;
      r.solved = [];
    }
    r.used = cfg;
    solved = r.solved;
    fresh(r.seed);
    jump();
    const picks = r.picks.splice(0);
    const quiet = cfg.slow;
    cfg.slow = false;
    run();
    for (const i of picks) {
      const c = story!.currentChoices[i];
      if (trouble || !c) break;
      choose(i, c.text.trim());
    }
    cfg.slow = quiet;
  } else if (cfg.cover || saved.step) {
    const go = k.button(
      'pz-btn pz-go',
      k.say(saved.step ? 'resume' : 'start'),
      saved.step ? resume : begin,
    );
    const list = [go];
    if (saved.step) list.push(k.button('pz-btn', k.say('fromStart'), begin));
    k.cover(cfg.author, list);
  } else begin();
  return {
    destroy: () => {
      frame?.destroy();
      k.clear();
    },
  };
}
