// @vitest-environment jsdom
/**
 * 介面質感第四批（2026-12-13，internal/2026-12-ui-polish.md）：新的 prop 都是選填，**不給時標記與 class 和改版前（41dd3c0）一樣**。
 * 下面的快照是在改版前的程式上錄的（Section、Tabs、ExportPanel、TemplateGallery、ToolHeader、ProjectMenu）；
 * 改版後不給新 prop 時要逐字相同。
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  ExportPanel,
  ProjectMenu,
  Section,
  Tabs,
  TemplateGallery,
  ToolHeader,
  UiProvider,
} from '@/ui';

/* React、Radix 的 id 跟著 render 的順序變：換成固定的字，只比結構與 class */
const html = (el: Element) =>
  el.innerHTML.replace(/radix-[^"\s]+|«[^»]+»|:r[0-9a-z]+:|_r_[0-9a-z]+_/g, 'ID');

describe('不給新的 prop 時和改版前一樣', () => {
  it('Section（可以收合、有按鈕與說明；收起來；固定的）', () => {
    const { container } = render(
      <div>
        <Section title="尺寸" actions={<button type="button">重設</button>} description="一行說明">
          <p>內容</p>
        </Section>
        <Section title="收起來" defaultOpen={false}>
          <p>內容</p>
        </Section>
        <Section title="固定" fixed>
          <p>內容</p>
        </Section>
      </div>,
    );
    expect(html(container)).toMatchInlineSnapshot(
      `"<div><div data-state="open" class="rounded-lg border border-border bg-surface"><div class="flex items-center gap-2 px-3 py-2"><button type="button" aria-controls="ID" aria-expanded="true" data-state="open" class="group -mx-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-sm px-1 py-0.5 text-left hover:text-accent text-base font-bold text-fg"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right size-4 shrink-0 text-muted transition-transform group-data-[state=open]:rotate-90" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg><span class="truncate">尺寸</span></button><div class="flex shrink-0 items-center gap-1"><button type="button">重設</button></div></div><div data-state="open" id="ID" class="flex flex-col gap-3 px-3 pb-3 data-[state=closed]:hidden" style="transition-duration: 0s; animation-name: none;"><p class="m-0 -mt-1 text-xs text-muted">一行說明</p><p>內容</p></div></div><div data-state="closed" class="rounded-lg border border-border bg-surface"><div class="flex items-center gap-2 px-3 py-2"><button type="button" aria-expanded="false" data-state="closed" class="group -mx-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-sm px-1 py-0.5 text-left hover:text-accent text-base font-bold text-fg"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right size-4 shrink-0 text-muted transition-transform group-data-[state=open]:rotate-90" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg><span class="truncate">收起來</span></button></div><div data-state="closed" id="ID" hidden="" class="flex flex-col gap-3 px-3 pb-3 data-[state=closed]:hidden" style=""></div></div><div data-state="open" class="rounded-lg border border-border bg-surface"><div class="flex items-center gap-2 px-3 py-2"><h3 class="m-0 flex-1 text-base font-bold text-fg">固定</h3></div><div data-state="open" id="ID" class="flex flex-col gap-3 px-3 pb-3 data-[state=closed]:hidden" style="transition-duration: 0s; animation-name: none;"><p>內容</p></div></div></div>"`,
    );
  });

  it('Tabs（有圖示的、停用的）', () => {
    const { container } = render(
      <Tabs
        aria-label="設定分類"
        items={[
          { value: 'a', label: '出題', icon: <svg />, content: <p>A</p> },
          { value: 'b', label: '地點', content: <p>B</p> },
          { value: 'c', label: '地圖', content: <p>C</p>, disabled: true },
        ]}
      />,
    );
    expect(html(container)).toMatchInlineSnapshot(
      `"<div dir="ltr" data-orientation="horizontal" class="flex min-w-0 flex-col"><div role="tablist" aria-orientation="horizontal" aria-label="設定分類" class="flex shrink-0 flex-wrap gap-x-1 border-b border-border" tabindex="0" data-orientation="horizontal" style="outline: none;"><button type="button" role="tab" aria-selected="true" aria-controls="ID" data-state="active" id="ID" class="-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-2.5 py-2 text-sm font-medium text-muted hover:text-fg data-[state=active]:border-accent data-[state=active]:text-fg disabled:opacity-40 [&amp;_svg]:size-4" tabindex="-1" data-orientation="horizontal" data-ID""><span aria-hidden="true" class="inline-flex"><svg></svg></span>出題</button><button type="button" role="tab" aria-selected="false" aria-controls="ID" data-state="inactive" id="ID" class="-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-2.5 py-2 text-sm font-medium text-muted hover:text-fg data-[state=active]:border-accent data-[state=active]:text-fg disabled:opacity-40 [&amp;_svg]:size-4" tabindex="-1" data-orientation="horizontal" data-ID"">地點</button><button type="button" role="tab" aria-selected="false" aria-controls="ID" data-state="inactive" data-disabled="" disabled="" id="ID" class="-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-2.5 py-2 text-sm font-medium text-muted hover:text-fg data-[state=active]:border-accent data-[state=active]:text-fg disabled:opacity-40 [&amp;_svg]:size-4" tabindex="-1" data-orientation="horizontal" data-ID"">地圖</button></div><div data-state="active" data-orientation="horizontal" role="tabpanel" aria-labelledby="ID" id="ID" tabindex="0" class="min-w-0 pt-3 data-[state=inactive]:hidden" style="animation-duration: 0s;"><p>A</p></div><div data-state="inactive" data-orientation="horizontal" role="tabpanel" aria-labelledby="ID" hidden="" id="ID" tabindex="0" class="min-w-0 pt-3 data-[state=inactive]:hidden"></div><div data-state="inactive" data-orientation="horizontal" role="tabpanel" aria-labelledby="ID" hidden="" id="ID" tabindex="0" class="min-w-0 pt-3 data-[state=inactive]:hidden"></div></div>"`,
    );
  });

  it('ExportPanel（兩個格式、有尺寸）', () => {
    const { container } = render(
      <ExportPanel
        formats={[
          { id: 'png', label: 'PNG', description: '靜態圖片' },
          { id: 'gif', label: 'GIF', animated: true, supportsLoop: true },
        ]}
        baseSize={{ width: 640, height: 360 }}
        onExport={async () => ({ blob: new Blob(['x']), fileName: 'a.png', width: 1, height: 1 })}
      />,
    );
    expect(html(container)).toMatchInlineSnapshot(
      `"<section aria-labelledby="ID" class="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-3"><h2 id="ID" class="m-0 text-base font-bold text-fg">匯出</h2><div class="flex flex-col gap-1.5" data-field=""><div class="flex min-w-0 items-center justify-between gap-2"><label id="fID-label" for="fID" class="text-sm font-medium text-fg">格式</label></div><div class="min-w-0"><div dir="ltr" role="radiogroup" aria-labelledby="fID-label" aria-describedby="fID-hint" id="fID" class="rounded-md border border-border bg-surface-2 p-0.5 inline-flex max-w-full flex w-full flex-wrap" style="outline: none;" tabindex="0"><button type="button" data-state="on" role="radio" aria-checked="true" class="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-sm border border-transparent px-[9px] font-medium text-muted transition-[color,background-color,border-color,box-shadow] not-data-[state=on]:hover:text-fg disabled:opacity-40 data-[state=on]:border-accent data-[state=on]:bg-surface-raised data-[state=on]:font-bold data-[state=on]:text-accent data-[state=on]:shadow-1 [&amp;_svg]:size-4 h-7 text-sm flex-[1_0_auto]" tabindex="-1" data-ID""><span class="tk-bold-reserve" data-tk-label="PNG"><span class="truncate">PNG</span></span></button><button type="button" data-state="off" role="radio" aria-checked="false" class="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-sm border border-transparent px-[9px] font-medium text-muted transition-[color,background-color,border-color,box-shadow] not-data-[state=on]:hover:text-fg disabled:opacity-40 data-[state=on]:border-accent data-[state=on]:bg-surface-raised data-[state=on]:font-bold data-[state=on]:text-accent data-[state=on]:shadow-1 [&amp;_svg]:size-4 h-7 text-sm flex-[1_0_auto]" tabindex="-1" data-ID""><span class="tk-bold-reserve" data-tk-label="GIF"><span class="truncate">GIF</span></span></button></div></div><p id="fID-hint" class="m-0 text-xs text-muted">靜態圖片</p></div><div class="grid grid-cols-2 gap-3"><div class="flex flex-col gap-1.5" data-field=""><div class="flex min-w-0 items-center justify-between gap-2"><label id="fID-label" for="fID" class="text-sm font-medium text-fg">尺寸</label></div><div class="min-w-0"><button type="button" role="combobox" aria-expanded="false" aria-autocomplete="none" dir="ltr" data-state="closed" id="fID" aria-labelledby="fID-label" class="inline-flex min-w-0 items-center justify-between gap-2 rounded-md border border-border-strong bg-input px-2.5 text-left text-fg w-full hover:bg-surface-3 disabled:opacity-50 data-placeholder:text-muted h-8 text-sm"><span class="truncate"><span style="pointer-events: none;">100%（640×360）</span></span><span aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down size-4 text-muted" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></span></button></div></div></div><button type="button" class="inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 tk-accent-shadow bg-accent text-accent-contrast hover:bg-accent-hover press:bg-accent-active border border-transparent h-10 px-4 text-base gap-2"><span aria-hidden="true" class="inline-flex [&amp;_svg]:size-4"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-download" aria-hidden="true"><path d="M12 15V3"></path><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><path d="m7 10 5 5 5-5"></path></svg></span>匯出 PNG</button><div aria-live="polite" class="sr-only"></div></section>"`,
    );
  });

  it('TemplateGallery', () => {
    const { container } = render(
      <UiProvider>
        <TemplateGallery
          templates={[
            { id: 'a', name: '範本 A', description: '說明', tags: ['甲'], data: 1 },
            { id: 'b', name: '範本 B', tags: ['乙'], data: 2 },
          ]}
          activeId="a"
          onApply={() => {}}
        />
      </UiProvider>,
    );
    expect(html(container)).toMatchInlineSnapshot(
      `"<div class="flex flex-col gap-3"><div dir="ltr" role="radiogroup" aria-label="範本分類" id="ID" class="rounded-md border border-border bg-surface-2 p-0.5 inline-flex max-w-full" style="outline: none;" tabindex="0"><button type="button" data-state="on" role="radio" aria-checked="true" class="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-sm border border-transparent px-[9px] font-medium text-muted transition-[color,background-color,border-color,box-shadow] not-data-[state=on]:hover:text-fg disabled:opacity-40 data-[state=on]:border-accent data-[state=on]:bg-surface-raised data-[state=on]:font-bold data-[state=on]:text-accent data-[state=on]:shadow-1 [&amp;_svg]:size-4 h-6 text-xs" tabindex="-1" data-ID""><span class="tk-bold-reserve" data-tk-label="全部"><span class="truncate">全部</span></span></button><button type="button" data-state="off" role="radio" aria-checked="false" class="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-sm border border-transparent px-[9px] font-medium text-muted transition-[color,background-color,border-color,box-shadow] not-data-[state=on]:hover:text-fg disabled:opacity-40 data-[state=on]:border-accent data-[state=on]:bg-surface-raised data-[state=on]:font-bold data-[state=on]:text-accent data-[state=on]:shadow-1 [&amp;_svg]:size-4 h-6 text-xs" tabindex="-1" data-ID""><span class="tk-bold-reserve" data-tk-label="甲"><span class="truncate">甲</span></span></button><button type="button" data-state="off" role="radio" aria-checked="false" class="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-sm border border-transparent px-[9px] font-medium text-muted transition-[color,background-color,border-color,box-shadow] not-data-[state=on]:hover:text-fg disabled:opacity-40 data-[state=on]:border-accent data-[state=on]:bg-surface-raised data-[state=on]:font-bold data-[state=on]:text-accent data-[state=on]:shadow-1 [&amp;_svg]:size-4 h-6 text-xs" tabindex="-1" data-ID""><span class="tk-bold-reserve" data-tk-label="乙"><span class="truncate">乙</span></span></button></div><ul aria-label="範本" class="m-0 grid list-none gap-2 p-0 grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]"><li><button type="button" aria-pressed="true" class="flex w-full flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent transition duration-(--duration-fast) not-disabled:hover:shadow-lift motion-safe:not-disabled:hover:-translate-y-px border-accent ring-1 ring-accent"><span class="checker relative flex w-full items-center justify-center overflow-hidden aspect-[4/3]"><span class="absolute top-1 right-1 rounded-full bg-accent p-0.5 text-accent-contrast"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check size-3" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg></span></span><span class="flex flex-col gap-0.5 px-2 py-1.5"><span class="truncate font-medium text-fg text-sm">範本 A</span><span class="line-clamp-2 text-xs text-muted">說明</span></span></button></li><li><button type="button" aria-pressed="false" class="flex w-full flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent transition duration-(--duration-fast) not-disabled:hover:shadow-lift motion-safe:not-disabled:hover:-translate-y-px border-border"><span class="checker relative flex w-full items-center justify-center overflow-hidden aspect-[4/3]"></span><span class="flex flex-col gap-0.5 px-2 py-1.5"><span class="truncate font-medium text-fg text-sm">範本 B</span></span></button></li></ul></div><div role="region" aria-label="通知（F8）" tabindex="-1" style="pointer-events: none;"><ol tabindex="-1" class="pointer-events-none fixed right-0 bottom-0 z-[60] m-0 flex w-full max-w-sm list-none flex-col gap-2 p-4 outline-none"></ol></div>"`,
    );
  });

  it('ToolHeader（在 UiProvider 裡）', () => {
    const a = render(
      <UiProvider>
        <ToolHeader
          toolId="_gallery"
          title="元件展示"
          actions={<button type="button">專案</button>}
          onHelp={() => {}}
        />
      </UiProvider>,
    );
    expect(html(a.container)).toMatchInlineSnapshot(
      `"<header class="z-30 border-b border-border bg-surface lg:sticky lg:top-0"><div class="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 lg:px-4"><a href="../../" title="回到首頁" class="inline-flex shrink-0 items-center gap-1 rounded-sm text-sm text-muted no-underline hover:text-fg"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-left size-4" aria-hidden="true"><path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path></svg>TRPG Toolkit</a><span aria-hidden="true" class="hidden h-4 w-px bg-border sm:block"></span><h1 class="m-0 min-w-0 shrink-0 text-lg font-semibold text-fg">元件展示</h1><div class="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-1"><button type="button">專案</button><button type="button" aria-label="說明" class="inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 bg-transparent text-fg border border-transparent hover:bg-surface-2 press:bg-surface-3 h-8 px-3 text-sm gap-2 size-8 px-0 [&amp;_svg]:size-4" data-state="closed"><span aria-hidden="true" class="inline-flex"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-question-mark lucide-help-circle lucide-circle-help" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><path d="M12 17h.01"></path></svg></span></button><button type="button" aria-label="切換成淺色" class="inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 bg-transparent text-fg border border-transparent hover:bg-surface-2 press:bg-surface-3 h-8 px-3 text-sm gap-2 size-8 px-0 [&amp;_svg]:size-4" data-state="closed"><span aria-hidden="true" class="inline-flex"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg></span></button></div></div></header><div role="region" aria-label="通知（F8）" tabindex="-1" style="pointer-events: none;"><ol tabindex="-1" class="pointer-events-none fixed right-0 bottom-0 z-[60] m-0 flex w-full max-w-sm list-none flex-col gap-2 p-4 outline-none"></ol></div>"`,
    );
  });

  it('ProjectMenu', () => {
    const { container } = render(
      <UiProvider>
        <ProjectMenu
          toolId="_gallery"
          getData={() => ({})}
          onLoad={() => true}
          onReset={() => {}}
        />
      </UiProvider>,
    );
    expect(html(container)).toMatchInlineSnapshot(
      `"<div class="flex items-center gap-2"><span role="status" data-tone="neutral" class="hidden items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-2 py-0.5 text-xs text-muted tabular-nums sm:inline-flex data-compact:gap-0 data-compact:rounded-none data-compact:border-0 data-compact:bg-transparent data-compact:p-0"><span aria-hidden="true" class="size-1.5 shrink-0 rounded-full [[data-compact]>&amp;]:hidden bg-muted"></span>設定會自動儲存</span><button type="button" id="ID" aria-haspopup="menu" aria-expanded="false" data-state="closed" class="inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 bg-surface-2 text-fg border border-border hover:bg-surface-3 hover:border-border-strong press:bg-surface-active h-7 px-2.5 text-xs gap-1.5">專案<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down size-3.5" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button></div><div role="region" aria-label="通知（F8）" tabindex="-1" style="pointer-events: none;"><ol tabindex="-1" class="pointer-events-none fixed right-0 bottom-0 z-[60] m-0 flex w-full max-w-sm list-none flex-col gap-2 p-4 outline-none"></ol></div>"`,
    );
  });
});
