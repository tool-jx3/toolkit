/**
 * 輸出：瀏覽器來源的網址、OBS 場景群組 JSON、離線包 ZIP（每個場景一個單檔 HTML）、每個場景的 PNG。
 * 畫面都是 scene/ 的同一份程式；離線包把樣式、圖、字型的子集、`runStage` 都放進一個 HTML，不需要網路與其他檔案。
 */
import { chatUrlFrom, parseStreamkitVoiceUrl } from '@/ccfolia';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { ensureFonts, findGoogleFont, googleFontSubsetCss } from '@/core/fonts';
import { canvasToBlob } from '@/core/image';
import { scriptJson, standaloneDocument, styleText } from '@/core/interactive';
import { rasterizeElement } from '@/core/paged/raster';
import type { ExportBatchOutput, ExportContext, ExportOutput } from '@/ui';
import { imageDataUrls } from './images';
import {
  enabledScenes,
  type Hookup,
  hasOwnImages,
  type LiveSceneId,
  type Pack,
  packImageIds,
  sceneImages,
  specOf,
} from './model';
import {
  folderPath,
  localFile,
  type ObsCollection,
  type OverlayExtra,
  type OverlayScene,
  obsCollection,
} from './obs';
import type { Hold } from './SceneView';
import { addressHash } from './scene/address';
import type { Box } from './scene/areas';
import { fitStage } from './scene/fit';
import { facesOf, fontSheetUrl } from './scene/looks';
import { buildStage, sceneAreas } from './scene/markup';
import { runStage } from './scene/run';
import { sceneCss } from './scene/sheet';
import {
  isLiveScene,
  SCENE_IDS,
  type SceneId,
  type SceneSpec,
  STAGE_H,
  STAGE_W,
} from './scene/spec';
import { charsOf, fontsToLoad } from './sceneText';
import { S } from './strings';

/* ---------- 網址 ---------- */

/** 畫面頁的網址（工具頁的旁邊；線上是本站的網址，本機預覽是目前的網址） */
export function scenePageUrl(href: string = location.href): string {
  const u = new URL('scene.html', href);
  u.hash = '';
  u.search = '';
  return u.href;
}
export const sceneUrl = (d: Pack, id: SceneId, page: string = scenePageUrl()): string =>
  page + addressHash(specOf(d, id));

/* ---------- 接上別的工具 ---------- */

/** 填好的網址（聊天視窗：房間網址的聊天頁；通話立繪：Streamkit 的語音網址）；沒填或看不懂時 null */
export const hookupUrl = (kind: 'chat' | 'voice', h: Hookup): string | null =>
  kind === 'chat' ? chatUrlFrom(h.url) : parseStreamkitVoiceUrl(h.url) ? h.url.trim() : null;

/** 放在畫面的哪裡：聊天視窗在聊天區裡面、通話立繪蓋住全部的鏡頭框；那個場景沒有這一塊時 null */
export function hookupBox(d: Pack, kind: 'chat' | 'voice', scene: LiveSceneId): Box | null {
  const areas = sceneAreas(specOf(d, scene));
  return kind === 'chat' ? areas.chatInner : areas.camsAll;
}

function extrasOf(d: Pack, scene: SceneId): OverlayExtra[] {
  if (!isLiveScene(scene)) return [];
  const id = scene as LiveSceneId;
  const out: OverlayExtra[] = [];
  for (const kind of ['voice', 'chat'] as const) {
    const h = d[kind];
    const url = hookupUrl(kind, h);
    const box = h[id] ? hookupBox(d, kind, id) : null;
    if (!url || !box) continue;
    /* 兩個場景的大小一樣時共用同一個來源（同名）；不一樣時各一個 */
    const other: LiveSceneId = id === 'play' ? 'talk' : 'play';
    const twin = d.on[other] && h[other] ? hookupBox(d, kind, other) : null;
    const shared = !twin || (twin.w === box.w && twin.h === box.h);
    const name = shared ? S.obs.extra[kind] : S.obs.extraIn(S.obs.extra[kind], S.scenes[id]);
    out.push({ name, url, css: h.css, box });
  }
  return out;
}

