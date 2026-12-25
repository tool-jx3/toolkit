/**
 * 畫成圖與匯出（規格 3.4）：PNG（這張卡、全部的卡），倍率 0.5／1／2。
 * 先等字型與用到的圖讀好再畫：先「試畫」一次記下用到哪些圖，讀好之後再正式畫。
 */
import { abortError as aborted } from '@/core/encode/cancel';
import { ensureFont } from '@/core/fonts';
import type { SentCard } from '@/core/handoff/cards';
import { canvasToBlob, makeCanvas } from '@/core/image';
import type { ExportBatchOutput, ExportContext, ExportOutput } from '@/ui';
import { type Card, cardFileStem, type IconRef, type SkillCardDoc } from './model';
import { cardText, clearWidths, drawCard, layoutCard, type RenderEnv } from './render';
import { activePack, images, type Library, packStatusOf } from './store';
import { S } from './strings';

/** 卡片的字型 */
export const CARD_FONT = 'Noto Sans TC';

export function makeEnv(
  doc: SkillCardDoc,
  lib: Library,
  image: (ref: IconRef) => ReturnType<RenderEnv['image']> = (ref) => images.get(ref),
): RenderEnv {
  const pack = activePack(lib);
  return {
    attrs: doc.attrs,
    keywords: doc.keywords,
    pack,
    packStatus: packStatusOf(pack),
    image,
    portrait: (id) => image(`asset:${id}`),
    font: CARD_FONT,
  };
}

/** 等字型（只下載用到的字）；載好後量過的字寬作廢 */
export async function ensureCardFonts(text: string): Promise<void> {
  await Promise.all([ensureFont(CARD_FONT, 400, text), ensureFont(CARD_FONT, 700, text)]).catch(
    () => undefined,
  );
  clearWidths();
}

/** 這張卡用到哪些圖（試畫一次記下來） */
export function refsOf(card: Card, doc: SkillCardDoc, lib: Library): IconRef[] {
  const seen = new Set<IconRef>();
  const env = makeEnv(doc, lib, (ref) => {
    seen.add(ref);
    return null;
  });
  const c = makeCanvas(4, 4);
  const ctx = c.getContext('2d') as CanvasRenderingContext2D | null;
  if (ctx) drawCard(ctx, env, card);
  return [...seen];
}

/** 畫成畫布（倍率 scale） */
export async function renderCard(
  card: Card,
  doc: SkillCardDoc,
  lib: Library,
  scale: number,
): Promise<HTMLCanvasElement | OffscreenCanvas> {
  await ensureCardFonts(cardText(card, doc));
  await images.ensure(refsOf(card, doc, lib));
  const env = makeEnv(doc, lib);
  const probe = makeCanvas(4, 4);
  const pctx = probe.getContext('2d') as CanvasRenderingContext2D;
  const size = layoutCard(pctx, env, card);
  const w = Math.max(1, Math.round(size.width * scale));
  const h = Math.max(1, Math.round(size.height * scale));
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.scale(w / size.width, h / size.height);
  drawCard(ctx, env, card);
  return canvas;
}

async function cardOutput(
  card: Card,
  index: number,
  doc: SkillCardDoc,
  lib: Library,
  scale: number,
  used: Set<string>,
): Promise<ExportOutput> {
  const canvas = await renderCard(card, doc, lib, scale);
  const blob = await canvasToBlob(canvas, 'image/png');
  let stem =
    cardFileStem(card, index)
      .replace(/[\\/:*?"<>|]/g, '')
      .trim() || `${S.preview.zipName}${index + 1}`;
  let n = 2;
  const base = stem;
  while (used.has(stem.toLowerCase())) stem = `${base}_${n++}`;
  used.add(stem.toLowerCase());
  return { blob, fileName: `${stem}.png`, width: canvas.width, height: canvas.height };
}

/** 全部的卡，給「卡牌與小冊子列印」（2 倍） */
export async function cardsToPrint(doc: SkillCardDoc, lib: Library): Promise<SentCard[]> {
  const out: SentCard[] = [];
  const used = new Set<string>();
  for (const [i, c] of doc.cards.entries()) {
    const { blob, fileName } = await cardOutput(c, i, doc, lib, 2, used);
    out.push({ name: fileName.replace(/\.png$/, ''), front: blob });
  }
  return out;
}

export async function exportCards(
  which: 'current' | 'all',
  doc: SkillCardDoc,
  lib: Library,
  scale: number,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput | ExportBatchOutput> {
  const list = which === 'all' ? doc.cards : doc.cards.filter((c) => c.id === doc.currentId);
  const used = new Set<string>();
  const files: ExportOutput[] = [];
  for (let i = 0; i < list.length; i++) {
    if (signal.aborted) throw aborted();
    onProgress(i / list.length);
    const index = doc.cards.indexOf(list[i]);
    files.push(await cardOutput(list[i], index, doc, lib, scale, used));
  }
  onProgress(1);
  if (which === 'current') return files[0];
  return { files, zipName: S.preview.zipName };
}
