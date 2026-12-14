// @vitest-environment jsdom
/**
 * 介面質感第四批（2026-12-13，internal/2026-12-ui-polish.md）：選填的新元件。
 * - Section 的 summary、Tabs 的 steps、Stepper 的號碼圓（StepNumber）、StatGrid；
 * - ExportPanel：沒有像素尺寸的格式（sized: false）、頁首的「匯出」捷徑（headerShortcut → ToolHeader 的按鈕、量頁首的規則）；
 * - ProjectMenu 的 ref（openFile）；TemplateStart。
 * 不給新 prop 時和改版前一樣：ui-polish-4-defaults.test.tsx。
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  ExportPanel,
  ProjectMenu,
  type ProjectMenuHandle,
  Section,
  STEP_NUMBER_STATE,
  StatGrid,
  StepNumber,
  Tabs,
  TemplateStart,
  ToolHeader,
  UiProvider,
} from '@/ui';
import { entryItem, firstControl, fitExportShortcut } from '@/ui/exportShortcut';
import { Stepper } from '@/ui/Stepper';

describe('Section 的 summary', () => {
  it('收起來時顯示在標題按鈕裡（aria-hidden），按鈕的描述指到它、名稱照舊是標題；展開時不顯示', () => {
    render(
      <Section title="尺寸" defaultOpen={false} summary="1280 × 720 px">
        <p>內容</p>
      </Section>,
    );
    const btn = screen.getByRole('button', { name: '尺寸' });
    const sum = btn.querySelector('[data-section-summary]') as HTMLElement;
    expect(sum.textContent).toBe('1280 × 720 px');
    expect(sum.getAttribute('aria-hidden')).toBe('true');
    expect(sum.getAttribute('title')).toBe('1280 × 720 px');
    expect(btn.getAttribute('aria-describedby')).toBe(sum.id);
    expect(sum.className.split(' ')).toEqual(
      expect.arrayContaining(['min-w-0', 'flex-1', 'truncate', 'text-right', 'tabular-nums']),
    );
    fireEvent.click(btn);
    expect(btn.querySelector('[data-section-summary]')).toBeNull();
    expect(btn.hasAttribute('aria-describedby')).toBe(false);
  });

  it('不是字串時用 summaryText 當滑鼠提示；空字串、null、false 不顯示；固定的區塊不顯示', () => {
    const { rerender } = render(
      <Section title="畫布" defaultOpen={false} summary={<b>徽章</b>} summaryText="全文">
        <p />
      </Section>,
    );
    const btn = screen.getByRole('button', { name: '畫布' });
    expect(btn.querySelector('[data-section-summary]')?.getAttribute('title')).toBe('全文');
    for (const v of ['', null, false]) {
      rerender(
        <Section title="畫布" defaultOpen={false} summary={v}>
          <p />
        </Section>,
      );
      expect(btn.querySelector('[data-section-summary]')).toBeNull();
    }
    rerender(
      <Section title="畫布" fixed summary="x">
        <p />
      </Section>,
    );
    expect(document.querySelector('[data-section-summary]')).toBeNull();
  });
});

describe('Tabs 的步驟號碼與 Stepper', () => {
  it('steps：每個分頁前面 1、2、3（aria-hidden，名稱不含號碼）；目前的分頁靠 data-state=active 換成主色；圖示不顯示', () => {
    render(
      <Tabs
        aria-label="步驟"
        steps
        items={[
          { value: 'a', label: '出題', icon: <svg data-testid="icon" />, content: <p /> },
          { value: 'b', label: '地點', content: <p /> },
        ]}
      />,
    );
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.querySelector('[data-step]')?.textContent)).toEqual(['1', '2']);
    expect(screen.getByRole('tab', { name: '出題' })).toBeTruthy();
    expect(screen.queryByTestId('icon')).toBeNull();
    const num = tabs[0].querySelector('[data-step]') as HTMLElement;
    expect(num.getAttribute('aria-hidden')).toBe('true');
    const cls = num.className.split(' ');
    for (const c of STEP_NUMBER_STATE.todo.split(' ')) expect(cls).toContain(c);
    expect(cls).toEqual(
      expect.arrayContaining([
        '[[data-state=active]>&]:border-accent',
        '[[data-state=active]>&]:text-accent',
        '[[data-state=active]>&]:font-bold',
      ]),
    );
    /* 實心主色不在裡面 */
    expect(num.className).not.toMatch(/\bbg-accent\b|text-accent-contrast/);
  });

  it('StepNumber：三種狀態（目前主色框字、完成綠勾、還沒到灰）都沒有實心底', () => {
    const { container } = render(
      <div>
        <StepNumber n={1} state="done" />
        <StepNumber n={2} state="current" />
        <StepNumber n={3} state="todo" />
      </div>,
    );
    const [done, cur, todo] = [...container.querySelectorAll('[data-step-state]')];
    expect(done.querySelector('svg')).not.toBeNull();
    expect(done.className).toContain('border-success');
    expect(cur.textContent).toBe('2');
    expect(cur.className).toContain('border-accent');
    expect(todo.className).toContain('border-border-strong');
    for (const el of [done, cur, todo])
      expect(el.className).not.toMatch(/\bbg-(accent|success)\b|-contrast\b/);
  });

  it('Stepper：目前、完成、還沒到用 StepNumber；完成的念「（已完成）」', () => {
    render(
      <Stepper
        steps={[{ label: '一' }, { label: '二' }, { label: '三' }]}
        value={1}
        onValueChange={() => {}}
      />,
    );
    const states = [...document.querySelectorAll('[data-step-state]')].map((e) =>
      e.getAttribute('data-step-state'),
    );
    expect(states).toEqual(['done', 'current', 'todo']);
    expect(screen.getByRole('button', { name: /一.*已完成/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /二/ }).getAttribute('aria-current')).toBe('step');
  });
});

