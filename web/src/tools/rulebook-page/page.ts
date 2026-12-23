/** 把一個職業排成一頁或好幾頁；規格：docs/refactor/specs/rulebook-page.md */
import type { Picture, Shape } from '@/core/vector';
import { emblemShapes } from '@/core/vector/emblems';
import { circle, line, path, polygon, rect } from '@/core/vector/kit';
import { BLEED, backdrop, type PageBox } from './backdrop';
import { alpha, type Env, envOf, type Ink, ink, MM, merge, mix, muted } from './env';
import {
  breakLines,
  column,
  type Fonts,
  type Line,
  type Measure,
  oneLine,
  type Run,
  runShape,
  setLines,
} from './flow';
import type { Colors, Entry, RuleDoc, Skill } from './model';
import { paperSize, parseStats } from './model';
import type { LayoutId } from './parts';
import type { Portrait } from './portrait';
import { type Block, skillBlock } from './skills';
import { type Slot, type TitleInk, title } from './title';

export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Page extends Ink {
  width: number;
  height: number;
  side: 'l' | 'r';
  number: number;
  /** 第幾個職業 */
  entry: number;
  kind: 'main' | 'art' | 'more' | 'blank';
  /** 可以拖曳的東西的中心與大小 */
  spots: { portrait?: Spot; title?: Spot };
  /** 技能的字縮到幾 % */
  scale: number;
}
export type Portraits = ReadonlyMap<string, Portrait>;
export type PageCache = Map<
  string,
  { e: Entry; index: number; at: number; portrait: Portrait | undefined; pages: Page[] }
>;

/** 排不下、要接到下一頁的東西 */
interface Rest {
  intro: string;
  skills: Skill[];
}
interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 斷好的行寫回文字（接到下一頁重新斷行） */
export function linesText(lines: readonly Line[]): string {
  let out = '';
  let bold = false;
  for (const l of lines) {
    for (const t of l.tokens) {
      if (t.bold !== bold) {
        out += '**';
        bold = t.bold;
      }
      out += t.t;
    }
    if (l.last) out += '\n';
  }
  return (bold ? `${out}**` : out).trim();
}

export class Composer {
  readonly w: number;
  readonly h: number;
  private readonly env: Env;
  constructor(
    readonly d: RuleDoc,
    readonly fonts: Fonts,
    readonly measure: Measure,
    readonly portraits: Portraits,
  ) {
    const s = paperSize(d);
    this.w = s.w * MM;
    this.h = s.h * MM;
    this.env = envOf(d, fonts, measure);
  }

  /** 全部的頁；cache：內容、圖、位置都沒變的職業直接用上一次排好的 */
  all(cache?: PageCache): Page[] {
    const out: Page[] = [];
    const next: PageCache = new Map();
    this.d.entries.forEach((e, i) => {
      const layout = this.layoutOf(e);
      if (layout === 'spread' && this.d.pad && this.second(out.length))
        out.push(this.blank(i, out.length));
      const [at, portrait] = [out.length, this.portraits.get(e.id)];
      const old = cache?.get(e.id);
      const pages =
        old && old.e === e && old.index === i && old.at === at && old.portrait === portrait
          ? old.pages
          : this.entry(e, i, at);
      next.set(e.id, { e, index: i, at, portrait, pages });
      out.push(...pages);
    });
    if (cache) {
      cache.clear();
      for (const [k, v] of next) cache.set(k, v);
    }
    return out;
  }
  layoutOf(e: Entry): LayoutId {
    return e.layout || this.d.look.layout;
  }
  /** 第 i 頁在左邊還是右邊：左翻的書雙數在左，右翻的相反 */
  side(i: number): 'l' | 'r' {
    const even = (this.d.first + i) % 2 === 0;
    return even === (this.d.bind === 'left') ? 'l' : 'r';
  }
  /** 攤開的兩頁裡，後面讀到的那一頁 */
  second(i: number): boolean {
    return (this.d.first + i) % 2 === 1;
  }

  private start(i: number, entry: number, kind: Page['kind']): Page {
    const side = this.side(i);
    return {
      ...ink(),
      under: backdrop(this.env, this.box(side)),
      width: this.w,
      height: this.h,
      side,
      number: this.d.first + i,
      entry,
      kind,
      spots: {},
      scale: 100,
    };
  }
  private box(side: 'l' | 'r'): PageBox {
    return { w: this.w, h: this.h, side };
  }
  private blank(entry: number, i: number): Page {
    const p = this.start(i, entry, 'blank');
    this.folio(p);
    return p;
  }

  /** 版心；外側留給直排的職業名稱 */
  private content(side: 'l' | 'r'): Area {
    const { em, look } = this.env;
    const m = this.d.margin * MM;
    const edge = look.edge === 'none' ? 0 : em * (look.edge === 'text' ? 2.1 : 1.2);
    const foot = look.folio === 'none' ? 0 : em * 1.5;
    return {
      x: m + (side === 'l' ? edge : 0),
      y: m,
      w: this.w - m * 2 - edge,
      h: this.h - m * 2 - foot,
    };
  }

  entry(e: Entry, index: number, at: number): Page[] {
    const layout = this.layoutOf(e);
    const pages: Page[] = [];
    let rest: Rest;
    const first = this.start(at, index, layout === 'spread' ? 'art' : 'main');
    pages.push(first);
    switch (layout) {
      case 'side':
        rest = this.beside(first, e);
        break;
      case 'banner':
        rest = this.banner(first, e);
        break;
      case 'center':
        rest = this.center(first, e);
        break;
      case 'profile':
        rest = this.profile(first, e);
        break;
      case 'ghost':
        rest = this.ghost(first, e);
        break;
      case 'plain':
        rest = this.plainPage(first, e);
        break;
      case 'spread': {
        const second = this.start(at + 1, index, 'main');
        pages.push(second);
        rest = this.spreadPages(first, second, e);
        this.finish(first, e);
        this.finish(second, e);
        break;
      }
      default:
        rest = this.splash(first, e);
    }
    if (layout !== 'spread') this.finish(first, e, layout);
    /* 放不下的接到後面的頁 */
    for (let n = 0; (rest.intro || rest.skills.length) && n < 40; n++) {
      const p = this.start(at + pages.length, index, 'more');
      pages.push(p);
      rest = this.more(p, e, rest);
      this.finish(p, e);
    }
    return pages;
  }

