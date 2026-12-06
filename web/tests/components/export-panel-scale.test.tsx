// @vitest-environment jsdom
/**
 * ExportPanel 換格式時的倍率（2026-12 共用層小修）：PNG 以外不傳倍率（傳 1）的工具，切回 PNG 時倍率不會變成 100%；
 * 一直傳自己存的倍率的工具（social-post 的做法）照舊；尺寸欄藏起來時工具真的改了倍率，照工具的。
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ExportPanel, type ExportSettings, UiProvider } from '@/ui';

const formats = [
  { id: 'png', label: 'PNG', animated: false },
  { id: 'html', label: 'HTML', animated: false },
];

/** pass：'dummy'＝PNG 以外傳 1（以前會出錯的寫法）；'real'＝一直傳存的倍率 */
function Tool({ pass, onWrite }: { pass: 'dummy' | 'real'; onWrite: (s: number) => void }) {
  const [prefs, setPrefs] = useState({ format: 'png', scale: 3 });
  const png = prefs.format === 'png';
  return (
    <UiProvider>
      <button type="button" onClick={() => setPrefs((p) => ({ ...p, scale: 2 }))}>
        重設倍率
      </button>
      <ExportPanel
        formats={formats}
        settings={{
          format: prefs.format,
          fps: 1,
          plays: 0,
          scale: pass === 'dummy' && !png ? 1 : prefs.scale,
          quantize: false,
        }}
        onSettingsChange={(n: ExportSettings) => {
          onWrite(n.scale);
          setPrefs({ format: n.format, scale: n.scale });
        }}
        baseSize={png ? { width: 100, height: 50 } : undefined}
        scaleOptions={[1, 2, 3]}
        onExport={vi.fn()}
      />
    </UiProvider>
  );
}

const size = () => screen.queryByRole('combobox', { name: '尺寸' });

describe('ExportPanel 換格式時的倍率', () => {
  it('PNG 以外傳 1 的工具：切到 HTML 再切回 PNG，倍率還是 300%', async () => {
    const user = userEvent.setup();
    const writes: number[] = [];
    render(<Tool pass="dummy" onWrite={(s) => writes.push(s)} />);
    expect(size()).toHaveTextContent('300%');
    await user.click(screen.getByRole('radio', { name: 'HTML' }));
    expect(size()).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'PNG' }));
    expect(size()).toHaveTextContent('300%（300×150）');
    /* 以前：切回 PNG 時收到 1（100%） */
    expect(writes).toEqual([3, 3]);
  });

  it('一直傳存的倍率的工具：照舊；尺寸欄藏起來時工具改了倍率，切回 PNG 用工具的', async () => {
    const user = userEvent.setup();
    const writes: number[] = [];
    render(<Tool pass="real" onWrite={(s) => writes.push(s)} />);
    await user.click(screen.getByRole('radio', { name: 'HTML' }));
    await user.click(screen.getByRole('button', { name: '重設倍率' }));
    await user.click(screen.getByRole('radio', { name: 'PNG' }));
    expect(size()).toHaveTextContent('200%');
    expect(writes).toEqual([3, 2]);
  });
});
