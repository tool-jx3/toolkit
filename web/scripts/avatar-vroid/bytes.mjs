/** 素體的資料檔（vroid/table.ts 讀的格式）：build.mjs 與 siroino.mjs 共用。 */
import { gzipSync } from 'node:zlib';

/** 位置的最小單位（公尺） */
export const STEP = 0.00006;
/** 零件的順序（vroid/table.ts 的 VROID_PARTS） */
export const ORDER = [
  'body',
  'scalp',
  'head',
  'mouth',
  'teeth',
  'white',
  'iris',
  'glint',
  'lash',
  'lower',
  'brow',
];

/**
 * points：{ at, normal, uv, share: [骨頭編號, 份量][], bust }；lists：零件 → 三角形；
 * targets：表情；shapes：體型的變形（沒有就不寫）。兩種都是 { name, point, move }。
 */
export function bytesOf({ points, lists, bones, joints, targets, shapes }) {
  const short = (list) => Buffer.from(Int16Array.from(list, (v) => Math.round(v / STEP)).buffer);
  const wide = (list) => Buffer.from(Uint16Array.from(list).buffer);
  const weights = points.flatMap((p) => {
    const sum = p.share.reduce((s, v) => s + v[1], 0);
    const w = [0, 1, 2, 3].map((k) => Math.round(((p.share[k]?.[1] ?? 0) / sum) * 255));
    w[0] += 255 - w.reduce((a, b) => a + b, 0);
    return w;
  });
  const tall = Math.max(...points.map((p) => p.at[1]));
  const sections = {
    at: short(points.flatMap((p) => p.at)),
    normal: Buffer.from(
      Int8Array.from(points.flatMap((p) => p.normal.map((v) => Math.round(v * 127)))).buffer,
    ),
    uv: wide(
      points.flatMap((p) => p.uv.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 65535))),
    ),
    bone: Buffer.from(points.flatMap((p) => [0, 1, 2, 3].map((k) => p.share[k]?.[0] ?? 0))),
    weight: Buffer.from(weights),
    bust: Buffer.from(points.map((p) => Math.round(Math.min(1, p.bust) * 255))),
    index: wide(ORDER.flatMap((n) => lists[n])),
    point: wide(targets.flatMap((t) => t.point)),
    move: short(targets.flatMap((t) => t.move)),
    ...(shapes && {
      shapePoint: wide(shapes.flatMap((t) => t.point)),
      shapeMove: short(shapes.flatMap((t) => t.move)),
    }),
  };
  const head = JSON.stringify({
    step: STEP,
    count: points.length,
    tall: Math.round(tall * 1e4) / 1e4,
    parts: ORDER.map((name) => ({ name, size: lists[name].length })),
    bones,
    joints: joints.map((j) => ({ name: j.name, at: j.at.map((v) => +v.toFixed(5)) })),
    moves: targets.map((t) => ({ name: t.name, size: t.point.length })),
    ...(shapes && { shapes: shapes.map((t) => ({ name: t.name, size: t.point.length })) }),
    sections: Object.entries(sections).map(([n, b]) => [n, b.length]),
  });
  /* 後面的數字兩個位元組一組，開頭補到偶數 */
  const text = Buffer.from(head.padEnd(head.length + (head.length % 2)));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(text.length);
  return gzipSync(Buffer.concat([size, text, ...Object.values(sections)]), { level: 9 });
}
