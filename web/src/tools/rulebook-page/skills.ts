/** 技能表：一格技能由標題、欄位、效果、敘述、外框五個零件組成，每個零件各有好幾種畫法 */
import type { Shape } from '@/core/vector';
import { circle, line, path, polygon, rect } from '@/core/vector/kit';
import { dotted, type Env, type Ink, ink, mix, muted, roundPath } from './env';
import { breakLines, column, type Line, oneLine, plain, type Run, setLines, spread } from './flow';
import type { Skill } from './model';
import { BRACKETS } from './parts';

export interface Block {
  /** 最少要多高 */
  height: number;
  /** 畫在 (x, y)，拉高到 h；back：墊一層紙色（下面有立繪時） */
  draw: (x: number, y: number, h: number, back: boolean) => Ink;
}

/** 依序往下排的一段：高度與畫法 */
interface Part {
  h: number;
  draw: (x: number, y: number, h: number, o: Ink) => void;
}

const skillName = (env: Env, s: Skill): string => {
  const [, a, b] = BRACKETS[env.look.bracket];
  return `${a}${s.name}${b}`;
};

/* ---------- 標題 ---------- */

function head(env: Env, s: Skill, w: number, e: number): Part {
  const { c, measure } = env;
  const kind = s.kind || env.d.words.skill;
  const name = skillName(env, s);
  const big = e * 1.24;
  const small = e * 0.92;
  const kw = kind ? measure(kind, 'body', false) * small : 0;
  const nameW = measure(name, 'head', true) * big;
  const put = (o: Ink, r: Run[]) => o.runs.push(...r);
  const label = (x: number, y: number, color: string, align: 'left' | 'right' = 'left') =>
    oneLine(kind, x, y, { size: small, role: 'body', color, align, max: w * 0.4 }, measure);
  const title = (
    x: number,
    y: number,
    max: number,
    color: string,
    align: 'left' | 'center' = 'left',
  ) => oneLine(name, x, y, { size: big, role: 'head', bold: true, color, max, align }, measure);
  switch (env.look.table.head) {
    case 'bar':
      return {
        h: e * 2.5,
        draw: (x, y, h, o) => {
          o.under.push(rect(x, y, w, h, { fill: c.main }));
          put(o, label(x + e * 0.8, y + h / 2, c.onMain));
          const from = kind ? kw + e * 1.4 : e * 0.6;
          put(
            o,
            spread(
              name,
              x + from,
              y + h / 2,
              w - from - e * 0.6,
              { size: big, role: 'head', color: c.onMain, wide: 1.25 },
              measure,
            ),
          );
        },
      };
    case 'left':
      return {
        h: e * 2.2,
        draw: (x, y, h, o) => {
          o.under.push(rect(x, y, w, h, { fill: c.main }));
          put(o, title(x + e * 0.8, y + h / 2, w - e * 2.2 - kw, c.onMain));
          put(o, label(x + w - e * 0.8, y + h / 2, c.onMain, 'right'));
        },
      };
    case 'tab': {
      const tw = Math.min(w - kw - e, nameW + e * 2.4);
      return {
        h: e * 2.3,
        draw: (x, y, h, o) => {
          const k = h * 0.35;
          o.under.push(
            path(
              `M${x} ${y + h}V${y + k}Q${x} ${y} ${x + k} ${y}H${x + tw - k * 1.6}Q${x + tw - k * 0.6} ${y} ${x + tw - k * 0.3} ${y + k}L${x + tw + k * 0.4} ${y + h}Z`,
              { fill: c.main },
            ),
            rect(x, y + h - e * 0.16, w, e * 0.16, { fill: c.main }),
          );
          put(o, title(x + e * 0.9, y + h / 2, tw - e * 1.8, c.onMain));
          put(o, label(x + w, y + h * 0.56, muted(c, 0.25), 'right'));
        },
      };
    }
    case 'slant':
      return {
        h: e * 2.3,
        draw: (x, y, h, o) => {
          const k = h * 0.45;
          const cut = x + w - (kind ? kw + e * 2.2 : e * 0.4);
          o.under.push(
            rect(x, y, w, h, { fill: c.soft }),
            path(
              polygon([
                [x, y],
                [cut + k / 2, y],
                [cut - k / 2, y + h],
                [x, y + h],
              ]),
              { fill: c.main },
            ),
            path(
              polygon([
                [cut + k * 0.75, y],
                [cut + k * 1.1, y],
                [cut + k * 0.1, y + h],
                [cut - k * 0.25, y + h],
              ]),
              { fill: c.accent },
            ),
          );
          put(o, title(x + e * 0.8, y + h / 2, cut - x - e * 1.8, c.onMain));
          put(o, label(x + w - e * 0.6, y + h / 2, c.ink, 'right'));
        },
      };
    case 'under':
      return {
        h: e * 2.2,
        draw: (x, y, h, o) => {
          o.under.push(
            rect(x, y + h - e * 0.2, w, e * 0.2, { fill: c.main }),
            rect(x + e * 0.5, y + h * 0.26, e * 0.3, h * 0.42, { fill: c.accent }),
          );
          put(o, title(x + e * 1.2, y + h * 0.47, w - kw - e * 2.4, c.main));
          put(o, label(x + w - e * 0.6, y + h * 0.5, muted(c), 'right'));
        },
      };
    case 'over':
      return {
        h: e * 2.5,
        draw: (x, y, h, o) => {
          o.under.push(
            rect(x, y, w, e * 0.3, { fill: c.main }),
            line(x, y + h - e * 0.05, x + w, y + h - e * 0.05, { stroke: c.main, width: e * 0.07 }),
          );
          put(
            o,
            oneLine(
              name,
              x,
              y + h * 0.56,
              { size: big * 1.12, role: 'head', bold: true, color: c.ink, max: w - kw - e },
              measure,
            ),
          );
          put(o, label(x + w, y + h * 0.58, c.accent, 'right'));
        },
      };
    case 'round':
      return {
        h: e * 2.7,
        draw: (x, y, h, o) => {
          const p = e * 0.35;
          o.under.push(rect(x + p, y + p, w - p * 2, h - p * 1.4, { fill: c.main, radius: h / 2 }));
          put(o, title(x + e * 1.3, y + h * 0.48, w - kw - e * 3.2, c.onMain));
          put(o, label(x + w - e * 1.3, y + h * 0.48, c.onMain, 'right'));
        },
      };
    case 'dots':
      return {
        h: e * 1.9,
        draw: (x, y, h, o) => {
          const m = y + h * 0.5;
          const nw = Math.min(nameW, w - kw - e * 2.6);
          o.under.push(circle(x + e * 0.5, m, e * 0.34, { fill: c.main }));
          if (kind)
            o.under.push(
              line(x + e * 1.6 + nw, m + e * 0.1, x + w - kw - e * 0.6, m + e * 0.1, {
                stroke: muted(c, 0.5),
                width: e * 0.1,
                dash: [0, e * 0.42],
                cap: 'round',
              }),
            );
          put(o, title(x + e * 1.15, m, w - kw - e * 2.6, c.ink));
          put(o, label(x + w, m, c.accent, 'right'));
        },
      };
    case 'prompt':
      return {
        h: e * 2.1,
        draw: (x, y, h, o) => {
          o.under.push(rect(x, y, w, h, { fill: mix(c.main, c.paper, 0.82) }));
          o.under.push(
            path(
              polygon(
                [
                  [x + e * 0.6, y + h * 0.3],
                  [x + e * 1.15, y + h * 0.5],
                  [x + e * 0.6, y + h * 0.7],
                ],
                false,
              ),
              {
                stroke: c.accent,
                width: e * 0.16,
              },
            ),
          );
          put(o, title(x + e * 1.6, y + h / 2, w - kw - e * 3.2, c.main));
          put(
            o,
            oneLine(
              kind ? `[${kind}]` : '',
              x + w - e * 0.6,
              y + h / 2,
              { size: small, role: 'body', color: muted(c), align: 'right' },
              measure,
            ),
          );
        },
      };
    case 'flag': {
      const tw = Math.min(w - (kind ? kw + e * 0.8 : 0), nameW + e * 3);
      return {
        h: e * 2.5,
        draw: (x, y, h, o) => {
          const b = y + h - e * 0.3;
          o.under.push(
            path(
              polygon([
                [x, y + e * 0.1],
                [x + tw, y + e * 0.1],
                [x + tw - e * 0.9, (y + b) / 2],
                [x + tw, b],
                [x, b],
              ]),
              { fill: c.main },
            ),
            rect(x, y + e * 0.1, e * 0.4, b - y - e * 0.1, { fill: c.accent }),
          );
          put(o, title(x + e * 1, (y + b) / 2 + e * 0.05, tw - e * 2.4, c.onMain));
          put(o, label(x + w, (y + b) / 2, muted(c, 0.2), 'right'));
        },
      };
    }
    case 'orna':
      return {
        h: e * 2.6,
        draw: (x, y, h, o) => {
          const m = y + h * 0.5;
          const nw = Math.min(nameW, w * 0.62);
          const gem = (gx: number) =>
            path(
              polygon([
                [gx - e * 0.4, m],
                [gx, m - e * 0.28],
                [gx + e * 0.4, m],
                [gx, m + e * 0.28],
              ]),
              { fill: c.accent },
            );
          for (const s of [-1, 1]) {
            const from = x + w / 2 + s * (nw / 2 + e * 1.4);
            o.under.push(
              gem(x + w / 2 + s * (nw / 2 + e * 0.8)),
              line(from, m - e * 0.1, x + w / 2 + (s * w) / 2, m - e * 0.1, {
                stroke: c.accent,
                width: e * 0.1,
              }),
              line(from, m + e * 0.12, x + w / 2 + s * (w / 2 - e * 0.8), m + e * 0.12, {
                stroke: c.accent,
                width: e * 0.05,
              }),
            );
          }
          put(o, title(x + w / 2, m, nw, c.main, 'center'));
        },
      };
    case 'side':
      return { h: 0, draw: () => undefined };
  }
}

