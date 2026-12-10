/**
 * 斷面圖產生器：整張重畫（匯出 PNG、房間 ZIP 的場景、編輯畫面）的畫法指令和改版前**逐個相同**（規格 D26 2026-12-10：
 * 拖曳設備時的快取把 drawScene 拆成幾段，沒有在拖曳時照舊一次畫完）。
 *
 * 用「記錄畫布」（tests/helpers/recordingCanvas.ts）把每一個畫布指令算成雜湊：指令相同＝像素相同，和平台、字型無關。
 * 6 個範例 × GM 用／PL 用／公開差分用 × 四種環境 × 淹水開關（整張含圖框），每個範例另外六種樣式 × 三種範圍（夜）、
 * 編輯畫面（選取設備、區域、通道、備註與隔間的把手）、房間 ZIP 的場景（祕密區域剪在範圍裡）、格線與樓層標示、沒有圖框與名字。
 *
 * 基準檔 `fixtures/cross-section-render-hashes.json` 是改版前的程式（`45f2025`）產生的。
 * 要刻意改變畫法時，用 `UPDATE_GOLDEN=1 npx vitest run tests/unit/cross-section-render-hash.test.ts` 重新產生並在規格寫明。
 */
import { afterAll, describe, expect, it } from 'vitest';
import { type ExportSettings, renderPng } from '@/tools/cross-section/draw/export';
import { docRect, drawDoc, planOf, worldOf } from '@/tools/cross-section/draw/scene';
import {
  SAMPLE_IDS,
  type SampleId,
  sampleDoc,
  TRAIN_SAMPLE_IDS,
} from '@/tools/cross-section/model/samples';
import {
  type Audience,
  ENV_IDS,
  type SectionDoc,
  type SelRef,
  STYLE_IDS,
} from '@/tools/cross-section/model/types';
import { boardCanvas } from '@/tools/cross-section/zip/images';
import { boardOf, DEFAULT_ZIP, zipDoc } from '@/tools/cross-section/zip/plan';
import {
  installRecordingDocument,
  type RecordingCanvas,
  recordingCanvas,
  resetRecordingIds,
} from '../helpers/recordingCanvas';

interface NodeFs {
  readFileSync(p: string, enc: 'utf8'): string;
  writeFileSync(p: string, s: string): void;
  existsSync(p: string): boolean;
}
const dyn = <T>(name: string): Promise<T> => import(/* @vite-ignore */ name) as Promise<T>;
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const GOLDEN = new URL('../fixtures/cross-section-render-hashes.json', import.meta.url).pathname;

const EXP: ExportSettings = {
  crop: 'sheet',
  audience: 'player',
  env: 'day',
  longEdge: 1600,
  cellPx: 48,
  flood: false,
  transparent: false,
};

const AUDIENCES: Audience[] = ['gm', 'player', 'reveal'];

function png(doc: SectionDoc, e: Partial<ExportSettings>): string {
  resetRecordingIds();
  const c = renderPng(doc, { ...EXP, ...e }) as unknown as RecordingCanvas;
  return `${c.width}x${c.height}:${c.hash}`;
}

/** 編輯畫面：1280 × 900、每格 18 px、選取 sel */
function editor(doc: SectionDoc, sel: SelRef | null, audience: 'gm' | 'player' = 'gm'): string {
  resetRecordingIds();
  const cv = recordingCanvas(1280, 900);
  const c = cv.getContext('2d');
  const b = docRect(doc, 'sheet');
  c.setTransform(18, 0, 0, 18, 640 - (b.x + b.w / 2) * 18, 450 - (b.y + b.h / 2) * 18);
  drawDoc(c, doc, {
    audience,
    env: doc.env,
    flood: doc.flood ? doc.floodLevel || 34 : 0,
    crop: 'sheet',
    edit: { sel, handles: true },
  });
  return cv.hash;
}

