/**
 * className 裡的每個字都要真的產生樣式。
 *
 * styles.css 把 Tailwind 預設的顏色、字級、圓角、陰影、字型都清空了，寫了沒有定義的類別（`text-white`、`text-2xl`、
 * 打錯的 `text-on-accent`）不會有任何錯誤，只是沒有樣式：玩家畫面的底不是黑的、照片上的字看不清楚。
 * 這裡用建置時同一套 Tailwind 逐一檢查；JSX 的 className、`cn(…)` 與名字以 Class／_CLASS 結尾的常數都算。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { __unstable__loadDesignSystem } from '@tailwindcss/node';
import { parseAst } from 'rolldown/parseAst';
import { expect, it } from 'vitest';

const SRC = join(process.cwd(), 'src');

/**
 * 開頭是 Tailwind 的屬性名稱（前面可以有 hover: 之類的條件）：沒有樣式就是寫錯。
 * 其他的字是工具給自己的 CSS 用的名字（`cs-page`、`rc-host`），不檢查。
 */
const UTILITY =
  /(^|:)-?(bg|text|border|ring|outline|divide|fill|stroke|accent|caret|decoration|placeholder|shadow|rounded|font|leading|tracking|ease|duration|animate|opacity|p[xytrblse]?|m[xytrblse]?|gap|space|size|w|h|min|max|grid|flex|items|justify|self|z|top|right|bottom|left|inset|cursor|overflow|whitespace|line-clamp)(-|\/|$)/;

type Node = { type: string; start: number; [k: string]: unknown };
const isNode = (v: unknown): v is Node =>
  !!v && typeof v === 'object' && typeof (v as Node).type === 'string';
const kids = (n: Node): Node[] =>
  Object.entries(n).flatMap(([k, v]) =>
    k === 'parent' ? [] : Array.isArray(v) ? v.filter(isNode) : isNode(v) ? [v] : [],
  );

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? sources(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

/** 一段程式裡的類別名稱與位置 */
function classesIn(file: string): { name: string; at: string }[] {
  const text = readFileSync(file, 'utf8');
  if (!/className|_CLASS|Class\b|\bcn\(/.test(text)) return [];
  const out: { name: string; at: string }[] = [];
  const add = (s: string, start: number) => {
    const at = `${file.slice(SRC.length + 1)}:${text.slice(0, start).split('\n').length}`;
    for (const name of s.split(/\s+/)) if (name) out.push({ name, at });
  };
  /** 運算式裡會變成 className 的字串（條件、比較用的字串不算） */
  const collect = (n: Node): void => {
    if (n.type === 'Literal') {
      if (typeof n.value === 'string') add(n.value, n.start);
    } else if (n.type === 'TemplateLiteral') {
      const quasis = n.quasis as (Node & { value: { cooked: string } })[];
      quasis.forEach((q, i) => {
        /* 和 `${…}` 相連的半個字不算 */
        let s = q.value.cooked;
        if (i > 0) s = s.replace(/^\S+/, '');
        if (i < quasis.length - 1) s = s.replace(/\S+$/, '');
        add(s, q.start);
      });
      (n.expressions as Node[]).forEach(collect);
    } else if (n.type === 'ConditionalExpression') {
      collect(n.consequent as Node);
      collect(n.alternate as Node);
    } else if (n.type === 'LogicalExpression') {
      if (n.operator !== '&&') collect(n.left as Node);
      collect(n.right as Node);
    } else if (n.type === 'ObjectExpression') {
      for (const p of n.properties as Node[]) if (isNode(p.value)) collect(p.value);
    } else if (n.type === 'CallExpression') {
      if ((n.callee as Node).name === 'cn') (n.arguments as Node[]).forEach(collect);
    } else if (
      n.type === 'JSXExpressionContainer' ||
      n.type === 'TSAsExpression' ||
      n.type === 'TSSatisfiesExpression' ||
      n.type === 'ParenthesizedExpression'
    ) {
      collect(n.expression as Node);
    } else if (n.type === 'ArrowFunctionExpression' && (n.body as Node).type !== 'BlockStatement') {
      collect(n.body as Node);
    }
  };
  const visit = (n: Node): void => {
    if (n.type === 'JSXAttribute' && /className$/i.test(String((n.name as Node).name))) {
      if (isNode(n.value)) collect(n.value);
      return;
    }
    if (n.type === 'CallExpression' && (n.callee as Node).name === 'cn') {
      collect(n);
      return;
    }
    if (n.type === 'VariableDeclarator' && /(_CLASS|Class)$/.test(String((n.id as Node).name))) {
      if (isNode(n.init)) collect(n.init);
      return;
    }
    kids(n).forEach(visit);
  };
  visit(parseAst(text, { lang: file.endsWith('x') ? 'tsx' : 'ts' }) as unknown as Node);
  return out;
}

it('className 的每個字都有樣式（沒有打錯，也沒有用到被清空的預設值）', async () => {
  const design = await __unstable__loadDesignSystem(
    readFileSync(join(SRC, 'ui/styles.css'), 'utf8'),
    { base: join(SRC, 'ui') },
  );
  const used = new Map<string, string[]>();
  for (const file of sources(SRC))
    for (const { name, at } of classesIn(file)) used.set(name, [...(used.get(name) ?? []), at]);
  const names = [...used.keys()].filter((n) => UTILITY.test(n));
  expect(names.length).toBeGreaterThan(1000);
  const css = design.candidatesToCss(names);
  const missing = names.filter((_, i) => !css[i]).map((n) => `${n} → ${used.get(n)?.join('、')}`);
  expect(missing).toEqual([]);
});