/* ---------- 欄位 ---------- */

function params(env: Env, s: Skill, w: number, e: number, grid: boolean): Part | null {
  const { c, measure } = env;
  const cols = env.d.columns.map((v) => ({ label: v.label, value: s.values[v.id] ?? '' }));
  if (!cols.length) return null;
  const lw = e * 0.08;
  const rowsOf = (per: number) =>
    Array.from({ length: Math.ceil(cols.length / per) }, (_, i) =>
      cols.slice(i * per, i * per + per),
    );
  const lab = (t: string, size: number, bold = false) => measure(t, 'body', bold) * size;
  const kind = env.look.table.params;
  if (kind === 'cells' || kind === 'stack') {
    const least = kind === 'cells' ? 7.4 : 5;
    const per = Math.max(
      1,
      Math.min(
        cols.length <= 4 ? cols.length : Math.ceil(cols.length / 2),
        Math.floor(w / (e * least)) || 1,
      ),
    );
    const rows = rowsOf(per);
    const rh = kind === 'cells' ? e * 1.85 : e * 2.5;
    return {
      h: rows.length * rh,
      draw: (x, y, _h, o) => {
        rows.forEach((row, i) => {
          const top = y + i * rh;
          const cw = w / row.length;
          row.forEach((v, k) => {
            const left = x + k * cw;
            if (kind === 'stack') {
              if (k)
                o.under.push(
                  line(left, top + e * 0.5, left, top + rh - e * 0.4, {
                    stroke: muted(c, 0.6),
                    width: lw,
                  }),
                );
              o.runs.push(
                ...oneLine(
                  v.label,
                  left + e * 0.6,
                  top + e * 0.76,
                  { size: e * 0.74, role: 'body', color: c.accent, max: cw - e },
                  measure,
                ),
                ...oneLine(
                  v.value,
                  left + e * 0.6,
                  top + e * 1.72,
                  { size: e * 1.02, role: 'body', bold: true, color: c.ink, max: cw - e },
                  measure,
                ),
              );
              return;
            }
            const lx = Math.min(cw * 0.5, lab(v.label, e * 0.92) + e);
            o.under.push(rect(left, top, lx, rh, { fill: c.soft }));
            if (grid) {
              for (const vx of k ? [left, left + lx] : [left + lx])
                o.under.push(line(vx, top, vx, top + rh, { stroke: c.main, width: lw }));
            }
            o.runs.push(
              ...oneLine(
                v.label,
                left + lx / 2,
                top + rh / 2,
                { size: e * 0.92, role: 'body', color: c.ink, max: lx - e * 0.3, align: 'center' },
                measure,
              ),
              ...oneLine(
                v.value,
                left + (lx + cw) / 2,
                top + rh / 2,
                {
                  size: e * 0.98,
                  role: 'body',
                  color: c.ink,
                  max: cw - lx - e * 0.4,
                  align: 'center',
                },
                measure,
              ),
            );
          });
          if (i)
            o.under.push(
              line(x, top, x + w, top, { stroke: grid ? c.main : muted(c, 0.6), width: lw }),
            );
        });
      },
    };
  }
  if (kind === 'rows') {
    const per = cols.length === 3 && w > e * 22 ? 3 : w > e * 22 && cols.length > 1 ? 2 : 1;
    const rows = rowsOf(per);
    const rh = e * 1.6;
    return {
      h: rows.length * rh + e * 0.5,
      draw: (x, y, _h, o) => {
        const cw = (w - (per - 1) * e * 0.9) / per;
        rows.forEach((row, i) => {
          row.forEach((v, k) => {
            const left = x + e * 0.6 + k * (cw + e * 0.9);
            const right = left + cw - e * 1.2;
            const m = y + e * 0.35 + (i + 0.5) * rh;
            const max = (right - left) * 0.6;
            const a = Math.min(lab(v.label, e * 0.94), (right - left) * 0.36);
            const b = Math.min(lab(v.value, e, true), max);
            if (right - b - left - a > e * 1.4)
              o.under.push(
                line(left + a + e * 0.5, m + e * 0.12, right - b - e * 0.5, m + e * 0.12, {
                  stroke: muted(c, 0.55),
                  width: e * 0.09,
                  dash: [0, e * 0.4],
                  cap: 'round',
                }),
              );
            o.runs.push(
              ...oneLine(
                v.label,
                left,
                m,
                { size: e * 0.94, role: 'body', color: muted(c, 0.2), max: (right - left) * 0.36 },
                measure,
              ),
              ...oneLine(
                v.value,
                right,
                m,
                { size: e, role: 'body', bold: true, color: c.ink, max, align: 'right' },
                measure,
              ),
            );
          });
        });
      },
    };
  }
  if (kind === 'inline') {
    const list = cols.filter((v) => v.value.trim());
    if (!list.length) return null;
    const text = list.map((v) => `${v.label ? `**${v.label}**：` : ''}${v.value}`).join('　');
    const lines = breakLines(text, (w - e) / (e * 0.95), 'body', measure);
    return {
      h: lines.length * e * 1.45 + e * 0.4,
      draw: (x, y, _h, o) => {
        o.runs.push(
          ...setLines(
            lines,
            { x: x + e * 0.5, y: y + e * 0.2, width: w - e },
            {
              size: e * 0.95,
              lead: e * 1.45,
              color: mix(c.main, c.ink, 0.35),
              role: 'body',
              align: env.look.table.head === 'orna' ? 'center' : 'left',
            },
          ),
        );
      },
    };
  }
  /* pills、tags：一個接一個，放不下就換行 */
  const size = e * 0.92;
  const shown = cols.filter((v) => v.value.trim());
  if (!shown.length) return null;
  const items = shown.map((v) => {
    const a = Math.min(lab(v.label, size, true), w * 0.4);
    const b = Math.min(lab(v.value, size), w * 0.5);
    return { ...v, a, b, w: a + b + e * 2 };
  });
  const rows: { x: number; row: number }[] = [];
  let [cx, row] = [0, 0];
  for (const it of items) {
    if (cx && cx + it.w > w - e) {
      cx = 0;
      row++;
    }
    rows.push({ x: cx, row });
    cx += it.w + e * 0.5;
  }
  const rh = e * 2;
  return {
    h: (row + 1) * rh + e * 0.3,
    draw: (x, y, _h, o) => {
      items.forEach((it, i) => {
        const at = rows[i];
        if (!at) return;
        const left = x + e * 0.5 + at.x;
        const top = y + e * 0.3 + at.row * rh;
        const h = e * 1.6;
        const lx = it.a + e;
        const r = kind === 'pills' ? h / 2 : e * 0.12;
        o.under.push(
          rect(left, top, it.w, h, { fill: c.soft, radius: r }),
          kind === 'pills'
            ? path(roundPath(left, top, lx + (it.value ? 0 : e * 0.2), h, r), {
                fill: mix(c.main, c.paper, 0.12),
              })
            : rect(left, top, lx, h, { fill: c.main, radius: r }),
        );
        o.runs.push(
          ...oneLine(
            it.label,
            left + lx / 2,
            top + h / 2,
            { size, role: 'body', bold: true, color: c.onMain, max: it.a, align: 'center' },
            measure,
          ),
          ...oneLine(
            it.value,
            left + lx + e * 0.4,
            top + h / 2,
            { size, role: 'body', color: c.ink, max: it.b },
            measure,
          ),
        );
      });
    },
  };
}

