/**
 * 線索道具產生器：KIIN 證據資料剩下的七個小功能（2026-12-07 補充，規格 F76～F80）：
 * - 散開時拖過的碎片：整理（範圍、重複、(0, 0) 不記）、換撕法／種子／條數時拿掉、寬高與間距照留、排回原位、
 *   散開的範圍（沒拖過時和以前相同；拖過的那一邊加大到放得下）、每一片的範圍包住它所有的像素；
 * - 資料摘要的數法；證據包的勾選存在預覽設定（沒改過時沒有這個欄位）；
 * - 1.5 倍：倍率清單、輸出像素與 QR 碼的像素對齊、匯出大小的說明；
 * - 報紙的號數・版面與剪影：選填（沒動過的沒有）、整理、GM 用文字。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  normalizeMoved,
  normalizeNews,
  normalizeTear,
  pieceOffset,
  TEAR_MODES,
  type TearSettings,
} from '@/tools/handout-maker/evidence';
import { EXAMPLES, exampleHandout, SHOWCASES } from '@/tools/handout-maker/examples';
import { gmText } from '@/tools/handout-maker/gmtext';
import { blankHandout, normalizeHandout, SCALES } from '@/tools/handout-maker/model';
import { outputSize, qrPixelBox, snapsPixels } from '@/tools/handout-maker/render';
import {
  activeNow,
  editActive,
  editNews,
  editTear,
  initialPrefs,
  movePiece,
  PACK_DEFAULT,
  packParts,
  prefsNow,
  resetAll,
  resetPieces,
  setPackPart,
  useDoc,
  usePrefs,
} from '@/tools/handout-maker/store';
import { S } from '@/tools/handout-maker/strings';
import { evidenceSummary } from '@/tools/handout-maker/summary';
import {
  labelPixels,
  pieceBounds,
  scatterBox,
  scatterPad,
  scatterPlaces,
  tearGeometry,
} from '@/tools/handout-maker/tear';

const tear = (o: Partial<TearSettings>): TearSettings => ({
  mode: 'diag3',
  strips: 6,
  rough: 80,
  gap: 28,
  tilt: true,
  seed: 7,
  ...o,
});

beforeEach(() => {
  let t = Date.now();
  vi.spyOn(Date, 'now').mockImplementation(() => {
    t += 10;
    return t;
  });
  resetAll({ items: [blankHandout('basic', 'a')] });
  useDoc.temporal.getState().clear();
});

/* ---------- 散開時拖曳碎片（F76） ---------- */