/* ---------- 場景群組 ---------- */

/** 離線包裡的檔名（英數，OBS 的檔案路徑最不容易出問題） */
export const sceneFile = (id: SceneId): string => `${SCENE_IDS.indexOf(id) + 1}-${id}.html`;

export const collectionName = (d: Pack): string => S.obs.collection(d.name.trim());

/** folder：null＝線上的網址；字串＝離線包（空字串時用「./檔名」；obs.ts 開頭的說明） */
export function packCollection(
  d: Pack,
  folder: string | null,
  page: string = scenePageUrl(),
): ObsCollection {
  const list: OverlayScene[] = enabledScenes(d).map((id) => ({
    name: S.scenes[id],
    source: S.obs.source(S.scenes[id]),
    at:
      folder === null ? { url: sceneUrl(d, id, page) } : { file: localFile(folder, sceneFile(id)) },
    extras: extrasOf(d, id),
  }));
  return obsCollection(collectionName(d), list);
}

const fileBase = (d: Pack): string => {
  const name = safeFileName(d.name.trim(), { fallback: '', maxLength: 24 });
  return name ? `${name}_` : '';
};
const jsonBlob = (v: unknown) =>
  new Blob([JSON.stringify(v, null, 2)], { type: 'application/json' });

export function exportCollection(d: Pack): ExportOutput {
  if (hasOwnImages(d)) throw new Error(S.links.blocked);
  const data = packCollection(d, null);
  return {
    blob: jsonBlob(data),
    fileName: `${fileBase(d)}${S.files.collection}.json`,
    details: [
      { label: S.details.scenes, value: S.details.sceneCount(data.scene_order.length) },
      { label: S.details.sources, value: String(data.sources.length - data.scene_order.length) },
    ],
  };
}

/* ---------- 單檔 HTML ---------- */

/** 用到的 Google 字型的子集（@font-face，data URL）；有載不到的時 missing＝true */
export async function embeddedFonts(
  specs: readonly SceneSpec[],
): Promise<{ css: string; missing: boolean }> {
  if (!specs.length) return { css: '', missing: false };
  const chars = [...new Set(specs.flatMap((s) => Array.from(charsOf(s))))];
  const set = facesOf(specs[0]);
  const wanted = new Map<string, Set<number>>();
  for (const f of [...set.title, ...set.body, set.digits]) {
    if (specs[0].font && !specs[0].font.web && f.family === specs[0].font.family) continue;
    wanted.set(f.family, (wanted.get(f.family) ?? new Set()).add(f.weight));
  }
  const parts = await Promise.all(
    [...wanted].map(([family, weights]) => {
      const entry = findGoogleFont(family);
      /* 只有英數的字型不要去要中文字 */
      const latin = !!entry && entry.scripts.every((x) => x === 'latin');
      const mine = latin ? chars.filter((c) => c < '\u0250') : chars;
      return googleFontSubsetCss(family, new Map([...weights].map((w) => [w, mine])), {
        space: true,
      });
    }),
  );
  return {
    css: parts.filter((x): x is string => !!x).join('\n'),
    missing: parts.some((x) => x === null),
  };
}

const PAGE_CSS = 'html,body{margin:0;padding:0;overflow:hidden;background:transparent}';

/** 一個場景的單檔 HTML：畫好的舞台＋樣式＋倒數與時鐘的程式 */
export function offlineHtml(
  spec: SceneSpec,
  images: Parameters<typeof buildStage>[1],
  fonts: { css: string; missing: boolean },
): string {
  const stage = buildStage(spec, images);
  /* 字型沒有全部嵌進去時，有網路就從 Google Fonts 補，沒有網路用電腦上的字型 */
  const sheet = fonts.missing ? fontSheetUrl(spec) : null;
  const link = sheet ? `<link rel="stylesheet" href="${sheet.replace(/&/g, '&amp;')}">\n` : '';
  const script = `(${runStage.toString()})(document.querySelector(${scriptJson('.tks')}),true,${fitStage.toString()});`;
  return standaloneDocument({
    title: S.html.title(S.scenes[spec.scene], spec.name),
    css: styleText(PAGE_CSS + fonts.css + sceneCss(spec)),
    body: `${link}${stage.outerHTML}\n<script>\n${script}\n</script>`,
  });
}

