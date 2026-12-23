/** 演出風格「聚光成句」：字從四周帶著光暈飄來聚成一行，停住、慢慢退遠，最後化成光 */
import { createRng, hash32 } from '../../random';
import type { LyricControlSection, LyricFont, LyricStyle } from '../../types';
import {
  asAmount,
  asColor,
  asFlag,
  asFont,
  clamp01,
  easeInOut,
  easeOut,
  faceCss,
  fitStage,
  stageSize,
} from '../common';
import { GATHER_TEXT as T } from './strings';

export interface GatherSettings {
  font: LyricFont;
  fontSize: number;
  /** 字級的 % */
  spacing: number;
  /** 中線（畫面高的 %） */
  y: number;
  textColor: string;
  glowColor: string;
  glow: number;
  spread: number;
  /** 毫秒 */
  pace: number;
  pull: number;
  threads: boolean;
}
const R = {
  fontSize: { min: 24, max: 200, step: 1 },
  spacing: { min: -10, max: 100, step: 1 },
  y: { min: 10, max: 90, step: 1 },
  glow: { min: 0, max: 100, step: 1 },
  spread: { min: 5, max: 100, step: 1 },
  pace: { min: 200, max: 2500, step: 50 },
  pull: { min: 0, max: 100, step: 1 },
} as const;
const defaults = (): GatherSettings => ({
  font: { source: 'google', family: 'Noto Serif TC', weight: 700 },
  fontSize: 92,
  spacing: 14,
  y: 50,
  textColor: '#ffffff',
  glowColor: '#dfe8ff',
  glow: 70,
  spread: 55,
  pace: 1100,
  pull: 50,
  threads: true,
});
interface Glyph {
  ch: string;
  /** 最後的位置（基線中線） */
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  /** 0～1：晚多久出發 */
  late: number;
  /** 彎過來的弧度 */
  bend: number;
}
interface GatherLine {
  key: string;
  start: number;
  end: number;
  /** 聚集用的秒數 */
  take: number;
  size: number;
  tr: string;
  glyphs: Glyph[];
}
export interface GatherPlan {
  width: number;
  height: number;
  lines: GatherLine[];
  byKey: Map<string, GatherLine>;
}
const LEAVE = 0.4;
const palette = (name: string, textColor: string, glowColor: string) => ({
  name,
  values: { textColor, glowColor },
});
const controls: readonly LyricControlSection[] = [
  {
    id: 'text',
    title: T.sections.text,
    controls: [
      { kind: 'font', key: 'font', label: T.font, previewText: '聚成一行的光' },
      {
        kind: 'slider',
        key: 'fontSize',
        label: T.fontSize,
        hint: T.fontSizeHint,
        unit: 'px',
        ...R.fontSize,
      },
      { kind: 'slider', key: 'spacing', label: T.spacing, unit: '%', ...R.spacing },
      { kind: 'slider', key: 'y', label: T.y, unit: '%', ...R.y },
    ],
  },
  {
    id: 'colors',
    title: T.sections.colors,
    controls: [
      {
        kind: 'presets',
        key: 'textColor',
        label: T.presets,
        keys: ['textColor', 'glowColor'],
        builtins: [
          palette(T.presetNames.white, '#ffffff', '#dfe8ff'),
          palette(T.presetNames.gold, '#fff6df', '#ffb347'),
          palette(T.presetNames.cyan, '#f0fdff', '#55d4ff'),
          palette(T.presetNames.rose, '#fff4f7', '#ff6f9f'),
          palette(T.presetNames.ink, '#20243a', '#8aa4e0'),
        ],
      },
      { kind: 'color', key: 'textColor', label: T.textColor },
      { kind: 'color', key: 'glowColor', label: T.glowColor },
      { kind: 'slider', key: 'glow', label: T.glow, unit: '%', ...R.glow },
    ],
  },
  {
    id: 'motion',
    title: T.sections.motion,
    controls: [
      { kind: 'slider', key: 'pace', label: T.pace, hint: T.paceHint, unit: 'ms', ...R.pace },
      { kind: 'slider', key: 'spread', label: T.spread, unit: '%', ...R.spread },
      { kind: 'slider', key: 'pull', label: T.pull, unit: '%', ...R.pull },
      { kind: 'toggle', key: 'threads', label: T.threads },
    ],
  },
];

