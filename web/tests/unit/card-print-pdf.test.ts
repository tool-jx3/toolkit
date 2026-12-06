/**
 * 卡牌與小冊子列印（card-print）的 PDF：用 pdf-lib 讀回來量——頁面大小（pt）、每張卡的圖畫在哪裡、
 * 裁切範圍（成品、出血）、標記的位置、背面和正面對齊；小冊子的頁序（嵌入的頁裡的文字）與位置、
 * CropBox 與 /Rotate、空白頁、加密的原稿、對位測試頁。
 */
import {
  beginText,
  degrees,
  endText,
  PDFDocument,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
  PDFString,
  StandardFonts,
  setFontAndSize,
} from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { buildBookletPdf } from '../../src/tools/card-print/bookletPdf';
import { buildCalibrationPdf, calibrationTargets } from '../../src/tools/card-print/calibrationPdf';
import {
  buildCardsPdf,
  CardsPdfError,
  cardsPageCount,
  type ImageSource,
  LINE_WIDTH,
  MARK_WIDTH,
} from '../../src/tools/card-print/cardsPdf';
import { mmToPt, round } from '../../src/tools/card-print/geometry';
import { backPageMatrix } from '../../src/tools/card-print/layout';
import {
  type BookletSettings,
  type CardsSettings,
  initialBookletSettings,
  initialCardsSettings,
} from '../../src/tools/card-print/model';
import { pngPassthrough } from '../../src/tools/card-print/pngImage';
import { at, readPdfDraws, rgbPng, solidPng, unitBounds } from '../helpers/cardPrintPdf';

const mm = (pt: number) => round((pt * 25.4) / 72, 3);
const box = (b: { x: number; y: number; w: number; h: number }) => [
  mm(b.x),
  mm(b.y),
  mm(b.w),
  mm(b.h),
];

/** 圖片來源：id → PNG；切下來的一塊用同一個顏色的小 PNG（測試只看位置） */
function fakeImages(list: Record<string, Uint8Array>): ImageSource & { crops: string[] } {
  const crops: string[] = [];
  return {
    crops,
    async encoded(id) {
      return { bytes: list[id], type: 'png' };
    },
    async crop(id, r) {
      crops.push(`${id}:${r.x},${r.y},${r.w},${r.h}`);
      return solidPng(Math.max(1, r.w), Math.max(1, r.h), [9, 9, 9]);
    },
  };
}

const settings = (patch: Partial<CardsSettings> = {}): CardsSettings => ({
  ...initialCardsSettings(),
  ...patch,
});
const img = (id: string, width = 63, height = 88) => ({ id, width, height });

