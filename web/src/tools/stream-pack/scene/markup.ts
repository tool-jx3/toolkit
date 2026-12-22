/**
 * 場景 → 畫面的 DOM（舞台 `.tks`，1920 × 1080）。畫面頁、預覽、離線包（`outerHTML`）、PNG 都用這一份。
 *
 * 使用者的字一律用 textContent 放進去，不組 HTML 字串；只有 art.ts、icons 的固定圖形用 innerHTML。
 * 畫面分成幾層（`stageLayers`），內容沒變的層留著不動：預覽改一個字時，其他層的動畫不會從頭跑。
 */
import { type Areas, areasOf, type Box } from './areas';
import { backArt, titleRule } from './art';
import { LOOKS, paintOf } from './looks';
import {
  isLiveScene,
  type LinkEntry,
  type LinkKind,
  type SceneImages,
  type SceneSpec,
  STAGE_H,
} from './spec';
import { BEAM_LOOKS, LINK_NAMES, SCENE_WORDS } from './words';

type Kid = Node | string | null | undefined | false;

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = '',
  ...kids: Kid[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k) e.append(k);
  return e;
}
/** 固定的圖形（自己寫的 SVG／HTML 字串） */
function drawn(cls: string, fixed: string): HTMLElement {
  const e = make('div', cls);
  e.innerHTML = fixed;
  return e;
}
function at<E extends HTMLElement>(e: E, b: Box): E {
  e.style.cssText += `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;`;
  return e;
}

/* ---------- 字級 ---------- */

/** 這段字約幾個字寬（全形 1、半形 latin） */
export const widthOf = (text: string, latin = 0.58): number =>
  Array.from(text).reduce((sum, ch) => sum + ((ch.codePointAt(0) ?? 0) > 0x2e7f ? 1 : latin), 0);

/** 放進 room px 的字級：放得下用 base，放不下縮小，最小 min（再長就截斷成…） */
export function fitSize(text: string, room: number, base: number, min: number, latin?: number) {
  const w = widthOf(text, latin);
  return w <= 0 ? base : Math.max(min, Math.min(base, Math.floor(room / w)));
}

function sized(tag: 'b' | 'small' | 'span' | 'div', cls: string, text: string, size: number) {
  const e = make(tag, cls, text);
  e.style.fontSize = `${size}px`;
  return e;
}

/* ---------- 社群 ---------- */

/** 通用圖示（播放、對話、圖片、網站；不用平台的商標圖） */
const SIGN: Record<'play' | 'talk' | 'image' | 'group' | 'globe', string> = {
  play: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  talk: '<path d="M4 5h16v11h-8l-5 4v-4H4z"/>',
  image: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 16l5-5 4 4 3-3 4 4"/>',
  group: '<path d="M4 6h11v8H9l-3 3v-3H4z"/><path d="M18 9h2v8h-2v3l-3-3h-4"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.4 3 3.4 15 0 18M12 3c-3.4 3-3.4 15 0 18"/>',
};
const SIGN_OF: Record<LinkKind, keyof typeof SIGN> = {
  twitch: 'play',
  youtube: 'play',
  x: 'talk',
  plurk: 'talk',
  facebook: 'talk',
  threads: 'talk',
  bluesky: 'talk',
  instagram: 'image',
  discord: 'group',
  web: 'globe',
};

