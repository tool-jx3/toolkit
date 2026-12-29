/**
 * VRoid 的 CC0 範例角色 → 立體捏角色內建的整頂髮型與整套服裝（src/tools/avatar-studio/pieces/looks/*.bin）。
 *
 *   https://opengameart.org/content/vroid-studio-cc0-models 的六個 zip 解開，改成下面 FROM 的檔名放在同一個資料夾
 *   node scripts/avatar-vroid/looks.mjs <資料夾>
 *
 * 每個角色拆成兩個 GLB（頭髮、衣服），用和「載入髮型檔、服裝檔」一樣的程式讀。
 * 只留網格、骨架、上色的圖；畫在皮膚上的襪子、靴子、手套挖下來變成一塊衣服，臉只留形狀（對準頭用）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const dir = process.argv[2];
if (!dir) throw new Error('用法：node scripts/avatar-vroid/looks.mjs <放 VRM 的資料夾>');
const OUT = fileURLToPath(new URL('../../src/tools/avatar-studio/pieces/looks/', import.meta.url));

const LEGS = /UpperLeg|LowerLeg|Foot|Toes/;
const ARMS = /UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little/;
/**
 * painted：畫在皮膚上的衣服。[名稱, 骨頭, 哪種顏色算（sock＝深色、只看小腿以下）]。
 * drop：上衣的圖從多低以下不要（帽T下襬往裡封起來的那一圈，換了身材會從外面穿出來）。
 * 名稱後面加 _SKIN_CLOTH：讀檔的程式（pieces/raw.ts）看到就知道是貼著皮膚的衣服。
 */
const FROM = [
  { id: 'd', file: 'AvatarSample_D.vrm', painted: [['褲襪', /./, 'dark']] },
  { id: 'e', file: 'AvatarSample_E.vrm', painted: [['靴筒', LEGS, 'brown']] },
  {
    id: 'f',
    file: 'AvatarSample_F.vrm',
    painted: [
      ['緊身衣', /hips|spine|chest|neck|Shoulder/i, 'cool'],
      ['手套', ARMS, 'cool'],
      ['長襪', LEGS, 'cool'],
    ],
  },
  { id: 'g', file: 'AvatarSample_G.vrm', painted: [['長襪', LEGS, 'cool']] },
  { id: 'female', file: 'HairSample_Female.vrm', painted: [] },
  { id: 'male', file: 'HairSample_Male.vrm', painted: [['襪子', LEGS, 'sock']], drop: 0.96 },
];
const only = process.argv[3]?.split(',');

const KIND = {
  5121: [1, 'readUInt8'],
  5123: [2, 'readUInt16LE'],
  5125: [4, 'readUInt32LE'],
  5126: [4, 'readFloatLE'],
};
const WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function open(file) {
  const all = readFileSync(file);
  const size = all.readUInt32LE(12);
  const json = JSON.parse(all.subarray(20, 20 + size).toString('utf8'));
  const bin = all.subarray(28 + size);
  const slice = (i) => {
    const v = json.bufferViews[i];
    return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
  };
  const done = new Map();
  const read = (i) => {
    if (done.has(i)) return done.get(i);
    const a = json.accessors[i];
    const [w, get] = KIND[a.componentType];
    const b = slice(a.bufferView);
    const out = Float64Array.from({ length: a.count * WIDE[a.type] }, (_, k) =>
      b[get]((a.byteOffset ?? 0) + k * w),
    );
    done.set(i, out);
    return out;
  };
  const parent = new Map(json.nodes.flatMap((n, i) => (n.children ?? []).map((c) => [c, i])));
  const human = new Map(json.extensions.VRM.humanoid.humanBones.map((h) => [h.node, h.bone]));
  const place = (i) => {
    const p = [0, 0, 0];
    for (let n = i; n !== undefined; n = parent.get(n))
      (json.nodes[n].translation ?? [0, 0, 0]).forEach((v, k) => {
        p[k] += v;
      });
    return p;
  };
  /** 這根骨頭算哪一根人的骨頭 */
  const owner = (i) => {
    let n = i;
    while (n !== undefined && !human.has(n)) n = parent.get(n);
    return n;
  };
  return { json, slice, read, parent, human, place, owner };
}
/** 一塊一塊：{ title, alpha, image, tri: [頂點…], p } */
function piecesOf(src) {
  const { json, read } = src;
  /* 舊版 VRM 的顏色寫在這裡，和圖乘在一起；GLB 要的是線性的數字 */
  const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const tints = new Map(
    json.extensions.VRM.materialProperties.map((m) => [
      m.name,
      (m.vectorProperties._Color ?? [1, 1, 1]).slice(0, 3).map(linear),
    ]),
  );
  return json.meshes.flatMap((mesh, mi) => {
    const { skin } = json.nodes.find((n) => n.mesh === mi);
    return mesh.primitives.map((p) => {
      const m = json.materials[p.material];
      const tex = m.pbrMetallicRoughness?.baseColorTexture?.index;
      const [P, N, U, J, W] = ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'].map(
        (k) => read(p.attributes[k]),
      );
      return {
        name: m.name,
        alpha: m.alphaMode,
        tint: tints.get(m.name),
        image: tex === undefined ? null : json.textures[tex].source,
        index: [...read(p.indices)],
        joints: json.skins[skin].joints,
        ...{ P, N, U, J, W },
      };
    });
  });
}