describe('拖過的碎片（tear.moved）', () => {
  it('整理：index 0～7 的整數、位移取整數夾在 ±2400、同一片只留第一筆、(0, 0) 不記、依 index 排序', () => {
    expect(
      normalizeMoved([
        { index: 3, dx: 1.6, dy: -9999 },
        { index: 1, dx: 5, dy: 0 },
        { index: 3, dx: 100, dy: 100 },
        { index: 9, dx: 1, dy: 1 },
        { index: -1, dx: 1, dy: 1 },
        { index: 2, dx: 0, dy: 0 },
        { index: 'x', dx: 1 },
        'nope',
      ]),
    ).toEqual([
      { index: 1, dx: 5, dy: 0 },
      { index: 3, dx: 2, dy: -2400 },
    ]);
    expect(normalizeMoved(undefined)).toEqual([]);
  });

  it('不撕、或超過這種撕法的片數的拖過的位置，讀檔時丟掉（驗證後修正）', () => {
    expect('moved' in normalizeTear({ mode: 'none', moved: [{ index: 0, dx: 5, dy: 5 }] })).toBe(
      false,
    );
    expect(
      normalizeTear({
        mode: 'v2',
        moved: [
          { index: 1, dx: 5, dy: 5 },
          { index: 2, dx: 5, dy: 5 },
        ],
      }).moved,
    ).toEqual([{ index: 1, dx: 5, dy: 5 }]);
    expect(
      normalizeTear({ mode: 'shred', strips: 4, moved: [{ index: 4, dx: 1, dy: 1 }] }).moved,
    ).toBeUndefined();
    expect(
      normalizeTear({ mode: 'shred', strips: 8, moved: [{ index: 7, dx: 1, dy: 1 }] }).moved,
    ).toEqual([{ index: 7, dx: 1, dy: 1 }]);
  });

  it('沒拖過的撕碎設定沒有 moved 欄位（存檔和以前相同）；有效的照留', () => {
    expect('moved' in normalizeTear({ mode: 'h2' })).toBe(false);
    expect('moved' in normalizeTear({ mode: 'h2', moved: [{ index: 0, dx: 0, dy: 0 }] })).toBe(
      false,
    );
    expect(normalizeTear({ mode: 'h2', moved: [{ index: 1, dx: 4, dy: 5 }] }).moved).toEqual([
      { index: 1, dx: 4, dy: 5 },
    ]);
    const t = normalizeTear({ mode: 'v2', moved: [{ index: 0, dx: -3, dy: 2 }] });
    expect(pieceOffset(t, 0)).toEqual({ dx: -3, dy: 2 });
    expect(pieceOffset(t, 1)).toEqual({ dx: 0, dy: 0 });
  });

  it('挪一片：取整數、夾在 ±寬、±高；回到 (0, 0) 時拿掉；排回原位一步復原', () => {
    editTear((t) => {
      t.mode = 'diag3';
    });
    movePiece(1, 12.4, -3.6);
    expect(activeNow().tear?.moved).toEqual([{ index: 1, dx: 12, dy: -4 }]);
    movePiece(0, 99999, -99999);
    expect(activeNow().tear?.moved).toEqual([
      { index: 0, dx: 384, dy: -528 },
      { index: 1, dx: 12, dy: -4 },
    ]);
    movePiece(0, 0, 0);
    expect(activeNow().tear?.moved).toEqual([{ index: 1, dx: 12, dy: -4 }]);
    const before = useDoc.temporal.getState().pastStates.length;
    resetPieces();
    expect('moved' in (activeNow().tear ?? {})).toBe(false);
    expect(useDoc.temporal.getState().pastStates.length).toBe(before + 1);
    useDoc.temporal.getState().undo();
    expect(activeNow().tear?.moved).toEqual([{ index: 1, dx: 12, dy: -4 }]);
  });

  it('換撕法、碎紙機的條數、種子時拿掉；寬高、粗糙度、間距、傾斜改了照留', () => {
    const moved = () => activeNow().tear?.moved;
    editTear((t) => {
      t.mode = 'shred';
    });
    for (const change of [
      (t: TearSettings) => {
        t.rough = 10;
      },
      (t: TearSettings) => {
        t.gap = 60;
      },
      (t: TearSettings) => {
        t.tilt = false;
      },
    ]) {
      movePiece(2, 5, 5);
      editTear(change);
      expect(moved()).toEqual([{ index: 2, dx: 5, dy: 5 }]);
    }
    editActive((h) => {
      h.width = 600;
    });
    expect(moved()).toEqual([{ index: 2, dx: 5, dy: 5 }]);
    for (const change of [
      (t: TearSettings) => {
        t.strips = 5;
      },
      (t: TearSettings) => {
        t.seed = 99;
      },
      (t: TearSettings) => {
        t.mode = 'v2';
      },
    ]) {
      movePiece(0, 5, 5);
      expect(moved()).toBeTruthy();
      editTear(change);
      expect(moved()).toBeUndefined();
    }
  });

  it('散開的範圍：沒拖過時四邊＝ceil(以前的留白)；拖過時只有超出的那一邊加大', () => {
    const W = 384;
    const H = 528;
    for (const mode of TEAR_MODES.filter((m) => m !== 'none')) {
      const t = tear({ mode });
      const g = tearGeometry(t, W, H);
      const pad = scatterPad(t, g, W, H);
      expect(scatterBox(t, g, W, H)).toEqual({
        left: Math.ceil(pad.x),
        right: Math.ceil(pad.x),
        top: Math.ceil(pad.y),
        bottom: Math.ceil(pad.y),
      });
    }
    const t = tear({ mode: 'v2', tilt: false });
    const g = tearGeometry(t, W, H);
    const base = scatterBox(t, g, W, H);
    /* 右邊那一片往右 300、往下 50：右邊與下面加大，左邊與上面不變 */
    const b = scatterBox(t, g, W, H, [{ index: 1, dx: 300, dy: 50 }]);
    expect(b.left).toBe(base.left);
    expect(b.top).toBe(base.top);
    expect(b.right).toBeGreaterThan(base.right + 250);
    expect(b.bottom).toBe(Math.max(base.bottom, 58));
    /* 拖一點點（還在原本的範圍裡）：範圍不變 */
    expect(scatterBox(t, g, W, H, [{ index: 0, dx: 2, dy: 0 }])).toEqual(base);
  });

  it('每一片的範圍（依切線算）包住它所有的像素', () => {
    const W = 150;
    const H = 110;
    for (const mode of TEAR_MODES.filter((m) => m !== 'none')) {
      for (const seed of [1, 5, 42]) {
        const t = tear({ mode, seed, strips: 7 });
        const g = tearGeometry(t, W, H);
        const bounds = pieceBounds(g, W, H);
        expect(bounds).toHaveLength(g.count);
        const labels = labelPixels(g, W, H, W * 2, H * 2, 2);
        for (let j = 0; j < H * 2; j++)
          for (let i = 0; i < W * 2; i++) {
            const b = bounds[labels[j * W * 2 + i]];
            const [x, y] = [(i + 0.5) / 2, (j + 0.5) / 2];
            expect(x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1).toBe(true);
          }
      }
    }
  });

  it('照間距排好的位置不變（拖過的是在這之上再挪）', () => {
    const t = tear({ mode: 'shred', strips: 4 });
    const g = tearGeometry(t, 384, 528);
    const a = scatterPlaces(t, g);
    const b = scatterPlaces({ ...t, moved: [{ index: 1, dx: 50, dy: 50 }] }, g);
    expect(b).toEqual(a);
  });
});

