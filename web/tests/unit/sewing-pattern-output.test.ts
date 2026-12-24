/** 服裝紙型產生器：縫份、合印、實際大小的 PDF 與 SVG、範本、讀檔、立體預覽。規格 docs/refactor/specs/sewing-pattern.md 第 6 節。 */
import { decodePDFRawStream, PDFDocument, PDFRawStream } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { FABRIC_IDS } from '@/core/cloth';
import * as D from '@/tools/sewing-pattern/design';
import { draftOf } from '@/tools/sewing-pattern/draft';
import {
  boardOf,
  boardPicture,
  cuttingOf,
  guidePages,
  pieceAt,
  stepPicture,
} from '@/tools/sewing-pattern/drawing';
import { badOutline, notchesOf } from '@/tools/sewing-pattern/finish';
import { boundsOf } from '@/tools/sewing-pattern/geom';
import { initialDoc, measuresOf, normalize, type SewDoc } from '@/tools/sewing-pattern/model';
import {
  MARGIN,
  PAPER_SIZE,
  PT,
  patternPdf,
  patternSvg,
  tilesOf,
} from '@/tools/sewing-pattern/printing';
import { applySample, designOf, SAMPLES } from '@/tools/sewing-pattern/samples';
import { sheetsOf } from '@/tools/sewing-pattern/sheet';
import { Sim } from '@/tools/sewing-pattern/sim';
import { DEFAULT_SIZE, sizeOf, type WHOS } from '@/tools/sewing-pattern/sizes';
import { stepsOf } from '@/tools/sewing-pattern/steps';
import * as L from '@/tools/sewing-pattern/strings';
import { thumbUrl } from '@/tools/sewing-pattern/thumbs';

const usual = (who: (typeof WHOS)[number]) => sizeOf(who, DEFAULT_SIZE[who]).m;
const samples = SAMPLES.map((s) => ({ s, v: draftOf(designOf(s), s.who, usual(s.who)) }));
const allow = { seam: 1, hem: 2.5 };

describe('縫份與合印', () => {
  it('剪的線在縫的線外面、沒有交叉；合印在兩片上成對', () => {
    for (const { s, v } of samples)
      for (const a of [{ seam: 0, hem: 0 }, { seam: 0.7, hem: 1 }, allow]) {
        for (const q of sheetsOf(v, a)) {
          expect(badOutline(q.outline), `${s.id} ${q.id}`).toBe(false);
          const [x, y] = [boundsOf([q.outline]), boundsOf(q.piece.edges.map((e) => e.pts))];
          expect(x.y1 - x.y0, `${s.id} ${q.id}`).toBeGreaterThanOrEqual(y.y1 - y.y0 - 1e-6);
        }
        const n = [...notchesOf(v).values()].flat().length;
        expect(n, s.id).toBeGreaterThan(1);
      }
  });
  it('直的邊往外剛好是縫份的寬度', () => {
    const v = draftOf(
      D.settle({ ...D.BASE, kind: 'skirt', skirt: 'gather' }),
      'woman',
      usual('woman'),
    );
    const q = sheetsOf(v, allow).find((s) => s.id === 'skirtF')!;
    const [x, y] = [boundsOf([q.outline]), boundsOf(q.piece.edges.map((e) => e.pts))];
    /* 摺雙的那一邊不留 */
    expect(x.x0).toBeCloseTo(y.x0, 4);
    expect(x.x1 - y.x1).toBeCloseTo(1, 4);
    expect(x.y1 - y.y1).toBeCloseTo(1, 4);
    expect(y.y0 - x.y0).toBeCloseTo(2.5, 4);
  });
});

