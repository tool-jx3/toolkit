/**
 * 漢字筆順的資料檔：hanzi-writer-data（Make Me a Hanzi，Arphic Public License）的每一筆中心線 → `src/core/strokes/hanzi.bin`。
 *
 *   npm pack hanzi-writer-data@2.0.1 && tar xzf hanzi-writer-data-2.0.1.tgz
 *   node scripts/stroke-order/build.mjs <解開的 package 資料夾>
 *
 * 格式（整個檔案再用 deflate 壓一次）：每個字「字碼 u16、筆數 u8」，每筆「點數 u8、x y 各 u8（與上一點的差，mod 256）」。
 * 座標縮到 0～127（字框的寬高是 128），y 往下。
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'fflate';

const dir = process.argv[2];
if (!dir) throw new Error('要給 hanzi-writer-data 解開的資料夾');
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
/** 拿掉幾乎在直線上的點 */
function simplify(p, tolerance) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0;
  let at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / len;
    if (d > far) [far, at] = [d, i];
  }
  if (far <= tolerance) return [a, b];
  return [
    ...simplify(p.slice(0, at + 1), tolerance).slice(0, -1),
    ...simplify(p.slice(at), tolerance),
  ];
}
const bytes = [];
let count = 0;
const files = readdirSync(dir).filter(
  (f) => f.endsWith('.json') && [...f.slice(0, -5)].length === 1,
);
for (const f of files.sort()) {
  const code = f.codePointAt(0);
  if (code > 0xffff) continue;
  const { medians } = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  bytes.push(code >> 8, code & 255, medians.length);
  for (const m of medians) {
    const pts = simplify(
      m.map(([x, y]) => [x / 8, (900 - y) / 8]),
      0.55,
    ).map(([x, y]) => [clamp(x), clamp(y)]);
    bytes.push(pts.length);
    let [px, py] = [0, 0];
    for (const [x, y] of pts) {
      bytes.push((x - px) & 255, (y - py) & 255);
      [px, py] = [x, y];
    }
  }
  count++;
}
const out = deflateSync(new Uint8Array(bytes), { level: 9 });
writeFileSync(new URL('../../src/core/strokes/hanzi.bin', import.meta.url), out);
console.log(`${count} 個字，${bytes.length} → ${out.length} 位元組`);