/* ---------- 資料摘要（F79） ---------- */

describe('資料摘要', () => {
  it('開頁的範例：基本、本文塗黑 1 段、沒有證據小物；解讀後顯示原文', () => {
    const s = evidenceSummary(exampleHandout(EXAMPLES.basic, 'x'));
    expect(s).toMatchObject({ theme: 'basic', marks: 0, bars: 0, censor: 1, uv: 0, pieces: 0 });
    expect(s.decoded).toEqual({ censor: 1, bars: 0, corrupt: 0, recalled: 0 });
  });

  it('示範的範例：新聞與 UV、手機訊息損壞與還原', () => {
    const news = SHOWCASES.find((e) => e.name === '新聞與 UV');
    const chat = SHOWCASES.find((e) => e.name === '手機訊息損壞與還原');
    if (!news || !chat) throw new Error('沒有範例');
    const n = evidenceSummary(exampleHandout(news, 'n'));
    expect(n).toMatchObject({ theme: 'newspaper', marks: 5, bars: 1, uv: 2, pieces: 0 });
    expect(n.decoded.bars).toBe(1);
    const c = evidenceSummary(exampleHandout(chat, 'c'));
    expect(c.censor).toBeNull();
    expect(c.decoded).toMatchObject({ corrupt: 1, recalled: 1 });
  });

  it('保留本文的塗黑時，解讀後本文不變；撕碎時寫片數', () => {
    const h = { ...exampleHandout(EXAMPLES.basic, 'x'), keepCensor: true };
    expect(evidenceSummary(h).decoded.censor).toBe(0);
    const t = { ...h, tear: tear({ mode: 'shred', strips: 5 }) };
    expect(evidenceSummary(t).pieces).toBe(5);
  });
});

/* ---------- 證據包的勾選（F78） ---------- */

describe('證據包的內容勾選', () => {
  it('沒改過時預覽設定沒有這個欄位（＝全勾）；改了才存', () => {
    usePrefs.getState().replace(initialPrefs());
    expect('pack' in prefsNow()).toBe(false);
    expect(packParts(prefsNow())).toEqual(PACK_DEFAULT);
    setPackPart('gm', false);
    expect(prefsNow().pack).toEqual({ uv: true, gm: false, pieces: true });
    setPackPart('uv', false);
    expect(packParts(prefsNow())).toEqual({ uv: false, gm: false, pieces: true });
    usePrefs.getState().replace(initialPrefs());
  });
});

/* ---------- 1.5 倍（F45 修訂） ---------- */

