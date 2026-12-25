/** 把算好的東西放進畫面 */
import { SphereGeometry } from 'three';
import type { Hair } from './engine';
import type { Fibers } from './finish';
import type { Strands } from './solve/groom';
import type { HairStage, Solid } from './stage';

/** 沒有附頭的模型：放一顆算出來的頭，看得出頭髮包在哪裡 */
function dummy(s: Strands): Solid {
  const g = new SphereGeometry(1, 64, 40);
  const pos = Float32Array.from(g.getAttribute('position').array);
  for (let i = 0; i < pos.length; i++) pos[i]! *= s.skull.radii[i % 3]! * 0.97;
  const idx = Uint32Array.from(g.index!.array);
  g.dispose();
  return { pos, idx };
}
let shown: Hair | null = null;
export function dress(stage: HairStage, hair: Hair, fibers: Fibers): void {
  if (shown !== hair || !stage.hasHead) {
    stage.setHead(hair.head ?? dummy(hair.strands));
    stage.setSource(hair.source);
    shown = hair;
  }
  stage.setFibers(hair.strands, fibers);
}
