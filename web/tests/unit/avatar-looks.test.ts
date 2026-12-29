/** 立體捏角色內建的整頂髮型與整套服裝（pieces/looks/*.bin）：檔案都在、讀得到、穿得上、皮膚不會露出來。規格 F56。 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'fflate';
import { beforeAll, describe, expect, it } from 'vitest';
import { CLOTH_SLOTS, type OwnWear, plainAvatar, wornOutfit } from '@/tools/avatar-studio/avatar';
import { dressUp } from '@/tools/avatar-studio/dress';
import { LOOKS, lookOf } from '@/tools/avatar-studio/pieces/builtin';
import { rawOf, setRaw } from '@/tools/avatar-studio/pieces/now';
import { newHair, newWear } from '@/tools/avatar-studio/pieces/pick';
import type { Raw } from '@/tools/avatar-studio/pieces/raw';
import { openPieces } from '@/tools/avatar-studio/pieces/read';
import { setVroidFile } from '@/tools/avatar-studio/vroid/person';
import { plainVroid, SEXES, type Sex } from '@/tools/avatar-studio/vroid/sizes';
import { buildTree, nearest } from '@/tools/hair-strands/solve/bvh';

const DIR = 'src/tools/avatar-studio';
const fileOf = (id: string) => `${DIR}/pieces/looks/${id.replace('vroid-', '')}.bin`;
/** 測試環境不能解圖：把圖拿掉，只看形狀 */
function shapeOnly(id: string): Uint8Array {
  const all = Buffer.from(gunzipSync(new Uint8Array(readFileSync(fileOf(id)))));
  const size = all.readUInt32LE(12);
  const j = JSON.parse(all.subarray(20, 20 + size).toString('utf8'));
  delete j.textures;
  delete j.images;
  for (const m of j.materials) delete m.pbrMetallicRoughness.baseColorTexture;
  for (const k of ['extensionsUsed', 'extensionsRequired'])
    j[k] = (j[k] ?? []).filter((e: string) => !/webp/.test(e));
  const text = Buffer.from(JSON.stringify(j));
  const head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const rest = all.subarray(20 + size);
  const out = Buffer.concat([all.subarray(0, 20), head, rest]);
  out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(head.length, 12);
  return new Uint8Array(out);
}
const raw = (id: string) => rawOf(id) as Raw;
const base = plainAvatar();
const WEARS = LOOKS.filter((l) => l.use === 'wear');
beforeAll(async () => {
  for (const s of SEXES)
    setVroidFile(s, new Uint8Array(readFileSync(`${DIR}/vroid/data/${s}.bin`)));
  for (const l of LOOKS) setRaw(l.id, (await openPieces(shapeOnly(l.id), l.id)).raw);
});
const orderOf = (id: string): OwnWear => ({
  ...newWear(raw(id), lookOf(id)?.name ?? ''),
  off: [...CLOTH_SLOTS],
});
const wear = (id: string, sex: Sex | null) => {
  const own = { hair: null, wear: [orderOf(id)] };
  return dressUp({
    body: base.body,
    outfit: wornOutfit({ outfit: base.outfit, own }, () => true),
    own: own.wear,
    vroid: sex ? plainVroid(sex) : null,
  });
};
/** 沒穿整套服裝時的樣子：算一次就好 */
const plains = new Map<Sex | null, ReturnType<typeof dressUp>>();
const plain = (sex: Sex | null) => {
  const hit = plains.get(sex);
  if (hit) return hit;
  const made = dressUp({
    body: base.body,
    outfit: base.outfit,
    vroid: sex ? plainVroid(sex) : null,
  });
  plains.set(sex, made);
  return made;
};