describe('1.5 倍', () => {
  it('倍率：1／1.5／2／3，預設 2', () => {
    expect([...SCALES]).toEqual([1, 1.5, 2, 3]);
    expect(initialPrefs().scale).toBe(2);
  });

  it('輸出像素：寬高 × 1.5 四捨五入；說明文字也是', () => {
    expect(outputSize({ width: 384, height: 528 }, 1.5)).toEqual({ width: 576, height: 792 });
    expect(outputSize({ width: 385, height: 97 }, 1.5)).toEqual({ width: 578, height: 146 });
    expect(S.sizeNote(385, 97, 1.5)).toBe('匯出 1.5 倍：578 × 146 px');
    expect(S.sizeNote(384, 528, 2)).toBe('匯出 2 倍：768 × 1,056 px');
  });

  it('對齊輸出的像素：只有匯出的非整數倍（pixelSnap）；整數倍與縮圖照以前', () => {
    expect(snapsPixels({ scale: 1.5, pixelSnap: true })).toBe(true);
    expect(snapsPixels({ scale: 2, pixelSnap: true })).toBe(false);
    expect(snapsPixels({ scale: 0.34 })).toBe(false);
  });

  it('QR 碼的像素：整數倍時＝畫面 px × 倍率（和以前相同）；1.5 倍時各自四捨五入', () => {
    expect(qrPixelBox({ x: 252, y: 396, size: 112 }, 2)).toEqual({ x: 504, y: 792, size: 224 });
    expect(qrPixelBox({ x: 253, y: 395, size: 111 }, 1.5)).toEqual({ x: 380, y: 593, size: 167 });
  });
});

/* ---------- 報紙的號數・版面與剪影（F80） ---------- */

describe('報紙的號數・版面與剪影', () => {
  it('沒動過的報紙沒有這兩欄；整理只在存檔裡有時才有', () => {
    expect(normalizeNews({ subhead: 'a', caption: 'b' })).toEqual({ subhead: 'a', caption: 'b' });
    expect(
      normalizeNews({ subhead: '', caption: '', issue: '第 1 號\n第 2 版', figure: 'scene' }),
    ).toEqual({ subhead: '', caption: '', issue: '第 1 號 第 2 版', figure: 'scene' });
    expect('figure' in normalizeNews({ subhead: '', caption: '', figure: 'cat' })).toBe(false);
    /* 預設值（空白、不畫）不留 */
    expect(normalizeNews({ subhead: '', caption: '', issue: '', figure: 'none' })).toEqual({
      subhead: '',
      caption: '',
    });
    for (const ex of [...Object.values(EXAMPLES), ...SHOWCASES]) {
      const h = exampleHandout(ex, 'x');
      expect(h.news?.issue).toBeUndefined();
      expect(h.news?.figure).toBeUndefined();
      expect(normalizeHandout(JSON.parse(JSON.stringify(h)), 'x')).toEqual(h);
    }
  });

  it('號數清空、剪影回到不畫：拿掉欄位；news 只剩空白時整個拿掉，回到沒動過的樣子（驗證後修正）', () => {
    editActive((h) => {
      h.theme = 'newspaper';
    });
    const before = JSON.stringify(activeNow());
    editNews((n) => {
      n.issue = '第 1 號';
    });
    editNews((n) => {
      n.figure = 'scene';
    });
    expect(activeNow().news).toEqual({
      subhead: '',
      caption: '',
      issue: '第 1 號',
      figure: 'scene',
    });
    editNews((n) => {
      n.issue = '';
    });
    expect(activeNow().news).toEqual({ subhead: '', caption: '', figure: 'scene' });
    editNews((n) => {
      n.figure = 'none';
    });
    expect('news' in activeNow()).toBe(false);
    expect(JSON.stringify(activeNow())).toBe(before);
    /* 有小標的（直書用過的）照留 news，只拿掉那兩欄 */
    editNews((n) => {
      n.subhead = '小標';
      n.issue = 'x';
    });
    editNews((n) => {
      n.issue = '';
    });
    expect(activeNow().news).toEqual({ subhead: '小標', caption: '' });
  });

  it('填了號數：GM 用文字多一行；沒填時和以前相同', () => {
    editActive((h) => {
      h.theme = 'newspaper';
      h.title = '霧港日報';
    });
    const before = gmText(activeNow());
    editNews((n) => {
      n.issue = '第 12345 號　第 3 版';
    });
    const after = gmText(activeNow());
    expect(after).toContain('號數・版面：第 12345 號　第 3 版');
    expect(after.replace('號數・版面：第 12345 號　第 3 版\n', '')).toBe(before);
  });
});