  /* ---------- 零件 ---------- */

  private portrait(
    p: Page,
    e: Entry,
    a: Area,
    o: {
      cover?: boolean;
      top?: boolean;
      opacity?: number;
      clip?: Area;
      wide?: number;
      id?: string;
    } = {},
  ): void {
    const { c } = this.env;
    const pic = this.portraits.get(e.id);
    const [dx, dy, k0] = [e.px * MM, e.py * MM, e.scale / 100];
    const clip = o.clip ?? (o.cover ? a : null);
    const wrap = (items: Shape[]): Shape =>
      clip
        ? {
            type: 'group',
            clip: polygon([
              [clip.x, clip.y],
              [clip.x + clip.w, clip.y],
              [clip.x + clip.w, clip.y + clip.h],
              [clip.x, clip.y + clip.h],
            ]),
            items,
            opacity: o.opacity,
          }
        : { type: 'group', items, opacity: o.opacity };
    if (!pic) {
      if (!e.emblem) return;
      const size = Math.min(a.w, a.h) * 0.72 * k0;
      const [x, y] = [a.x + a.w / 2 + dx, a.y + a.h * 0.46 + dy];
      p.under.push(
        wrap([
          {
            type: 'group',
            x,
            y,
            scale: size / 100,
            mirror: e.flip,
            items: emblemShapes(e.emblem, { fill: mix(c.main, c.paper, 0.12), line: c.paper }),
          },
        ]),
      );
      p.spots.portrait = { x, y, w: size, h: size };
      return;
    }
    const cover = o.cover || pic.opaque;
    let k = cover
      ? Math.max(a.w / pic.width, a.h / pic.height)
      : Math.min(a.h / pic.height, (a.w * (o.wide ?? 1.2)) / pic.width);
    k *= k0;
    const [w, h] = [pic.width * k, pic.height * k];
    const x = a.x + a.w / 2 + dx;
    /* 站著的圖腳踩在下緣；裁滿一格的圖留住上面（臉） */
    const y =
      (cover
        ? a.y + Math.max(h / 2, a.h / 2) - (h - a.h) * 0.12
        : o.top
          ? a.y + h / 2
          : a.y + a.h - h / 2) + dy;
    const pad = pic.pad * k;
    const img: Shape = {
      type: 'image',
      source: pic.source,
      x: -w / 2 - pad,
      y: -h / 2 - pad,
      w: w + pad * 2,
      h: h + pad * 2,
    };
    const item: Shape = { type: 'group', x, y, mirror: e.flip, items: [img] };
    if (pic.opaque && !clip) {
      p.under.push({
        type: 'group',
        opacity: o.opacity,
        clip: polygon([
          [a.x, a.y],
          [a.x + a.w, a.y],
          [a.x + a.w, a.y + a.h],
          [a.x, a.y + a.h],
        ]),
        items: [item],
      });
    } else p.under.push(wrap([item]));
    p.spots.portrait = { x, y, w, h };
  }
  private mark(p: Page, e: Entry, x: number, y: number, size: number): void {
    const { c, look } = this.env;
    if (!look.mark || !e.emblem) return;
    p.under.push({
      type: 'group',
      x,
      y,
      scale: size / 100,
      opacity: 0.75,
      items: emblemShapes(e.emblem, { fill: mix(c.paper, c.accent, 0.3), line: c.paper }),
    });
  }
  private title(
    p: Page,
    e: Entry,
    slot: Slot,
    tilt = this.env.look.tilt,
    colors?: Colors,
  ): TitleInk {
    const s = { ...slot, x: slot.x + e.tx * MM, y: slot.y + e.ty * MM };
    const t = title(colors ? { ...this.env, c: colors } : this.env, e.name, s, tilt);
    merge(p, t);
    if (e.name.trim())
      p.spots.title = {
        x: t.box.x + t.box.w / 2,
        y: t.box.y + t.box.h / 2,
        w: t.box.w,
        h: t.box.h,
      };
    return t;
  }
  /** 小標：● 某某的心得 */
  private heading(p: Page, text: string, x: number, y: number, w: number, halo: boolean): number {
    const { em, c, measure } = this.env;
    if (!text.trim()) return 0;
    const size = em * 1.2;
    const runs = oneLine(
      text,
      x + size * 1.05,
      y + size * 0.8,
      { size, role: 'head', bold: true, color: c.ink, max: w - size },
      measure,
    );
    if (halo) this.halo(p, runs);
    p.under.push(circle(x + size * 0.45, y + size * 0.8, size * 0.33, { fill: c.main }));
    p.runs.push(...runs);
    return size * 1.9;
  }
  /** 壓在立繪上的字：外圍一圈紙色 */
  private halo(p: Page, runs: readonly Run[]): void {
    const { c, em } = this.env;
    for (const r of runs) {
      const s = runShape(r, this.fonts);
      if (s.type === 'text')
        p.under.push({ ...s, fill: c.paper, stroke: c.paper, width: em * 0.42 });
    }
  }
  private introTitle(e: Entry): string {
    const { intro } = this.d.words;
    return e.introTitle || (intro ? (e.name ? `${e.name}的${intro}` : intro) : '');
  }
  /** 心得：太長就先縮小，再把剩下的交給下一頁 */
  private intro(
    p: Page,
    text: string,
    a: Area,
    o: { halo?: boolean; align?: 'justify' | 'center'; role?: 'body'; columns?: number } = {},
  ): { h: number; rest: string } {
    if (!text.trim()) return { h: 0, rest: '' };
    const { em, c, measure, d } = this.env;
    const cols = o.columns ?? 1;
    const gap = em * 1.8;
    const w = (a.w - gap * (cols - 1)) / cols;
    let size = em;
    let lead = 0;
    let lines: Line[] = [];
    let per = 1;
    for (const k of d.shrink ? [1, 0.95, 0.9, 0.85] : [1]) {
      size = em * k;
      lead = ((size * d.leading) / 100) * 1.08;
      lines = breakLines(text, w / size, 'body', measure);
      per = Math.max(1, Math.floor(a.h / lead));
      if (Math.ceil(lines.length / cols) <= per) break;
    }
    per = Math.min(per, Math.ceil(lines.length / cols));
    const shown = lines.slice(0, per * cols);
    for (let i = 0; i < cols; i++) {
      const runs = setLines(
        shown.slice(i * per, i * per + per),
        { x: a.x + i * (w + gap), y: a.y, width: w },
        {
          size,
          lead,
          color: c.ink,
          role: 'body',
          align: o.align,
        },
      );
      if (o.halo) this.halo(p, runs);
      p.runs.push(...runs);
    }
    return { h: per * lead, rest: linesText(lines.slice(per * cols)) };
  }
  private tagline(
    p: Page,
    text: string,
    a: Area,
    o: { halo?: boolean; align?: 'left' | 'center'; color?: string; size?: number } = {},
  ): number {
    if (!text.trim()) return 0;
    const { em, c, measure } = this.env;
    const size = em * (o.size ?? 1.12);
    const lines = breakLines(text, a.w / size, 'head', measure).slice(0, 4);
    const runs = setLines(
      lines,
      { x: a.x, y: a.y, width: a.w },
      {
        size,
        lead: size * 1.5,
        color: o.color ?? c.accent,
        role: 'head',
        align: o.align ?? 'left',
      },
    ).map((r) => ({ ...r, bold: true }));
    if (o.halo) this.halo(p, runs);
    p.runs.push(...runs);
    return lines.length * size * 1.5;
  }
  /** 外文名：字距拉開的小字 */
  private latin(
    p: Page,
    text: string,
    x: number,
    y: number,
    w: number,
    o: { align?: 'left' | 'center' | 'right'; color?: string; size?: number; halo?: boolean } = {},
  ): number {
    if (!text.trim()) return 0;
    const { em, c, measure } = this.env;
    let size = em * (o.size ?? 0.95);
    let gap = 0.22;
    const chars = [...text];
    const wide = () =>
      chars.reduce((s, ch) => s + (measure(ch, 'head', true) + gap) * size, -gap * size);
    if (wide() > w) gap = 0.05;
    if (wide() > w) size *= w / wide();
    let at = o.align === 'center' ? x + (w - wide()) / 2 : o.align === 'right' ? x + w - wide() : x;
    const runs: Run[] = [];
    for (const ch of chars) {
      if (ch.trim())
        runs.push({
          t: ch,
          x: at,
          y: y + size * 0.7,
          size,
          role: 'head',
          bold: true,
          color: o.color ?? c.accent,
        });
      at += (measure(ch, 'head', true) + gap) * size;
    }
    if (o.halo) this.halo(p, runs);
    p.runs.push(...runs);
    return size * 1.5;
  }
  /** 能力值：小格子 */
  private stats(p: Page, e: Entry, a: Area, per: number, back = false): number {
    const list = parseStats(e.stats);
    if (!list.length) return 0;
    const { em, c, measure } = this.env;
    const n = Math.max(1, Math.min(per, list.length, Math.floor(a.w / (em * 4.6)) || 1));
    const [cw, rh, gap] = [(a.w - (n - 1) * em * 0.5) / n, em * 2, em * 0.45];
    list.forEach((s, i) => {
      const x = a.x + (i % n) * (cw + em * 0.5);
      const y = a.y + Math.floor(i / n) * (rh + gap);
      const lx = Math.min(cw * 0.62, measure(s.label, 'body', true) * em * 0.92 + em * 0.9);
      if (back) p.under.push(rect(x, y, cw, rh, { fill: c.paper }));
      p.under.push(
        rect(x, y, lx, rh, { fill: c.main }),
        rect(x, y, cw, rh, { stroke: c.main, width: em * 0.09 }),
      );
      p.runs.push(
        ...oneLine(
          s.label,
          x + lx / 2,
          y + rh / 2,
          {
            size: em * 0.92,
            role: 'body',
            bold: true,
            color: c.onMain,
            max: lx - em * 0.3,
            align: 'center',
          },
          measure,
        ),
        ...oneLine(
          s.value,
          x + (lx + cw) / 2,
          y + rh / 2,
          {
            size: em * 1.12,
            role: 'head',
            bold: true,
            color: c.ink,
            max: cw - lx - em * 0.3,
            align: 'center',
          },
          measure,
        ),
      );
    });
    return Math.ceil(list.length / n) * (rh + gap) - gap;
  }

