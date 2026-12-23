/**
 * 編輯中的地圖的儲存（規格 1.15、3.2）：每次修改後約 2.5 秒自動儲存（含縮圖）、立即儲存（Ctrl＋S）、
 * 頁面隱藏時把未儲存的存起來；自動儲存關著時只標「未儲存」，離開頁面前由瀏覽器詢問。
 * 離開頁面、切到背景時的儲存不等進行中的那次（頁面接著可能被拿掉，排在後面的就來不及了）；
 * 寫入是一個交易、寫完就提交（storage.ts 的 putMap）。
 */
import { isQuotaError } from '@/core/image';
import { announceSave, isSavePaused, markUnsaved, watchSaves } from '@/core/storage';
import type { MapEngine } from './engine/engine';
import { type MapMeta, TOOL_ID } from './model';
import { putMap } from './storage';
import { setEditor, useAutoSave, useMapPrefs } from './stores';

export const AUTOSAVE_DELAY_MS = 2500;

export class MapSession {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;
  private saving: Promise<boolean> | null = null;
  private again = false;
  private disposed = false;
  private unsubs: (() => void)[] = [];

  constructor(
    public meta: MapMeta,
    private engine: MapEngine,
  ) {
    engine.onDirty = () => this.markDirty();
    this.unsubs.push(
      /* 跟著地圖儲存的設定改了也要存（復原不管這些，D10） */
      useMapPrefs.subscribe(() => this.markDirty()),
      /* 自動儲存打開時：關著的期間改過的，照一般的修改排程儲存（F173，同舊版） */
      useAutoSave.subscribe((s, prev) => {
        if (s.enabled && !prev.enabled && this.dirty) this.markDirty();
      }),
      /* 別的分頁存了同一張地圖：這邊先不存，免得蓋掉（ToolShell 會提醒） */
      watchSaves(
        TOOL_ID,
        () => void this.save(),
        () => this.meta.id,
      ),
    );
    const onHidden = () => {
      if (document.visibilityState === 'hidden' && this.dirty && useAutoSave.getState().enabled)
        void this.save({ leaving: true });
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!this.dirty) return;
      if (useAutoSave.getState().enabled) {
        void this.save({ leaving: true });
        return;
      }
      e.preventDefault();
      e.returnValue = '';
    };
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('beforeunload', onBeforeUnload);
    this.unsubs.push(() => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('beforeunload', onBeforeUnload);
    });
    setEditor({ saveStatus: 'saved' });
  }

  get isDirty(): boolean {
    return this.dirty;
  }

  markDirty(): void {
    if (this.disposed) return;
    this.dirty = true;
    setEditor({ saveStatus: 'dirty' });
    if (!useAutoSave.getState().enabled) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      /* 這段時間內關掉了自動儲存：不存 */
      if (useAutoSave.getState().enabled) void this.save();
    }, AUTOSAVE_DELAY_MS);
  }

  /**
   * 儲存（含縮圖）；儲存中再叫一次時等這次完成後再存一次。
   * leaving（離開頁面、切到背景）：不等進行中的那次，馬上存目前的地圖——同一個資料庫的寫入照開始的順序完成，
   * 後開始的這次蓋過前一次。
   */
  async save({ leaving = false }: { leaving?: boolean } = {}): Promise<boolean> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (isSavePaused(TOOL_ID)) {
      markUnsaved(TOOL_ID);
      return false;
    }
    if (this.saving && !leaving) {
      this.again = true;
      return this.saving;
    }
    /* 這次存的是目前的地圖，之前排著要再存的不用了 */
    if (leaving) this.again = false;
    const run = this.doSave();
    this.saving = run;
    try {
      return await run;
    } finally {
      /* 被離開頁面時的那次接手了：由那次收尾 */
      if (this.saving === run) {
        this.saving = null;
        if (this.again && !this.disposed) {
          this.again = false;
          void this.save();
        }
      }
    }
  }

  private async doSave(): Promise<boolean> {
    this.dirty = false;
    if (!this.disposed) setEditor({ saveStatus: 'saving' });
    try {
      const data = this.engine.serialize();
      const thumb = this.engine.thumbnail();
      this.meta = {
        ...this.meta,
        updatedAt: new Date().toISOString(),
        thumbnail: thumb ?? this.meta.thumbnail,
      };
      await putMap(this.meta, data);
      announceSave(TOOL_ID, this.meta.id);
      if (!this.disposed) setEditor({ saveStatus: this.dirty ? 'dirty' : 'saved' });
      return true;
    } catch (e) {
      this.dirty = true;
      /* 容量不足要說清楚（大地圖、縮圖多的時候） */
      if (!this.disposed) setEditor({ saveStatus: isQuotaError(e) ? 'quota' : 'error' });
      return false;
    }
  }

  /** 名稱改了（編輯列的重新命名） */
  async rename(name: string): Promise<void> {
    this.meta = { ...this.meta, name };
    setEditor({ mapName: name });
    await this.save();
  }

  /** 離開編輯畫面前：未儲存的存起來（自動儲存開著時） */
  async flush(): Promise<void> {
    if (this.dirty && useAutoSave.getState().enabled) await this.save();
    else if (this.saving) await this.saving;
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    for (const u of this.unsubs) u();
    if (this.engine.onDirty) this.engine.onDirty = null;
  }
}
