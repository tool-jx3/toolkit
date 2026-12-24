/** 讀 Tiled 的 .tmx、.tsx 用的小型 XML 讀法（只有標籤、屬性、文字；在 Worker 與測試裡也能用，不靠 DOMParser） */
export interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}
const NAMED: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const plain = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, k: string) => {
    if (k[0] !== '#') return NAMED[k] ?? all;
    const n = /^#x/i.test(k) ? Number.parseInt(k.slice(2), 16) : Number(k.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });

/** 讀不出來時回傳 null */
export function readXml(source: string): XmlNode | null {
  const root: XmlNode = { tag: '', attrs: {}, children: [], text: '' };
  const open: XmlNode[] = [root];
  const token =
    /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<![^>]*>|<\/\s*([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const m of source.matchAll(token)) {
    const here = open[open.length - 1]!;
    if (m[1] !== undefined) here.text += m[1];
    else if (m[6] !== undefined) here.text += plain(m[6]);
    else if (m[2]) {
      if (open.length < 2 || here.tag !== m[2]) return null;
      open.pop();
    } else if (m[3]) {
      const attrs: Record<string, string> = {};
      for (const a of (m[4] ?? '').matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
        attrs[a[1]!] = plain(a[2] ?? a[3] ?? '');
      const node: XmlNode = { tag: m[3], attrs, children: [], text: '' };
      here.children.push(node);
      if (!m[5]) open.push(node);
    }
  }
  return open.length === 1 && root.children.length === 1 ? root.children[0]! : null;
}