  /* ---------- 技能 ---------- */

  private gap(k: number): number {
    return (this.env.em * k * this.env.look.gap) / 100;
  }
  /** 一排幾個，同一排一樣高 */
  private rows(
    skills: readonly Skill[],
    w: number,
    cols: number,
    k: number,
  ): { blocks: Block[]; h: number }[] {
    const g = this.colGap(k);
    const cw = (w - g * (cols - 1)) / cols;
    const out: { blocks: Block[]; h: number }[] = [];
    for (let i = 0; i < skills.length; i += cols) {
      const blocks = skills.slice(i, i + cols).map((s) => skillBlock(this.env, s, cw, k));
      out.push({ blocks, h: Math.max(...blocks.map((b) => b.height)) });
    }
    return out;
  }
  private colGap(k: number): number {
    return Math.max(this.gap(k), this.env.em * k * 1.1);
  }
  private readonly scales = (): number[] =>
    this.d.shrink ? [1, 0.96, 0.92, 0.88, 0.84, 0.8] : [1];
  private columns(auto: number): number {
    return this.env.look.columns || auto;
  }
  /** 全部放得下的最大字級；都放不下時用原本的字級 */
  private fit(
    skills: readonly Skill[],
    w: number,
    cols: number,
    avail: number,
  ): { k: number; total: number } {
    let full = 0;
    for (const k of this.scales()) {
      const rows = this.rows(skills, w, cols, k);
      const total = rows.reduce((a, r) => a + r.h, 0) + Math.max(0, rows.length - 1) * this.gap(k);
      if (k === 1) full = total;
      if (total <= avail) return { k, total };
    }
    return { k: 1, total: full };
  }
  /** 排進一塊範圍，回傳放不下的；force：至少放一排（免得一直換頁） */
  private place(
    p: Page,
    skills: readonly Skill[],
    a: Area,
    auto: number,
    o: { back?: boolean; force?: boolean; k?: number } = {},
  ): Skill[] {
    if (!skills.length) return [];
    const cols = Math.max(
      1,
      Math.min(this.columns(auto), Math.floor(a.w / (this.env.em * 12)) || 1),
    );
    let { k } = o.k ? { k: o.k } : this.fit(skills, a.w, cols, a.h);
    let rows = this.rows(skills, a.w, cols, k);
    if (o.force)
      while ((rows[0]?.h ?? 0) > a.h && k > 0.45) {
        k *= 0.92;
        rows = this.rows(skills, a.w, cols, k);
      }
    const g = this.colGap(k);
    const cw = (a.w - g * (cols - 1)) / cols;
    let y = a.y;
    let done = 0;
    for (const [i, row] of rows.entries()) {
      if (y + row.h > a.y + a.h + 1 && !(o.force && i === 0)) break;
      row.blocks.forEach((b, n) => {
        merge(p, b.draw(a.x + n * (cw + g), y, row.h, o.back ?? false));
      });
      y += row.h + this.gap(k);
      done += row.blocks.length;
    }
    if (done) p.scale = Math.min(p.scale, Math.round(k * 100));
    return skills.slice(done);
  }