/* ---------- 效果與敘述 ---------- */

function effect(env: Env, s: Skill, w: number, e: number, grid: boolean): Part | null {
  if (!s.effect.trim()) return null;
  const { c, measure } = env;
  const lead = (e * env.d.leading) / 100;
  const word = env.d.words.effect;
  const kind = env.look.table.effect;
  const asLabel = kind === 'label' && word;
  const lx = asLabel
    ? Math.min(w * 0.3, Math.max(e * 3.4, measure(word, 'body', true) * e + e * 1.6))
    : 0;
  const inset = kind === 'mark' ? e * 1.4 : kind === 'bar' ? e * 0.9 : 0;
  const pad = e * 0.6;
  const width = w - lx - inset - pad * 2;
  const lines = breakLines(s.effect, width / e, 'body', measure);
  const top = kind === 'top' && word ? e * 1.7 : 0;
  return {
    h: lines.length * lead + e * 0.7 + top,
    draw: (x, y, h, o) => {
      if (asLabel) {
        o.under.push(rect(x, y, lx, h, { fill: c.main }));
        o.runs.push(
          ...oneLine(
            word,
            x + lx / 2,
            y + h / 2,
            {
              size: e,
              role: 'body',
              bold: true,
              color: c.onMain,
              align: 'center',
              max: lx - e * 0.4,
            },
            measure,
          ),
        );
        if (grid) o.under.push(line(x + lx, y, x + lx, y + h, { stroke: c.main, width: e * 0.08 }));
      }
      const left = x + lx + pad;
      const from = y + e * 0.35 + top;
      if (top) {
        const tw = measure(word, 'body', true) * e * 0.86 + e;
        o.under.push(
          rect(left, y + e * 0.45, tw, e * 1.4, {
            stroke: c.main,
            width: e * 0.08,

            radius: e * 0.15,
          }),
        );
        o.runs.push(
          ...oneLine(
            word,
            left + tw / 2,
            y + e * 1.15,
            { size: e * 0.86, role: 'body', bold: true, color: c.main, align: 'center' },
            measure,
          ),
        );
      }
      if (kind === 'mark')
        o.under.push(
          path(
            polygon([
              [left + e * 0.1, from + lead / 2 - e * 0.36],
              [left + e * 0.76, from + lead / 2],
              [left + e * 0.1, from + lead / 2 + e * 0.36],
            ]),
            { fill: c.accent },
          ),
        );
      if (kind === 'bar')
        o.under.push(
          rect(left, from + e * 0.1, e * 0.22, lines.length * lead - e * 0.2, { fill: c.accent }),
        );
      o.runs.push(
        ...setLines(
          lines,
          { x: left + inset, y: from, width },
          { size: e, lead, color: c.ink, role: 'body' },
        ),
      );
    },
  };
}

