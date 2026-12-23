/** STL（二進位）：給 3D 列印，z 朝上。每一根晶體、每一塊石頭各是一個封閉的殼，切片軟體會合在一起。 */
import type { GemLook } from './look';
import { gemMesh } from './mesh';

export function gemStl(look: GemLook, mm: number): ArrayBuffer {
  const { shells, rock, scale } = gemMesh(look, mm);
  const tris: number[] = [];
  for (const s of shells) tris.push(...s.points);
  for (let i = 0; i < rock.length; i += 10)
    tris.push(rock[i] as number, rock[i + 1] as number, rock[i + 2] as number);
  const n = tris.length / 9;
  const out = new ArrayBuffer(84 + n * 50);
  const v = new DataView(out);
  v.setUint32(80, n, true);
  let low = Infinity;
  for (let i = 1; i < tris.length; i += 3) low = Math.min(low, tris[i] as number);
  for (let t = 0; t < n; t++) {
    const p = [0, 1, 2].map((k) => {
      const i = t * 9 + k * 3;
      return [
        (tris[i] as number) * scale,
        -(tris[i + 2] as number) * scale,
        ((tris[i + 1] as number) - low) * scale,
      ];
    }) as [number[], number[], number[]];
    const [a, b] = [1, 2].map((k) =>
      [0, 1, 2].map((j) => (p[k]?.[j] as number) - (p[0][j] as number)),
    ) as [number[], number[]];
    const c = [0, 1, 2].map(
      (j) =>
        (a[(j + 1) % 3] as number) * (b[(j + 2) % 3] as number) -
        (a[(j + 2) % 3] as number) * (b[(j + 1) % 3] as number),
    );
    const l = Math.hypot(...c) || 1;
    [...c.map((x) => x / l), ...p.flat()].forEach((x, i) => {
      v.setFloat32(84 + t * 50 + i * 4, x, true);
    });
  }
  return out;
}
