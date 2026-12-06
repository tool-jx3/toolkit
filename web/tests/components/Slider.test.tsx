// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Field, NumberInput, Slider } from '@/ui';
import { clampStep } from '@/ui/NumberInput';

function Controlled({
  onChange,
  initial = 50,
}: {
  onChange?: (v: number) => void;
  initial?: number;
}) {
  const [v, setV] = useState(initial);
  return (
    <Field label="字級" hint="說明文字">
      <Slider
        value={v}
        onChange={(n) => {
          setV(n);
          onChange?.(n);
        }}
        min={0}
        max={100}
        step={5}
        unit="px"
      />
    </Field>
  );
}

describe('Slider', () => {
  it('滑桿與數字欄都用 Field 的標籤，滑桿帶單位文字', () => {
    render(<Controlled />);
    const thumb = screen.getByRole('slider', { name: '字級' });
    expect(thumb).toHaveAttribute('aria-valuetext', '50 px');
    expect(thumb).toHaveAttribute('aria-valuenow', '50');
    const input = screen.getByRole('spinbutton', { name: '字級' });
    expect(input).toHaveValue('50');
    expect(input).toHaveAccessibleDescription('說明文字');
    expect(screen.getByText('px')).toBeInTheDocument();
  });

  it('鍵盤操作滑桿：→ 加一個 step、Home 到最小值', () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const thumb = screen.getByRole('slider', { name: '字級' });
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(55);
    fireEvent.keyDown(thumb, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('數字欄：打字即時套用、↑ 加 step、Shift＋↑ 加 10 個 step', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const input = screen.getByRole('spinbutton', { name: '字級' });
    await user.clear(input);
    await user.type(input, '70');
    expect(onChange).toHaveBeenLastCalledWith(70);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '70');
    await user.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenLastCalledWith(75);
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(onChange).toHaveBeenLastCalledWith(25);
  });

  it('數字欄：超出範圍在離開時夾回、Esc 還原', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const input = screen.getByRole('spinbutton', { name: '字級' });
    await user.clear(input);
    await user.type(input, '999');
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(100);
    expect(input).toHaveValue('100');
    await user.clear(input);
    await user.type(input, '12');
    await user.keyboard('{Escape}');
    expect(input).toHaveValue('12');
  });
});

describe('NumberInput', () => {
  it('全形數字與小數位', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <NumberInput
        aria-label="透明度"
        value={0.5}
        onChange={onChange}
        min={0}
        max={1}
        step={0.01}
      />,
    );
    const input = screen.getByRole('spinbutton', { name: '透明度' });
    await user.clear(input);
    await user.type(input, '0.256');
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(0.26);
  });
});

describe('clampStep：取整之後再夾回範圍（2026-12 共用層小修）', () => {
  it('max 不是這個小數位數：不會超過 max，取範圍內最近的合法值', () => {
    /* 以前：先夾到 9.99 再取到 1 位小數 → 10 */
    expect(clampStep(9.99, { max: 9.99, step: 0.1 })).toBe(9.9);
    expect(clampStep(12, { max: 9.99, step: 0.1 })).toBe(9.9);
    expect(clampStep(9.96, { min: 0, max: 9.99, step: 0.1 })).toBe(9.9);
    expect(clampStep(9.94, { min: 0, max: 9.99, step: 0.1 })).toBe(9.9);
    expect(clampStep(9.99, { max: 9.99, step: 1 })).toBe(9);
    /* 浮點數的邊界（4.35 × 100 = 434.99…） */
    expect(clampStep(5, { max: 4.355, precision: 2 })).toBe(4.35);
  });

  it('min 不是這個小數位數：不會低於 min', () => {
    expect(clampStep(0, { min: 0.04, step: 0.1 })).toBe(0.1);
    expect(clampStep(0, { min: 0.05, step: 0.1 })).toBe(0.1);
    expect(clampStep(-3, { min: -2.55, step: 0.1 })).toBe(-2.5);
  });

  it('範圍兩端是這個小數位數：和以前（先夾再取整）相同', () => {
    const old = (v: number, o: { min?: number; max?: number; p: number }) => {
      let x = v;
      if (o.min !== undefined) x = Math.max(o.min, x);
      if (o.max !== undefined) x = Math.min(o.max, x);
      return Number(x.toFixed(o.p));
    };
    const cases: [number, number, number, number][] = [
      [0, 100, 1, 0],
      [0, 1, 0.01, 2],
      [-5, 5, 0.5, 1],
      [1, 800, 1, 0],
      [0.1, 10, 0.1, 1],
    ];
    for (const [min, max, step, p] of cases)
      for (const v of [
        min - 3.3,
        min,
        min + 0.004,
        (min + max) / 2 + 0.0049,
        max - 0.006,
        max,
        max + 0.051,
        max + 7,
      ])
        expect(clampStep(v, { min, max, step })).toBe(old(v, { min, max, p }));
  });

  it('範圍內沒有這個小數位數的值：只夾在範圍內；NaN 照舊', () => {
    expect(clampStep(1, { min: 0.01, max: 0.04, precision: 1 })).toBe(0.04);
    expect(clampStep(0, { min: 0.01, max: 0.04, precision: 1 })).toBe(0.01);
    expect(clampStep(Number.NaN, { min: 0, max: 1 })).toBeNaN();
  });

  it('NumberInput：max 9.99、step 0.1 時 End／離開欄位都不會變成 10', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <NumberInput aria-label="倍率" value={5} onChange={onChange} min={0} max={9.99} step={0.1} />,
    );
    const input = screen.getByRole('spinbutton', { name: '倍率' });
    await user.click(input);
    await user.keyboard('{End}');
    expect(onChange).toHaveBeenLastCalledWith(9.9);
    await user.clear(input);
    await user.type(input, '9.99');
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(9.9);
    await user.click(input);
    await user.keyboard('{ArrowUp}');
    expect(onChange.mock.calls.every(([v]) => v <= 9.99)).toBe(true);
  });

  it('Slider：滑桿拉到底（max 9.99、step 0.1）不會超過 max', () => {
    const onChange = vi.fn();
    render(
      <Slider aria-label="倍率" value={5} onChange={onChange} min={0} max={9.99} step={0.1} />,
    );
    fireEvent.keyDown(screen.getByRole('slider', { name: '倍率' }), { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(9.9);
  });
});
