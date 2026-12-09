/**
 * 按鈕圖的圖示（規格 F27、3.5）：本站介面用的 lucide 圖示組裡挑 30 個跑團常用的。
 *
 * 畫到 canvas 時用圖示元件本身的向量（24 × 24、線寬 2、圓頭圓角、不填色）：
 * 元件是 forwardRef，呼叫它的 render 拿到 lucide 的 Icon 元素，元素的 `icon.node` 就是 [標籤, 屬性][]；
 * 換成 Path2D 再描邊。拿不到（lucide 改版）時 iconNode 回傳 null、不畫圖示（單元測試會先抓到）。
 */
import {
  BookOpen,
  Castle,
  Cat,
  CloudLightning,
  CloudRain,
  CloudSun,
  Coins,
  Compass,
  Crown,
  Dice5,
  Dices,
  DoorOpen,
  Drama,
  Eye,
  Flame,
  FlaskConical,
  Footprints,
  Gem,
  Ghost,
  Heart,
  Hourglass,
  KeyRound,
  type LucideIcon,
  Map as MapIcon,
  MessageCircleQuestion,
  MoonStar,
  Music,
  ScrollText,
  Search,
  Shield,
  Skull,
  Smile,
  Sparkles,
  Swords,
  Tent,
  Trees,
  Users,
  Utensils,
  WandSparkles,
  Zap,
} from 'lucide-react';

export const ICONS = {
  'dice-5': Dice5,
  dices: Dices,
  swords: Swords,
  shield: Shield,
  skull: Skull,
  ghost: Ghost,
  drama: Drama,
  eye: Eye,
  search: Search,
  'key-round': KeyRound,
  'door-open': DoorOpen,
  footprints: Footprints,
  map: MapIcon,
  compass: Compass,
  castle: Castle,
  tent: Tent,
  trees: Trees,
  'cloud-sun': CloudSun,
  'cloud-rain': CloudRain,
  'cloud-lightning': CloudLightning,
  'moon-star': MoonStar,
  flame: Flame,
  zap: Zap,
  sparkles: Sparkles,
  'wand-sparkles': WandSparkles,
  'flask-conical': FlaskConical,
  'scroll-text': ScrollText,
  'book-open': BookOpen,
  gem: Gem,
  coins: Coins,
  crown: Crown,
  heart: Heart,
  smile: Smile,
  users: Users,
  cat: Cat,
  utensils: Utensils,
  music: Music,
  hourglass: Hourglass,
  'message-circle-question': MessageCircleQuestion,
} satisfies Record<string, LucideIcon>;

export type IconId = 'none' | keyof typeof ICONS;
export const ICON_IDS = ['none', ...Object.keys(ICONS)] as IconId[];

export type IconNode = readonly (readonly [string, Readonly<Record<string, string | number>>])[];

const nodeCache = new Map<string, IconNode | null>();

/** 圖示的向量資料（[標籤, 屬性][]）；拿不到時 null */
export function iconNode(id: IconId): IconNode | null {
  if (id === 'none') return null;
  const hit = nodeCache.get(id);
  if (hit !== undefined) return hit;
  let node: IconNode | null = null;
  try {
    const comp = ICONS[id] as unknown as {
      render?: (props: object, ref: null) => { props?: { icon?: { node?: unknown } } } | null;
    };
    const el = comp.render?.({}, null);
    const raw = el?.props?.icon?.node;
    if (Array.isArray(raw) && raw.every((x) => Array.isArray(x) && typeof x[0] === 'string'))
      node = raw as unknown as IconNode;
  } catch {
    node = null;
  }
  nodeCache.set(id, node);
  return node;
}

const nums = (attrs: Readonly<Record<string, string | number>>, ...keys: string[]): number[] =>
  keys.map((k) => Number(attrs[k] ?? 0));

/** 一個 SVG 元素 → Path2D（lucide 用到的 path、circle、ellipse、rect、line、polyline、polygon） */
function elementPath(tag: string, a: Readonly<Record<string, string | number>>): Path2D | null {
  if (tag === 'path') return typeof a.d === 'string' ? new Path2D(a.d) : null;
  const p = new Path2D();
  if (tag === 'circle') {
    const [cx, cy, r] = nums(a, 'cx', 'cy', 'r');
    p.arc(cx, cy, r, 0, Math.PI * 2);
    return p;
  }
  if (tag === 'ellipse') {
    const [cx, cy, rx, ry] = nums(a, 'cx', 'cy', 'rx', 'ry');
    p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    return p;
  }
  if (tag === 'rect') {
    const [x, y, w, h] = nums(a, 'x', 'y', 'width', 'height');
    const rx = Number(a.rx ?? a.ry ?? 0);
    if (rx > 0) p.roundRect(x, y, w, h, Math.min(rx, w / 2, h / 2));
    else p.rect(x, y, w, h);
    return p;
  }
  if (tag === 'line') {
    const [x1, y1, x2, y2] = nums(a, 'x1', 'y1', 'x2', 'y2');
    p.moveTo(x1, y1);
    p.lineTo(x2, y2);
    return p;
  }
  if (tag === 'polyline' || tag === 'polygon') {
    const pts = String(a.points ?? '')
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    for (let i = 0; i + 1 < pts.length; i += 2) {
      if (i === 0) p.moveTo(pts[i], pts[i + 1]);
      else p.lineTo(pts[i], pts[i + 1]);
    }
    if (tag === 'polygon') p.closePath();
    return p;
  }
  return null;
}

const pathCache = new Map<string, Path2D[]>();

/** 在 (x, y) 畫 size × size 的圖示（線寬照 lucide 的 2／24 等比） */
export function drawIcon(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  id: IconId,
  x: number,
  y: number,
  size: number,
  color: string,
): boolean {
  const node = iconNode(id);
  if (!node) return false;
  let paths = pathCache.get(id);
  if (!paths) {
    paths = node.map(([tag, attrs]) => elementPath(tag, attrs)).filter((p): p is Path2D => !!p);
    pathCache.set(id, paths);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of paths) ctx.stroke(p);
  ctx.restore();
  return true;
}
