/** 立體標題 → GLB：每個字一塊，描邊是反過來的殼（只看得到背面），貼圖不受光照。 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  RGBAFormat,
  SRGBColorSpace,
} from 'three';
import { disposeObject, exportGlb } from '@/core/three';
import type { Built } from './build';
import { quadIndex } from './stage';

/** 主標題一個字 1 公尺高 */
const SIZE = 0.1;
export function titleGroup(built: Built): Group {
  const root = new Group();
  root.name = 'title';
  for (const p of built.pieces) {
    const name = `${p.row + 1}-${p.index + 1}`;
    const { pos, uv, tone } = p.faces;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos.slice(), 3));
    g.setAttribute(
      'uv',
      new BufferAttribute(
        Float32Array.from(uv, (v, i) => v / (i % 2 ? p.skin.h : p.skin.w)),
        2,
      ),
    );
    const c = new Color();
    const shade = new Float32Array(tone.length * 3);
    tone.forEach((v, i) => {
      c.setRGB(v, v, v, SRGBColorSpace).toArray(shade, i * 3);
    });
    g.setAttribute('color', new BufferAttribute(shade, 3));
    g.setIndex(new BufferAttribute(quadIndex(tone.length / 4), 1));
    g.scale(SIZE, SIZE, SIZE);
    const map = new DataTexture(new Uint8Array(p.skin.data), p.skin.w, p.skin.h, RGBAFormat);
    map.magFilter = NearestFilter;
    map.minFilter = NearestFilter;
    map.colorSpace = SRGBColorSpace;
    map.needsUpdate = true;
    const face = new Mesh(g, new MeshBasicMaterial({ map, vertexColors: true }));
    face.name = name;
    root.add(face);
    if (!p.hull.length) continue;
    const h = new BufferGeometry();
    h.setAttribute('position', new BufferAttribute(p.hull.slice(), 3));
    /* 反過來繞，一般的單面材質就只畫得到裡面 */
    h.setIndex(new BufferAttribute(quadIndex(p.hull.length / 12).reverse(), 1));
    h.scale(SIZE, SIZE, SIZE);
    const [r, gg, b] = p.outline;
    const edge = new Mesh(
      h,
      new MeshBasicMaterial({
        color: new Color().setRGB(r / 255, gg / 255, b / 255, SRGBColorSpace),
      }),
    );
    edge.name = `${name}-outline`;
    root.add(edge);
  }
  return root;
}
export async function titleGlb(built: Built): Promise<Blob> {
  const root = titleGroup(built);
  try {
    const bytes = await exportGlb(root);
    return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' });
  } finally {
    disposeObject(root);
  }
}