  /* ---------- 版面 ---------- */

  /** 立繪滿版：上面立繪、名字直排、心得在右邊，下面技能表 */
  private splash(p: Page, e: Entry): Rest {
    const { em } = this.env;
    const { w, h } = this;
    const a = this.content(p.side);
    const bottom = a.y + a.h;
    const iw = Math.max(em * 13, a.w * 0.335);
    const ix = a.x + a.w - iw;
    /* 先試排一次，知道心得多高 */
    const text = (q: Page, halo: boolean) => {
      let y = a.y;
      y += this.tagline(q, e.tagline, { x: ix, y, w: iw, h: 0 }, { halo });
      y += e.tagline ? em * 0.5 : 0;
      y += this.heading(q, e.intro ? this.introTitle(e) : '', ix, y, iw, halo);
      const r = this.intro(q, e.intro, { x: ix, y, w: iw, h: h * 0.5 - y }, { halo });
      y += r.h + em * 0.7;
      y += this.stats(q, e, { x: ix, y, w: iw, h: 0 }, 2, true);
      return { y, rest: r.rest };
    };
    const probe = text({ ...p, ...ink() }, false);
    const cols = this.columns(2);
    const least = Math.max(h * 0.4, probe.y + em * 0.9);
    const { total } = this.fit(e.skills, a.w, cols, bottom - least);
    const top = e.skills.length
      ? Math.min(Math.max(least, bottom - total), Math.max(least, h * 0.62))
      : bottom;
    this.mark(p, e, w * 0.46, top * 0.55, w * 0.66);
    /* 全身像的腳伸到技能表後面；半身像剛好切在技能表的上緣 */
    const foot = this.portraits.get(e.id)?.cut ? em * 0.4 : h * 0.035;
    this.portrait(
      p,
      e,
      { x: w * 0.12, y: h * 0.025, w: w * 0.68, h: top - h * 0.025 + foot },
      { wide: 1.12 },
    );
    const slot: Slot = {
      x: a.x + (e.latin.trim() ? em * 0.9 : 0),
      y: a.y + h * 0.035,
      w: a.w * 0.2,
      h: Math.min(h * 0.4, top - a.y - h * 0.07),
      dir: 'v',
    };
    const t = this.title(p, e, slot);
    if (e.latin && e.name) {
      /* 外文名沿著名字轉 90° */
      const size = em * 0.9;
      const max = slot.h * 0.95;
      const len = this.measure(e.latin, 'head', true) * size;
      const side = t.pad + size * 0.75;
      /* 斜的名字上緣會往一邊偏；左邊沒有位置就放右邊 */
      const lean = (t.box.h / 2) * Math.sin((this.env.look.tilt * Math.PI) / 180);
      const left = t.box.x + Math.min(0, lean) - side;
      const x = left > a.x * 0.45 ? left : t.box.x + t.box.w + Math.max(0, lean) + side;
      const r: Run = {
        t: e.latin,
        x,
        y: t.box.y + size * 0.4,
        size: len > max ? (size * max) / len : size,
        role: 'head',
        bold: true,
        color: this.env.c.accent,
        turn: true,
      };
      this.halo(p, [r]);
      p.runs.push(r);
    }
    const { rest } = text(p, true);
    const skills = this.place(p, e.skills, { x: a.x, y: top, w: a.w, h: bottom - top }, 2, {
      back: true,
    });
    return { intro: rest, skills };
  }

  /** 立繪在外側，文字一欄 */
  private beside(p: Page, e: Entry): Rest {
    const { em, c } = this.env;
    const { w, h } = this;
    const a = this.content(p.side);
    const right = p.side === 'r';
    const tw = a.w * 0.53;
    const tx = right ? a.x : a.x + a.w - tw;
    const pw = w - tw - this.d.margin * MM - em * 1.5;
    const px = right ? w - pw : 0;
    p.under.push(
      rect(right ? px : -BLEED, -BLEED, pw + BLEED, h + BLEED * 2, { fill: c.soft, opacity: 0.55 }),
      rect(right ? px - em * 0.12 : pw, -BLEED, em * 0.12, h + BLEED * 2, { fill: c.accent }),
    );
    const zone: Area = { x: px, y: h * 0.06, w: pw, h: h * 0.94 };
    this.mark(p, e, px + pw / 2, h * 0.3, pw * 0.86);
    this.portrait(p, e, zone, {
      wide: 1.45,
      clip: { x: right ? px : -BLEED, y: -BLEED, w: pw + BLEED, h: h + BLEED * 2 },
    });
    const m = this.d.margin * MM;
    this.title(p, e, {
      x: right ? w - m - pw * 0.42 : m,
      y: m + em,
      w: pw * 0.42,
      h: h * 0.33,
      dir: 'v',
      align: 'center',
    });
    let y = a.y;
    y += this.latin(p, e.latin, tx, y, tw);
    y += this.tagline(p, e.tagline, { x: tx, y, w: tw, h: 0 }, { size: 1.28, color: c.ink });
    y += y > a.y ? em * 0.7 : 0;
    y += this.heading(p, e.intro ? this.introTitle(e) : '', tx, y, tw, false);
    const r = this.intro(p, e.intro, { x: tx, y, w: tw, h: h * 0.42 - y + a.y });
    y += r.h + (r.h ? em * 0.8 : 0);
    const s = this.stats(p, e, { x: tx, y, w: tw, h: 0 }, 4);
    y += s ? s + em * 1.1 : 0;
    return {
      intro: r.rest,
      skills: this.place(p, e.skills, { x: tx, y, w: tw, h: a.y + a.h - y }, 1),
    };
  }