function flavor(env: Env, s: Skill, w: number, e0: number): Part | null {
  if (!s.flavor.trim()) return null;
  const { c, measure } = env;
  const kind = env.look.table.flavor;
  const e = e0 * 0.93;
  const lead = ((e * env.d.leading) / 100) * 0.97;
  const inset = kind === 'quote' ? e * 1.7 : 0;
  const pad = e0 * 0.6;
  const width = w - pad * 2 - inset * (kind === 'quote' ? 1.6 : 1);
  const lines: Line[] = breakLines(s.flavor, width / e, 'body', measure);
  const color = kind === 'shade' || kind === 'dots' ? mix(c.ink, c.paper, 0.08) : muted(c, 0.28);
  const v = kind === 'plain' ? e * 0.1 : e * 0.45;
  return {
    h: lines.length * lead + v + e * 0.45,
    draw: (x, y, h, o) => {
      if (kind === 'shade') o.under.push(rect(x, y, w, h, { fill: c.soft }));
      if (kind === 'dots')
        o.under.push(
          rect(x, y, w, h, { fill: mix(c.soft, c.paper, 0.5) }),
          path(dotted(x, y, w, h, e * 0.42, e * 0.075), { fill: mix(c.soft, c.ink, 0.12) }),
        );
      if (kind === 'rule')
        o.under.push(
          line(x + pad, y, x + w - pad, y, {
            stroke: muted(c, 0.5),
            width: e * 0.08,
            dash: [e * 0.5, e * 0.35],
          }),
        );
      if (kind === 'quote')
        o.under.push(
          path(`M${x + pad} ${y + v + e * 1.1}V${y + v + e * 0.1}H${x + pad + e}`, {
            stroke: c.accent,
            width: e * 0.2,
          }),
          path(`M${x + w - pad} ${y + h - e * 1.4}V${y + h - e * 0.4}H${x + w - pad - e}`, {
            stroke: c.accent,
            width: e * 0.2,
          }),
        );
      o.runs.push(
        ...setLines(
          lines,
          { x: x + pad + inset, y: y + v, width },
          { size: e, lead, color, role: 'body' },
        ),
      );
    },
  };
}