export async function exportOffline(
  d: Pack,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const ids = enabledScenes(d);
  const folder = folderPath(d.folder);
  if (folder === null) throw new Error(S.offline.badFolder);
  const specs = ids.map((id) => specOf(d, id));
  onProgress(0.05, S.progress.fonts);
  const fonts = await embeddedFonts(specs);
  throwIfAborted(signal);
  onProgress(0.6, S.progress.pages);
  const urls = await imageDataUrls(packImageIds(d));
  const entries: ZipEntry[] = ids.map((id, i) => ({
    name: sceneFile(id),
    data: offlineHtml(
      specs[i],
      sceneImages(d, id, (key) => urls.get(key)),
      fonts,
    ),
  }));
  entries.push({
    name: S.files.offlineCollection,
    data: JSON.stringify(packCollection(d, folder), null, 2),
  });
  entries.push({
    name: S.files.readme,
    data: S.offline.readme({
      fontsMissing: fonts.missing,
      folder,
      hookup: ids.some((id) => extrasOf(d, id).length > 0),
    }),
  });
  throwIfAborted(signal);
  const zip = zipFiles(entries);
  onProgress(1);
  return {
    blob: new Blob([zip], { type: 'application/zip' }),
    fileName: `${fileBase(d)}${S.files.offline}.zip`,
    details: [
      { label: S.details.scenes, value: S.details.sceneCount(ids.length) },
      { label: S.details.fonts, value: fonts.missing ? S.details.fontsMissing : S.details.fontsIn },
    ],
  };
}

/* ---------- PNG ---------- */

/** 畫成 1920 × 1080 的點陣圖：和預覽同一份畫面，沒有動畫的樣子；倒數停在 hold。字型要先載進頁面（量寬度用） */
export async function scenePng(
  spec: SceneSpec,
  images: Parameters<typeof buildStage>[1],
  hold: Exclude<Hold, 'run'>,
  fontCss: string,
): Promise<Blob> {
  const still = { ...spec, motion: false };
  const css = fontCss + sceneCss(still);
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:-${STAGE_W * 2}px;top:0;width:${STAGE_W}px;height:${STAGE_H}px;pointer-events:none`;
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = css;
  const stage = buildStage(still, images);
  stage.dataset.settled = '';
  stage.dataset.hold = hold;
  root.append(style, stage);
  document.body.append(host);
  try {
    runStage(stage, false, fitStage).stop();
    const canvas = await rasterizeElement(stage, { css, scale: 1, background: null });
    return await canvasToBlob(canvas, 'image/png');
  } finally {
    host.remove();
  }
}

export async function exportPngs(
  d: Pack,
  ids: readonly SceneId[],
  hold: Hold,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput | ExportBatchOutput> {
  const specs = ids.map((id) => specOf(d, id));
  onProgress(0.05, S.progress.fonts);
  const fonts = await embeddedFonts(specs);
  await ensureFonts(specs.flatMap((s) => fontsToLoad(s, charsOf(s))));
  const urls = await imageDataUrls(packImageIds(d));
  const files: ExportOutput[] = [];
  for (const [i, id] of ids.entries()) {
    throwIfAborted(signal);
    onProgress(0.4 + (0.6 * i) / ids.length, S.progress.png(S.scenes[id]));
    files.push({
      blob: await scenePng(
        specs[i],
        sceneImages(d, id, (key) => urls.get(key)),
        hold === 'run' ? 'start' : hold,
        fonts.css,
      ),
      fileName: `${fileBase(d)}${S.scenes[id]}.png`,
      width: STAGE_W,
      height: STAGE_H,
    });
  }
  onProgress(1);
  const details = [
    { label: S.details.fonts, value: fonts.missing ? S.details.fontsMissing : S.details.fontsIn },
  ];
  if (files.length === 1) return { ...files[0], details };
  return { files, zipName: `${fileBase(d)}${S.files.pngs}`, details };
}