  /** 最上面一條橫幅 */
  private banner(p: Page, e: Entry): Rest {
    const { em, c } = this.env;
    const { w, h } = this;
    const a = this.content(p.side);
    const right = p.side === 'r';
    const bh = h * 0.33;
    p.under.push(
      rect(-BLEED, -BLEED, w + BLEED * 2, bh + BLEED, { fill: c.main }),
      path(
        right
          ? polygon([
              [w * 0.5, -BLEED],
              [w + BLEED, -BLEED],
              [w + BLEED, bh],
              [w * 0.36, bh],
            ])
          : polygon([
              [-BLEED, -BLEED],
              [w * 0.5, -BLEED],
              [w * 0.64, bh],
              [-BLEED, bh],
            ]),
        { fill: mix(c.main, c.accent, 0.32) },
      ),
    );
    const zone: Area = { x: right ? w * 0.46 : 0, y: h * 0.015, w: w * 0.54, h: h * 0.44 };
    if (this.env.look.mark && e.emblem)
      p.under.push({
        type: 'group',
        x: right ? w * 0.2 : w * 0.8,
        y: bh * 0.42,
        scale: (bh * 0.8) / 100,
        opacity: 0.35,
        items: emblemShapes(e.emblem, { fill: mix(c.main, c.accent, 0.5), line: c.main }),
      });
    this.portrait(p, e, zone, {
      wide: 1.1,
      top: true,
      clip: { x: -BLEED, y: -BLEED, w: w + BLEED * 2, h: bh + BLEED },
    });
    p.under.push(rect(-BLEED, bh, w + BLEED * 2, em * 0.35, { fill: c.accent }));
    /* 橫幅裡紙色與主色對調 */
    const swap: Colors = { ...c, main: c.onMain, onMain: c.main, paper: c.main, ink: c.onMain };
    const tw = a.w * 0.5;
    const tx = right ? a.x : a.x + a.w - tw;
    const align = right ? 'left' : 'right';
    this.title(
      p,
      e,
      { x: tx, y: bh * 0.42, w: tw, h: bh * 0.27, dir: 'h', align },
      this.env.look.tilt,
      swap,
    );
    this.latin(p, e.latin, tx, bh * 0.8, tw, {
      align,
      color: mix(c.accent, c.onMain, 0.45),
      size: 1.1,
    });
    let y = bh + em * 1.9;
    const s = e.stats.trim() ? a.w * 0.3 : 0;
    const iw = a.w - (s ? s + em * 1.6 : 0);
    let left = y;
    left += this.tagline(p, e.tagline, { x: a.x, y: left, w: iw, h: 0 }, { size: 1.3 });
    left += e.tagline ? em * 0.4 : 0;
    left += this.heading(p, e.intro ? this.introTitle(e) : '', a.x, left, iw, false);
    const r = this.intro(p, e.intro, { x: a.x, y: left, w: iw, h: h * 0.62 - left });
    left += r.h;
    const side =
      y +
      (s
        ? this.stats(p, e, { x: a.x + a.w - s, y: y + em * 0.3, w: s, h: 0 }, s > em * 14 ? 2 : 1)
        : 0);
    y = Math.max(left, side) + em * 1.2;
    return {
      intro: r.rest,
      skills: this.place(p, e.skills, { x: a.x, y, w: a.w, h: a.y + a.h - y }, 2),
    };
  }

  /** 立繪站中間，技能分兩邊 */
  private center(p: Page, e: Entry): Rest {
    const { em, c } = this.env;
    const { w, h } = this;
    const a = this.content(p.side);
    let y = a.y;
    const t = this.title(p, e, {
      x: a.x + a.w * 0.18,
      y: y + em * 0.6,
      w: a.w * 0.64,
      h: h * 0.062,
      dir: 'h',
      align: 'center',
    });
    y = Math.max(t.box.y - e.ty * MM + t.box.h, y) + em * 1.3;
    y += this.latin(p, e.latin, a.x, y, a.w, { align: 'center' });
    y += this.tagline(
      p,
      e.tagline,
      { x: a.x + a.w * 0.1, y, w: a.w * 0.8, h: 0 },
      { align: 'center', color: muted(c, 0.1) },
    );
    y += em * 0.9;
    const bottom = a.y + a.h;
    const g = em * 1.3;
    const mid = a.w * 0.36;
    const cw = (a.w - mid - g * 2) / 2;
    const half = Math.ceil(e.skills.length / 2);
    const sides = [e.skills.slice(0, half), e.skills.slice(half)];
    /* 中間：立繪、心得、能力值 */
    const mx = a.x + cw + g;
    const text = (q: Page, from: number, halo: boolean) => {
      let v = from;
      v += this.heading(q, e.intro ? this.introTitle(e) : '', mx, v, mid, halo);
      const r = this.intro(q, e.intro, { x: mx, y: v, w: mid, h: (bottom - y) * 0.46 }, { halo });
      v += r.h + (r.h ? em * 0.7 : 0);
      v += this.stats(q, e, { x: mx, y: v, w: mid, h: 0 }, 2, true);
      return { v, rest: r.rest };
    };
    const need = text({ ...p, ...ink() }, 0, false).v;
    const floor = bottom - need - em * 0.6;
    this.mark(p, e, w / 2, y + (floor - y) * 0.42, a.w * 0.5);
    this.portrait(p, e, { x: mx - g, y, w: mid + g * 2, h: floor - y }, { wide: 1.5 });
    if (this.portraits.get(e.id)?.cut)
      p.under.push(rect(mx - g, floor - em * 0.1, mid + g * 2, em * 0.2, { fill: c.accent }));
    const { rest } = text(p, floor + em * 0.6, false);
    /* 兩邊用同一個字級 */
    const k = Math.min(...sides.map((s) => this.fitOne(s, cw, bottom - y)));
    const left = sides.map((s, i) => {
      const x = i ? a.x + a.w - cw : a.x;
      return this.stack(p, s, { x, y, w: cw, h: bottom - y }, k);
    });
    return { intro: rest, skills: left.flat() };
  }
  private fitOne(skills: readonly Skill[], w: number, avail: number): number {
    const { k } = this.fit(skills, w, 1, avail);
    return k;
  }
  /** 一欄由上往下排（不管「一排幾個」的設定） */
  private stack(p: Page, skills: readonly Skill[], a: Area, k: number): Skill[] {
    let y = a.y;
    let done = 0;
    for (const s of skills) {
      const b = skillBlock(this.env, s, a.w, k);
      if (y + b.height > a.y + a.h + 1) break;
      merge(p, b.draw(a.x, y, b.height, true));
      y += b.height + this.gap(k);
      done++;
    }
    if (done) p.scale = Math.min(p.scale, Math.round(k * 100));
    return skills.slice(done);
  }

