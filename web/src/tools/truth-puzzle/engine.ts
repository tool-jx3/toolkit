/** 玩家作答（試玩與匯出的 HTML 是同一份）；用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
import type { PlayerKit } from '@/core/interactive/playerKit';
import type { openSealed, SealedText } from '@/core/interactive/seal';

export interface TruthConfig {
  title: string;
  intro: string;
  lose: string;
  accent: string;
  /** 開場圖（SVG）；空字串＝不放 */
  opening: string;
  culprit: boolean;
  rule: string;
  people: { name: string; says: string; art: string }[];
  tries: number;
  sealed: SealedText | null;
  /** 試玩：直接比對 */
  plain: { code: string; text: string } | null;
  labels: Record<string, string>;
}
export function mountTruth(
  root: HTMLElement,
  cfg: TruthConfig,
  { kit, open }: { kit: PlayerKit; open: typeof openSealed },
): { destroy(): void } {
  const k = kit(root, cfg);
  let alive = true;
  const intro = () => {
    k.cover(cfg.intro, [k.button('pz-btn pz-go', k.say('start'), play)]);
  };
  const play = () => {
    k.fresh();
    /** kinds：0 還不知道、1 老實人、2 騙子；culprit：選的那一個是 1 */
    const state = cfg.people.map(() => 0);
    let wrong = 0;
    const rule = k.make('p', 'tp-rule', cfg.rule);
    const list = k.make('div', 'tp-list');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', k.say(cfg.culprit ? 'who' : 'kinds'));
    const cards = cfg.people.map((p, i) => {
      const b = k.button('tp-card', '', () => {
        if (cfg.culprit) state.fill(0);
        state[i] = cfg.culprit ? 1 : (state[i]! + 1) % 3;
        update();
      });
      const face = k.make('span', 'tp-face');
      face.innerHTML = p.art;
      const body = k.make('span', 'tp-body');
      body.append(
        k.make('strong', '', p.name),
        k.make('span', '', k.say('says', { text: p.says })),
      );
      const mark = k.make('span', 'tp-mark');
      b.append(face, body, mark);
      list.append(b);
      return { b, mark };
    });
    const status = k.live();
    status.textContent = k.say(cfg.culprit ? 'who' : 'kinds');
    const update = () => {
      cards.forEach(({ b, mark }, i) => {
        const v = state[i]!;
        b.dataset.state = String(v);
        if (cfg.culprit) b.setAttribute('aria-pressed', String(!!v));
        else mark.textContent = k.say(['unknown', 'honest', 'liar'][v]!);
      });
      go.disabled = cfg.culprit ? !state.includes(1) : state.includes(0);
    };
    const go = k.button('pz-btn pz-go', k.say('answer'), async () => {
      const code = cfg.culprit
        ? `W${state.indexOf(1)}`
        : state.map((v) => (v === 2 ? 'L' : 'T')).join('');
      go.disabled = true;
      status.textContent = k.say('wait');
      const text = cfg.plain
        ? cfg.plain.code === code
          ? cfg.plain.text
          : null
        : await open(code, cfg.sealed!);
      if (!alive) return;
      if (text !== null) {
        k.cover(text, [k.button('pz-btn', k.say('again'), intro)], 'win');
        return;
      }
      wrong++;
      if (cfg.tries && wrong > cfg.tries) {
        k.cover(cfg.lose, [k.button('pz-btn', k.say('again'), intro)], 'lose');
        return;
      }
      status.textContent =
        k.say('wrong') + (cfg.tries ? k.say('left', { n: cfg.tries - wrong }) : '');
      go.disabled = false;
    });
    const bar = k.make('div', 'pz-bar');
    bar.append(go);
    root.append(rule, list, status, bar);
    update();
  };
  intro();
  return {
    destroy() {
      alive = false;
      k.clear();
    },
  };
}