/** 房間 ZIP 的場景（盤面大小） */
function board(doc: SectionDoc, e: (typeof ENV_IDS)[number], audience: Audience): string {
  resetRecordingIds();
  const z = zipDoc(doc, DEFAULT_ZIP.arrange);
  const plan = planOf(z);
  const b = boardOf(worldOf(plan), DEFAULT_ZIP.token);
  const c = boardCanvas(z, plan, b, e, true, audience) as unknown as RecordingCanvas;
  return `${c.width}x${c.height}:${c.hash}`;
}

function cases(id: SampleId): [string, () => string][] {
  const out: [string, () => string][] = [];
  const doc = sampleDoc(id);
  for (const audience of AUDIENCES)
    for (const e of ENV_IDS)
      for (const flood of [false, true])
        out.push([
          `${audience}|${e}|${flood ? 'flood' : 'dry'}`,
          () => png(doc, { audience, env: e, flood }),
        ]);
  for (const style of STYLE_IDS)
    for (const crop of ['sheet', 'map', 'vtt'] as const)
      out.push([
        `${style}|${crop}|night|gm`,
        () => png({ ...doc, style }, { crop, env: 'night', audience: 'gm', cellPx: 50 }),
      ]);
  out.push([
    'transparent|blackout|flood',
    () => png(doc, { transparent: true, env: 'blackout', flood: true, longEdge: 2400 }),
  ]);
  const extras: SectionDoc = {
    ...doc,
    grid: true,
    elevation: true,
    frame: false,
    labels: false,
    wear: 70,
  };
  out.push(['extras|after|gm', () => png(extras, { env: 'after', audience: 'gm' })]);
  const items = doc.mode === 'train' ? (doc.train?.items ?? []) : doc.items;
  const notes = doc.mode === 'train' ? (doc.train?.notes ?? []) : doc.notes;
  const picks: (SelRef | null)[] = [
    null,
    ...items.filter((_, i) => i % 5 === 0).map((it): SelRef => ({ kind: 'item', id: it.id })),
    ...notes.map((n): SelRef => ({ kind: 'note', id: n.id })),
  ];
  if (doc.mode !== 'train') {
    const rooms = doc.building.floors.flatMap((f) => f.rooms);
    picks.push({ kind: 'room', id: rooms[0].id }, { kind: 'room', id: rooms[rooms.length - 1].id });
    for (const s of doc.building.shafts) picks.push({ kind: 'shaft', id: s.id });
  }
  picks.forEach((sel, i) => {
    for (const e of ['day', 'night'] as const)
      out.push([
        `editor|${i}|${e}`,
        () => editor({ ...doc, env: e, flood: i % 2 === 1, floodLevel: 40 }, sel),
      ]);
  });
  out.push(['editor|player|blackout', () => editor({ ...doc, env: 'blackout' }, null, 'player')]);
  for (const audience of AUDIENCES)
    for (const e of ['day', 'after'] as const)
      out.push([`board|${audience}|${e}`, () => board(doc, e, audience)]);
  return out;
}

describe('整張重畫的畫法指令和改版前相同（D26 2026-12-10）', async () => {
  const fs = await dyn<NodeFs>('node:fs');
  const update = !!env?.UPDATE_GOLDEN || !fs.existsSync(GOLDEN);
  const golden: Record<string, string> = update
    ? {}
    : (JSON.parse(fs.readFileSync(GOLDEN, 'utf8')) as Record<string, string>);

  for (const id of [...SAMPLE_IDS, ...TRAIN_SAMPLE_IDS])
    it(`範例 ${id}`, () => {
      const r = installRecordingDocument();
      try {
        const current: Record<string, string> = {};
        for (const [k, f] of cases(id)) current[`${id}|${k}`] = f();
        if (update) Object.assign(golden, current);
        else for (const [k, v] of Object.entries(current)) expect(v, k).toBe(golden[k]);
      } finally {
        r();
      }
    });

  afterAll(() => {
    if (update) fs.writeFileSync(GOLDEN, `${JSON.stringify(golden, null, 2)}\n`);
  });
});