/* ---------- 圖 ---------- */
const browser = await chromium.launch();
const page = await browser.newPage();
/** 縮成 webp；keep＝只留畫上去的衣服（其他變透明）。回傳圖與 256×256 的「有東西」 */
const picture = (bytes, size, quality, keep, whole) =>
  page.evaluate(
    async ({ src, size, quality, keep, whole }) => {
      const im = new Image();
      im.src = src;
      await im.decode();
      const board = (n) => {
        const c = document.createElement('canvas');
        c.width = c.height = n;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingQuality = 'high';
        return [c, g];
      };
      const n = Math.min(size, im.width);
      const [c, g] = board(n);
      g.drawImage(im, 0, 0, n, n);
      if (keep) {
        const d = g.getImageData(0, 0, n, n);
        const p = d.data;
        const on = new Uint8Array(n * n);
        for (let i = 0; i < on.length; i++) {
          const [r, v, b, a] = p.subarray(i * 4, i * 4 + 4);
          if (a < 128) continue;
          if (keep === 'dark') on[i] = r + v + b < 240 ? 1 : 0;
          else if (keep === 'sock') on[i] = r + v + b < 240 && i > 0.6 * n * n ? 1 : 0;
          else if (keep === 'cool') {
            /* 腿與腳的襪子有偏暖的陰影；身體的皮膚有很亮的地方，要分得嚴一點 */
            const [x, y] = [(i % n) / n, i / n / n];
            const leg = y > 0.5 && (x < 0.236 || x > 0.764 || (y > 0.585 && y < 0.8));
            on[i] = r - b < (leg ? 25 : 9) ? 1 : 0;
          } else on[i] = r < 175 && r - b < 70 ? 1 : 0;
        }
        /* 腿的兩格（左下、右下）：襪子、靴子最上面那一點以下整片都算，蝴蝶結、花紋、反光才不會缺 */
        if (keep === 'cool' || keep === 'brown') {
          const legs = [
            [0, 0.236],
            [0.764, 1],
          ].map((v) => v.map((x) => Math.round(x * n)));
          for (const [x0, x1] of legs) {
            const tops = [];
            for (let x = x0; x < x1; x++) {
              let run = 0;
              for (let y = Math.round(0.53 * n); y < n; y++) {
                run = on[y * n + x] ? run + 1 : 0;
                /* 大腿上細細的帶子不算開頭 */
                if (run <= n * 0.05) continue;
                tops.push(y - run + 1);
                for (let q = y - run + 1; q < n; q++) on[q * n + x] = 1;
                break;
              }
            }
            /* 兩邊的陰影偏膚色，一直排找不到開頭：照其他排的高度 */
            const low = tops.sort((a, b) => a - b)[Math.floor(tops.length * 0.4)] + n * 0.02;
            for (let y = Math.ceil(low); y < n; y++) on.fill(1, y * n + x0, y * n + x1);
            /* 花紋、徽章中間的洞：從上面的皮膚走不到的地方都算 */
            const top = Math.round(0.53 * n);
            const skin = new Uint8Array(n * n);
            const todo = [];
            for (let x = x0; x < x1; x++) todo.push(top * n + x);
            while (todo.length) {
              const i = todo.pop();
              const [x, y] = [i % n, Math.floor(i / n)];
              if (on[i] || skin[i] || y < top || x < x0 || x >= x1) continue;
              skin[i] = 1;
              todo.push(i - 1, i + 1, i - n, i + n);
            }
            for (let y = top; y < n; y++)
              for (let x = x0; x < x1; x++) if (!skin[y * n + x]) on[y * n + x] = 1;
          }
          /* 內褲不算襪子（緊身衣連在一起的才算） */
          if (!whole)
            for (let y = 0; y < 0.585 * n; y++)
              on.fill(0, y * n + Math.round(0.236 * n), y * n + Math.round(0.764 * n));
        }
        /* 透明的地方填上旁邊的顏色，邊緣才不會透出膚色 */
        const edge = new Uint8ClampedArray(p);
        for (let round = 0; round < 6; round++) {
          const add = [];
          for (let y = 1; y < n - 1; y++)
            for (let x = 1; x < n - 1; x++) {
              const i = y * n + x;
              if (on[i]) continue;
              const near = [i - 1, i + 1, i - n, i + n].find((q) => on[q]);
              if (near !== undefined) add.push([i, near]);
            }
          for (const [i, q] of add) {
            on[i] = 2;
            for (let k = 0; k < 3; k++) edge[i * 4 + k] = edge[q * 4 + k];
          }
        }
        for (let i = 0; i < on.length; i++) {
          for (let k = 0; k < 3; k++) p[i * 4 + k] = on[i] ? edge[i * 4 + k] : 0;
          p[i * 4 + 3] = on[i] === 1 ? 255 : 0;
        }
        g.putImageData(d, 0, 0);
      }
      const [, s] = board(256);
      s.drawImage(c, 0, 0, 256, 256);
      const a = s.getImageData(0, 0, 256, 256).data;
      return {
        url: c.toDataURL('image/webp', quality),
        solid: Array.from({ length: 65536 }, (_, i) => (a[i * 4 + 3] > 100 ? 1 : 0)),
      };
    },
    { src: `data:image/png;base64,${bytes.toString('base64')}`, size, quality, keep, whole },
  );

