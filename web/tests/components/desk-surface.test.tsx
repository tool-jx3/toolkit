// @vitest-environment jsdom
/**
 * 工作台（2026-12-13 介面質感第三批）：Stage 與 PanZoomViewport 的 surface="desk"。
 * 第五批（2026-12-14）起 Stage 不給 surface 時是工作台；surface="plain" 和以前不給時完全相同（class、背景、沒有多出來的元素）。
 * 工作台時舞台區域是工作台、內容是帶陰影的作品，背景只鋪在作品裡。PanZoomViewport 的預設不變（不給時照舊白底）。
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stage, type StageBackground, type StageSurface, UiProvider } from '@/ui';
import { PanZoomViewport } from '@/ui/PanZoomViewport';

function renderStage(props: { surface?: StageSurface; background?: StageBackground }) {
  render(
    <UiProvider>
      <Stage width={200} height={100} {...props}>
        <div data-testid="c" />
      </Stage>
    </UiProvider>,
  );
  const region = screen.getByRole('region', { name: '預覽' });
  const content = screen.getByTestId('c').parentElement?.parentElement as HTMLElement;
  return { region, content };
}

describe('Stage：surface="desk"', () => {
  it('surface="plain" 和以前不給時相同：舞台區域鋪棋盤格、p-3，內容沒有陰影', () => {
    const { region, content } = renderStage({ surface: 'plain' });
    expect(region.className).toBe(
      'relative flex max-h-[var(--stage-max-h,min(60dvh,560px))] min-h-64 w-full overflow-auto focus-visible:focus-ring p-3 checker',
    );
    expect(content.className).toBe('relative m-auto shrink-0');
    expect(content.hasAttribute('data-stage-sheet')).toBe(false);
    expect(content.hasAttribute('data-stage-background')).toBe(false);
    expect(content.style.boxShadow).toBe('');
  });

  it('不給 surface 時是工作台（第五批起的預設），和 surface="desk" 一樣', () => {
    const def = renderStage({});
    const defRegion = def.region.className;
    const defContent = def.content.className;
    document.body.innerHTML = '';
    const desk = renderStage({ surface: 'desk' });
    expect(defRegion).toBe(desk.region.className);
    expect(defContent).toBe(desk.content.className);
    expect(defRegion.split(' ')).toContain('tk-desk');
    expect(desk.content.hasAttribute('data-stage-sheet')).toBe(true);
  });

  it('surface="plain" 時黑色背景鋪滿舞台區域、backgroundArea="content" 時四周是 bg-surface-2（和以前相同）', () => {
    const dark = renderStage({ surface: 'plain', background: { kind: 'dark' } });
    expect(dark.region.style.background).toMatch(/rgb\(0, 0, 0\)|#000000/);
    expect(dark.content.style.background).toBe('');
    expect(dark.content.style.boxShadow).toBe('');
    document.body.innerHTML = '';
    render(
      <UiProvider>
        <Stage width={200} height={100} surface="plain" backgroundArea="content">
          <div data-testid="c" />
        </Stage>
      </UiProvider>,
    );
    const region = screen.getByRole('region', { name: '預覽' });
    const content = screen.getByTestId('c').parentElement?.parentElement as HTMLElement;
    expect(region.className).toBe(
      'relative flex max-h-[var(--stage-max-h,min(60dvh,560px))] min-h-64 w-full overflow-auto focus-visible:focus-ring p-3 bg-surface-2',
    );
    expect(content.className).toBe('relative m-auto shrink-0 checker');
    expect(content.getAttribute('data-stage-background')).toBe('checker');
    expect(content.hasAttribute('data-stage-sheet')).toBe(false);
  });

  it('工作台：舞台區域是 tk-desk（不鋪背景），內容是 tk-sheet、棋盤格只在內容裡', () => {
    const { region, content } = renderStage({ surface: 'desk' });
    const cls = region.className.split(' ');
    expect(cls).toContain('tk-desk');
    expect(cls).toContain('p-4');
    expect(cls).toContain('sm:p-6');
    expect(cls).not.toContain('checker');
    expect(cls).not.toContain('p-3');
    expect(cls).not.toContain('bg-surface-2');
    expect(content.className.split(' ')).toEqual([
      'relative',
      'm-auto',
      'shrink-0',
      'checker',
      'tk-sheet',
    ]);
    expect(content.getAttribute('data-stage-background')).toBe('checker');
    expect(content.hasAttribute('data-stage-sheet')).toBe(true);
  });

  it('工作台：黑、白的背景在內容上；自訂色的 inset 陰影和作品的陰影寫在一起', () => {
    const dark = renderStage({ surface: 'desk', background: { kind: 'dark' } });
    expect(dark.content.style.background).toMatch(/rgb\(0, 0, 0\)|#000000/);
    expect(dark.region.style.background).toBe('');
    document.body.innerHTML = '';
    const color = renderStage({ surface: 'desk', background: { kind: 'color', color: '#ff0000' } });
    expect(color.content.style.boxShadow).toBe('inset 0 0 0 9999px #ff0000, var(--sheet-shadow)');
  });
});

describe('PanZoomViewport：surface="desk"', () => {
  const world = { x: 0, y: 0, width: 100, height: 50 };

  it('不給時和以前相同：白色的背景、沒有作品的陰影', () => {
    render(<PanZoomViewport world={world} draw={() => {}} />);
    const root = screen.getByTestId('pan-zoom-viewport');
    expect(root.style.background).toMatch(/rgb\(255, 255, 255\)|#ffffff/);
    expect(root.className.split(' ')).not.toContain('tk-desk');
    expect(screen.queryByTestId('pan-zoom-sheet')).toBeNull();
  });

  it('工作台：tk-desk、不用 background；給了 sheet 才有陰影（在畫布底下、不接指標）', () => {
    const { rerender } = render(
      <PanZoomViewport world={world} draw={() => {}} surface="desk" background="#123456" />,
    );
    const root = screen.getByTestId('pan-zoom-viewport');
    expect(root.className.split(' ')).toContain('tk-desk');
    expect(root.style.background).toBe('');
    expect(screen.queryByTestId('pan-zoom-sheet')).toBeNull();
    rerender(<PanZoomViewport world={world} draw={() => {}} surface="desk" sheet={world} />);
    const sheet = screen.getByTestId('pan-zoom-sheet');
    expect(sheet.className.split(' ')).toContain('tk-sheet');
    const layer = sheet.parentElement as HTMLElement;
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.className.split(' ')).toContain('pointer-events-none');
    /* 在可以捲動的盤面（section）之前：照順序畫在畫布底下 */
    const section = root.querySelector('section') as HTMLElement;
    expect(layer.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('沒有 surface 時給了 sheet 也不畫陰影', () => {
    render(<PanZoomViewport world={world} draw={() => {}} sheet={world} />);
    expect(screen.queryByTestId('pan-zoom-sheet')).toBeNull();
  });
});
