/** 玩家讀的檔案（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { openSealed, SealedText } from '@/core/interactive/seal';
import type { tidyCode } from './rules';

/** 看得到的內容；鍵是位置（name、image、facts、p0、p1…），facts 是「標籤\t內容」一行一項 */
export type Shown = Record<string, string>;
export interface FileConfig {
  title: string;
  intro: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  org: string;
  code: string;
  tier: string;
  tierText: string;
  stamp: string;
  /** 每一段的標題（不公開標題時是空字串）、第幾階、塗黑的長條 */
  parts: { title: string; stage: string; bars: number[] }[];
  /** 基本資料的標籤與長條 */
  facts: { label: string; bars: number[] }[];
  /** 一開始就看得到的 */
  open: Shown;
  /** 每一階鎖起來的內容（Shown 的 JSON） */
  sealed: SealedText[];
  /** 試玩：直接比對 */
  plain: { code: string; shown: Shown }[] | null;
  labels: Record<string, string>;
}
export function mountFile(
  root: HTMLElement,
  cfg: FileConfig,
  { kit, tidy, open }: { kit: PlayerKit; tidy: typeof tidyCode; open: typeof openSealed },
): { destroy(): void } {
  const k = kit(root, cfg);
  let alive = true;
  const total = (cfg.plain ?? cfg.sealed).length;
  const got = new Set<number>();
  const seen: Shown = { ...cfg.open };

  const bars = (list: number[]) => {
    const box = k.make('div', 'af-bars');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', k.say('locked'));
    for (const w of list) {
      const b = k.make('i');
      b.style.width = `${Math.round(w * 100)}%`;
      box.append(b);
    }
    return box;
  };
  const file = (fresh: string[]) => {
    k.fresh();
    const page = k.make('article', 'af-page');
    const isNew = (key: string, el: HTMLElement) => {
      if (fresh.includes(key)) el.classList.add('af-new');
      return el;
    };
    const head = k.make('header', 'af-head');
    head.append(k.make('span', '', cfg.org));
    if (total) head.append(k.make('span', '', k.say('left', { a: got.size, b: total })));
    const top = k.make('div', 'af-top');
    const id = k.make('div', 'af-id');
    id.append(k.make('h1', 'af-code', cfg.code));
    id.append(
      seen.name === undefined
        ? k.make('p', 'af-name af-dim', k.say('noName'))
        : isNew('name', k.make('p', 'af-name', seen.name)),
    );
    const tier = k.make('p', 'af-tier');
    tier.setAttribute('aria-label', k.say('tier', { x: cfg.tierText }));
    tier.append(k.make('b', '', cfg.tier), k.make('span', '', cfg.tierText));
    top.append(id);
    if (cfg.stamp) top.append(k.make('span', 'af-stamp', cfg.stamp));
    top.append(tier);
    const info = k.make('div', 'af-info');
    const pic = k.make('figure', 'af-pic');
    if (seen.image) {
      const im = k.make('img');
      im.src = seen.image;
      im.alt = k.say('image');
      isNew('image', pic).append(im);
    } else pic.append(k.make('figcaption', '', k.say('noImage')));
    const facts = k.make('dl', 'af-facts');
    const values = seen.facts?.split('\n');
    cfg.facts.forEach((f, i) => {
      const v = k.make('dd', '', values?.[i] ?? '');
      if (!values) v.append(bars(f.bars));
      facts.append(k.make('dt', '', f.label), v);
    });
    info.append(pic, isNew('facts', facts));
    page.append(head, top, info);
    cfg.parts.forEach((p, i) => {
      const text = seen[`p${i}`];
      const s = k.make('section', 'af-part');
      const h = k.make('h2');
      const title = seen[`t${i}`] ?? p.title;
      h.append(title ? k.make('span', '', title) : bars([0.4]));
      s.append(h);
      if (text === undefined) {
        h.append(k.make('small', '', k.say('locked2', { x: p.stage })));
        s.append(bars(p.bars));
      } else s.append(k.make('p', '', text));
      page.append(isNew(`p${i}`, s));
    });
    root.append(page);
    const status = k.live('pz-status af-status');
    if (!total) return status;
    if (got.size === total) {
      root.append(status);
      status.textContent = k.say('all');
      return status;
    }
    const form = k.make('form', 'pz-bar af-form');
    const input = k.make('input', 'af-input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.placeholder = k.say('code');
    input.setAttribute('aria-label', k.say('code'));
    const go = k.make('button', 'pz-btn pz-go', k.say('enter'));
    go.type = 'submit';
    form.append(input, go);
    root.append(form, status);
    let busy = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = tidy(input.value);
      if (busy || !code) return;
      busy = go.disabled = true;
      status.textContent = k.say('wait');
      const now: string[] = [];
      let last = 0;
      let old = false;
      for (let i = 0; i < total; i++) {
        const p = cfg.plain?.[i];
        let shown: Shown | null = null;
        if (p) shown = p.code && p.code === code ? p.shown : null;
        else {
          const text = await open(code, cfg.sealed[i]!);
          shown = text === null ? null : (JSON.parse(text) as Shown);
        }
        if (!shown) continue;
        if (got.has(i)) {
          old = true;
          continue;
        }
        got.add(i);
        last = i + 1;
        Object.assign(seen, shown);
        now.push(...Object.keys(shown));
      }
      if (!alive) return;
      if (now.length || last) {
        const line = file(now);
        line.textContent = k.say('got', { n: last }) + (got.size === total ? k.say('all') : '');
        root.querySelector('.af-new')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      busy = go.disabled = false;
      status.textContent = k.say(old ? 'again' : 'wrong');
      form.classList.remove('af-no');
      void form.offsetWidth;
      form.classList.add('af-no');
      input.select();
    });
    return status;
  };
  k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('open'), () => file([]))]);
  return {
    destroy() {
      alive = false;
      k.clear();
    },
  };
}