/* ---------- 寫成 GLB ---------- */
const STEP = 1 / 8192;
/** parts：{ name, alpha, image: webp | null, index, joints, P, N, U, J, W } */
function glbOf(src, title, parts, { hair }) {
  const { human, place, owner, parent, json } = src;
  /* 頭髮的小骨頭用不到：都算頭的；裙子的要留著（才知道哪裡會飄） */
  const boneOf = (n) => (hair ? owner(n) : n);
  const keep = new Set(human.keys());
  for (const p of parts)
    for (const v of new Set(p.index))
      for (let k = 0; k < 4; k++)
        if (p.W[v * 4 + k] > 0) keep.add(boneOf(p.joints[p.J[v * 4 + k]]));
  const list = [...keep].sort((a, b) => a - b);
  const up = (n) => {
    let q = parent.get(n);
    while (q !== undefined && !keep.has(q)) q = parent.get(q);
    return q;
  };
  const slot = new Map(list.map((n, i) => [n, i]));
  const nodes = list.map((n) => {
    const above = up(n);
    const [a, b] = [place(n), above === undefined ? [0, 0, 0] : place(above)];
    const children = list.filter((c) => up(c) === n).map((c) => slot.get(c));
    return {
      name: json.nodes[n].name,
      translation: a.map((v, k) => v - b[k]),
      ...(children.length ? { children } : {}),
    };
  });
  const chunks = [];
  const bufferViews = [];
  const accessors = [];
  let at = 0;
  const view = (buf, extra = {}) => {
    const pad = (4 - (buf.length % 4)) % 4;
    bufferViews.push({ buffer: 0, byteOffset: at, byteLength: buf.length, ...extra });
    chunks.push(buf, Buffer.alloc(pad));
    at += buf.length + pad;
    return bufferViews.length - 1;
  };
  const put = (typed, componentType, type, count, extra = {}, stride) => {
    const bufferView = view(Buffer.from(typed.buffer), stride ? { byteStride: stride } : {});
    accessors.push({ bufferView, componentType, type, count, ...extra });
    return accessors.length - 1;
  };
  const images = [];
  const textures = [];
  const materials = [];
  const seen = new Map();
  const primitives = parts.map((p) => {
    const old = [...new Set(p.index)].sort((a, b) => a - b);
    const to = new Map(old.map((v, i) => [v, i]));
    const n = old.length;
    if (n > 65535) throw new Error('頂點太多');
    const position = new Float32Array(n * 3);
    const normal = new Int8Array(n * 4);
    const uv = new Uint16Array(n * 2);
    const joint = new Uint8Array(n * 4);
    const weight = new Uint8Array(n * 4);
    old.forEach((v, i) => {
      for (let k = 0; k < 3; k++) {
        position[i * 3 + k] = Math.round(p.P[v * 3 + k] / STEP) * STEP;
        normal[i * 4 + k] = Math.round(p.N[v * 3 + k] * 127);
      }
      for (let k = 0; k < 2; k++)
        uv[i * 2 + k] = Math.round(Math.min(1, Math.max(0, p.U[v * 2 + k])) * 65535);
      const share = new Map();
      for (let k = 0; k < 4; k++) {
        const w = p.W[v * 4 + k];
        if (w <= 0) continue;
        const b = slot.get(boneOf(p.joints[p.J[v * 4 + k]]));
        share.set(b, (share.get(b) ?? 0) + w);
      }
      const best = [...share].sort((a, b) => b[1] - a[1]);
      const sum = best.reduce((s, b) => s + b[1], 0);
      let rest = 255;
      best.forEach(([b, w], k) => {
        joint[i * 4 + k] = b;
        weight[i * 4 + k] = Math.round((w / sum) * 255);
        rest -= weight[i * 4 + k];
      });
      weight[i * 4] += rest;
    });
    const span = [0, 1, 2].map((k) => {
      const l = Array.from({ length: n }, (_, i) => position[i * 3 + k]);
      return [Math.min(...l), Math.max(...l)];
    });
    const material = p.tint.some((v) => v < 0.999) ? { baseColorFactor: [...p.tint, 1] } : {};
    if (p.image) {
      if (!seen.has(p.image)) {
        images.push({ mimeType: 'image/webp', bufferView: view(p.image) });
        const source = images.length - 1;
        textures.push({ extensions: { EXT_texture_webp: { source } } });
        seen.set(p.image, source);
      }
      material.baseColorTexture = { index: seen.get(p.image) };
    }
    materials.push({
      name: p.name,
      doubleSided: true,
      pbrMetallicRoughness: material,
      ...(p.alpha === 'OPAQUE' ? {} : { alphaMode: p.alpha }),
    });
    return {
      attributes: {
        POSITION: put(position, 5126, 'VEC3', n, {
          min: span.map((s) => s[0]),
          max: span.map((s) => s[1]),
        }),
        NORMAL: put(normal, 5120, 'VEC3', n, { normalized: true }, 4),
        TEXCOORD_0: put(uv, 5123, 'VEC2', n, { normalized: true }),
        JOINTS_0: put(joint, 5121, 'VEC4', n),
        WEIGHTS_0: put(weight, 5121, 'VEC4', n, { normalized: true }),
      },
      indices: put(
        Uint16Array.from(p.index, (v) => to.get(v)),
        5123,
        'SCALAR',
        p.index.length,
      ),
      material: materials.length - 1,
    };
  });
  const inverse = new Float32Array(
    list.flatMap((n) => {
      const [x, y, z] = place(n);
      return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1];
    }),
  );
  const root = list.findIndex((n) => up(n) === undefined);
  nodes.push({ name: title, mesh: 0, skin: 0 });
  const out = {
    asset: { version: '2.0', generator: 'web/scripts/avatar-vroid/looks.mjs' },
    extensionsUsed: ['KHR_mesh_quantization', 'EXT_texture_webp', 'VRM'],
    extensionsRequired: ['KHR_mesh_quantization', 'EXT_texture_webp'],
    scene: 0,
    scenes: [{ nodes: [root, nodes.length - 1] }],
    nodes,
    meshes: [{ name: title, primitives }],
    skins: [
      {
        joints: list.map((_, i) => i),
        inverseBindMatrices: put(inverse, 5126, 'MAT4', list.length),
      },
    ],
    materials,
    ...(images.length ? { images, textures } : {}),
    accessors,
    bufferViews,
    extensions: {
      VRM: {
        specVersion: '0.0',
        meta: { title, author: 'VRoid Project', licenseName: 'CC0' },
        humanoid: {
          humanBones: [...human].map(([n, bone]) => ({ bone, node: slot.get(n) })),
        },
      },
    },
  };
  out.buffers = [{ byteLength: at }];
  let text = Buffer.from(JSON.stringify(out));
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(20);
  head.write('glTF');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + text.length + at, 8);
  head.writeUInt32LE(text.length, 12);
  head.write('JSON', 16);
  const mid = Buffer.alloc(8);
  mid.writeUInt32LE(at, 0);
  mid.write('BIN\0', 4);
  return gzipSync(Buffer.concat([head, text, mid, ...chunks]), { level: 9 });
}