describe('印出來是實際大小', () => {
  const v = samples.find((q) => q.s.id === 'maid')!.v;
  const sheets = sheetsOf(v, allow);
  /** 一頁畫了什麼（PDF 指令） */
  const read = async (blob: Blob) => {
    const doc = await PDFDocument.load(await blob.arrayBuffer());
    return doc.getPages().map((p) => {
      const c = p.node.Contents();
      const list = c && 'asArray' in c ? c.asArray().map((r) => doc.context.lookup(r)) : [c];
      const text = list
        .map((s) =>
          new TextDecoder().decode(
            s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : new Uint8Array(),
          ),
        )
        .join('\n');
      return { size: p.getSize(), text };
    });
  };
  it('分頁：紙張大小、5 公分方塊、頁數', async () => {
    for (const paper of ['A4', 'A3', 'Letter'] as const) {
      const t = tilesOf(sheets, paper);
      const pages = await read(
        await patternPdf({ title: '測試', about: '', sheets, paper, word: async () => null }),
      );
      expect(pages.length).toBe(t.pages.length + 1);
      for (const p of pages) {
        expect(p.size.width).toBeCloseTo(PAPER_SIZE[paper].w * PT, 2);
        expect(p.size.height).toBeCloseTo(PAPER_SIZE[paper].h * PT, 2);
      }
      const points = [...pages[0]!.text.matchAll(/(-?[\d.]+) (-?[\d.]+) (?:m|l)\b/g)]
        .slice(0, 4)
        .map((m) => [Number(m[1]), Number(m[2])] as const);
      const span = (k: 0 | 1) =>
        Math.max(...points.map((p) => p[k])) - Math.min(...points.map((p) => p[k]));
      expect(span(0) / PT).toBeCloseTo(50, 2);
      expect(span(1) / PT).toBeCloseTo(50, 2);
      /* 每一頁都用原本的比例畫 */
      for (const p of pages.slice(1))
        for (const m of p.text.matchAll(/([-\d.]+) 0 0 ([-\d.]+) 0 0 cm/g))
          expect([Number(m[1]), Math.abs(Number(m[2]))]).toEqual([1, 1]);
    }
  });
  it('拼起來：每一點都落在印出來的那一頁，頁和頁剛好接上', () => {
    for (const { s, v: d } of samples) {
      const list = sheetsOf(d, allow);
      const t = tilesOf(list, 'A4');
      expect(t.tw * 10).toBeCloseTo(210 - MARGIN * 2, 6);
      const have = new Set(t.pages.map((p) => `${p.row},${p.col}`));
      expect(t.lays.length).toBe(list.length);
      for (const l of t.lays)
        for (const [x, y] of l.line) {
          const [u, w] = [x + l.x, t.height - (y + l.y)];
          expect(u >= 0 && u <= t.width && w >= 0 && w <= t.height, `${s.id} ${l.id}`).toBe(true);
          expect(
            have.has(`${Math.floor(w / t.th)},${Math.floor(u / t.tw)}`),
            `${s.id} ${l.id}`,
          ).toBe(true);
        }
    }
  });
  it('整張與 SVG：單位就是公釐', async () => {
    const [page] = await read(
      await patternPdf({ title: '測試', about: '', sheets, paper: null, word: async () => null }),
    );
    const wide = Math.max(
      ...sheets.map((s) => boundsOf([s.outline]).x1 - boundsOf([s.outline]).x0),
    );
    expect(page!.size.width / PT).toBeGreaterThan(wide * 10);
    const svg = patternSvg(sheets, '測試');
    const [, w, box] = svg.match(/width="([\d.]+)mm"[^>]*viewBox="0 0 ([\d.]+) /)!;
    expect(w).toBe(box);
    const back = sheets.find((s) => s.id === 'back')!;
    const g = svg.match(/<g id="back">.*?<\/g>/)![0];
    const d = g.match(/class="cut" d="([^"]+)"/)![1]!;
    const xs = [...d.matchAll(/[ML](-?[\d.]+) /g)].map((m) => Number(m[1]));
    const b = boundsOf([back.outline]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo((b.x1 - b.x0) * 10, 1);
  });
});

describe('總圖、排布、縫製順序', () => {
  it('每個範本都有步驟與圖；布排得下', () => {
    for (const { s, v } of samples) {
      const sheets = sheetsOf(v, allow);
      const c = cuttingOf(v, sheets, 110);
      expect(c.lays.length, s.id).toBe(sheets.reduce((n, q) => n + q.piece.count, 0));
      expect(c.length).toBeGreaterThan(3);
      const steps = stepsOf(v, allow);
      expect(steps.length, s.id).toBeGreaterThan(3);
      const known = new Set(v.pieces.map((p) => p.id));
      for (const q of steps) {
        expect(q.lines.join(''), `${s.id} ${q.id}`).not.toMatch(/NaN|undefined|null/);
        for (const p of q.show) expect(known.has(p.piece)).toBe(true);
        stepPicture(v, q);
      }
      expect(guidePages(v, allow, s.name, PAPER_SIZE.A4).length).toBeGreaterThan(0);
    }
  });
  it('布不夠寬的那一片會說', () => {
    const cloak = samples.find((q) => q.s.id === 'cloak')!.v;
    expect(cuttingOf(cloak, sheetsOf(cloak, allow), 40).over.length).toBeGreaterThan(0);
  });
  it('總圖上點得到每一片', () => {
    const v = samples[0]!.v;
    const b = boardOf(sheetsOf(v, allow), v.s);
    const pic = boardPicture(b, 1000, { changed: new Set(['front']), big: 30 });
    const hit = new Set<string | null>();
    for (let x = 0; x < pic.width; x += 12)
      for (let y = 0; y < pic.height; y += 12) hit.add(pieceAt(b, 1000, x, y));
    for (const s of b.sheets) expect(hit.has(s.id), s.id).toBe(true);
  });
});

describe('選項、範本、讀檔', () => {
  it('選了哪個就是哪個，配不上的讓開', () => {
    const from = [D.BASE, ...SAMPLES.map(designOf)].filter((d) => d.kind === 'top');
    const lists = {
      neck: D.NECKS,
      collar: D.COLLARS,
      open: D.OPENS,
      chest: D.CHESTS,
      fit: D.FITS,
      skirt: D.SKIRTS,
      sleeve: D.SLEEVES,
      cuff: D.CUFFS,
    } as const;
    for (const d of from)
      for (const [k, list] of Object.entries(lists) as [keyof typeof lists, readonly string[]][])
        for (const v of list) {
          const next = D.choose(d, k, v as never);
          expect(next[k], `${k} ${v}`).toBe(v);
          expect(D.settle(next)).toEqual(next);
        }
    expect(D.choose({ ...D.BASE, collar: 'sailor', neck: 'v' }, 'neck', 'round').collar).toBe(
      'none',
    );
  });
  it('範本：編號不重複、讀得回來；填過自己的尺寸不會被換掉', () => {
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
    for (const s of SAMPLES) {
      const d: SewDoc = initialDoc();
      applySample(d, s);
      expect(d.who).toBe(s.who);
      expect(normalize(JSON.parse(JSON.stringify(d))), s.id).toEqual(d);
    }
    const mine = { ...initialDoc(), own: { bust: 95 } };
    applySample(mine, SAMPLES.find((s) => s.id === 'wizard')!);
    expect([mine.who, measuresOf(mine).bust]).toEqual(['woman', 95]);
    applySample(mine, SAMPLES.find((s) => s.id === 'plushhood')!);
    expect([mine.who, mine.own]).toEqual(['plush', {}]);
  });
  it('壞掉的檔案會補成可以用的', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      who: 'doll',
      size: 'XXL',
      own: { bust: 9999, waist: 'x' },
      d: { collar: 'sailor', neck: 'square', sleeveLong: -5 },
      allow: { seam: 99 },
      bolt: 1,
    });
    expect(d.size).toBe(DEFAULT_SIZE.doll);
    expect(d.own.waist).toBeUndefined();
    expect(d.own.bust).toBeLessThan(100);
    expect(d.d).toMatchObject({ collar: 'sailor', neck: 'v', sleeveLong: 15 });
    expect([d.allow.seam, d.bolt]).toEqual([3, 30]);
  });
  it('每個選項都有名字與縮圖', () => {
    const all: [string, readonly string[], Record<string, string>][] = [
      ['neck', D.NECKS, L.NECK_NAMES],
      ['collar', D.COLLARS, L.COLLAR_NAMES],
      ['open', D.OPENS, L.OPEN_NAMES],
      ['chest', D.CHESTS, L.CHEST_NAMES],
      ['fit', D.FITS, L.FIT_NAMES],
      ['skirt', D.SKIRTS, L.SKIRT_NAMES],
      ['sleeve', D.SLEEVES, L.SLEEVE_NAMES],
      ['cuff', D.CUFFS, L.CUFF_NAMES],
      ['waist', D.WAISTS, L.WAIST_NAMES],
      ['legs', D.LEGS, L.LEG_NAMES],
      ['capeNeck', D.CAPE_NECKS, L.CAPE_NECK_NAMES],
      ['sample', SAMPLES.map((s) => s.id), Object.fromEntries(SAMPLES.map((s) => [s.id, s.name]))],
    ];
    for (const [kind, ids, names] of all)
      for (const id of ids) {
        expect(names[id], `${kind} ${id}`).toBeTruthy();
        /* 不接裙子畫一個「沒有」的圈 */
        if (kind !== 'skirt' || id !== 'none')
          expect(thumbUrl(kind, id), `${kind} ${id}`).toBeTruthy();
      }
    for (const f of FABRIC_IDS) expect(L.FABRIC_LABELS[f]).toBeTruthy();
  });
});