function linkChip(l: LinkEntry): HTMLElement {
  const sign = drawn(
    '',
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${SIGN[SIGN_OF[l.kind]]}</svg>`,
  ).firstElementChild;
  return make(
    'span',
    'link',
    sign,
    make('small', '', LINK_NAMES[l.kind]),
    make('span', '', l.text),
  );
}

/** 社群的一塊約多寬 */
const linkWidth = (l: LinkEntry): number =>
  94 + widthOf(LINK_NAMES[l.kind]) * 19 + widthOf(l.text) * 25;

/* ---------- 整面的畫面 ---------- */

const pad2 = (n: number) => String(n).padStart(2, '0');
/** 還沒開始跑的倒數（分鐘） */
const minutesText = (m: number) =>
  m >= 60 ? `${Math.floor(m / 60)}:${pad2(m % 60)}:00` : `${pad2(m)}:00`;

const isLead = (role: string) => role === 'GM' || role === 'KP';

const CARD_MAX = 376;

function castCard(spec: SceneSpec, i: number, face?: string): { card: HTMLElement; width: number } {
  const c = spec.cast[i];
  const role = make('span', isLead(c.role) ? 'role lead' : 'role', c.role);
  /* 卡片裡名字以外的寬度：左右留白、框線、身分、間隔、頭像 */
  const rest = 36 + widthOf(c.role) * 20 + 20 + 14 + (face ? 78 : 0);
  const name = c.name || c.pc;
  const under = c.name ? c.pc : '';
  const size = fitSize(name, CARD_MAX - rest, 28, 18);
  const card = make('div', 'who');
  if (face) {
    const img = make('img', 'face');
    img.src = face;
    img.alt = '';
    card.append(img);
  }
  card.append(
    role,
    make('div', '', sized('b', 'one', name, size), under && make('small', 'one', under)),
  );
  const text = Math.max(widthOf(name) * size, widthOf(under) * 20);
  return { card, width: Math.min(CARD_MAX, Math.max(200, rest + text)) };
}

/** 依寬度排成幾列（估計） */
function rowsOf(widths: readonly number[], room: number, gap: number): number {
  let rows = 0;
  let used = Number.POSITIVE_INFINITY;
  for (const w of widths) {
    if (used + gap + w > room) {
      rows++;
      used = w;
    } else used += gap + w;
  }
  return rows;
}

function fullLayers(spec: SceneSpec, images: SceneImages): [string, HTMLElement][] {
  const p = paintOf(spec);
  const look = LOOKS[spec.look];
  const back = make('div', 'ly back');
  if (images.photo) {
    const img = make('img', 'photo');
    img.src = images.photo;
    img.alt = '';
    const shade = make('div', 'art');
    shade.style.background = p.ground;
    shade.style.opacity = String(images.shade ?? 0.45);
    back.append(img, shade);
  } else back.innerHTML = backArt(spec.look, p);
  if (spec.look === 'mono') {
    const words = `${spec.title || spec.name || SCENE_WORDS.live}　／　`.repeat(10);
    for (const side of ['a', 'b'])
      back.append(make('div', `tape ${side}`, make('span', '', words), make('span', '', words)));
  }
  if (spec.look === 'glass') back.append(make('div', 'panel'));
  if (spec.look === 'dossier' && !images.photo)
    back.append(make('div', 'stamp', SCENE_WORDS.stamp));
  if (BEAM_LOOKS.includes(spec.look)) back.append(make('div', 'beam'));

  const layers: [string, HTMLElement][] = [['back', back]];
  const rows = rowsOf(spec.links.map(linkWidth), spec.look === 'dossier' ? 1400 : 1680, 16);
  const [padTop, padBottom] = look.pad;
  const space = STAGE_H - padTop - padBottom - (spec.links.length ? 70 + rows * 62 : 70);
  const mid = make('div', 'mid');
  mid.style.top = `${padTop}px`;
  mid.style.height = `${space}px`;
  /* 內容的高度（估計）：太多時整組縮小，不會疊到上下的裝飾與社群 */
  let height = 0;
  const put = (e: Element, h: number) => {
    mid.append(e);
    height += h + (height ? 20 : 0);
  };
  /* 調查檔案的團名寫在資料夾的標籤上，不佔高度 */
  if (spec.name) put(make('div', 'kick one in', spec.name), spec.look === 'dossier' ? 0 : 47);
  if (spec.title) {
    const size = fitSize(spec.title, look.room, look.titleSize, 48, look.latin);
    put(sized('div', 'title in d1', spec.title, size), size * 1.16);
  }
  const rule = drawn('', titleRule(spec.look, p)).firstElementChild;
  if (rule) put(rule, 40);
  if (spec.scenario || spec.system) {
    const both = spec.scenario && spec.system;
    const wide = widthOf(spec.scenario || spec.system) * 36 + (both ? widthOf(both) * 26 + 38 : 0);
    const k = Math.min(1, look.room / wide);
    const about = make(
      'div',
      'about in d2',
      sized('span', 'one', spec.scenario || spec.system, Math.floor(36 * k)),
      both && make('i'),
      both && sized('small', 'one', both, Math.floor(26 * k)),
    );
    put(about, 47);
  }
  if (spec.count.mode !== 'off') {
    const cd = sized(
      'div',
      'count in d2',
      spec.count.mode === 'minutes' ? minutesText(spec.count.minutes) : SCENE_WORDS.untilUnknown,
      look.countSize,
    );
    cd.dataset.count = spec.count.mode;
    cd.dataset.value = spec.count.mode === 'minutes' ? String(spec.count.minutes) : spec.count.at;
    cd.dataset.done = spec.count.done || SCENE_WORDS.timeUp;
    /* 時間到的字比數字長：換成放得下的字級 */
    cd.dataset.size = String(look.countSize);
    cd.dataset.doneSize = String(
      spec.count.done
        ? fitSize(spec.count.done, look.room, Math.min(92, look.countSize), 36, look.latin)
        : look.countSize,
    );
    put(cd, look.countSize * 1.1);
  }
  if (spec.line) put(make('div', 'line one in d3', spec.line), 47);
  if (spec.showCast && spec.cast.length) {
    const cards = spec.cast.map((_, i) => castCard(spec, i, images.faces?.[i]));
    const gap = spec.look === 'retro' ? 24 : 16;
    const n = rowsOf(
      cards.map((c) => c.width),
      Math.min(1600, look.room + 120),
      gap,
    );
    put(make('div', 'cast in d4', ...cards.map((c) => c.card)), 10 + n * 86 + (n - 1) * gap);
  }
  if (height > space) mid.style.transform = `scale(${Math.max(0.6, space / height).toFixed(3)})`;
  layers.push(['mid', make('div', 'ly', mid)]);
  if (spec.links.length)
    layers.push([
      'links',
      make('div', 'ly', make('div', 'foot in d4', ...spec.links.map(linkChip))),
    ]);
  return layers;
}

/* ---------- 跑團中、雜談 ---------- */

/** 標籤上的第二段：跑團中是劇本名，雜談是場景的標題 */
const tagText = (spec: SceneSpec) =>
  (spec.scene === 'play' ? spec.scenario : spec.title) || spec.system;

/** 名字條的高度：有角色名兩行、只有名字一行、沒有名字 0 */
function plateHeight(spec: SceneSpec): number {
  const shown = spec.cast.slice(0, spec.live.cams);
  if (!shown.length) return 0;
  return shown.some((c) => c.name && c.pc) ? 70 : 46;
}

/** 這個場景每一塊的位置（OBS 場景群組放聊天視窗、Discord 立繪也用） */
export function sceneAreas(spec: SceneSpec): Areas {
  const { live } = spec;
  return areasOf({
    live,
    topics: live.topics ? spec.topics.length : 0,
    head: !!(
      spec.name ||
      tagText(spec) ||
      live.onAir ||
      live.clock ||
      (live.links && spec.links.length)
    ),
    plateH: plateHeight(spec),
  });
}

function frame(cls: string, b: Box): HTMLElement {
  return at(
    make('div', `box ${cls}`, ...['tl', 'tr', 'bl', 'br'].map((c) => make('i', `k ${c}`))),
    b,
  );
}

/** 「框外鋪滿背景」的一個洞（圓角和框一樣） */
function holePath({ x, y, w, h }: Box, r: number): string {
  const arc = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return `M${x + r} ${y}h${w - 2 * r}${arc(r, r)}v${h - 2 * r}${arc(-r, r)}h${2 * r - w}${arc(-r, -r)}v${2 * r - h}${arc(r, -r)}z`;
}

function liveLayers(spec: SceneSpec, images: SceneImages): [string, HTMLElement][] {
  const { live } = spec;
  const areas = sceneAreas(spec);
  const layers: [string, HTMLElement][] = [];
  const faceOf = (i: number) => (images.facesInFrames ? images.faces?.[i] : undefined);
  if (live.cover) {
    const holes = [
      ...(areas.board ? [areas.board] : []),
      ...areas.cams.filter((_, i) => !faceOf(i)),
    ];
    const cover = make('div', 'ly cover');
    const d = `M0 0H1920V1080H0z${holes.map((b) => holePath(b, LOOKS[spec.look].radius[0])).join('')}`;
    cover.style.clipPath = `path(evenodd, "${d}")`;
    layers.push(['cover', cover]);
  }
  if (live.board && areas.board)
    layers.push(['board', make('div', 'ly', frame('board', areas.board))]);
  if (areas.cams.length) {
    const ly = make('div', 'ly');
    areas.cams.forEach((b, i) => {
      const f = frame('cam', b);
      const face = faceOf(i);
      if (face) {
        const img = make('img', 'shot');
        img.src = face;
        img.alt = '';
        f.prepend(img);
      }
      ly.append(f);
      const c = spec.cast[i];
      if (!c || !areas.plateH) return;
      const name = c.name || c.pc;
      const under = c.name ? c.pc : '';
      /* 很窄的框（側欄放很多格）不放身分，名字才看得到 */
      const tight = b.w < 180;
      const room = b.w - 24 - (tight ? 0 : 24 + widthOf(c.role) * 17);
      const plate = make(
        'div',
        'plate',
        !tight && make('span', isLead(c.role) ? 'role lead' : 'role', c.role),
        make(
          'div',
          '',
          sized('b', 'one', name, fitSize(name, room, 27, 15)),
          under && sized('small', 'one', under, fitSize(under, room, 19, 13)),
        ),
      );
      ly.append(at(plate, { x: b.x, y: b.y + b.h, w: b.w, h: areas.plateH }));
    });
    layers.push(['cams', ly]);
  }
  if (areas.chat)
    layers.push([
      'chat',
      make(
        'div',
        'ly',
        (() => {
          const f = frame('chat', areas.chat);
          f.prepend(make('h2', '', SCENE_WORDS.chat));
          return f;
        })(),
      ),
    ]);
  if (areas.head) {
    const head = at(make('div', 'ab'), areas.head);
    const second = tagText(spec);
    if (spec.name || second || live.onAir)
      head.append(
        make(
          'div',
          live.onAir ? 'tag in' : 'tag plain in',
          live.onAir && make('em', 'air', SCENE_WORDS.live),
          spec.name && make('b', 'one', spec.name),
          spec.name && second && make('i'),
          second && make('span', 'one', second),
        ),
      );
    const right = make('div', 'right in');
    if (live.links && spec.links.length) {
      const turns = make('div', 'turns', ...spec.links.map(linkChip));
      turns.dataset.turns = '7';
      turns.firstElementChild?.classList.add('on');
      right.append(turns);
    }
    if (live.clock) {
      const clock = make('div', 'clock', make('small'), make('b', '', SCENE_WORDS.untilUnknown));
      clock.dataset.clock = `${spec.clock.h12 ? 'h' : ''}${spec.clock.seconds ? 's' : ''}${spec.clock.date ? 'd' : ''}`;
      right.append(clock);
    }
    if (right.childElementCount) head.append(right);
    layers.push(['head', make('div', 'ly', head)]);
  }
  if (areas.topics.length)
    layers.push([
      'topics',
      make(
        'div',
        'ly',
        ...areas.topics.map((b, i) => {
          const t = spec.topics[i];
          const row = make(
            'div',
            'topic in',
            t.label && make('b', '', t.label),
            make('span', 'one', t.text),
          );
          row.style.cssText = `left:${b.x}px;top:${b.y}px;max-width:${b.w}px;height:${b.h}px`;
          return row;
        }),
      ),
    ]);
  return layers;
}

/* ---------- 舞台 ---------- */

export function stageLayers(spec: SceneSpec, images: SceneImages = {}): [string, HTMLElement][] {
  return isLiveScene(spec.scene) ? liveLayers(spec, images) : fullLayers(spec, images);
}

function dress(stage: HTMLElement, spec: SceneSpec): void {
  stage.dataset.look = spec.look;
  stage.dataset.scene = spec.scene;
  stage.dataset.motion = spec.motion ? 'on' : 'off';
}

/** 層的內容（比對用）：舊的那一層上執行中的字（倒數、時鐘）會變，所以記畫好當下的內容 */
const drawnAs = new WeakMap<Element, string>();

function add(stage: HTMLElement, before: Element | null, key: string, ly: HTMLElement): void {
  drawnAs.set(ly, ly.outerHTML);
  ly.dataset.layer = key;
  stage.insertBefore(ly, before);
}

export function buildStage(spec: SceneSpec, images: SceneImages = {}): HTMLElement {
  const stage = make('div', 'tks');
  dress(stage, spec);
  for (const [key, ly] of stageLayers(spec, images)) add(stage, null, key, ly);
  return stage;
}

/** 換成新的內容；沒變的層留著（動畫照常跑）。回傳換掉的層數 */
export function updateStage(stage: HTMLElement, spec: SceneSpec, images: SceneImages = {}): number {
  dress(stage, spec);
  const next = stageLayers(spec, images);
  const old = new Map(
    [...stage.children].map((c) => [(c as HTMLElement).dataset.layer ?? '', c] as const),
  );
  let changed = 0;
  let cursor: Element | null = stage.firstElementChild;
  for (const [key, ly] of next) {
    const was = old.get(key);
    old.delete(key);
    if (was && drawnAs.get(was) === ly.outerHTML) {
      if (was === cursor) cursor = was.nextElementSibling;
      else stage.insertBefore(was, cursor);
      continue;
    }
    add(stage, cursor, key, ly);
    if (was) {
      if (was === cursor) cursor = was.nextElementSibling;
      was.remove();
    }
    changed++;
  }
  for (const gone of old.values()) {
    gone.remove();
    changed++;
  }
  return changed;
}
