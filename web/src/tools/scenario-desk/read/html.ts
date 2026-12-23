/** HTML → 內文。別人的檔案、貼上的內容都先變成沒有掛在畫面上的 HTML，再照 schema 留下認得的。 */
import { DOMParser as PmParser } from '@tiptap/pm/model';
import type { Doc } from '../model';
import { schema } from '../schema';
import { kids } from '../text';

export interface PictureSource {
  bytes: Uint8Array;
  type: string;
  name: string;
}

export interface Read {
  /** 檔案裡寫的標題；沒有就是空的 */
  title: string;
  blocks: Doc[];
  /** `<img data-picture="…">` 指到的圖；收進劇本時才存進圖片庫 */
  pictures: Map<string, PictureSource>;
  /** 台詞的說話者（劇本排版台的原稿才有） */
  speakers?: { id: string; name: string }[];
  notes: string[];
}

export const parseHtml = (html: string): Document =>
  new DOMParser().parseFromString(html, 'text/html');

/** 節點的範圍 → 內文的區塊（schema 不收的標籤只留文字） */
export function blocksOf(root: HTMLElement): Doc[] {
  const doc = PmParser.fromSchema(schema).parse(root);
  return kids(doc.toJSON() as Doc);
}

const DATA_URL = /^data:(image\/[\w.+-]+);base64,([\s\S]+)$/;

function fromDataUrl(url: string): PictureSource | null {
  const m = DATA_URL.exec(url);
  if (!m) return null;
  try {
    const raw = atob(m[2].replace(/\s/g, ''));
    return { bytes: Uint8Array.from(raw, (c) => c.charCodeAt(0)), type: m[1], name: '' };
  } catch {
    return null;
  }
}

/** 圖片換成編輯器的圖片節點；外部網址的圖讀不到，換成說明文字 */
export function takePictures(
  root: HTMLElement,
  pictures: Map<string, PictureSource>,
): { lost: number } {
  let lost = 0;
  for (const img of root.querySelectorAll('img')) {
    if (img.dataset.picture) {
      img.dataset.asset = img.dataset.picture;
      continue;
    }
    if (img.dataset.asset) img.removeAttribute('data-asset');
    const found = fromDataUrl(img.getAttribute('src') ?? '');
    if (found) {
      const id = `picture-${pictures.size}`;
      pictures.set(id, { ...found, name: img.alt });
      img.dataset.asset = id;
      continue;
    }
    lost++;
    img.replaceWith(root.ownerDocument.createTextNode(img.alt ? `［圖：${img.alt}］` : ''));
  }
  return { lost };
}

const SKIP = 'script, style, template, noscript, iframe, object, svg, nav, form, button, select';

export function readHtml(html: string): Read {
  const doc = parseHtml(html);
  for (const el of doc.querySelectorAll(SKIP)) el.remove();
  const pictures: Read['pictures'] = new Map();
  const { lost } = takePictures(doc.body, pictures);
  return {
    title: doc.title.trim(),
    blocks: blocksOf(doc.body),
    pictures,
    notes: lost ? [`${lost} 張圖放在別的網站，沒有帶進來。`] : [],
  };
}