describe('立體預覽', () => {
  /** 縫好、垂到不動；回傳最後的樣子 */
  const dress = (id: string) => {
    const s = SAMPLES.find((q) => q.id === id)!;
    const sim = new Sim({ d: designOf(s), who: s.who, m: usual(s.who), fabric: s.fabric });
    let f = sim.frame();
    let n = 1;
    while (!f.still && n < 400) {
      f = sim.frame();
      n++;
    }
    let [low, top, side] = [Infinity, -Infinity, 0];
    for (let i = 0; i < f.x.length; i += 3) {
      low = Math.min(low, f.x[i + 1]!);
      top = Math.max(top, f.x[i + 1]!);
      side = Math.max(side, Math.abs(f.x[i]!));
    }
    return { sim, x: f.x, still: f.still, low, top, side };
  };
  it('襯衫穿在肩膀上，釦子都在布上，算到後來會停', () => {
    const r = dress('shirt');
    expect(r.still).toBe(true);
    expect(r.x.every(Number.isFinite)).toBe(true);
    /* 0＝頸側：領子在脖子上、下襬在臀部，沒有滑下去 */
    expect(r.top).toBeGreaterThan(0);
    expect(r.top).toBeLessThan(12);
    expect(r.low).toBeGreaterThan(-80);
    expect(r.sim.garment.opening?.kind).toBe('lap');
    expect(r.sim.garment.buttons.length).toBeGreaterThan(4);
  });
  it('百褶裙：褶子站著不塌，拉鍊在後面', () => {
    const r = dress('pleats');
    const waist = usual('woman').back;
    expect(r.still).toBe(true);
    expect(Math.abs(r.top + waist)).toBeLessThan(12);
    expect(r.side).toBeLessThan(32);
    /* 花色照真的布：紙型用三倍的布，圖樣也走三倍 */
    const g = r.sim.garment;
    let wide = 0;
    for (let t = 0; t < g.piece.length; t++)
      if (g.piece[t] === 0) wide = Math.max(wide, ...[0, 2, 4].map((c) => g.uv[t * 6 + c]!));
    const v = draftOf(designOf(SAMPLES.find((s) => s.id === 'pleats')!), 'woman', usual('woman'));
    expect(wide).toBeGreaterThan(v.skirt!.pleat!.take * v.skirt!.pleat!.n * 0.9);
  });
  it('娃娃的尺寸也放大到同一個大小算', () => {
    const r = dress('dollsailor');
    expect(r.still).toBe(true);
    expect(r.x.every(Number.isFinite)).toBe(true);
    expect(r.top - r.low).toBeGreaterThan(50);
    expect(r.sim.garment.opening?.kind).toBe('zip');
  });
});
