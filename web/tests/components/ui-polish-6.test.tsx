// @vitest-environment jsdom
/**
 * 介面質感第六批（2026-12-14，internal/2026-12-ui-polish.md 第六批）：選填元件推廣到建議的工具時，共用層多的兩個選填 prop。
 * - `ImageFxExportArea` 的 `headerShortcut`（截圖演出、地圖演出的匯出區）：轉給 ExportPanel，頁首出現「匯出」捷徑；
 * - `StatGrid` 的 `testId`（整組 `<dl>` 的 data-testid；room-zip 首頁的 `room-stats`）。
 * 不給時標記和改版前（d1fa8d9）一樣：下面「不給時」的快照是在改版前的程式上錄的，改版後逐字相同。
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatGrid, ToolHeader, UiProvider } from '@/ui';
import { ImageFxExportArea } from '@/ui/imagefx';
import { exporter } from '../../src/tools/screenshot-fx/exporter';
import { type Frame, type FxState, initialState } from '../../src/tools/screenshot-fx/model';
import { KIT } from '../../src/tools/screenshot-fx/render';
import { APNG_COLORS } from '../../src/tools/screenshot-fx/store';
import { S } from '../../src/tools/screenshot-fx/strings';

/* React、Radix 的 id 換成固定的字；lucide 的 SVG 換成只有 class 的佔位（同 ui-polish-4-defaults） */
const html = (el: Element) =>
  el.innerHTML
    .replace(/radix-[^"\s]+|«[^»]+»|:r[0-9a-z]+:|_r_[0-9a-z]+_/g, 'ID')
    .replace(
      /<svg\b([^>]*)>[\s\S]*?<\/svg>/g,
      (_m, attrs: string) => `<svg class="${/class="([^"]*)"/.exec(attrs)?.[1] ?? ''}"/>`,
    );

/** 元素本身（含它自己的 class）的標記 */
const outer = (el: Element) => {
  const box = document.createElement('div');
  box.append(el.cloneNode(true));
  return html(box);
};

const SETTINGS = { format: 'png', fps: 30, plays: 0, scale: 1, quantize: false } as const;

function Area({ headerShortcut }: { headerShortcut?: boolean }) {
  return (
    <ImageFxExportArea<Frame, FxState>
      s={initialState()}
      image={null}
      kit={KIT}
      exporter={exporter}
      settings={SETTINGS}
      onSettingsChange={() => {}}
      exportRef={null}
      text={S}
      colorOptions={APNG_COLORS}
      {...(headerShortcut === undefined ? {} : { headerShortcut })}
    />
  );
}

describe('不給新的 prop 時和改版前一樣', () => {
  it('StatGrid（沒有 testId）', () => {
    const { container } = render(
      <StatGrid
        items={[
          { label: '素材', value: 3 },
          { label: '總長', value: '8.2', unit: '秒' },
        ]}
        columns={3}
        className="sm:grid-cols-6"
      />,
    );
    expect(html(container)).toMatchInlineSnapshot(
      `"<dl class="m-0 grid gap-1.5 text-center grid-cols-3 sm:grid-cols-6"><div class="min-w-0 rounded-md bg-surface-2 px-2 py-1"><dt class="text-xs text-muted">素材</dt><dd class="m-0 font-semibold tabular-nums">3</dd></div><div class="min-w-0 rounded-md bg-surface-2 px-2 py-1"><dt class="text-xs text-muted">總長</dt><dd class="m-0 font-semibold tabular-nums">8.2<span class="ml-0.5 text-xs font-normal text-muted">秒</span></dd></div></dl>"`,
    );
  });

  it('ImageFxExportArea（沒有 headerShortcut）：匯出區的標記相同、頁首沒有捷徑', () => {
    const { container } = render(
      <UiProvider>
        <ToolHeader toolId="screenshot-fx" title="截圖演出產生器" />
        <Area />
      </UiProvider>,
    );
    expect(screen.queryByRole('button', { name: '前往匯出區' })).toBeNull();
    const section = container.querySelector('section') as HTMLElement;
    expect(outer(section)).toMatchInlineSnapshot(
      `"<section aria-labelledby="ID" class="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-3"><h2 id="ID" class="m-0 text-base font-bold text-fg">匯出</h2><div class="flex flex-col gap-1.5" data-field=""><div class="flex min-w-0 items-center justify-between gap-2"><label id="fID-label" for="fID" class="text-sm font-medium text-fg">格式</label></div><div class="min-w-0"><button type="button" role="combobox" aria-expanded="false" aria-autocomplete="none" dir="ltr" data-state="closed" id="fID" aria-labelledby="fID-label" aria-describedby="fID-hint" class="inline-flex min-w-0 items-center justify-between gap-2 rounded-md border border-border-strong bg-input px-2.5 text-left text-fg w-full hover:bg-surface-3 disabled:opacity-50 data-placeholder:text-muted h-8 text-sm"><span class="truncate"><span style="pointer-events: none;">PNG</span></span><span aria-hidden="true"><svg class="lucide lucide-chevron-down size-4 text-muted"/></span></button></div><p id="fID-hint" class="m-0 text-xs text-muted"><span class="block" data-disabled-format="png">PNG：還沒有圖片，無法匯出。</span><span class="block" data-disabled-format="apng">APNG：還沒有圖片，無法匯出。</span><span class="block" data-disabled-format="video">MP4：還沒有圖片，無法匯出。</span><span class="block" data-disabled-format="steps">逐步公開 ZIP：還沒有圖片，無法匯出。</span><span class="block" data-disabled-format="layers">圖層 ZIP：還沒有圖片，無法匯出。</span><span class="block" data-disabled-format="sequence">連番 PNG ZIP：還沒有圖片，無法匯出。</span></p></div><div class="grid grid-cols-2 gap-3"></div><button type="button" class="inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 tk-accent-shadow bg-accent text-accent-contrast hover:bg-accent-hover press:bg-accent-active border border-transparent h-10 px-4 text-base gap-2" disabled=""><span aria-hidden="true" class="inline-flex [&amp;_svg]:size-4"><svg class="lucide lucide-download"/></span>匯出 PNG</button><div aria-live="polite" class="sr-only"></div></section>"`,
    );
  });
});

describe('第六批的選填 prop', () => {
  it('StatGrid 的 testId 在整組的 dl 上；格子的 testId 照舊在數字上', () => {
    render(
      <StatGrid
        testId="room-stats"
        items={[{ label: '素材', value: 3, testId: 'materials' }]}
        columns={3}
      />,
    );
    expect(screen.getByTestId('room-stats').tagName).toBe('DL');
    expect(screen.getByTestId('materials').tagName).toBe('DD');
  });

  it('ImageFxExportArea 的 headerShortcut：頁首出現「匯出」捷徑，匯出區的標題可以給焦點、外框留頁首的高度', () => {
    const { container } = render(
      <UiProvider>
        <ToolHeader toolId="screenshot-fx" title="截圖演出產生器" />
        <Area headerShortcut />
      </UiProvider>,
    );
    const btn = screen.getByRole('button', { name: '前往匯出區' });
    expect(btn.textContent).toBe('匯出');
    const section = container.querySelector('section') as HTMLElement;
    expect(section.className.split(' ')).toContain('scroll-mt-16');
    const heading = screen.getByRole('heading', { name: '匯出' });
    expect(heading.getAttribute('tabindex')).toBe('-1');
  });

  it('headerShortcut={false} 和不給一樣', () => {
    const a = render(
      <UiProvider>
        <Area headerShortcut={false} />
      </UiProvider>,
    );
    const withFalse = html(a.container);
    a.unmount();
    const b = render(
      <UiProvider>
        <Area />
      </UiProvider>,
    );
    expect(html(b.container)).toBe(withFalse);
  });
});