  /** 圖鑑：左上一格圖，右邊名字與數值 */
  private profile(p: Page, e: Entry): Rest {
    const { em, c } = this.env;
    const { h } = this;
    const a = this.content(p.side);
    const has = this.portraits.has(e.id) || !!e.emblem;
    const pw = has ? a.w * 0.38 : 0;
    const ph = Math.min(pw * 1.16, h * 0.32);
    if (has) {
      const box: Area = { x: a.x, y: a.y, w: pw, h: ph };
      const o = em * 0.5;
      p.under.push(
        rect(box.x + o, box.y + o, pw, ph, { fill: c.accent }),
        rect(box.x, box.y, pw, ph, { fill: mix(c.soft, c.paper, 0.3) }),
      );
      this.mark(p, e, box.x + pw / 2, box.y + ph / 2, ph * 0.86);
      const pic = this.portraits.get(e.id);
      this.portrait(
        p,
        e,
        { x: box.x, y: box.y + ph * 0.05, w: pw, h: ph * 0.95 },
        pic && !pic.opaque ? { clip: box, wide: 1.3 } : { clip: box, cover: !!pic },
      );
      p.under.push(rect(box.x, box.y, pw, ph, { stroke: c.main, width: em * 0.28 }));
    }
    const x = a.x + (has ? pw + em * 1.9 : 0);
    const w = a.x + a.w - x;
    let y = a.y;
    const cat = e.category || this.d.words.category;
    if (cat.trim()) {
      const cw = this.measure(cat, 'body', true) * em * 0.95 + em * 1.2;
      p.under.push(rect(x, y, cw, em * 1.7, { fill: c.main }));
      p.runs.push(
        ...oneLine(
          cat,
          x + cw / 2,
          y + em * 0.85,
          { size: em * 0.95, role: 'body', bold: true, color: c.onMain, align: 'center' },
          this.measure,
        ),
      );
      y += em * 2.3;
    }
    const t = this.title(
      p,
      e,
      { x, y: y + em * 0.3, w: w * 0.96, h: h * 0.07, dir: 'h', align: 'left' },
      0,
    );
    y = Math.max(y, t.box.y - e.ty * MM + t.box.h) + em * 1.2;
    y += this.latin(p, e.latin, x, y, w);
    y += this.tagline(p, e.tagline, { x, y, w, h: 0 }, { color: c.ink });
    y += em * 0.6;
    y += this.stats(p, e, { x, y, w, h: 0 }, 2);
    y = Math.max(y, a.y + ph + (has ? em * 0.5 : 0)) + em * 1.2;
    y += this.heading(p, e.intro ? this.introTitle(e) : '', a.x, y, a.w, false);
    const r = this.intro(
      p,
      e.intro,
      { x: a.x, y, w: a.w, h: h * 0.6 - y },
      { columns: a.w > em * 42 ? 2 : 1 },
    );
    y += r.h + (r.h ? em * 1.2 : 0);
    return {
      intro: r.rest,
      skills: this.place(p, e.skills, { x: a.x, y, w: a.w, h: a.y + a.h - y }, 2),
    };
  }

  /** 整頁淡淡的立繪 */
  private ghost(p: Page, e: Entry): Rest {
    const { em, c } = this.env;
    const { w, h } = this;
    const a = this.content(p.side);
    this.portrait(p, e, { x: 0, y: h * 0.1, w, h: h * 0.9 }, { opacity: 0.24, wide: 1.3 });
    let y = a.y + em;
    const t = this.title(p, e, {
      x: a.x + a.w * 0.12,
      y: y + em * 0.5,
      w: a.w * 0.76,
      h: h * 0.075,
      dir: 'h',
      align: 'center',
    });
    y = t.box.y - e.ty * MM + t.box.h + em * 1.6;
    y += this.latin(p, e.latin, a.x, y, a.w, { align: 'center' });
    y += this.tagline(
      p,
      e.tagline,
      { x: a.x, y, w: a.w, h: 0 },
      { align: 'center', color: c.ink, size: 1.2 },
    );
    y += em * 0.9;
    const iw = Math.min(a.w, em * 38);
    const ix = a.x + (a.w - iw) / 2;
    const r = this.intro(p, e.intro, { x: ix, y, w: iw, h: h * 0.46 - y }, { halo: true });
    y += r.h + (r.h ? em * 0.9 : 0);
    const s = this.stats(p, e, { x: ix, y, w: iw, h: 0 }, 6, true);
    y += s ? s + em * 1.4 : 0;
    return {
      intro: r.rest,
      skills: this.place(p, e.skills, { x: a.x, y, w: a.w, h: a.y + a.h - y }, 2, { back: true }),
    };
  }

  private plainPage(p: Page, e: Entry): Rest {
    const { em, c } = this.env;
    const { h } = this;
    const a = this.content(p.side);
    let y = a.y;
    const t = this.title(
      p,
      e,
      { x: a.x, y: y + em * 0.4, w: a.w * 0.7, h: h * 0.055, dir: 'h', align: 'left' },
      0,
    );
    this.latin(p, e.latin, a.x + a.w * 0.5, y + h * 0.03, a.w * 0.5, { align: 'right' });
    y = t.box.y - e.ty * MM + t.box.h + em * 1.2;
    p.under.push(rect(a.x, y, a.w, em * 0.2, { fill: c.main }));
    y += em * 1;
    y += this.tagline(p, e.tagline, { x: a.x, y, w: a.w, h: 0 }, { size: 1.2 });
    y += e.tagline ? em * 0.5 : 0;
    y += this.heading(p, e.intro ? this.introTitle(e) : '', a.x, y, a.w, false);
    const r = this.intro(
      p,
      e.intro,
      { x: a.x, y, w: a.w, h: h * 0.62 - y },
      { columns: a.w > em * 42 ? 2 : 1 },
    );
    y += r.h + (r.h ? em * 1 : 0);
    const s = this.stats(p, e, { x: a.x, y, w: a.w, h: 0 }, 6);
    y += s ? s + em * 1.2 : 0;
    return {
      intro: r.rest,
      skills: this.place(p, e.skills, { x: a.x, y, w: a.w, h: a.y + a.h - y }, 2),
    };
  }

