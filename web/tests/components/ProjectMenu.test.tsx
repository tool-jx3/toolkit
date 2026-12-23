// @vitest-environment jsdom
/**
 * ProjectMenu 的選項：完整存檔檔名、開啟前不確認、結果改用 onNotify（工具寫進自己的狀態列）、重設的文字。
 * 不給這些選項時維持原本的行為（日期檔名、確認、toast）。
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPendingWork, PENDING_STALLED_NOTICE, serializeProject } from '@/core/storage';
import { ProjectMenu, type ProjectNotice, UiProvider } from '@/ui';

const files = vi.hoisted(() => ({
  downloadText: vi.fn(),
  pickFiles: vi.fn<(options?: { accept?: string }) => Promise<File[]>>(async () => []),
}));

vi.mock('@/core/files', async (orig) => ({
  ...(await orig<typeof import('@/core/files')>()),
  downloadText: files.downloadText,
  pickFiles: files.pickFiles,
}));

afterEach(() => {
  files.downloadText.mockReset();
  files.pickFiles.mockReset();
});

const file = (name: string, text: string) => new File([text], name, { type: 'application/json' });

async function openMenu() {
  await userEvent.click(screen.getByRole('button', { name: '專案' }));
}

describe('ProjectMenu', () => {
  it('預設：日期檔名、開啟前確認、用 toast 通知', async () => {
    const onLoad = vi.fn();
    render(
      <UiProvider>
        <ProjectMenu toolId="demo" getData={() => ({ a: 1 })} onLoad={onLoad} onReset={() => {}} />
      </UiProvider>,
    );
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /存成專案檔/ }));
    expect(files.downloadText.mock.calls[0][1]).toMatch(/^demo_\d{8}\.json$/);
    files.pickFiles.mockResolvedValueOnce([file('x.json', serializeProject('demo', 1, { a: 2 }))]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog.textContent).toContain('x.json');
  });

  it('saveFileName、confirmOpen={false}、onNotify、resetText', async () => {
    const notices: ProjectNotice[] = [];
    const onLoad = vi.fn();
    const onReset = vi.fn();
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({ a: 1 })}
          onLoad={onLoad}
          onReset={onReset}
          saveFileName={() => 'my.demo.json'}
          confirmOpen={false}
          onNotify={(n) => notices.push(n)}
          resetText={{ label: '全部重來…', title: '全部重來？', description: '會清空復原紀錄。' }}
        />
      </UiProvider>,
    );
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /存成專案檔/ }));
    expect(files.downloadText.mock.calls[0][1]).toBe('my.demo.json');
    expect(notices.at(-1)).toEqual({ kind: 'saved', tone: 'success', fileName: 'my.demo.json' });

    files.pickFiles.mockResolvedValueOnce([file('ok.json', serializeProject('demo', 1, { a: 2 }))]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() =>
      expect(onLoad).toHaveBeenCalledWith(
        { a: 2 },
        expect.anything(),
        expect.anything(),
        expect.anything(),
      ),
    );
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(notices.at(-1)).toEqual({ kind: 'opened', tone: 'success', fileName: 'ok.json' });

    files.pickFiles.mockResolvedValueOnce([file('bad.json', '{ nope')]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(notices.at(-1)?.kind).toBe('open-failed'));
    expect(notices.at(-1)?.message).toContain('JSON');

    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: '全部重來…' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog.textContent).toContain('會清空復原紀錄。');
    await userEvent.click(screen.getByRole('button', { name: '重設' }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(notices.at(-1)).toEqual({ kind: 'reset', tone: 'info' });
  });

  it('resetDisabled 停用重設項目、statusText 取代自動存檔文字（height-board 新增）', async () => {
    const onReset = vi.fn();
    const { rerender } = render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={() => {}}
          onReset={onReset}
          savedAt={Date.now()}
          resetDisabled
          resetText={{ label: '全部刪除…' }}
          statusText="自動儲存無法使用"
        />
      </UiProvider>,
    );
    expect(screen.getByText('自動儲存無法使用')).toBeTruthy();
    await openMenu();
    const item = screen.getByRole('menuitem', { name: '全部刪除…' });
    expect(item.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(item);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(onReset).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    rerender(
      <UiProvider>
        <ProjectMenu toolId="demo" getData={() => ({})} onLoad={() => {}} onReset={onReset} />
      </UiProvider>,
    );
    expect(screen.getByText('設定會自動儲存')).toBeTruthy();
    await openMenu();
    expect(
      screen.getByRole('menuitem', { name: '重設…' }).getAttribute('aria-disabled'),
    ).toBeNull();
  });

  it('openDisabled 停用「開啟專案檔…」：不開選檔視窗；不給時照常（music-frame 新增）', async () => {
    const onLoad = vi.fn();
    const { rerender } = render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={onLoad}
          onReset={() => {}}
          openDisabled
        />
      </UiProvider>,
    );
    await openMenu();
    const item = screen.getByRole('menuitem', { name: /開啟專案檔/ });
    expect(item.getAttribute('aria-disabled')).toBe('true');
    expect(
      screen.getByRole('menuitem', { name: /存成專案檔/ }).getAttribute('aria-disabled'),
    ).toBeNull();
    await userEvent.click(item);
    expect(files.pickFiles).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    rerender(
      <UiProvider>
        <ProjectMenu toolId="demo" getData={() => ({})} onLoad={onLoad} onReset={() => {}} />
      </UiProvider>,
    );
    files.pickFiles.mockResolvedValueOnce([]);
    await openMenu();
    const enabled = screen.getByRole('menuitem', { name: /開啟專案檔/ });
    expect(enabled.getAttribute('aria-disabled')).toBeNull();
    await userEvent.click(enabled);
    expect(files.pickFiles).toHaveBeenCalledTimes(1);
  });

  it('onForeignFile：不是本工具的專案檔時先交給工具；工具處理了就不顯示錯誤（floor-plan 新增）', async () => {
    const notices: ProjectNotice[] = [];
    const onLoad = vi.fn();
    const onForeignFile = vi.fn(async (_file: File, bytes: Uint8Array) =>
      new TextDecoder().decode(bytes).includes('legacy'),
    );
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={onLoad}
          onReset={() => {}}
          confirmOpen={false}
          onNotify={(n) => notices.push(n)}
          onForeignFile={onForeignFile}
          openAccept=".json,.legacy"
        />
      </UiProvider>,
    );
    /* 工具認得的檔案：交給工具，ProjectMenu 不通知、不呼叫 onLoad */
    const legacy = file('old.legacy', '{"app":"legacy","floors":[]}');
    files.pickFiles.mockResolvedValueOnce([legacy]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(onForeignFile).toHaveBeenCalledTimes(1));
    expect(files.pickFiles.mock.calls[0][0]).toMatchObject({ accept: '.json,.legacy' });
    const [f, bytes, error] = onForeignFile.mock.calls[0] as unknown as [File, Uint8Array, Error];
    expect(f).toBe(legacy);
    expect(new TextDecoder().decode(bytes)).toContain('legacy');
    expect(error.message).toBe('這不是 TRPG Toolkit 的專案檔。');
    expect(onLoad).not.toHaveBeenCalled();
    expect(notices).toEqual([]);
    /* 工具也不認得：照常顯示共用的錯誤 */
    files.pickFiles.mockResolvedValueOnce([file('bad.json', '{ nope')]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(notices.at(-1)?.kind).toBe('open-failed'));
    expect(onForeignFile).toHaveBeenCalledTimes(2);
    expect(notices.at(-1)?.message).toBe('這不是有效的專案檔（JSON 格式錯誤）。');
    /* 本工具的專案檔：不經過 onForeignFile */
    files.pickFiles.mockResolvedValueOnce([file('ok.json', serializeProject('demo', 1, { a: 2 }))]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    expect(onForeignFile).toHaveBeenCalledTimes(2);
    expect(notices.at(-1)).toEqual({ kind: 'opened', tone: 'success', fileName: 'ok.json' });
  });

  it('onForeignFile 丟出的錯誤照原文顯示；不給 onForeignFile 時別的工具的專案檔照舊是錯誤', async () => {
    const notices: ProjectNotice[] = [];
    const other = () => file('other.json', serializeProject('other', 1, {}));
    const { rerender } = render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={() => {}}
          onReset={() => {}}
          confirmOpen={false}
          onNotify={(n) => notices.push(n)}
          onForeignFile={() => {
            throw new Error('原作的檔案壞掉了。');
          }}
        />
      </UiProvider>,
    );
    files.pickFiles.mockResolvedValueOnce([other()]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(notices.at(-1)?.kind).toBe('open-failed'));
    expect(notices.at(-1)?.message).toBe('原作的檔案壞掉了。');
    rerender(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={() => {}}
          onReset={() => {}}
          confirmOpen={false}
          onNotify={(n) => notices.push(n)}
        />
      </UiProvider>,
    );
    files.pickFiles.mockResolvedValueOnce([other()]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(notices).toHaveLength(2));
    expect(notices[1].message).toBe('這是其他工具（other）的專案檔，無法在這裡開啟。');
    expect(files.pickFiles.mock.calls[1][0]).toMatchObject({ accept: '.json,application/json' });
  });

  it('較新版本的專案檔：確認之前就不開、說明（共用的文字），不交給 onForeignFile、不呼叫 onLoad（2026-12）', async () => {
    const onLoad = vi.fn();
    const onForeignFile = vi.fn(async () => true);
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          version={2}
          getData={() => ({})}
          onLoad={onLoad}
          onReset={() => {}}
          onForeignFile={onForeignFile}
        />
      </UiProvider>,
    );
    files.pickFiles.mockResolvedValueOnce([
      file('new.json', serializeProject('demo', 3, { a: 1 })),
    ]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    expect(await screen.findByText('無法開啟專案檔')).toBeTruthy();
    expect(
      screen.getByText('這是較新版本的網站存的專案檔，請重新整理頁面或用最新版開啟。'),
    ).toBeTruthy();
    /* 沒有問「開啟專案檔？」 */
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(onLoad).not.toHaveBeenCalled();
    expect(onForeignFile).not.toHaveBeenCalled();
    /* 同版本：照常確認、開啟 */
    files.pickFiles.mockResolvedValueOnce([
      file('same.json', serializeProject('demo', 2, { a: 2 })),
    ]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: '開啟' }));
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    expect(onLoad.mock.calls[0][0]).toEqual({ a: 2 });
  });

  it('maxVersion／newerMessage：工具自己的說明、能讀到比存的版本新；null＝不檢查（交給 onLoad）', async () => {
    const notices: ProjectNotice[] = [];
    const onLoad = vi.fn();
    const menu = (props: { maxVersion?: number | null; newerMessage?: string }) => (
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={onLoad}
          onReset={() => {}}
          confirmOpen={false}
          onNotify={(n) => notices.push(n)}
          {...props}
        />
      </UiProvider>
    );
    const v3 = () => file('v3.json', serializeProject('demo', 3, { a: 3 }));
    /* 預設的 version（1）就是上限 */
    const { rerender } = render(menu({ newerMessage: '這個專案檔是較新版本的工具存的。' }));
    files.pickFiles.mockResolvedValueOnce([v3()]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(notices.at(-1)?.kind).toBe('open-failed'));
    expect(notices.at(-1)).toEqual({
      kind: 'open-failed',
      tone: 'danger',
      fileName: 'v3.json',
      message: '這個專案檔是較新版本的工具存的。',
    });
    expect(onLoad).not.toHaveBeenCalled();
    /* maxVersion 3：開得了 */
    rerender(menu({ maxVersion: 3 }));
    files.pickFiles.mockResolvedValueOnce([v3()]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    /* null：不檢查，版本交給 onLoad */
    rerender(menu({ maxVersion: null }));
    files.pickFiles.mockResolvedValueOnce([file('v9.json', serializeProject('demo', 9, { a: 9 }))]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(2));
    expect(onLoad.mock.calls[1][1]).toMatchObject({ version: 9 });
  });

  it('onLoad 丟出的錯誤照原文顯示（不是「專案檔的內容無法使用」）', async () => {
    const notices: ProjectNotice[] = [];
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={() => {
            throw new Error('匯出中，請等匯出完成或取消後再操作。');
          }}
          onReset={() => {}}
          confirmOpen={false}
          onNotify={(n) => notices.push(n)}
        />
      </UiProvider>,
    );
    files.pickFiles.mockResolvedValueOnce([file('ok.json', serializeProject('demo', 1, { a: 2 }))]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(notices.at(-1)?.kind).toBe('open-failed'));
    expect(notices.at(-1)?.message).toBe('匯出中，請等匯出完成或取消後再操作。');
  });

  it('onLoad 回傳 warnings：和「已開啟專案檔」合成一則警告色的通知；onNotify 收到 tone warning 與 warnings（圖片資產稽核）', async () => {
    const warn = '專案檔裡的圖片存不進這個瀏覽器，重新整理之後就不見了。';
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={async () => ({ warnings: [warn, null, ''] })}
          onReset={() => {}}
          confirmOpen={false}
        />
      </UiProvider>,
    );
    files.pickFiles.mockResolvedValueOnce([file('pics.json', serializeProject('demo', 1, {}))]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    const title = await screen.findByText('已開啟專案檔');
    const item = title.closest('li') as HTMLElement;
    expect(item.textContent).toContain('pics.json');
    expect(item.textContent).toContain(warn);
    expect(item.className).toContain('border-warning');
    expect(screen.getAllByText(/已開啟專案檔/)).toHaveLength(1);
  });

  it('onLoad 回傳 warnings 且給了 onNotify：opened 的通知帶 warnings；沒有提醒時照舊（不帶 warnings）', async () => {
    const notices: ProjectNotice[] = [];
    let warnings: string[] = ['圖片存不進這個瀏覽器。'];
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={() => ({ warnings })}
          onReset={() => {}}
          confirmOpen={false}
          onNotify={(n) => notices.push(n)}
        />
      </UiProvider>,
    );
    files.pickFiles.mockResolvedValueOnce([file('a.json', serializeProject('demo', 1, {}))]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(notices).toHaveLength(1));
    expect(notices[0]).toEqual({
      kind: 'opened',
      tone: 'warning',
      fileName: 'a.json',
      warnings: ['圖片存不進這個瀏覽器。'],
    });
    warnings = [];
    files.pickFiles.mockResolvedValueOnce([file('b.json', serializeProject('demo', 1, {}))]);
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /開啟專案檔/ }));
    await waitFor(() => expect(notices).toHaveLength(2));
    expect(notices[1]).toStrictEqual({ kind: 'opened', tone: 'success', fileName: 'b.json' });
  });
  it('pending：存檔前先等背景工作（「準備專案檔中…」、等完才讀 getData／beforeSave）；沒有工作時不等；工作失敗也照存（2026-12-09）', async () => {
    const pending = createPendingWork();
    let value = 'old';
    const getData = vi.fn(() => ({ value }));
    const beforeSave = vi.fn(() => (value === '' ? '還沒有內容' : null));
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={getData}
          beforeSave={beforeSave}
          onLoad={() => {}}
          onReset={() => {}}
          pending={pending}
        />
      </UiProvider>,
    );
    /* 沒有工作：和以前一樣，馬上存 */
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /存成專案檔/ }));
    await waitFor(() => expect(files.downloadText).toHaveBeenCalledTimes(1));
    expect(JSON.parse(files.downloadText.mock.calls[0][0] as string).data).toEqual({
      value: 'old',
    });
    /* 有工作：等它寫完內容才存（等的時候顯示「準備專案檔中…」、選單鈕停用） */
    let finish: () => void = () => {};
    void pending.track(
      new Promise<void>((resolve) => {
        finish = () => {
          value = 'new';
          resolve();
        };
      }),
    );
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /存成專案檔/ }));
    expect(await screen.findByText('準備專案檔中…')).toBeTruthy();
    expect(screen.getByRole('button', { name: '專案' }).hasAttribute('disabled')).toBe(true);
    expect(files.downloadText).toHaveBeenCalledTimes(1);
    expect(beforeSave).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(files.downloadText).toHaveBeenCalledTimes(2));
    expect(JSON.parse(files.downloadText.mock.calls[1][0] as string).data).toEqual({
      value: 'new',
    });
    expect(screen.queryByText('準備專案檔中…')).toBeNull();
    /* 工作失敗：不卡住，照樣存 */
    void pending.track(Promise.reject(new Error('存不進去'))).catch(() => {});
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /存成專案檔/ }));
    await waitFor(() => expect(files.downloadText).toHaveBeenCalledTimes(3));
  });
  it('pending 等到上限還沒好：照存，跳「有圖片還沒存好」的提示（驗證後追加）', async () => {
    const pending = createPendingWork({ timeoutMs: 60 });
    void pending.track(new Promise(() => {}));
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({ a: 1 })}
          onLoad={() => {}}
          onReset={() => {}}
          pending={pending}
        />
      </UiProvider>,
    );
    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: /存成專案檔/ }));
    await waitFor(() => expect(files.downloadText).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('有圖片還沒存好')).toBeTruthy();
    // 用整句比對：Radix 的通知出現後約 1 秒，另外放一份「通知 標題 說明」給螢幕閱讀器，部分比對會同時對到兩個
    expect(screen.getByText(PENDING_STALLED_NOTICE.description)).toBeTruthy();
    expect(screen.getByRole('button', { name: '專案' }).hasAttribute('disabled')).toBe(false);
  });

  it('自動存檔狀態用等寬數字（時間變了，左邊的按鈕不跟著移；2026-12-10）', () => {
    render(
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={() => {}}
          onReset={() => {}}
          savedAt={Date.UTC(2026, 11, 10, 3, 11)}
        />
      </UiProvider>,
    );
    const status = screen.getByText(/^已自動儲存（\d\d:\d\d）$/);
    expect(status.getAttribute('role')).toBe('status');
    expect(status.className.split(' ')).toContain('tabular-nums');
  });

  it('自動存檔狀態是「點＋短字」的膠囊：字照舊，點的顏色是狀態（2026-12-13 介面質感第二批）', () => {
    const menu = (props: Partial<Parameters<typeof ProjectMenu>[0]>) => (
      <UiProvider>
        <ProjectMenu
          toolId="demo"
          getData={() => ({})}
          onLoad={() => {}}
          onReset={() => {}}
          {...props}
        />
      </UiProvider>
    );
    const dot = (status: HTMLElement) => status.querySelector('[aria-hidden]') as HTMLElement;
    const { rerender } = render(menu({}));
    let status = screen.getByRole('status');
    /* 字和以前一樣（點是空的、aria-hidden，不改文字也不改螢幕閱讀器念的） */
    expect(status.textContent).toBe('設定會自動儲存');
    expect(status.dataset.tone).toBe('neutral');
    expect(dot(status).className).toContain('bg-muted');
    /* 膠囊：圓角、細框、淡底；窄畫面（< 640 px）照舊不顯示 */
    expect(status.className.split(' ')).toEqual(
      expect.arrayContaining([
        'hidden',
        'sm:inline-flex',
        'rounded-full',
        'border',
        'bg-surface-2',
      ]),
    );

    rerender(menu({ savedAt: Date.UTC(2026, 11, 13, 3, 11) }));
    status = screen.getByRole('status');
    expect(status.textContent).toMatch(/^已自動儲存（\d\d:\d\d）$/);
    expect(status.dataset.tone).toBe('success');
    expect(dot(status).className).toContain('bg-success');

    /* 工具給的 statusText 幾乎都是「自動儲存失敗」：不給 statusTone 時是 warning */
    rerender(menu({ savedAt: Date.now(), statusText: '自動儲存失敗' }));
    status = screen.getByRole('status');
    expect(status.textContent).toBe('自動儲存失敗');
    expect(status.dataset.tone).toBe('warning');
    expect(dot(status).className).toContain('bg-warning');

    /* statusText 不是失敗訊息時自己給（height-board） */
    rerender(menu({ statusText: '已自動儲存（12:00）', statusTone: 'success' }));
    expect(screen.getByRole('status').dataset.tone).toBe('success');
  });

  it('膠囊會讓頁首變高時變回一行字（data-compact），放得下時是膠囊；字變了重量（修正輪 2026-12-13）', () => {
    /* jsdom 沒有版面：頁首的高度用假的——「放不下」時膠囊讓頁首從 83 變 113，一行字時 83 */
    let roomy = false;
    const orig = HTMLElement.prototype.getBoundingClientRect;
    const spy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.tagName !== 'HEADER') return orig.call(this);
        const pill = !this.querySelector('[role=status]')?.hasAttribute('data-compact');
        return { height: pill && !roomy ? 113 : 83 } as DOMRect;
      });
    try {
      const menu = (savedAt: number | null) => (
        <UiProvider>
          <header>
            <ProjectMenu
              toolId="demo"
              getData={() => ({})}
              onLoad={() => {}}
              onReset={() => {}}
              savedAt={savedAt}
            />
          </header>
        </UiProvider>
      );
      const { rerender } = render(menu(null));
      const status = screen.getByRole('status');
      expect(status.hasAttribute('data-compact')).toBe(true);
      expect(status.textContent).toBe('設定會自動儲存');
      /* 放得下了（例如視窗變寬），字也變了 → 重量 → 膠囊 */
      roomy = true;
      rerender(menu(Date.UTC(2026, 11, 13, 3, 11)));
      expect(status.textContent).toMatch(/^已自動儲存/);
      expect(status.hasAttribute('data-compact')).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });
});