describe('清單與檔案', () => {
  it('每一個都有檔案、縮圖和不重複的名稱，沒有多出來的檔案，全部不到 3 MB', () => {
    expect(new Set(LOOKS.map((l) => l.name)).size).toBe(LOOKS.length);
    expect(readdirSync(`${DIR}/pieces/looks`).sort()).toEqual(
      LOOKS.map((l) => `${l.id.replace('vroid-', '')}.bin`).sort(),
    );
    for (const l of LOOKS)
      expect(existsSync(`${DIR}/thumbs/look-${l.id.replace('vroid-', '')}.webp`)).toBe(true);
    expect(LOOKS.reduce((s, l) => s + statSync(fileOf(l.id)).size, 0)).toBeLessThan(3e6);
  });
  it('頭髮的檔案只有頭髮、衣服的檔案只有衣服；皮膚只留對位置用的', () => {
    for (const l of LOOKS) {
      const kinds = new Set(raw(l.id).parts.map((p) => p.kind));
      expect(kinds.has(l.use), l.name).toBe(true);
      expect(kinds.has(l.use === 'hair' ? 'wear' : 'hair'), l.name).toBe(false);
      expect(raw(l.id).joints.length, l.name).toBeGreaterThan(15);
      const parts = (l.use === 'hair' ? newHair : newWear)(raw(l.id), l.name).parts;
      expect(parts.length, l.name).toBeGreaterThan(0);
    }
  });
  it('畫在皮膚上的襪子、靴筒、手套有中文名稱，記成貼著皮膚的', () => {
    const snug = WEARS.flatMap((l) => raw(l.id).parts.filter((p) => p.snug)).map((p) => p.label);
    expect(snug.sort()).toEqual(['手套', '緊身衣', '襪子', '褲襪', '長襪', '長襪', '靴筒'].sort());
  });
});

describe('穿在身上', () => {
  it.each(WEARS.map((l) => [l.name, l.id] as const))(
    '%s：四種身體都穿得上，貼身的在皮膚外面，鞋子裡的腳不畫',
    (_, id) => {
      for (const sex of [null, ...SEXES]) {
        const w = wear(id, sex);
        const where = `${id} ${sex}`;
        expect(w.own.length, where).toBe(orderOf(id).parts.length);
        for (const p of w.own) {
          expect(p.geo.position.every(Number.isFinite), where).toBe(true);
          for (let i = 0; i < p.skin.weights.length; i += 4) {
            const sum = [0, 1, 2, 3].reduce((s, k) => s + (p.skin.weights[i + k] as number), 0);
            if (Math.abs(sum - 1) > 0.01) throw new Error(`${where} 份量 ${sum}`);
          }
        }
        /* 腳底以上 3 公分以內還看得到的皮膚：只有露腳背的鞋會剩一點 */
        const low = (list: typeof w.skin) =>
          list.reduce((s, { geo }) => {
            for (let i = 1; i < geo.position.length; i += 3)
              if ((geo.position[i] as number) < 3) s++;
            return s;
          }, 0);
        expect(low(w.skin), where).toBeLessThan(Math.max(8, low(plain(sex).skin) * 0.2));
        /* 貼身的：離剩下的皮膚很近的點，都在它外面 */
        for (const p of w.own) {
          if (!raw(id).parts.find((q) => q.id === p.part)?.snug) continue;
          let inside = 0;
          let near = 0;
          for (const { geo } of w.skin) {
            const tree = buildTree(geo.position, geo.index);
            for (let i = 0; i < p.geo.position.length; i += 3) {
              const [x, y, z] = [0, 1, 2].map((k) => p.geo.position[i + k]) as [
                number,
                number,
                number,
              ];
              if (y < 14) continue;
              const hit = nearest(tree, x, y, z, 0.6);
              if (!hit) continue;
              near++;
              const v = geo.index[hit.face * 3] as number;
              const side =
                (x - hit.x) * (geo.normal[v * 3] as number) +
                (y - hit.y) * (geo.normal[v * 3 + 1] as number) +
                (z - hit.z) * (geo.normal[v * 3 + 2] as number);
              if (side < -0.15) inside++;
            }
          }
          expect(inside, `${where} ${p.part} ${near}`).toBeLessThanOrEqual(near * 0.03);
        }
      }
    },
  );
  it('長袖的衣服：腋下的皮膚不留，手舉起來才不會穿出來；無袖的還在', () => {
    const armpit = (id: string) =>
      wear(id, 'female').skin.reduce((s, { geo }) => {
        for (let i = 0; i < geo.position.length; i += 3) {
          const [x, y] = [Math.abs(geo.position[i] as number), geo.position[i + 1] as number];
          if (x > 9 && x < 16 && y > 124 && y < 134) s++;
        }
        return s;
      }, 0);
    for (const id of ['vroid-d-wear', 'vroid-male-wear', 'vroid-female-wear'])
      expect(armpit(id), id).toBe(0);
    expect(armpit('vroid-f-wear')).toBeGreaterThan(5);
  });
});
