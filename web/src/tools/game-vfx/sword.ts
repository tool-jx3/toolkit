/** 揮劍的特效示範用的劍：一把簡單的長劍，和它怎麼揮 */
import { BoxGeometry, ConeGeometry, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import type { Staging } from './staging';

export function makeSword(): Object3D {
  const steel = new MeshStandardMaterial({ color: '#c9d6e6', metalness: 0.35, roughness: 0.35 });
  const grip = new MeshStandardMaterial({ color: '#33456b', roughness: 0.7 });
  const sword = new Group();
  const add = (mesh: Mesh, y: number) => {
    mesh.position.y = y;
    sword.add(mesh);
  };
  add(new Mesh(new BoxGeometry(0.2, 2, 0.06), steel), 1.35);
  const tip = new Mesh(new ConeGeometry(0.1414, 0.3, 4), steel);
  tip.rotation.y = Math.PI / 4;
  tip.scale.z = 0.3;
  add(tip, 2.5);
  add(new Mesh(new BoxGeometry(0.62, 0.12, 0.16), grip), 0.3);
  add(new Mesh(new BoxGeometry(0.13, 0.5, 0.13), grip), 0);
  return sword;
}
/** 兩把劍相擊：衝擊格的主角 */
export function crossedSwords(): Object3D {
  const pair = new Group();
  for (const side of [-1, 1]) {
    const sword = makeSword();
    sword.position.set(side * 1.25, -1.3, 0);
    sword.rotation.set(0, 0, side * 0.75);
    pair.add(sword);
  }
  return pair;
}
const ease = (u: number) => u * u * (3 - 2 * u);
/** 第 t 秒的劍：來回斜揮，或跟著刀光轉一圈 */
export function swing(sword: Object3D, s: Staging, t: number) {
  if (s.act !== 'swing') {
    /* 一圈的刀光：原點在握把，劍平放在揮斬的平面上 */
    const u = ease(Math.min(1, t / 0.43));
    sword.position.set(0, 1, 0);
    sword.rotation.set(0, (s.sword ?? 0) - u * Math.PI * 1.9, -Math.PI / 2, 'YXZ');
    return;
  }
  const beat = 0.9;
  const n = Math.floor(t / beat);
  const u = ease(Math.min(1, (t - n * beat) / 0.55));
  const turn = n % 2 ? 1 - u : u;
  sword.position.set(0, 0, 0);
  sword.rotation.set(0.35 * Math.cos(turn * Math.PI), 0, 1.75 - turn * 3.5, 'YXZ');
}