for (const who of FROM) {
  if (only && !only.includes(who.id)) continue;
  const src = open(`${dir}/${who.file}`);
  const all = piecesOf(src);
  const shots = new Map();
  const shot = async (image, size, quality, keep = '') => {
    const key = `${image},${keep}`;
    if (!shots.has(key)) {
      const { url, solid } = await picture(
        src.slice(src.json.images[image].bufferView),
        size,
        quality,
        keep,
        who.painted.length > 1,
      );
      shots.set(key, { bytes: Buffer.from(url.split(',')[1], 'base64'), solid });
    }
    return shots.get(key);
  };
  /** 只留有東西的三角形 */
  const cut = (p, solid, bone) => {
    const index = [];
    for (let t = 0; t < p.index.length; t += 3) {
      const v = p.index.slice(t, t + 3);
      if (bone) {
        const share = new Map();
        for (const i of v)
          for (let k = 0; k < 4; k++) {
            const b = src.human.get(src.owner(p.joints[p.J[i * 4 + k]]));
            share.set(b, (share.get(b) ?? 0) + p.W[i * 4 + k]);
          }
        if (!bone.test([...share].sort((a, b) => b[1] - a[1])[0][0])) continue;
      }
      let hit = 0;
      for (let a = 0; a <= 6 && !hit; a++)
        for (let b = 0; a + b <= 6 && !hit; b++) {
          const [x, y] = [0, 1].map((k) => {
            const u = [6 - a - b, a, b].reduce((s, w, i) => s + (p.U[v[i] * 2 + k] * w) / 6, 0);
            return Math.min(255, Math.max(0, Math.floor(u * 256)));
          });
          hit = solid[y * 256 + x];
        }
      if (hit) index.push(...v);
    }
    return index;
  };
  const make = async (p, name, size, quality, keep, bone) => {
    const { bytes, solid } = await shot(p.image, size, quality, keep);
    const index = cut(p, solid, bone);
    return { ...p, name, alpha: keep ? 'MASK' : p.alpha, image: bytes, index };
  };
  /** 同一個材質的合在一起（頭髮一束一塊、身體分成好幾塊） */
  const join = (list) => {
    const out = new Map();
    for (const p of list) {
      const old = out.get(p.name);
      if (old && old.P !== p.P) throw new Error(`${p.name}：不是同一份頂點`);
      out.set(p.name, { ...p, index: [...(old?.index ?? []), ...p.index] });
    }
    return [...out.values()].filter((p) => p.index.length);
  };

  const hair = [];
  for (const p of all.filter((v) => /_HAIR/.test(v.name)))
    hair.push(await make(p, p.name.replace(/^F00_000_/, ''), 512, 0.86));
  for (const p of all.filter((v) => /_Face_\d+_SKIN/.test(v.name)))
    hair.push({ ...p, name: 'Face_SKIN', image: null, alpha: 'OPAQUE' });

  const wear = [];
  const cloth = all.filter((v) => /_CLOTH/.test(v.name));
  for (const p of cloth) {
    const name = p.name.replace('Onepice', 'Onepiece');
    const made = await make(p, name, /Shoes/.test(name) ? 512 : 1024, 0.88);
    if (who.drop && /Tops/.test(name))
      made.index = made.index.filter((_, i, all) => {
        const t = i - (i % 3);
        return [0, 1, 2].reduce((s, k) => s + p.U[all[t + k] * 2 + 1] / 3, 0) < who.drop;
      });
    wear.push(made);
  }
  const body = all.filter((p) => /_Body_/.test(p.name));
  for (const [name, bone, keep] of who.painted)
    for (const p of body) wear.push(await make(p, `${name}_SKIN_CLOTH`, 1024, 0.88, keep, bone));
  /* 腳底多高（鞋子對地面用）：只留腳的形狀 */
  const every = new Uint8Array(65536).fill(1);
  for (const p of body)
    wear.push({
      ...p,
      name: 'Body_SKIN',
      index: cut(p, every, /Foot|Toes/),
      image: null,
      alpha: 'OPAQUE',
    });

  for (const [kind, parts] of Object.entries({ hair: join(hair), wear: join(wear) })) {
    const file = glbOf(src, `VRoid ${who.file.slice(0, -4)}`, parts, { hair: kind === 'hair' });
    writeFileSync(`${OUT}${who.id}-${kind}.bin`, file);
    console.log(
      `${who.id}-${kind}`,
      `${Math.round(file.length / 1024)} KB`,
      parts.map((p) => `${p.name}:${p.index.length / 3}`).join(' '),
    );
  }
}
await browser.close();