describe('StatGrid', () => {
  it('dl／dt／dd、數字等寬、單位小字、testid 在數字上；樣子和 world-map 以前的小格一樣', () => {
    const { container } = render(
      <StatGrid
        items={[
          { label: '國・地域', value: 3, testId: 'regions' },
          { label: '總長', value: '8.2', unit: '秒' },
        ]}
      />,
    );
    const dl = container.querySelector('dl') as HTMLElement;
    expect(dl.className.split(' ')).toEqual(
      expect.arrayContaining(['grid', 'grid-cols-2', 'gap-1.5', 'text-center']),
    );
    const cells = [...dl.children];
    expect(cells[0].className).toContain('rounded-md bg-surface-2 px-2 py-1');
    expect(cells[0].querySelector('dt')?.className).toBe('text-xs text-muted');
    const dd = screen.getByTestId('regions');
    expect(dd.tagName).toBe('DD');
    expect(dd.className).toBe('m-0 font-semibold tabular-nums');
    expect(cells[1].querySelector('dd')?.textContent).toBe('8.2秒');
  });
});

describe('ExportPanel：沒有像素尺寸的檔', () => {
  it('sized: false 的格式沒有「尺寸」欄；結果卡只有大小、圖示是文字檔', async () => {
    render(
      <UiProvider>
        <ExportPanel
          formats={[
            { id: 'png', label: 'PNG' },
            { id: 'txt', label: 'TXT', sized: false },
          ]}
          defaultSettings={{ format: 'txt' }}
          baseSize={{ width: 64, height: 36 }}
          onExport={async () => ({
            blob: new Blob(['abc'], { type: 'text/plain' }),
            fileName: 'a.txt',
          })}
        />
      </UiProvider>,
    );
    expect(screen.queryByText('尺寸')).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '匯出 TXT' }));
    });
    const card = await screen.findByTestId('export-result');
    expect([...card.querySelectorAll('dt')].map((d) => d.textContent)).toEqual(['大小']);
    expect(card.querySelector('svg.lucide-file-text')).not.toBeNull();
  });

  it('有像素尺寸的格式照舊（尺寸欄、結果卡的尺寸）', async () => {
    render(
      <UiProvider>
        <ExportPanel
          formats={[{ id: 'png', label: 'PNG' }]}
          baseSize={{ width: 64, height: 36 }}
          onExport={async () => ({
            blob: new Blob(['x'], { type: 'application/octet-stream' }),
            fileName: 'a.png',
            width: 64,
            height: 36,
          })}
        />
      </UiProvider>,
    );
    expect(screen.getByText('尺寸')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '匯出 PNG' }));
    });
    const card = await screen.findByTestId('export-result');
    expect([...card.querySelectorAll('dt')].map((d) => d.textContent)).toEqual(['大小', '尺寸']);
  });
});

