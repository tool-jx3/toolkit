/** 附的角色：用「立體捏角色」的算式現做一個 VRM（不用另外下載檔案）。這個檔案要用 import() 載入 */

import { SAMPLES, sampleAvatar } from '@/tools/avatar-studio/characters';
import { createDresser, type Order } from '@/tools/avatar-studio/client';
import type { Wardrobe } from '@/tools/avatar-studio/dress';
import { plainScene } from '@/tools/avatar-studio/model';
import { makeVrm } from '@/tools/avatar-studio/modeling';
import { readModel } from './open';

export async function demoBody(id: string) {
  const s = SAMPLES.find((x) => x.id === id) ?? SAMPLES[0]!;
  const a = sampleAvatar(s.id);
  const order: Order = { body: a.body, outfit: a.outfit };
  const wardrobe = await new Promise<Wardrobe>((ok, no) => {
    const dresser = createDresser(
      (_, w, fine) => {
        if (!fine) return;
        dresser.dispose();
        ok(w);
      },
      (e) => {
        dresser.dispose();
        no(e);
      },
    );
    dresser.want(order);
  });
  const { bytes } = await makeVrm(a, order, wardrobe, plainScene(), {
    name: s.name,
    author: '',
    cover: null,
  });
  return readModel(bytes.buffer as ArrayBuffer, `${s.name}.vrm`);
}