/* ---------- 外框 ---------- */

const INSET: Partial<Record<Env['look']['table']['border'], number>> = {
  double: 0.75,
  corner: 0.45,
  ticket: 0,
  round: 0,
};

/** 一格技能；w：寬，k：字的縮小倍率 */
export function skillBlock(env: Env, s: Skill, w: number, k = 1): Block {
  const { look, c, measure } = env;
  const e = env.em * k;
  const t = look.table;
  const grid = t.border === 'grid';
  const ins = (INSET[t.border] ?? 0) * e;
  const strip = t.head === 'side' ? e * 2.5 : 0;
  const cw = w - ins * 2 - strip;
  const top = head(env, s, cw, e);
  /* 書籤露在框的上面 */
  const out = t.head === 'tab' ? top.h : 0;
  const body = [params(env, s, cw, e, grid), effect(env, s, cw, e, grid), flavor(env, s, cw, e)];
  const [p, f, v] = body;
  const least = strip ? Math.max(e * 5, [...skillName(env, s)].length * e * 0.95) : 0;
  const natural =
    Math.max(least, top.h + (p?.h ?? 0) + (f?.h ?? 0) + (v?.h ?? 0)) +
    ins * 2 +
    (t.border === 'none' ? 0 : e * 0.1);
  return {
    height: natural,
    draw: (x, y, h, back) => {
      const o = ink();
      const fills = ink();
      const [bx, by] = [x, y + out];
      const bh = h - out;
      const lw = e * 0.1;
      let at = y + ins;
      const left = x + ins + strip;
      top.draw(left, out ? y : at, top.h, out ? o : fills);
      at += top.h;
      /* 多出來的高度給效果那一段 */
      const spare = Math.max(0, h - natural);
      const cuts: number[] = [];
      for (const part of [p, f, v]) {
        if (!part) continue;
        const ph = part.h + (part === (f ?? v ?? p) ? spare : 0);
        if (at > y + ins + 1) cuts.push(at);
        part.draw(left, at, ph, fills);
        at += ph;
      }
      if (strip) {
        fills.under.push(rect(x + ins, by + ins, strip, bh - ins * 2, { fill: c.main }));
        const col = column(
          skillName(env, s),
          0,
          0,
          { size: e * 1.2, role: 'head', bold: true, color: c.onMain, max: bh - ins * 2 - e },
          measure,
        );
        const cy = by + (bh - col.height) / 2;
        fills.runs.push(
          ...col.runs.map((r) => ({ ...r, x: r.x + x + ins + strip / 2, y: r.y + cy })),
        );
      }
      const paper = (d: string): Shape => path(d, { fill: c.paper });
      const box = polygon([
        [bx, by],
        [bx + w, by],
        [bx + w, by + bh],
        [bx, by + bh],
      ]);
      const stroke = (d: string, width = lw, color = c.main) =>
        path(d, { stroke: color, width, join: 'miter' });
      switch (t.border) {
        case 'round': {
          const d = roundPath(bx, by, w, bh, e * 1.1);
          o.under.push(
            paper(d),
            { type: 'group', clip: d, items: fills.under },
            stroke(d, e * 0.12, mix(c.main, c.paper, 0.35)),
          );
          break;
        }
        case 'ticket': {
          const r = e * 0.7;
          const n = Math.min(by + bh - r * 1.5, Math.max(by + r * 1.5, cuts[1] ?? by + bh / 2));
          const d = `M${bx} ${by}H${bx + w}V${n - r}A${r} ${r} 0 0 0 ${bx + w} ${n + r}V${by + bh}H${bx}V${n + r}A${r} ${r} 0 0 0 ${bx} ${n - r}Z`;
          o.under.push(
            paper(d),
            { type: 'group', clip: d, items: fills.under },
            line(bx + r * 1.3, n, bx + w - r * 1.3, n, {
              stroke: mix(c.main, c.paper, 0.3),
              width: lw,
              dash: [e * 0.4, e * 0.3],
            }),
            stroke(d),
          );
          break;
        }
        case 'shadow':
          o.under.push(
            rect(bx + e * 0.4, by + e * 0.4, w, bh, { fill: mix(c.ink, c.paper, 0.25) }),
            paper(box),
            ...fills.under,
            stroke(box, e * 0.16, c.ink),
          );
          break;
        case 'double': {
          const i = e * 0.32;
          o.under.push(
            paper(box),
            ...fills.under,
            stroke(box, e * 0.14),
            rect(bx + i, by + i, w - i * 2, bh - i * 2, {
              stroke: c.accent,
              width: e * 0.06,
            }),
          );
          break;
        }
        case 'corner': {
          const a = e * 1.3;
          if (back) o.under.push(paper(box));
          o.under.push(...fills.under);
          for (const [px, py, sx, sy] of [
            [bx, by, 1, 1],
            [bx + w, by, -1, 1],
            [bx, by + bh, 1, -1],
            [bx + w, by + bh, -1, -1],
          ] as const)
            o.under.push(stroke(`M${px + a * sx} ${py}H${px}V${py + a * sy}`, e * 0.14, c.main));
          break;
        }
        case 'rule':
          if (back) o.under.push(paper(box));
          o.under.push(...fills.under, rect(bx, by + bh - e * 0.12, w, e * 0.12, { fill: c.main }));
          if (t.head !== 'over' && t.head !== 'flag')
            o.under.push(rect(bx, by, w, e * 0.12, { fill: c.main }));
          break;
        case 'none':
          if (back)
            o.under.push(
              rect(bx - e * 0.4, y - e * 0.3, w + e * 0.8, h + e * 0.6, {
                fill: c.paper,
                opacity: 0.88,
              }),
            );
          o.under.push(...fills.under);
          break;
        default:
          o.under.push(paper(box), ...fills.under);
          if (grid)
            for (const cy of cuts)
              o.under.push(line(bx, cy, bx + w, cy, { stroke: c.main, width: lw }));
          o.under.push(stroke(box, grid ? e * 0.12 : lw));
      }
      o.runs.push(...fills.runs);
      return o;
    },
  };
}

/** 一格技能寫成文字 */
export function skillText(env: Pick<Env, 'd'>, s: Skill): string {
  const cols = env.d.columns
    .map((v) => ({ l: v.label, t: (s.values[v.id] ?? '').trim() }))
    .filter((v) => v.t)
    .map((v) => (v.l ? `${v.l}：${v.t}` : v.t));
  return [
    `【${s.name}】${s.kind || env.d.words.skill}`,
    cols.join('／'),
    plain(s.effect),
    s.flavor.trim() ? `「${plain(s.flavor)}」` : '',
  ]
    .filter((v) => v.trim())
    .join('\n');
}