describe('卡牌的 PDF', () => {
  const images = () =>
    fakeImages({
      a: solidPng(63, 88, [255, 0, 0]),
      b: solidPng(63, 88, [0, 0, 255]),
      k: solidPng(63, 88, [0, 0, 0]),
    });

  it('A4 直式、雙面：正面、背面交錯；頁面 595.28 × 841.89 pt', async () => {
    const bytes = await buildCardsPdf(
      { settings: settings(), cards: [{ front: img('a'), back: img('k'), count: 10 }], title: 't' },
      images(),
    );
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(4);
    expect(cardsPageCount(settings(), [{ count: 10 }])).toBe(4);
    const { width, height } = doc.getPage(0).getSize();
    expect([round(width, 2), round(height, 2)]).toEqual([595.28, 841.89]);
    /* 第 1 頁 9 張、第 2 頁背面 9 張、第 3 頁 1 張、第 4 頁 1 張 */
    expect([0, 1, 2, 3].map((p) => readPdfDraws(doc, p).draws.length)).toEqual([9, 9, 1, 1]);
  });

  it('每張卡畫在格子裡、裁在成品範圍（PDF 的 y 從下面算）', async () => {
    const doc = await PDFDocument.load(
      await buildCardsPdf(
        { settings: settings(), cards: [{ front: img('a'), back: null, count: 9 }], title: 't' },
        images(),
      ),
    );
    const { draws } = readPdfDraws(doc, 0);
    /* 第 1 張（左上）：x 10.5～73.5 mm、y（從上算）16.5～104.5 mm → 從下算 192.5～280.5 */
    expect(box(unitBounds(draws[0].ctm))).toEqual([10.5, 192.5, 63, 88]);
    expect(box(draws[0].clip!)).toEqual([10.5, 192.5, 63, 88]);
    expect(box(unitBounds(draws[8].ctm))).toEqual([136.5, 16.5, 63, 88]);
    /* 圖片的上緣在上面（單位正方形的 (0, 1) 在上面） */
    const [, topY] = at(draws[0].ctm, 0, 1);
    expect(mm(topY)).toBe(280.5);
  });

  it('長邊翻：背面的第 1 張在右上，和正面的第 1 張在紙的同一個位置', async () => {
    const doc = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings(),
          cards: [{ front: img('a'), back: img('b'), count: 2 }],
          title: 't',
        },
        images(),
      ),
    );
    const front = readPdfDraws(doc, 0).draws;
    const back = readPdfDraws(doc, 1).draws;
    expect(box(unitBounds(back[0].ctm))).toEqual([136.5, 192.5, 63, 88]);
    /* 背面頁左右鏡射之後和正面同一個範圍 */
    const fb = unitBounds(front[0].ctm);
    const bb = unitBounds(back[0].ctm);
    expect(round(595.2756 - (bb.x + bb.w), 2)).toBe(round(fb.x, 2));
    /* 背面是正的（沒有鏡射）：單位正方形的 x 往右 */
    expect(back[0].ctm[0]).toBeGreaterThan(0);
  });

  it('短邊翻：背面上下鏡射、轉 180 度；偏移照從正面看的方向補', async () => {
    const doc = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings({ duplex: 'short', offsetX: 1, offsetY: 2 }),
          cards: [{ front: img('a'), back: img('b'), count: 1 }],
          title: 't',
        },
        images(),
      ),
    );
    const back = readPdfDraws(doc, 1).draws[0];
    /* 第 1 格（左上）的背面在左下；從正面看往右 1、往下 2 → 背面頁往左 1、往上（從下算 +2 → 背面頁 y 從上算 −2…） */
    const b = unitBounds(back.ctm);
    /* 沒偏移時在 x 10.5、y（從下算）16.5；從正面看背面往下 2 → 移回去：紙面往上 2，上下鏡射之後背面頁從下算 −2 */
    expect(box(b)).toEqual([9.5, 14.5, 63, 88]);
    /* 轉 180 度：單位正方形的 x 往左、y 往上（PDF 的單位正方形 y 向上，轉 180 度之後往下） */
    expect(back.ctm[0]).toBeLessThan(0);
    expect(back.ctm[3]).toBeLessThan(0);
  });

  it('只印正面：沒有背面頁；背面的標記要另外打開', async () => {
    const doc = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings({ duplex: 'front' }),
          cards: [{ front: img('a'), back: img('b'), count: 12 }],
          title: 't',
        },
        images(),
      ),
    );
    expect(doc.getPageCount()).toBe(2);
    const marks = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings({ backMarks: true }),
          cards: [{ front: img('a'), back: img('b'), count: 1 }],
          title: 't',
        },
        images(),
      ),
    );
    expect(readPdfDraws(marks, 1).lines.length).toBe(readPdfDraws(marks, 0).lines.length);
    const none = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings(),
          cards: [{ front: img('a'), back: img('b'), count: 1 }],
          title: 't',
        },
        images(),
      ),
    );
    expect(readPdfDraws(none, 1).lines).toHaveLength(0);
  });

  it('頁邊短線的位置與線寬；整條裁切線是灰色細線', async () => {
    const doc = await PDFDocument.load(
      await buildCardsPdf(
        { settings: settings(), cards: [{ front: img('a'), back: null, count: 1 }], title: 't' },
        images(),
      ),
    );
    const { lines } = readPdfDraws(doc, 0);
    expect(lines).toHaveLength(16);
    const first = lines[0];
    /* x 10.5 mm，從上算 10.5～15.5 → 從下算 281.5～286.5 */
    expect([mm(first.x1), mm(first.y1), mm(first.x2), mm(first.y2)]).toEqual([
      10.5, 286.5, 10.5, 281.5,
    ]);
    expect([first.width, first.gray]).toEqual([MARK_WIDTH, 0]);
    const full = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings({ cutLines: 'full', cornerMarks: true }),
          cards: [{ front: img('a'), back: null, count: 1 }],
          title: 't',
        },
        images(),
      ),
    );
    const fl = readPdfDraws(full, 0).lines;
    const thin = fl.filter((l) => l.width === LINE_WIDTH);
    expect(thin).toHaveLength(8);
    expect(thin[0].gray).toBe(0.6);
    /* 角落標記：放了 1 張（左上），外側的兩個角各兩條、裡面的角沒有地方畫 */
    expect(fl.filter((l) => l.width === MARK_WIDTH)).toHaveLength(4);
  });

  it('出血：延伸邊緣（四邊＋四角從原圖切）、圖片已含出血（整張放進含出血的範圍）', async () => {
    const src = images();
    const doc = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings({ bleed: 2, turn: 'upright' }),
          cards: [{ front: img('a'), back: null, count: 1 }],
          title: 't',
        },
        src,
      ),
    );
    const { draws } = readPdfDraws(doc, 0);
    expect(draws).toHaveLength(9);
    /* 成品 63 × 88 加出血 → 2 欄 × 3 列（直放；橫放只有 2 × 3） */
    const main = draws[0];
    expect(box(main.clip!).slice(2)).toEqual([63, 88]);
    const left = draws[1];
    expect(round(mm(left.clip!.w), 2)).toBe(2);
    expect(round(mm(left.clip!.x + left.clip!.w), 2)).toBe(round(mm(main.clip!.x), 2));
    expect(src.crops).toContain('a:0,0,1,88');
    /* 同一張卡印很多次，切邊只做一次 */
    const again = images();
    await buildCardsPdf(
      {
        settings: settings({ bleed: 2 }),
        cards: [{ front: img('a'), back: null, count: 6 }],
        title: 't',
      },
      again,
    );
    expect(again.crops).toHaveLength(8);

    const inc = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings({ bleed: 2, bleedFill: 'included', turn: 'upright' }),
          cards: [{ front: img('a', 67, 92), back: null, count: 1 }],
          title: 't',
        },
        fakeImages({ a: solidPng(67, 92, [1, 2, 3]) }),
      ),
    );
    const d = readPdfDraws(inc, 0).draws;
    expect(d).toHaveLength(1);
    expect(box(d[0].clip!).slice(2)).toEqual([67, 92]);
    expect(box(unitBounds(d[0].ctm))).toEqual(box(d[0].clip!));
  });

  it('同一張圖只嵌入一次', async () => {
    const doc = await PDFDocument.load(
      await buildCardsPdf(
        {
          settings: settings(),
          cards: [
            { front: img('a'), back: img('k'), count: 30 },
            { front: img('b'), back: img('k'), count: 3 },
          ],
          title: 't',
        },
        images(),
      ),
    );
    const images2 = doc.context
      .enumerateIndirectObjects()
      .filter(
        ([, o]) =>
          (o as { dict?: { get(n: PDFName): unknown } }).dict
            ?.get(PDFName.of('Subtype'))
            ?.toString() === '/Image',
      );
    expect(images2).toHaveLength(3);
  });

  it('放不下或沒有卡片時丟錯', async () => {
    await expect(
      buildCardsPdf(
        {
          settings: settings({ w: 300, h: 400, sizePreset: 'custom' }),
          cards: [{ front: img('a'), back: null, count: 1 }],
          title: 't',
        },
        images(),
      ),
    ).rejects.toEqual(new CardsPdfError('no-fit'));
    await expect(
      buildCardsPdf({ settings: settings(), cards: [], title: 't' }, images()),
    ).rejects.toEqual(new CardsPdfError('no-cards'));
  });
});

