// @vitest-environment jsdom
/**
 * Button 的 wrap（2026-12 共用層小修）：預設照舊不換行（固定高度、whitespace-nowrap、不縮）；
 * 打開時放不下就換行（最小高度、上下內距、可以縮）。
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button, buttonClass } from '@/ui';

const classesOf = (name: string) => screen.getByRole('button', { name }).className.split(/\s+/);

describe('Button 的 wrap', () => {
  it('預設：和以前相同的 class（固定高度、不換行、不縮）', () => {
    render(
      <>
        <Button>一般</Button>
        <Button size="sm">小</Button>
        <Button size="lg">大</Button>
      </>,
    );
    expect(classesOf('一般')).toEqual(
      expect.arrayContaining(['h-8', 'whitespace-nowrap', 'shrink-0']),
    );
    expect(classesOf('小')).toContain('h-7');
    expect(classesOf('大')).toContain('h-10');
    for (const n of ['一般', '小', '大']) {
      expect(classesOf(n)).not.toContain('whitespace-normal');
      expect(classesOf(n).some((c) => c.startsWith('min-h-'))).toBe(false);
    }
    /* buttonClass 不給 wrap 時和以前逐字相同 */
    expect(buttonClass('secondary', 'md', 'x')).toBe(
      buttonClass('secondary', 'md', 'x', undefined, false),
    );
  });

  it('wrap：最小高度、上下內距、可以換行與縮，沒有固定高度與 nowrap', () => {
    render(
      <>
        <Button wrap>可以換行</Button>
        <Button wrap size="sm">
          小的可以換行
        </Button>
      </>,
    );
    const c = classesOf('可以換行');
    expect(c).toEqual(expect.arrayContaining(['min-h-8', 'py-1', 'whitespace-normal', 'min-w-0']));
    expect(c).not.toContain('h-8');
    expect(c).not.toContain('whitespace-nowrap');
    expect(c).not.toContain('shrink-0');
    expect(classesOf('小的可以換行')).toEqual(expect.arrayContaining(['min-h-7', 'py-0.5']));
  });
});