  /** 跨頁：前一頁滿版立繪，後一頁技能 */
  private spreadPages(p: Page, q: Page, e: Entry): Rest {
    const { em, c } = this.env;
    const { w, h } = this;
    const a = this.content(p.side);
    this.mark(p, e, w / 2, h * 0.36, w * 0.8);
    this.portrait(p, e, { x: 0, y: h * 0.06, w, h: h * 0.94 }, { wide: 1.3 });
    const right = p.side === 'r';
    /* 文字壓在立繪下半的紙色漸層上 */
    const text = (page: Page, from: number) => {
      let y = from;
      y += this.latin(page, e.latin, a.x, y, a.w, { size: 1.05 });
      y += this.tagline(page, e.tagline, { x: a.x, y, w: a.w, h: 0 }, { size: 1.5, color: c.ink });
      y += e.tagline ? em * 0.6 : 0;
      const r = this.intro(
        page,
        e.intro,
        { x: a.x, y, w: a.w, h: h * 0.3 },
        { columns: a.w > em * 42 ? 2 : 1 },
      );
      return { y: y + r.h, rest: r.rest };
    };
    const need = text({ ...p, ...ink() }, 0).y;
    const top = a.y + a.h - need;
    if (need) {
      const fade = em * 7;
      p.under.push(
        rect(-BLEED, top - fade, w + BLEED * 2, fade + 1, {
          fill: {
            kind: 'linear',
            x1: 0,
            y1: top - fade,
            x2: 0,
            y2: top,
            stops: [
              [0, alpha(c.paper, 0)],
              [1, alpha(c.paper, 0.93)],
            ],
          },
        }),
        rect(-BLEED, top, w + BLEED * 2, h - top + BLEED, { fill: alpha(c.paper, 0.93) }),
      );
    }
    const { rest } = text(p, top);
    this.title(p, e, {
      x: right ? a.x + a.w - w * 0.2 : a.x,
      y: a.y + em,
      w: w * 0.18,
      h: h * 0.36,
      dir: 'v',
      align: 'center',
    });
    /* 後一頁 */
    const b = this.content(q.side);
    let y = b.y;
    const size = em * 2;
    q.runs.push(
      ...oneLine(
        e.name,
        b.x,
        y + size * 0.6,
        { size, role: 'title', bold: true, color: c.main, max: b.w * 0.6 },
        this.measure,
      ),
    );
    this.latin(q, e.latin, b.x + b.w * 0.6, y + size * 0.45, b.w * 0.4, { align: 'right' });
    y += size * 1.35;
    q.under.push(rect(b.x, y, b.w, em * 0.16, { fill: c.main }));
    y += em * 1.1;
    const s = this.stats(q, e, { x: b.x, y, w: b.w, h: 0 }, 6);
    y += s ? s + em * 1.4 : 0;
    return {
      intro: rest,
      skills: this.place(q, e.skills, { x: b.x, y, w: b.w, h: b.y + b.h - y }, 2),
    };
  }

  /** 接續頁 */
  private more(p: Page, e: Entry, rest: Rest): Rest {
    const { em, c } = this.env;
    const a = this.content(p.side);
    let y = a.y;
    const size = em * 1.5;
    p.runs.push(
      ...oneLine(
        `${e.name}（續）`,
        a.x,
        y + size * 0.6,
        { size, role: 'head', bold: true, color: c.main, max: a.w },
        this.measure,
      ),
    );
    y += size * 1.35;
    p.under.push(rect(a.x, y, a.w, em * 0.16, { fill: c.main }));
    y += em * 1.1;
    const r = this.intro(
      p,
      rest.intro,
      { x: a.x, y, w: a.w, h: a.y + a.h - y },
      { columns: a.w > em * 42 ? 2 : 1 },
    );
    y += r.h + (r.h ? em * 1.2 : 0);
    if (r.rest) return { intro: r.rest, skills: rest.skills };
    const room = a.y + a.h - y;
    return {
      intro: '',
      skills: this.place(p, rest.skills, { x: a.x, y, w: a.w, h: room }, 2, { force: !r.h }),
    };
  }

  /* ---------- 頁碼與側邊 ---------- */