/** 原稿：每頁寫「Pn」（n 從 1 起算）；sizes 給每頁的 MediaBox（pt） */
async function sourcePdf(
  pages: number,
  opts: {
    size?: [number, number];
    rotate?: Record<number, number>;
    crop?: Record<number, [number, number, number, number]>;
    blank?: number[];
  } = {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage(opts.size ?? [419.53, 595.28]);
    if (opts.blank?.includes(i + 1)) {
      page.node.delete(PDFName.of('Contents'));
      continue;
    }
    const name = page.node.newFontDictionary('F', font.ref);
    page.pushOperators(
      beginText(),
      setFontAndSize(name, 24),
      PDFOperator.of(PDFOperatorNames.ShowText, [PDFString.of(`P${i + 1}`)]),
      endText(),
    );
    if (opts.rotate?.[i + 1]) page.setRotation(degrees(opts.rotate[i + 1]));
    const c = opts.crop?.[i + 1];
    if (c) page.setCropBox(...c);
  }
  return doc.save();
}

const booklet = (patch: Partial<BookletSettings> = {}): BookletSettings => ({
  ...initialBookletSettings(),
  ...patch,
});

/** 每一頁：左、右的頁碼（從嵌入的頁的文字讀；空白是 null） */
function readSides(doc: PDFDocument) {
  const out: (string | null)[][] = [];
  for (let p = 0; p < doc.getPageCount(); p++) {
    const draws = readPdfDraws(doc, p).draws;
    const mid = doc.getPage(p).getWidth() / 2;
    const left = draws.find((d) => at(d.ctm, 0, 0)[0] < mid);
    const right = draws.find((d) => at(d.ctm, 0, 0)[0] >= mid);
    out.push([left?.text ?? null, right?.text ?? null]);
  }
  return out;
}