export const gatherStyle: LyricStyle<GatherSettings, GatherPlan> = {
  id: 'gather',
  name: T.name,
  description: T.description,
  defaults,
  normalize(raw) {
    const d = defaults();
    if (!raw || typeof raw !== 'object') return d;
    const o = raw as Record<string, unknown>;
    const n = (k: keyof typeof R) => asAmount(o[k], R[k], d[k]);
    return {
      font: asFont(o.font, d.font),
      fontSize: n('fontSize'),
      spacing: n('spacing'),
      y: n('y'),
      textColor: asColor(o.textColor, d.textColor),
      glowColor: asColor(o.glowColor, d.glowColor),
      glow: n('glow'),
      spread: n('spread'),
      pace: n('pace'),
      pull: n('pull'),
      threads: asFlag(o.threads, d.threads),
    };
  },
  controls,
  fonts: (s) => [s.font],
  plan(lines, s, seed, size, env) {
    const { width, height } = stageSize(size);
    const out: GatherLine[] = lines.map((line) => {
      const rng = createRng(hash32(seed, 'gather', line.key, line.reroll));
      const chars = [...line.text.trim()];
      /* 折行：一行最寬 84%；還是超過三行就縮小 */
      let fs = s.fontSize;
      let rows: { ch: string; w: number }[][] = [];
      for (let tries = 0; tries < 6; tries++) {
        const font = faceCss(s.font, fs);
        const gap = (fs * s.spacing) / 100;
        rows = [[]];
        let used = 0;
        let space = -1;
        for (const ch of chars) {
          const w = env.advance(ch, font) + gap;
          let row = rows.at(-1)!;
          if (used + w > width * 0.84 && row.length) {
            /* 英文在空白的地方折 */
            const moved = space > 0 && /\w/.test(ch) ? row.splice(space + 1) : [];
            row = [...moved];
            rows.push(row);
            used = moved.reduce((a, g) => a + g.w, 0);
            space = -1;
          }
          if (/\s/u.test(ch)) space = row.length;
          row.push({ ch, w });
          used += w;
        }
        if (rows.length <= 3) break;
        fs *= 0.8;
      }
      const lead = fs * 1.5;
      const top = (height * s.y) / 100 - ((rows.length - 1) * lead) / 2;
      const far = (s.spread / 100) * Math.min(width, height) * 0.9;
      const glyphs: Glyph[] = [];
      rows.forEach((row, r) => {
        const total = row.reduce((a, g) => a + g.w, 0) - (fs * s.spacing) / 100;
        let x = width / 2 - total / 2;
        for (const g of row) {
          const cx = x + (g.w - (fs * s.spacing) / 100) / 2;
          x += g.w;
          if (/\s/u.test(g.ch)) continue;
          const a = rng.random() * Math.PI * 2;
          const d = far * (0.45 + rng.random() * 0.75);
          const y = top + r * lead;
          glyphs.push({
            ch: g.ch,
            x: cx,
            y,
            fromX: Math.min(width * 0.97, Math.max(width * 0.03, cx + Math.cos(a) * d * 1.35)),
            fromY: Math.min(height * 0.95, Math.max(height * 0.05, y + Math.sin(a) * d)),
            late: rng.random(),
            bend: (rng.random() - 0.5) * 0.5,
          });
        }
      });
      const end = Number.isFinite(line.end) ? Math.max(line.t + 0.4, line.end) : line.end;
      return {
        key: line.key,
        start: line.t,
        end,
        take: Math.min(s.pace / 1000, (end - line.t) * 0.5),
        size: fs,
        tr: line.tr,
        glyphs,
      };
    });
    return { width, height, lines: out, byKey: new Map(out.map((l) => [l.key, l])) };
  },
  draw(ctx, t, plan, s, rect) {
    if (rect.width <= 0 || rect.height <= 0) return;
    for (const line of plan.lines) {
      if (t < line.start || t >= line.end) continue;
      ctx.save();
      fitStage(ctx, plan, rect);
      const m = ctx.getTransform();
      /* 陰影的模糊不跟著變換縮放，自己乘 */
      const scale = Math.hypot(m.a, m.b);
      const age = t - line.start;
      const out = clamp01((t - (line.end - LEAVE)) / LEAVE);
      const pull = 1 + (s.pull / 100) * (0.05 - 0.13 * easeOut(age / 7)) + out * 0.03;
      const cy = (plan.height * s.y) / 100;
      ctx.translate(plan.width / 2, cy);
      ctx.scale(pull, pull);
      ctx.translate(-plan.width / 2, -cy);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = faceCss(s.font, line.size);
      const alpha = ctx.globalAlpha;
      const at = (g: Glyph) => {
        const wait = g.late * line.take * 0.4;
        const k = easeInOut((age - wait) / Math.max(0.05, line.take * 0.6));
        const [dx, dy] = [g.x - g.fromX, g.y - g.fromY];
        const arc = Math.sin(k * Math.PI) * g.bend;
        return {
          k,
          seen: clamp01((age - wait * 0.6) / 0.18),
          x: g.fromX + dx * k - dy * arc,
          y: g.fromY + dy * k + dx * arc,
        };
      };
      if (s.threads) {
        ctx.strokeStyle = s.glowColor;
        ctx.lineWidth = 1.5;
        line.glyphs.forEach((g, i) => {
          const next = line.glyphs[i + 1];
          if (!next || i % 2) return;
          const [a, b] = [at(g), at(next)];
          const loose = Math.sin(clamp01((a.k + b.k) / 2) * Math.PI);
          ctx.globalAlpha = alpha * loose * 0.55 * Math.min(a.seen, b.seen);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        });
      }
      for (const g of line.glyphs) {
        const p = at(g);
        /* 飄的時候光很大，停住時收起來，散掉時再放大 */
        const hot = Math.max(1 - easeOut((p.k - 0.55) / 0.45), out);
        ctx.globalAlpha = alpha * p.seen * (1 - out ** 2);
        ctx.fillStyle = s.textColor;
        ctx.shadowColor = s.glowColor;
        const glow = s.glow / 100;
        ctx.save();
        ctx.translate(p.x, p.y);
        const k = 0.55 + 0.45 * p.k;
        ctx.scale(k, k);
        if (glow > 0) {
          for (const r of hot > 0.02 ? [0.2, 0.55] : [0.16]) {
            ctx.shadowBlur = line.size * r * scale * glow * (0.5 + hot * 1.3);
            ctx.fillText(g.ch, 0, 0);
          }
        }
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
        ctx.fillText(g.ch, 0, 0);
        ctx.restore();
      }
      if (line.tr) {
        ctx.globalAlpha = alpha * clamp01((age - line.take) * 3) * (1 - out) * 0.86;
        ctx.fillStyle = s.textColor;
        ctx.font = faceCss({ ...s.font, weight: Math.min(500, s.font.weight) }, line.size * 0.4);
        const low = Math.max(...line.glyphs.map((g) => g.y), 0);
        ctx.fillText(line.tr, plan.width / 2, low + line.size * 1.25, plan.width * 0.9);
      }
      ctx.restore();
    }
  },
  visibleAt: (plan, key, t) => {
    const l = plan.byKey.get(key);
    return !!l && t >= l.start && t < l.end;
  },
  settledAt: (plan) => {
    const l = plan.lines.at(-1);
    return l ? l.start + l.take : 0;
  },
};