  private finish(p: Page, e: Entry, layout?: LayoutId): void {
    /* 整頁都是立繪的那一頁不印側邊的名稱，免得和大字的名字疊在一起 */
    if (p.kind !== 'art') this.edge(p, e);
    this.folio(p, layout);
  }
  private edge(p: Page, e: Entry): void {
    const { look, em, c, measure } = this.env;
    if (look.edge === 'none') return;
    const { w, h } = this;
    const right = p.side === 'r';
    const cat = e.category || this.d.words.category;
    const m = this.d.margin * MM;
    if (look.edge === 'text') {
      const size = em * 1.45;
      const x = right ? w - m - size * 0.35 : m + size * 0.35;
      const y = h * 0.46;
      const text = [cat, e.name].filter((v) => v.trim()).join('／');
      const col = column(
        text,
        x,
        y + size * 1.15,
        { size, role: 'head', bold: true, color: c.ink, max: h * 0.44 },
        measure,
      );
      if (!col.runs.length) return;
      this.halo(p, col.runs);
      p.under.push(circle(x, y + size * 0.5, size * 0.44, { fill: c.main }));
      p.runs.push(...col.runs);
      return;
    }
    /* 側邊標籤：每個職業往下一格，合起來看得出在書的哪裡 */
    const [tw, th] = [Math.min(m * 0.72, em * 2.6), h * 0.15];
    const y = h * 0.1 + (p.entry % 5) * (th + em * 0.6);
    const x = right ? w - tw : -BLEED;
    p.under.push(rect(x, y, tw + BLEED, th, { fill: p.entry % 2 ? c.accent : c.main }));
    const col = column(
      e.name || cat,
      right ? w - tw / 2 : tw / 2,
      0,
      {
        size: Math.min(tw * 0.6, em * 1.2),
        role: 'head',
        bold: true,
        color: p.entry % 2 ? c.paper : c.onMain,
        max: th - em,
      },
      measure,
    );
    p.runs.push(...col.runs.map((r) => ({ ...r, y: r.y + y + (th - col.height) / 2 })));
  }
  private folio(p: Page, layout?: LayoutId): void {
    const { look, em, c, measure } = this.env;
    if (look.folio === 'none') return;
    const { w, h } = this;
    const right = p.side === 'r';
    const m = this.d.margin * MM;
    const y = h - m * 0.72;
    const n = String(p.number);
    const size = em * 1.35;
    const x = right ? w - m * 0.72 : m * 0.72;
    const out = right ? ('right' as const) : ('left' as const);
    const put = (t: string, at: number, o: Partial<Parameters<typeof oneLine>[3]>) =>
      p.runs.push(
        ...oneLine(t, at, y, { size, role: 'head', bold: true, color: c.ink, ...o }, measure),
      );
    const nw = measure(n, 'head', true) * size;
    /* 立繪在旁邊的版面：置中的頁碼改在文字那一欄的中間 */
    const mid = layout === 'side' ? w / 2 + (right ? -1 : 1) * w * 0.235 : w / 2;
    const from = p.runs.length;
    switch (look.folio) {
      case 'plain':
        put(n, x, { align: out });
        break;
      case 'title':
        put(n, x, { align: out });
        p.runs.push(
          ...oneLine(
            this.d.title,
            right ? x - nw - em * 1.2 : x + nw + em * 1.2,
            y,
            { size: em * 0.86, role: 'body', color: muted(c, 0.25), align: out },
            measure,
          ),
        );
        p.under.push(
          line(
            right ? x - nw - em * 0.6 : x + nw + em * 0.6,
            y - size * 0.5,
            right ? x - nw - em * 0.6 : x + nw + em * 0.6,
            y + size * 0.5,
            { stroke: c.accent, width: em * 0.12 },
          ),
        );
        break;
      case 'dash':
        put(n, mid, { align: 'center' });
        for (const s of [-1, 1])
          p.under.push(
            line(mid + s * (nw / 2 + em * 0.7), y, mid + s * (nw / 2 + em * 2.8), y, {
              stroke: c.accent,
              width: em * 0.12,
            }),
          );
        break;
      case 'block': {
        const bw = Math.max(nw + em * 1.4, em * 3);
        const top = y - em * 1.1;
        p.under.push(
          rect(right ? w - bw : -BLEED, top, bw + BLEED, h - top + BLEED, { fill: c.main }),
        );
        put(n, right ? w - bw / 2 : bw / 2, { align: 'center', color: c.onMain });
        break;
      }
      case 'circle':
        p.under.push(
          circle(right ? x - size * 0.6 : x + size * 0.6, y, size * 1.05, {
            fill: c.paper,
            stroke: c.main,
            width: em * 0.14,
          }),
        );
        put(n, right ? x - size * 0.6 : x + size * 0.6, {
          align: 'center',
          size: n.length > 2 ? size * 0.76 : size,
          color: c.main,
        });
        break;
      case 'tab': {
        const th = em * 2.4;
        const tw = Math.max(nw + em * 1.6, m * 0.8);
        p.under.push(rect(right ? w - tw : -BLEED, y - th / 2, tw + BLEED, th, { fill: c.accent }));
        put(n, right ? w - tw / 2 : tw / 2, { align: 'center', color: c.paper });
        break;
      }
    }
    if (look.folio === 'plain' || look.folio === 'title') this.halo(p, p.runs.slice(from));
  }
}

/* ---------- 變成圖 ---------- */

/** 一頁或攤開的兩頁；bleed：四邊各多多少（px） */
export function pagePicture(pages: readonly (Page | null)[], fonts: Fonts, bleed = 0): Picture {
  const real = pages.find((p): p is Page => !!p);
  const [w, h] = [real?.width ?? 1, real?.height ?? 1];
  const items: Shape[] = pages.flatMap((p, i): Shape[] =>
    p
      ? [
          {
            type: 'group',
            x: bleed + i * w,
            y: bleed,
            ...(pages.length > 1 || bleed ? { clip: pageClip(w, h, bleed, i, pages.length) } : {}),
            items: [...p.under, ...p.runs.map((r) => runShape(r, fonts))],
          },
        ]
      : [rect(i * w, 0, w, h, { fill: '#8c8c8c', opacity: 0.18 })],
  );
  if (pages.length > 1)
    /* 中間的裝訂線 */
    items.push(
      rect(w - 26, 0, 52, h, {
        fill: {
          kind: 'linear',
          x1: w - 26,
          y1: 0,
          x2: w + 26,
          y2: 0,
          stops: [
            [0, 'rgba(0,0,0,0)'],
            [0.5, 'rgba(0,0,0,0.16)'],
            [1, 'rgba(0,0,0,0)'],
          ],
        },
      }),
    );
  return {
    width: w * pages.length + bleed * 2,
    height: h + bleed * 2,
    background: '#ffffff',
    items,
  };
}
const pageClip = (w: number, h: number, b: number, i: number, n: number): string => {
  const [l, r] = [i === 0 ? -b : 0, i === n - 1 ? w + b : w];
  return `M${l} ${-b}H${r}V${h + b}H${l}Z`;
};

/** 攤開時一起看的兩頁（左、右） */
export function pairOf(pages: readonly Page[], i: number): [Page | null, Page | null] {
  const p = pages[i];
  if (!p) return [null, null];
  /* 同一面的另一頁：頁碼雙數的配下一頁、單數的配前一頁 */
  const q = pages[p.number % 2 === 0 ? i + 1 : i - 1] ?? null;
  return p.side === 'l' ? [p, q] : [q, p];
}
/** 所有的攤開頁 */
export function spreadsOf(pages: readonly Page[]): [Page | null, Page | null][] {
  const out: [Page | null, Page | null][] = [];
  for (let i = 0; i < pages.length; i++) {
    out.push(pairOf(pages, i));
    if ((pages[i]?.number ?? 0) % 2 === 0) i++;
  }
  return out;
}