describe('小冊子的 PDF', () => {
  it('8 頁 A5 → A4 橫式 2 張紙 4 頁，頁序照摺紙的順序', async () => {
    const doc = await PDFDocument.load(await buildBookletPdf(await sourcePdf(8), booklet(), 't'));
    expect(doc.getPageCount()).toBe(4);
    const { width, height } = doc.getPage(0).getSize();
    expect([round(width, 2), round(height, 2)]).toEqual([841.89, 595.28]);
    expect(readSides(doc)).toEqual([
      ['P8', 'P1'],
      ['P2', 'P7'],
      ['P6', 'P3'],
      ['P4', 'P5'],
    ]);
  });

  it('A5 放進半張 A4 不縮放、靠中縫、上下置中', async () => {
    const doc = await PDFDocument.load(await buildBookletPdf(await sourcePdf(4), booklet(), 't'));
    const [l, r] = readPdfDraws(doc, 0).draws;
    const lb = unitBounds([
      l.ctm[0] * 419.53,
      l.ctm[1] * 419.53,
      l.ctm[2] * 595.28,
      l.ctm[3] * 595.28,
      l.ctm[4],
      l.ctm[5],
    ]);
    expect(round(mm(lb.x), 1)).toBe(0.5);
    expect(round(mm(lb.w), 1)).toBe(148);
    expect(round(mm(at(r.ctm, 0, 0)[0]), 1)).toBe(148.5);
  });

  it('空白頁：10 頁補 2 頁；放在封底之前', async () => {
    const end = await PDFDocument.load(await buildBookletPdf(await sourcePdf(10), booklet(), 't'));
    expect(readSides(end)[0]).toEqual([null, 'P1']);
    const before = await PDFDocument.load(
      await buildBookletPdf(await sourcePdf(10), booklet({ blanks: 'before-back' }), 't'),
    );
    expect(readSides(before)[0]).toEqual(['P10', 'P1']);
  });

  it('分台：每台 1 張 → 每 4 頁一台', async () => {
    const doc = await PDFDocument.load(
      await buildBookletPdf(
        await sourcePdf(8),
        booklet({ binding: 'sections', sheetsPerSection: 1 }),
        't',
      ),
    );
    expect(readSides(doc)).toEqual([
      ['P4', 'P1'],
      ['P2', 'P3'],
      ['P8', 'P5'],
      ['P6', 'P7'],
    ]);
  });

  it('長邊翻：裡面整面轉 180 度（左右對調、上下顛倒）', async () => {
    const doc = await PDFDocument.load(
      await buildBookletPdf(await sourcePdf(4), booklet({ flip: 'long' }), 't'),
    );
    const sides = readSides(doc);
    expect(sides[0]).toEqual(['P4', 'P1']);
    /* 裡面原本 [P2, P3]；轉 180 度之後 P3 在左、P2 在右 */
    expect(sides[1]).toEqual(['P3', 'P2']);
    const d = readPdfDraws(doc, 1).draws[0];
    expect(d.ctm[3]).toBeLessThan(0);
  });

  it('CropBox 與 /Rotate：照看得到的範圍與方向放', async () => {
    const doc = await PDFDocument.load(
      await buildBookletPdf(
        await sourcePdf(4, {
          size: [595.28, 419.53],
          rotate: { 1: 90 },
          crop: { 2: [50, 50, 300, 400] },
        }),
        booklet(),
        't',
      ),
    );
    const outer = readPdfDraws(doc, 0).draws;
    /* 第 1 頁（右半）橫的頁轉 90 度 → 直的 148 × 210 */
    const p1 = outer.find((d) => d.text === 'P1')!;
    const w = Math.hypot(p1.ctm[0], p1.ctm[1]) * 595.28;
    const h = Math.hypot(p1.ctm[2], p1.ctm[3]) * 419.53;
    expect([round(mm(w), 1), round(mm(h), 1)]).toEqual([210, 148]);
    /* 第 2 頁（裡面左半）的 CropBox 300 × 400 pt（105.8 × 141.1 mm）放進半張：寬 148.5 先碰到 → 高 198 mm */
    const p2 = readPdfDraws(doc, 1).draws.find((d) => d.text === 'P2')!;
    expect(round(mm(Math.abs(p2.ctm[0]) * 300), 1)).toBe(148.5);
    expect(round(mm(Math.abs(p2.ctm[3]) * 400), 0)).toBe(198);
  });

  it('沒有內容的頁（原稿的空白頁）照樣佔一個位置', async () => {
    const doc = await PDFDocument.load(
      await buildBookletPdf(await sourcePdf(4, { blank: [2] }), booklet(), 't'),
    );
    expect(readSides(doc)).toEqual([
      ['P4', 'P1'],
      [null, 'P3'],
    ]);
  });

  it('加密的原稿不能拼版', async () => {
    const enc = new TextEncoder().encode(
      '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 100 100]>>endobj\n4 0 obj<</Filter/Standard/V 1/R 2/O(x)/U(y)/P -4>>endobj\ntrailer<</Root 1 0 R/Encrypt 4 0 R/Size 5>>\n%%EOF',
    );
    await expect(buildBookletPdf(enc, booklet(), 't')).rejects.toMatchObject({ code: 'encrypted' });
    await expect(
      buildBookletPdf(new TextEncoder().encode('not a pdf'), booklet(), 't'),
    ).rejects.toMatchObject({
      code: 'broken',
    });
  });
});