describe('頁首的「匯出」捷徑', () => {
  function Page({ shortcut }: { shortcut: boolean }) {
    return (
      <UiProvider>
        <ToolHeader toolId="_gallery" title="元件展示" />
        <ExportPanel
          headerShortcut={shortcut}
          formats={[{ id: 'png', label: 'PNG' }]}
          onExport={async () => ({ blob: new Blob(['x']), fileName: 'a.png', width: 1, height: 1 })}
        />
      </UiProvider>
    );
  }

  it('登記了才出現（一般按鈕，不是實心主色）；名稱「前往匯出區」；拿掉登記就不見；標題可以給焦點', () => {
    const { rerender } = render(<Page shortcut={false} />);
    expect(screen.queryByRole('button', { name: '前往匯出區' })).toBeNull();
    expect(screen.getByRole('heading', { name: '匯出' }).hasAttribute('tabindex')).toBe(false);
    rerender(<Page shortcut />);
    const btn = screen.getByRole('button', { name: '前往匯出區' });
    expect(btn.textContent).toBe('匯出');
    expect(btn.className).not.toMatch(/\bbg-accent\b/);
    expect(btn.closest('header')).not.toBeNull();
    expect(screen.getByRole('heading', { name: '匯出' }).getAttribute('tabindex')).toBe('-1');
    expect(screen.getByRole('region', { name: '匯出' }).className).toContain('scroll-mt-16');
    rerender(<Page shortcut={false} />);
    expect(screen.queryByRole('button', { name: '前往匯出區' })).toBeNull();
  });

  for (const reduce of [true, false])
    it(`按了先捲動（${reduce ? '減少動態時直接跳過去' : '平滑捲動'}），再把焦點放在「格式」選中的那一項（preventScroll，不讓 Radix 的選項組自己跳過去）`, () => {
      const calls: string[] = [];
      const orig = HTMLElement.prototype.scrollIntoView;
      HTMLElement.prototype.scrollIntoView = (o) => {
        calls.push(`scroll:${JSON.stringify(o)}`);
      };
      const origFocus = HTMLElement.prototype.focus;
      HTMLElement.prototype.focus = function (o) {
        calls.push(
          `focus:${this.getAttribute('role') ?? this.tagName}:${JSON.stringify(o ?? null)}`,
        );
        origFocus.call(this, o);
      };
      window.matchMedia = ((q: string) => ({
        matches: reduce && q.includes('reduce'),
        media: q,
        addEventListener() {},
        removeEventListener() {},
      })) as unknown as typeof window.matchMedia;
      /* jsdom 沒有版面：讓每個元素都「看得到」 */
      const rects = vi
        .spyOn(Element.prototype, 'getClientRects')
        .mockReturnValue([{}] as unknown as DOMRectList);
      render(<Page shortcut />);
      calls.length = 0;
      fireEvent.click(screen.getByRole('button', { name: '前往匯出區' }));
      expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'PNG' }));
      expect(calls).toEqual([
        `scroll:${JSON.stringify({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })}`,
        'focus:radio:{"preventScroll":true}',
      ]);
      rects.mockRestore();
      HTMLElement.prototype.scrollIntoView = orig;
      HTMLElement.prototype.focus = origFocus;
    });

  it('entryItem：選項組換成選中的那一項（沒有選中時第一個能用的），其他元素照原樣', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div role="radiogroup" tabindex="0"><button role="radio" tabindex="-1" disabled>a</button><button role="radio" tabindex="-1" aria-checked="false" id="b">b</button><button role="radio" tabindex="-1" aria-checked="true" id="c">c</button></div><button id="d">d</button>';
    const rects = vi
      .spyOn(Element.prototype, 'getClientRects')
      .mockReturnValue([{}] as unknown as DOMRectList);
    const group = root.querySelector<HTMLElement>('[role=radiogroup]') as HTMLElement;
    expect(entryItem(group).id).toBe('c');
    expect(firstControl(root)?.id).toBe('c');
    group.querySelector('#c')?.setAttribute('aria-checked', 'false');
    expect(entryItem(group).id).toBe('b');
    const d = root.querySelector<HTMLElement>('#d') as HTMLElement;
    expect(entryItem(d)).toBe(d);
    rects.mockRestore();
  });

  it('firstControl：跳過停用的、tabindex=-1 的、看不到的；都沒有時 null', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<button disabled>a</button><button tabindex="-1">b</button><input aria-disabled="true"><button id="ok">c</button>';
    const rects = vi
      .spyOn(Element.prototype, 'getClientRects')
      .mockReturnValue([{}] as unknown as DOMRectList);
    expect(firstControl(root)?.id).toBe('ok');
    root.querySelector('#ok')?.setAttribute('disabled', '');
    expect(firstControl(root)).toBeNull();
    rects.mockRestore();
  });

  /** 假的頁首：高度與寬度照按鈕與膠囊的樣子算 */
  function fakeHeader(o: { full: number; icon: number; pill: number; wideIcon?: boolean }) {
    const header = document.createElement('header');
    const pill = document.createElement('span');
    pill.setAttribute('role', 'status');
    pill.setAttribute('data-tone', 'success');
    const btn = document.createElement('button');
    header.append(pill, btn);
    document.body.append(header);
    const base = 49;
    header.getBoundingClientRect = () => {
      const fit = btn.getAttribute('data-fit');
      const compact = pill.hasAttribute('data-compact');
      const extra =
        (fit === 'full' ? o.full : fit === 'icon' ? o.icon : 0) + (compact ? 0 : o.pill);
      return { height: base + extra } as DOMRect;
    };
    Object.defineProperty(header, 'scrollWidth', {
      get: () => (btn.getAttribute('data-fit') === 'icon' && o.wideIcon ? 330 : 320),
    });
    return { header, pill, btn };
  }

  it('fitExportShortcut：放得下用完整的；完整的會變高時只有圖示；都會變高或橫向凸出時不顯示；最後替膠囊選一次', () => {
    let h = fakeHeader({ full: 0, icon: 0, pill: 0 });
    expect(fitExportShortcut(h.btn)).toBe('full');
    expect(h.pill.hasAttribute('data-compact')).toBe(false);
    h.header.remove();
    h = fakeHeader({ full: 30, icon: 0, pill: 0 });
    expect(fitExportShortcut(h.btn)).toBe('icon');
    h.header.remove();
    h = fakeHeader({ full: 30, icon: 30, pill: 0 });
    expect(fitExportShortcut(h.btn)).toBe('hidden');
    expect(h.btn.getAttribute('data-fit')).toBe('hidden');
    h.header.remove();
    h = fakeHeader({ full: 30, icon: 0, pill: 0, wideIcon: true });
    expect(fitExportShortcut(h.btn)).toBe('hidden');
    h.header.remove();
    /* 膠囊會讓頁首變高：按鈕照樣放（量的時候膠囊當成一行字），膠囊變一行字 */
    h = fakeHeader({ full: 0, icon: 0, pill: 30 });
    expect(fitExportShortcut(h.btn)).toBe('full');
    expect(h.pill.hasAttribute('data-compact')).toBe(true);
    h.header.remove();
  });
});

