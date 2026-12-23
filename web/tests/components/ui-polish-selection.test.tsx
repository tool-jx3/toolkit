// @vitest-environment jsdom
/**
 * 介面質感第二批（2026-12-13，internal/2026-12-ui-polish.md）：
 * - 選取中改成浮起的按鈕（Segmented、AnchorPicker、AnchorGrid）：不再是實心主色；沒選的有透明框，尺寸不變；
 * - Segmented 的文字選項用粗體的寬度佔位（tk-bold-reserve），文字與無障礙名稱不變；
 * - ItemListEditor 的「編輯中」是切換鈕按下的樣子（Button 的 pressed），不是 primary；
 * - Section 標題 14 px、700（SECTION_TITLE_CLASS），欄位標籤照舊；
 * - 小標 Eyebrow／EYEBROW_CLASS。
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  AnchorPicker,
  Button,
  EYEBROW_CLASS,
  Eyebrow,
  Field,
  PRESSED_CLASS,
  RAISED_SELECTED,
  SECTION_TITLE_CLASS,
  Section,
  Segmented,
  UiProvider,
} from '@/ui';
import { AnchorGrid } from '@/ui/AnchorGrid';
import { ItemListEditor } from '@/ui/ItemListEditor';

const classes = (el: Element) => el.className.split(/\s+/);

describe('浮起的選取', () => {
  it('RAISED_SELECTED：浮起的底、主色框、主色粗體字、淡陰影；沒有實心主色', () => {
    expect(RAISED_SELECTED.split(' ').sort()).toEqual(
      ['bg-surface-raised', 'border-accent', 'font-bold', 'shadow-1', 'text-accent'].sort(),
    );
  });

  it('Segmented：選取中＝data-[state=on]: 的 RAISED_SELECTED，不再是 bg-accent／text-accent-contrast', () => {
    render(
      <Segmented
        aria-label="對齊"
        value="c"
        onValueChange={() => {}}
        options={[
          { value: 'l', label: '靠左' },
          { value: 'c', label: '置中' },
          { value: 'r', label: 'PNG' },
        ]}
      />,
    );
    const on = screen.getByRole('radio', { name: '置中' });
    const off = screen.getByRole('radio', { name: '靠左' });
    expect(on.getAttribute('data-state')).toBe('on');
    const cls = classes(on);
    for (const c of RAISED_SELECTED.split(' ')) expect(cls).toContain(`data-[state=on]:${c}`);
    expect(cls.join(' ')).not.toMatch(/data-\[state=on\]:bg-accent\b|text-accent-contrast/);
    /* 每個選項都有 1 px 的框（沒選的透明）、左右內距少 1 px：外框尺寸和以前（px-2.5、沒有框）一樣 */
    for (const r of [on, off]) {
      expect(classes(r)).toEqual(
        expect.arrayContaining(['border', 'border-transparent', 'px-[9px]']),
      );
      expect(classes(r)).not.toContain('px-2.5');
    }
    /* 沒選的滑鼠移上去才變成一般字色（選取中的維持主色） */
    expect(cls).toContain('not-data-[state=on]:hover:text-fg');
  });

  it('Segmented：文字選項用粗體的寬度佔位，textContent 與無障礙名稱不變；圖示選項照舊', () => {
    render(
      <Segmented
        aria-label="樣式"
        value="b"
        onValueChange={() => {}}
        options={[
          { value: 'b', label: '', ariaLabel: '粗體', icon: <svg /> },
          { value: 'i', label: '斜體' },
        ]}
      />,
    );
    const text = screen.getByRole('radio', { name: '斜體' });
    expect(text.textContent).toBe('斜體');
    const reserve = text.querySelector('.tk-bold-reserve');
    expect(reserve?.getAttribute('data-tk-label')).toBe('斜體');
    expect(reserve?.querySelector('.truncate')?.textContent).toBe('斜體');
    const icon = screen.getByRole('radio', { name: '粗體' });
    expect(icon.querySelector('.tk-bold-reserve')).toBeNull();
  });

  it('AnchorPicker、AnchorGrid：選取中的格子用 RAISED_SELECTED，點是主色', () => {
    const { unmount } = render(
      <Field label="位置">
        <AnchorPicker value="mc" onChange={() => {}} />
      </Field>,
    );
    const picked = screen.getByRole('radio', { checked: true });
    expect(classes(picked)).toEqual(expect.arrayContaining(RAISED_SELECTED.split(' ')));
    expect(classes(picked)).not.toContain('bg-accent');
    expect(classes(picked.querySelector('span') as HTMLElement)).toContain('bg-accent');
    for (const r of screen.getAllByRole('radio', { checked: false })) {
      expect(classes(r)).toContain('border-transparent');
    }
    unmount();

    render(
      <UiProvider>
        <AnchorGrid aria-label="基準點" value="top-left" onValueChange={() => {}} />
      </UiProvider>,
    );
    const grid = screen.getByRole('radio', { checked: true });
    expect(classes(grid)).toEqual(expect.arrayContaining(RAISED_SELECTED.split(' ')));
    expect(classes(grid)).not.toContain('bg-accent');
    expect(classes(grid.querySelector('span') as HTMLElement)).toContain('bg-accent');
  });

  it('Button pressed：切換鈕按下的樣子（淡主色底）＋aria-pressed；不給時和以前一樣', () => {
    render(
      <>
        <Button pressed>按下</Button>
        <Button pressed={false}>沒按下</Button>
        <Button>一般</Button>
      </>,
    );
    const on = screen.getByRole('button', { name: '按下' });
    expect(on.getAttribute('aria-pressed')).toBe('true');
    expect(classes(on).filter((c) => /^bg-/.test(c))).toEqual(['bg-accent-soft']);
    expect(screen.getByRole('button', { name: '沒按下' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
    const plain = screen.getByRole('button', { name: '一般' });
    expect(plain.hasAttribute('aria-pressed')).toBe(false);
    expect(classes(plain)).toContain('bg-surface-2');
  });

  it('Button pressedLook：只有按下的樣子、不加 aria-pressed（開合面板用 aria-expanded）；PRESSED_CLASS 和 pressed 同一組', () => {
    expect(PRESSED_CLASS.split(' ').sort()).toEqual(
      ['bg-accent-soft', 'border-accent', 'text-accent-hover'].sort(),
    );
    render(
      <>
        <Button pressedLook aria-expanded>
          開合
        </Button>
        <Button pressed>切換</Button>
      </>,
    );
    const look = screen.getByRole('button', { name: '開合' });
    expect(look.hasAttribute('aria-pressed')).toBe(false);
    expect(look.getAttribute('aria-expanded')).toBe('true');
    const pressed = screen.getByRole('button', { name: '切換' });
    expect(classes(look).sort()).toEqual(classes(pressed).sort());
    for (const c of PRESSED_CLASS.split(' ')) expect(classes(look)).toContain(c);
  });

  it('ItemListEditor：「編輯中」是切換鈕按下的樣子，不是實心的主要按鈕', () => {
    render(
      <UiProvider>
        <ItemListEditor
          aria-label="角色"
          items={[
            { id: 'a', name: '甲' },
            { id: 'b', name: '乙' },
          ]}
          getId={(it) => it.id}
          getName={(it) => it.name}
          selectedId="a"
          onSelect={() => {}}
          onRename={() => {}}
        />
      </UiProvider>,
    );
    const editing = screen.getByRole('button', { name: '編輯中' });
    expect(editing.getAttribute('aria-pressed')).toBe('true');
    expect(classes(editing)).toContain('bg-accent-soft');
    expect(classes(editing)).not.toContain('bg-accent');
    expect(screen.getByRole('button', { name: '選取' }).getAttribute('aria-pressed')).toBe('false');
  });
});

describe('層次', () => {
  it('Section 標題 14 px、700（可以收合與固定的都是），欄位標籤照舊 13 px、500', () => {
    expect(SECTION_TITLE_CLASS).toBe('text-base font-bold text-fg');
    render(
      <>
        <Section title="外框">
          <Field label="框線">
            <input />
          </Field>
        </Section>
        <Section title="固定" fixed>
          <p>內容</p>
        </Section>
      </>,
    );
    const trigger = screen.getByRole('button', { name: '外框' });
    expect(classes(trigger)).toEqual(expect.arrayContaining(['text-base', 'font-bold']));
    expect(classes(trigger)).not.toContain('font-semibold');
    const fixed = screen.getByRole('heading', { name: '固定' });
    expect(classes(fixed)).toEqual(expect.arrayContaining(['text-base', 'font-bold']));
    const label = screen.getByText('框線');
    expect(classes(label)).toEqual(expect.arrayContaining(['text-sm', 'font-medium']));
  });

  it('小標：12 px、600、字距 0.08 em、主色，不轉大寫', () => {
    render(<Eyebrow>步驟 1／3</Eyebrow>);
    const el = screen.getByText('步驟 1／3');
    expect(el.tagName).toBe('P');
    expect(classes(el)).toEqual(
      expect.arrayContaining(['text-xs', 'font-semibold', 'tracking-[0.08em]', 'text-accent']),
    );
    expect(EYEBROW_CLASS).not.toMatch(/uppercase/);
  });
});