describe('PNG 直接放進 PDF', () => {
  it('8 位元 RGB／灰階、不交錯的 PNG 直接搬 IDAT；有透明的不行', () => {
    const rgb = pngPassthrough(rgbPng(3, 2, () => [1, 2, 3]));
    expect(rgb).toMatchObject({ width: 3, height: 2, colors: 3 });
    expect(pngPassthrough(solidPng(3, 2, [1, 2, 3]))).toBeNull();
    expect(pngPassthrough(new Uint8Array(40))).toBeNull();
  });

  it('PDF 裡是 FlateDecode＋PNG 預測、照原檔的資料；透明的 PNG 交給 pdf-lib', async () => {
    const src = rgbPng(63, 88, (x) => [x * 4, 0, 0]);
    const bytes = await buildCardsPdf(
      { settings: settings(), cards: [{ front: img('a'), back: null, count: 1 }], title: 't' },
      fakeImages({ a: src }),
    );
    const doc = await PDFDocument.load(bytes);
    const [, obj] = doc.context
      .enumerateIndirectObjects()
      .find(
        ([, o]) =>
          (o as { dict?: { get(n: PDFName): unknown } }).dict
            ?.get(PDFName.of('Subtype'))
            ?.toString() === '/Image',
      ) as unknown as [unknown, { dict: { get(n: PDFName): unknown }; contents: Uint8Array }];
    expect(obj.dict.get(PDFName.of('ColorSpace'))?.toString()).toBe('/DeviceRGB');
    expect(String(obj.dict.get(PDFName.of('DecodeParms')))).toContain('/Predictor 15');
    expect(Buffer.from(obj.contents).equals(Buffer.from(pngPassthrough(src)!.data))).toBe(true);
  });
});

describe('雙面對位測試頁', () => {
  it('背面的十字在正面刻度的正後方（長邊翻＝左右鏡射）', async () => {
    const W = 210;
    const H = 297;
    const doc = await PDFDocument.load(
      await buildCalibrationPdf({
        pageW: W,
        pageH: H,
        backPage: backPageMatrix(W, H, 'long'),
        title: 't',
      }),
    );
    expect(doc.getPageCount()).toBe(2);
    const back = readPdfDraws(doc, 1).lines;
    const [cx, cy] = calibrationTargets(W, H)[1];
    /* 左上四分之一的目標 (52.5, 74.25) → 背面頁 (157.5, 74.25)；十字的橫線兩端 ±12 mm */
    const hLine = back.find(
      (l) => round(mm(l.y1), 2) === round(H - cy, 2) && l.y1 === l.y2 && mm(l.x1) > 100,
    )!;
    expect(round(mm((hLine.x1 + hLine.x2) / 2), 2)).toBe(round(W - cx, 2));
    expect(round(mm(Math.abs(hLine.x2 - hLine.x1)), 2)).toBe(24);
    expect(mmToPt(1)).toBeCloseTo(2.8346, 3);
  });
});
