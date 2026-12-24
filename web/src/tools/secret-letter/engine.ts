/** 玩家拆信（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { openSealed, SealedText } from '@/core/interactive/seal';
import type { tidyCode } from './rules';

export interface LettersConfig {
  title: string;
  intro: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  /** 沒有時是「只輸入密碼」 */
  names: string[] | null;
  /** 信封的圖（names 有時每人一張，沒有時一張空白的） */
  art: string[];
  /** 每一封鎖起來的內容 */
  sealed: SealedText[];
  /** 試玩：直接比對 */
  plain: { code: string; text: string }[] | null;
  labels: Record<string, string>;
}
export function mountLetters(
  root: HTMLElement,
  cfg: LettersConfig,
  { kit, tidy, open }: { kit: PlayerKit; tidy: typeof tidyCode; open: typeof openSealed },
): { destroy(): void } {
  const k = kit(root, cfg);
  let alive = true;
  const nameOf = (i: number) =>
    cfg.names?.[i] ? k.say('letter', { name: cfg.names[i]! }) : k.say('noName');
  const read = (i: number, text: string, back: () => void) => {
    k.fresh();
    const page = k.make('div', 'sl-page');
    const p = k.make('p', 'sl-text', text);
    p.setAttribute('role', 'status');
    page.append(p);
    if (cfg.names?.[i]) page.prepend(k.make('p', 'sl-to', cfg.names[i]!));
    const close = k.button('pz-btn', k.say('back'), back);
    root.append(page, close);
    root.classList.add('sl-reading');
    close.focus();
  };
  /** 輸入密碼；which 是 null 時每一封都試 */
  const ask = (which: number | null, back: (() => void) | null) => {
    k.fresh();
    const env = k.make('div', 'sl-env sl-big');
    env.innerHTML = cfg.art[which ?? 0]!;
    const form = k.make('form', 'pz-bar');
    const input = k.make('input', 'sl-code');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', k.say('code'));
    input.placeholder = k.say('code');
    const go = k.make('button', 'pz-btn pz-go', k.say('open'));
    go.type = 'submit';
    form.append(input, go);
    const status = k.live();
    status.textContent = which === null ? k.say('ask') : nameOf(which);
    let busy = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = tidy(input.value);
      if (busy || !code) return;
      busy = true;
      go.disabled = true;
      status.textContent = k.say('wait');
      const list = which === null ? (cfg.plain ?? cfg.sealed).map((_, i) => i) : [which];
      let hit: [number, string] | null = null;
      for (const i of list) {
        const p = cfg.plain?.[i];
        const text = p ? (p.code === code ? p.text : null) : await open(code, cfg.sealed[i]!);
        if (text !== null) {
          hit = [i, text];
          break;
        }
      }
      if (!alive) return;
      busy = false;
      go.disabled = false;
      if (hit) {
        const [i, text] = hit;
        env.classList.add('sl-open');
        k.later(650, () => read(i, text, cfg.names ? desk : () => ask(null, null)));
        return;
      }
      status.textContent = k.say('wrong');
      env.classList.remove('sl-no');
      void env.offsetWidth;
      env.classList.add('sl-no');
      input.select();
    });
    root.append(env, form, status);
    if (back) {
      const row = k.make('div', 'pz-bar');
      row.append(k.button('pz-btn', k.say('back'), back));
      root.append(row);
    }
    input.focus({ preventScroll: true });
  };
  const desk = () => {
    k.fresh();
    const how = k.make('p', 'pz-status', k.say('how'));
    const row = k.make('div', 'sl-desk');
    (cfg.names ?? []).forEach((_, i) => {
      const b = k.button('sl-env', '', () => ask(i, desk));
      b.innerHTML = cfg.art[i]!;
      b.setAttribute('aria-label', nameOf(i));
      row.append(b);
    });
    root.append(how, row);
  };
  k.cover(cfg.intro, [
    k.button('pz-btn pz-go', k.say('start'), () => (cfg.names ? desk() : ask(null, null))),
  ]);
  return {
    destroy() {
      alive = false;
      k.clear();
    },
  };
}
