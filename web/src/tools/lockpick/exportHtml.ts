import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { playerCss } from '@/core/interactive/playerCss';
import { openingSvg } from '@/core/vector/openings';
import { type LockConfig, mountLock } from './engine';
import { type Built, type LockDoc, levelFor, OUTCOMES } from './model';
import { SLOTS } from './rules';
import { OUTCOME_LABEL, S } from './strings';

export const METAL: Record<LockDoc['metal'], LockConfig['metal']> = {
  brass: { face: '#b98a3a', edge: '#7d5a20', dark: '#1d1509', pick: '#d9dde2' },
  iron: { face: '#5d646d', edge: '#3a3f46', dark: '#101215', pick: '#d8b04a' },
  rust: { face: '#8a5237', edge: '#573120', dark: '#190e08', pick: '#c9ced3' },
};
export const playConfig = (d: LockDoc, built: readonly Built[]): LockConfig => ({
  title: d.title.trim(),
  intro: d.intro.trim(),
  win: d.win.trim(),
  lose: d.lose.trim(),
  opening: openingSvg(d.opening),
  accent: d.accent,
  metal: METAL[d.metal],
  time: d.time,
  tries: d.tries,
  hint: d.hint,
  slots: SLOTS,
  locks: built.map((b) => ({ rings: b.lock.rings, picks: b.lock.picks.map((p) => p.teeth) })),
  ask: d.ask
    ? OUTCOMES.map((o) => ({
        label: OUTCOME_LABEL[o],
        lock: built.findIndex((b) => b.level === levelFor(d.level, o)),
      }))
    : [],
  labels: { ...S.player },
});
export const playCss = (s: string): string =>
  [
    playerCss(s, { max: 560 }),
    `${s} .lk-info{min-height:32px}${s} .lk-time:empty{display:none}`,
    `${s} .lk-time{padding:0 12px;border-radius:7px;background:#0d0e10;color:var(--pz-accent);font-weight:700}`,
    `${s} .lk-board{display:block;width:min(100%,400px);margin:10px auto;touch-action:none;cursor:grab}`,
    `${s} .lk-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}`,
    `${s} .lk-pick{width:78px;height:78px;padding:4px;border:2px solid transparent;border-radius:12px;background:#15171a;color:#d9dde2}`,
    `${s} .lk-pick svg{display:block;width:100%;height:100%}`,
    `${s} .lk-pick[aria-pressed="true"]{border-color:var(--pz-accent);color:#fff}`,
    `${s} .lk-pick:disabled{opacity:.25}`,
  ].join('\n');
export const buildHtml = (d: LockDoc, built: readonly Built[]): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'lk',
    title: d.title,
    css: playCss,
    mount: mountLock,
    config: playConfig(d, built),
  });
export const htmlFileName = (d: LockDoc): string => interactiveFileName(S.name, d.title);