describe('ProjectMenu 的 ref', () => {
  it('openFile 和選單的「開啟專案檔…」一樣打開選檔', async () => {
    const clicks: string[] = [];
    const orig = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () {
      clicks.push(this.accept);
    };
    function T() {
      const ref = useRef<ProjectMenuHandle>(null);
      return (
        <UiProvider>
          <ProjectMenu
            ref={ref}
            toolId="_gallery"
            getData={() => ({})}
            onLoad={() => true}
            onReset={() => {}}
          />
          <button type="button" onClick={() => ref.current?.openFile()}>
            從外面開
          </button>
        </UiProvider>
      );
    }
    render(<T />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '從外面開' }));
    });
    expect(clicks).toEqual(['.json,application/json']);
    HTMLInputElement.prototype.click = orig;
  });
});

describe('TemplateStart', () => {
  it('問句標題（區塊的名稱）、小標、步驟路徑（第一步是目前的）、上次的作業、範本卡（不確認就套用）、空白開始、開啟專案檔', () => {
    const apply = vi.fn();
    const blank = vi.fn();
    const openFile = vi.fn();
    const resume = vi.fn();
    function T() {
      const [show, setShow] = useState(true);
      return (
        <UiProvider>
          <TemplateStart
            eyebrow="工具名"
            title="要做什麼？"
            lead="一句說明"
            steps={['選範本', '調整', '匯出']}
            templates={[{ id: 'a', name: '範本 A', data: 1 }]}
            onApply={apply}
            blank={{ onSelect: blank }}
            onOpenFile={openFile}
            resume={
              show ? { savedAt: new Date(2026, 11, 13, 9, 5).getTime(), onResume: resume } : null
            }
          />
          <button type="button" onClick={() => setShow(false)}>
            沒有上次的作業
          </button>
        </UiProvider>
      );
    }
    render(<T />);
    const region = screen.getByRole('region', { name: '要做什麼？' });
    const r = within(region);
    expect(r.getByText('工具名')).toBeTruthy();
    const steps = r.getByRole('list', { name: '步驟' });
    expect([...steps.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
      '1選範本',
      '2調整',
      '3匯出',
    ]);
    expect(steps.querySelector('li span[aria-hidden]')?.className).toContain('border-accent');
    expect(r.getByText('（12/13 09:05 重設之前）')).toBeTruthy();
    fireEvent.click(r.getByRole('button', { name: '回到上次的作業' }));
    expect(resume).toHaveBeenCalled();
    fireEvent.click(r.getByRole('button', { name: /範本 A/ }));
    expect(apply).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    fireEvent.click(r.getByRole('button', { name: '空白開始' }));
    expect(blank).toHaveBeenCalled();
    fireEvent.click(r.getByRole('button', { name: '開啟專案檔…' }));
    expect(openFile).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '沒有上次的作業' }));
    expect(r.queryByRole('button', { name: '回到上次的作業' })).toBeNull();
  });
});
