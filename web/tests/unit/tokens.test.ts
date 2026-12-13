import { describe, expect, it } from 'vitest';
import { contrastRatio } from '@/core/color';
import tokensCss from '@/ui/tokens.css?raw';

function block(selector: string): Record<string, string> {
  const start = tokensCss.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  const body = tokensCss.slice(start, tokensCss.indexOf('\n}', start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const dark = block(':root');
const light = { ...dark, ...block(":root[data-theme='light']") };

/** 文字色 × 底色：都要 ≥ 4.5 */
const TEXT_PAIRS: [string, string][] = [];
for (const fg of ['text', 'text-muted', 'accent', 'danger', 'warning', 'success']) {
  for (const bg of ['bg', 'surface', 'surface-2']) TEXT_PAIRS.push([fg, bg]);
}
TEXT_PAIRS.push(
  ['accent-contrast', 'accent'],
  ['danger-contrast', 'danger'],
  ['warning-contrast', 'warning'],
  ['success-contrast', 'success'],
  /* 2026-12-13 介面質感第一批：輸入框的字與預留字（text-muted）、按下的按鈕 */
  ['text', 'input-bg'],
  ['text-muted', 'input-bg'],
  ['text', 'surface-active'],
  ['text', 'surface-3'],
  ['accent-contrast', 'accent-hover'],
  ['accent-contrast', 'accent-active'],
  ['danger-contrast', 'danger-active'],
  /* 2026-12-13 介面質感第二批：選取中的字（主色、粗體）在浮起的底上；分段選擇沒選的字在軌道上 */
  ['accent', 'surface-raised'],
  ['text-muted', 'surface-raised'],
  /* house-rules 選中的選項（浮起的按鈕，框與字是 ○ 綠、× 灰、※ 橘） */
  ['success', 'surface-raised'],
  ['warning', 'surface-raised'],
);

describe('設計 token 對比度', () => {
  for (const [name, theme] of [
    ['深色', dark],
    ['淺色', light],
  ] as const) {
    it(`${name}主題：文字對比至少 4.5:1`, () => {
      const bad = TEXT_PAIRS.map(([fg, bg]) => ({
        fg,
        bg,
        ratio: contrastRatio(theme[fg], theme[bg]),
      })).filter((p) => p.ratio < 4.5);
      expect(bad).toEqual([]);
    });
    it(`${name}主題：輸入框邊框對比至少 3:1`, () => {
      expect(contrastRatio(theme['border-strong'], theme.surface)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(theme['border-strong'], theme['surface-2'])).toBeGreaterThanOrEqual(3);
      /* 輸入框自己的底色（2026-12-13 起 --input-bg） */
      expect(contrastRatio(theme['border-strong'], theme['input-bg'])).toBeGreaterThanOrEqual(3);
    });
  }

  it('輸入框的底色：深色＝surface-2（和改版前一樣），淺色＝白（surface）', () => {
    expect(dark['input-bg']).toBe(dark['surface-2']);
    expect(light['input-bg']).toBe(light.surface);
    expect(light['input-bg'].toLowerCase()).toBe('#ffffff');
  });

  it('按下的底色比 hover 再一階（和 hover 同方向、離原本的底色更遠）', () => {
    for (const theme of [dark, light]) {
      const rest = contrastRatio(theme['surface-2'], theme.surface);
      const hover = contrastRatio(theme['surface-3'], theme.surface);
      const press = contrastRatio(theme['surface-active'], theme.surface);
      expect(hover).toBeGreaterThan(rest);
      expect(press).toBeGreaterThan(hover);
      const aRest = contrastRatio(theme.accent, theme.surface);
      const aHover = contrastRatio(theme['accent-hover'], theme.surface);
      const aPress = contrastRatio(theme['accent-active'], theme.surface);
      expect(Math.sign(aHover - aRest)).toBe(Math.sign(aPress - aHover));
      /* 實心的主要、危險按鈕按下都往「離面板更遠」的方向（深色往亮、淺色往暗） */
      expect(aPress).toBeGreaterThan(aRest);
      expect(contrastRatio(theme['danger-active'], theme.surface)).toBeGreaterThan(
        contrastRatio(theme.danger, theme.surface),
      );
    }
    expect(contrastRatio(dark['danger-active'], '#000000')).toBeGreaterThan(
      contrastRatio(dark.danger, '#000000'),
    );
    expect(contrastRatio(light['danger-active'], '#ffffff')).toBeGreaterThan(
      contrastRatio(light.danger, '#ffffff'),
    );
  });

  it('浮起的選取：主色框對軌道（surface-2）≥ 3:1，選取中的底比軌道「浮起」（深色往亮、淺色＝白）', () => {
    for (const theme of [dark, light]) {
      /* 選取中的 1 px 主色框對軌道、對浮起的底都 ≥ 3（非文字的對比） */
      expect(contrastRatio(theme.accent, theme['surface-2'])).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(theme.accent, theme['surface-raised'])).toBeGreaterThanOrEqual(3);
      /* 九宮格位置的格子底（surface）上也是 */
      expect(contrastRatio(theme.accent, theme.surface)).toBeGreaterThanOrEqual(3);
    }
    /* 深色：surface 比軌道暗（放上去像凹下去），浮起的底要比軌道亮 */
    const lum = (hex: string) => contrastRatio(hex, '#000000');
    expect(lum(dark['surface-raised'])).toBeGreaterThan(lum(dark['surface-2']));
    expect(light['surface-raised']).toBe(light.surface);
  });

  it('按下的切換鈕（PRESSED_CLASS：淡主色底上的主色字）≥ 4.5:1，淡底疊在底色、面板、surface-2 上都是', () => {
    /** rgb(r g b / a) 疊在不透明的底色上 */
    const over = (rgba: string, bg: string) => {
      const m = rgba.match(/rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/);
      expect(m, rgba).toBeTruthy();
      const [r, g, b, a] = (m as RegExpMatchArray).slice(1).map(Number);
      const base = [1, 3, 5].map((i) => Number.parseInt(bg.slice(i, i + 2), 16));
      return `#${[r, g, b]
        .map((v, i) =>
          Math.round(v * a + base[i] * (1 - a))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
    };
    for (const theme of [dark, light]) {
      for (const bg of ['bg', 'surface', 'surface-2']) {
        expect(
          contrastRatio(theme.accent, over(theme['accent-soft'], theme[bg])),
          bg,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('頁首自動儲存膠囊的點對膠囊底（surface-2）≥ 3:1', () => {
    for (const theme of [dark, light]) {
      for (const dot of ['success', 'warning', 'accent', 'text-muted']) {
        expect(contrastRatio(theme[dot], theme['surface-2']), dot).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('主要按鈕的主色陰影只在淺色（深色是看不見的空陰影）', () => {
    expect(dark['shadow-accent']).toBe('0 0 #0000');
    expect(light['shadow-accent']).toMatch(/rgb\(106 76 156 \//);
  });

  it('DESIGN.md 列出的 token 都有定義', () => {
    for (const k of [
      'bg',
      'surface',
      'surface-2',
      'border',
      'text',
      'text-muted',
      'accent',
      'accent-contrast',
      'danger',
      'warning',
      'success',
      'font-ui',
      'font-mono',
      'text-xs',
      'text-xl',
      'space-1',
      'space-8',
      'radius-sm',
      'radius',
      'radius-lg',
      'shadow-1',
      'shadow-2',
      'ease-out',
      'duration-fast',
      'duration',
      /* 2026-12-13 介面質感第一批 */
      'input-bg',
      'surface-active',
      'accent-active',
      'danger-active',
      'shadow-lift',
      'shadow-accent',
      /* 第二批 */
      'surface-raised',
    ]) {
      expect(dark[k], k).toBeTruthy();
    }
  });
});
