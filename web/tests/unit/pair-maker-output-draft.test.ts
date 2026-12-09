// @vitest-environment jsdom
/**
 * 角色介紹圖產生器：下載 PNG／PDF 用的內容（outputDraft，2026-12-09）。
 * 裁切對話框按「套用」就關了，存圖、寫進內容在背景跑；套用後馬上下載時要等它寫進去，輸出才是剛套用的圖
 * （e2e「雙人資料卡的背景…」的偶發失敗：全身圖套用後下載，輸出還沒有那張圖）。
 */
import { describe, expect, it } from 'vitest';
import { outputDraft } from '@/tools/pair-maker/autoPaginate';
import { imagesSaved, openDraft, trackImageSave } from '@/tools/pair-maker/store';
import { templateById } from '@/tools/pair-maker/templates';

const def = (id: string) => {
  const d = templateById(id);
  if (!d) throw new Error(id);
  return d;
};

/** 手動放行的 promise（模擬存進圖片庫、解碼要一段時間） */
function gate() {
  let open = () => {};
  const p = new Promise<void>((r) => {
    open = r;
  });
  return { p, open };
}

describe('下載用的內容：等正在存的圖（2026-12-09）', () => {
  it('套用之後、圖還沒寫進內容就按下載：等它寫進去才輸出', async () => {
    const t = def('duo-sheet');
    const { store } = openDraft(t);
    const g = gate();
    void trackImageSave(
      g.p.then(() =>
        store.getState().update((x) => {
          x.images['left.full'] = 'img-red';
        }),
      ),
    );
    let got: string | undefined | null = null;
    const out = outputDraft(t, store).then((d) => {
      got = d.images['left.full'];
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(got).toBeNull();
    g.open();
    await out;
    expect(got).toBe('img-red');
  });

  it('存失敗（拒絕）也不會卡住下載；等的期間又開始的一起等', async () => {
    const t = def('duo-sheet');
    const { store } = openDraft(t);
    const a = gate();
    const b = gate();
    void trackImageSave(a.p.then(() => Promise.reject(new Error('壞掉的圖')))).catch(() => {});
    const waiting = imagesSaved();
    void trackImageSave(
      b.p.then(() =>
        store.getState().update((x) => {
          x.images['right.full'] = 'img-blue';
        }),
      ),
    );
    a.open();
    await new Promise((r) => setTimeout(r, 20));
    b.open();
    await waiting;
    expect(store.getState().data.images['right.full']).toBe('img-blue');
    /* 沒有在存的：馬上回來 */
    await imagesSaved();
  });
});
