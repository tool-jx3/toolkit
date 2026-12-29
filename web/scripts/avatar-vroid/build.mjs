/**
 * VRoid Studio β 版的男女素體（CC0）→ 立體捏角色的資料檔與圖（src/tools/avatar-studio/vroid/data/）。
 *
 *   https://opengameart.org/content/vroid-studio-cc0-models 的 base_female.zip、base_male.zip 解開
 *   node scripts/avatar-vroid/build.mjs <Base_Female.vrm> <Base_Male.vrm>
 *
 * 只留身體、臉與用得到的表情：制服、鞋子、頭皮上的短髮、法線貼圖、用不到的表情都不收。
 * 皮膚上畫的襪子和細肩帶換成膚色；畫著的內衣褲留著（工具裡外面一直穿著打底的衣服）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const [, , ...from] = process.argv;
if (from.length !== 2)
  throw new Error('用法：node scripts/avatar-vroid/build.mjs <Base_Female.vrm> <Base_Male.vrm>');
const OUT = fileURLToPath(new URL('../../src/tools/avatar-studio/vroid/data/', import.meta.url));
/** 位置的最小單位（公尺） */
const STEP = 0.00006;

/** 這個工具的表情 → 檔案的變形（臉的網格） */
const MOVES = {
  blinkL: 'EYE_Close_L',
  blinkR: 'EYE_Close_R',
  joyL: 'EYE_Joy_L',
  joyR: 'EYE_Joy_R',
  wide: 'EYE_Spread',
  raise: 'BRW_Surprised',
  worry: 'BRW_Sorrow',
  frown: 'BRW_Angry',
  a: 'MTH_A',
  i: 'MTH_I',
  o: 'MTH_O',
  u: 'MTH_U',
  smile: 'MTH_Fun',
  sulk: 'MTH_Fun',
};
/** 難過的嘴型會張開：嘴角往下改用微笑反過來 */
const BACK = { sulk: -0.8 };
const HALVES = ['wide', 'raise', 'worry', 'frown'];
/** 材質的名稱 → 零件；身體的最後一塊是後腦勺 */
const PART = [
  [/_Body_/, 'body'],
  [/_Face_\d+_SKIN/, 'head'],
  [/_FaceMouth_/, 'mouth'],
  [/_EyeWhite_/, 'white'],
  [/_EyeIris_/, 'iris'],
  [/_EyeHighlight_/, 'glint'],
  [/_FaceEyeline_/, 'lash'],
  [/_FaceEyelash_/, 'lower'],
  [/_FaceBrow_/, 'brow'],
];
const ORDER = [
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

function open(file) {
  const all = readFileSync(file);
  const size = all.readUInt32LE(12);
  const json = JSON.parse(all.subarray(20, 20 + size).toString('utf8'));
  const bin = all.subarray(28 + size);
  const meta = json.extensions.VRM.meta;
  if (meta.licenseName !== 'CC0') throw new Error(`${file}：授權不是 CC0`);
  const slice = (view) => {
    const v = json.bufferViews[view];
    return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
  };
  const KIND = {
    5121: [1, 'readUInt8'],
    5123: [2, 'readUInt16LE'],
    5125: [4, 'readUInt32LE'],
    5126: [4, 'readFloatLE'],
  };
  const WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const read = (i) => {
    const a = json.accessors[i];
    const n = a.count * WIDE[a.type];
    if (a.bufferView === undefined) return new Float64Array(n);
    const [w, get] = KIND[a.componentType];
    const b = slice(a.bufferView);
    if (json.bufferViews[a.bufferView].byteStride > w * WIDE[a.type]) throw new Error('交錯的資料');
    return Float64Array.from({ length: n }, (_, k) => b[get]((a.byteOffset ?? 0) + k * w));
  };
  const image = (name) => {
    const i = json.images.find((v) => name.test(v.name));
    return slice(i.bufferView);
  };
  return { json, read, image };
}

function pack(file) {
  const { json, read } = open(file);
  const human = json.extensions.VRM.humanoid.humanBones;
  const parent = new Map(json.nodes.flatMap((n, i) => (n.children ?? []).map((c) => [c, i])));
  /* VRM 0 的大拇指叫法不一樣 */
  const rename = (b) =>
    b.replace(/Thumb(Proximal|Intermediate)$/, (_, p) =>
      p === 'Proximal' ? 'ThumbMetacarpal' : 'ThumbProximal',
    );
  const nameOf = new Map(human.map((h) => [h.node, rename(h.bone)]));
  const place = (i) => {
    const p = [0, 0, 0];
    for (let n = i; n !== undefined; n = parent.get(n)) {
      const node = json.nodes[n];
      if ((node.rotation ?? [0, 0, 0, 1])[3] !== 1) throw new Error('骨頭有旋轉');
      (node.translation ?? [0, 0, 0]).forEach((v, k) => {
        p[k] += v;
      });
    }
    return p;
  };
  /** VRM 0 的人面向 −z：轉半圈 */
  const turn = (p) => [-p[0], p[1], -p[2]];
  const joints = human.map((h) => ({ name: rename(h.bone), at: turn(place(h.node)) }));
  const names = joints.map((j) => j.name).filter((n) => !n.endsWith('Eye'));
  const boneOf = (node) => {
    for (let n = node; n !== undefined; n = parent.get(n)) {
      const hit = nameOf.get(n);
      if (hit) return names.indexOf(hit.endsWith('Eye') ? 'head' : hit);
    }
    return names.indexOf('hips');
  };

  const lists = Object.fromEntries(ORDER.map((n) => [n, []]));
  const points = [];
  const number = new Map();
  json.meshes.forEach((mesh, mi) => {
    const { skin } = json.nodes.find((n) => n.mesh === mi);
    const cache = new Map();
    const get = (i) => {
      if (!cache.has(i)) cache.set(i, read(i));
      return cache.get(i);
    };
    let bodies = 0;
    for (const p of mesh.primitives) {
      const name = PART.find(([r]) => r.test(json.materials[p.material].name))?.[1];
      if (!name) continue;
      const late = name === 'body' && ++bodies === 4;
      const [P, N, U, J, W] = ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'].map(
        (k) => get(p.attributes[k]),
      );
      const index = get(p.indices);
      const node = json.skins[skin].joints;
      for (let t = 0; t < index.length; t += 3) {
        const tri = [index[t], index[t + 1], index[t + 2]];
        const mid = [0, 1].map((k) => tri.reduce((s, v) => s + U[v * 2 + k], 0) / 3);
        /* 嘴的圖：左上角那一塊是牙齒 */
        const to = late
          ? 'scalp'
          : name === 'mouth' && mid[0] < 0.5 && mid[1] < 0.5
            ? 'teeth'
            : name;
        for (const v of tri) {
          const key = `${mi}:${v}`;
          if (!number.has(key)) {
            number.set(key, points.length);
            const share = new Map();
            let bust = 0;
            for (let k = 0; k < 4; k++) {
              const w = W[v * 4 + k];
              if (!w) continue;
              const n = node[J[v * 4 + k]];
              const b = boneOf(n);
              share.set(b, (share.get(b) ?? 0) + w);
              if (/Bust/.test(json.nodes[n].name)) bust += w;
            }
            points.push({
              mesh: mi,
              v,
              at: turn([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]),
              normal: turn([N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]),
              uv: [U[v * 2], 1 - U[v * 2 + 1]],
              share: [...share].sort((a, b) => b[1] - a[1]).slice(0, 4),
              bust,
            });
          }
          lists[to].push(number.get(key));
        }
      }
    }
  });
  /* 表情：有動的點才記 */
  const face = json.meshes[0].primitives[0];
  const titles = face.extras.targetNames;
  const targets = Object.entries(MOVES).flatMap(([name, want]) => {
    const i = titles.findIndex((t) => t.toLowerCase().endsWith(`fcl_${want}`.toLowerCase()));
    if (i < 0) throw new Error(`沒有 ${want}`);
    const D = read(face.targets[i].POSITION);
    const make = (title, side) => {
      const point = [];
      const move = [];
      points.forEach((p, k) => {
        if (p.mesh !== 0 || (side && p.at[0] * side <= 0)) return;
        const d = turn([D[p.v * 3], D[p.v * 3 + 1], D[p.v * 3 + 2]]);
        if (Math.hypot(...d) < STEP) return;
        point.push(k);
        move.push(...d.map((c) => c * (BACK[name] ?? 1)));
      });
      return { name: title, point, move };
    };
    return HALVES.includes(name) ? [make(`${name}L`, 1), make(`${name}R`, -1)] : [make(name, 0)];
  });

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
  };
  const head = JSON.stringify({
    step: STEP,
    count: points.length,
    tall: Math.round(tall * 1e4) / 1e4,
    parts: ORDER.map((name) => ({ name, size: lists[name].length })),
    bones: names,
    joints: joints.map((j) => ({ name: j.name, at: j.at.map((v) => +v.toFixed(5)) })),
    moves: targets.map((t) => ({ name: t.name, size: t.point.length })),
    sections: Object.entries(sections).map(([n, b]) => [n, b.length]),
  });
  /* 後面的數字兩個位元組一組，開頭補到偶數 */
  const text = Buffer.from(head.padEnd(head.length + (head.length % 2)));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(text.length);
  return gzipSync(Buffer.concat([size, text, ...Object.values(sections)]), { level: 9 });
}

/* ---------- 圖 ---------- */
/** 檔名、原圖、寬、高 */
const PICTURES = [
  ['skin', /Body_00$/, 1024, 1024],
  ['face', /_Face_00$/, 1024, 1024],
  ['mouth', /FaceMouth/, 256, 256],
  ['white', /EyeWhite/, 256, 128],
  ['iris', /EyeIris/, 1024, 512],
  ['glint', /EyeHighlight/, 512, 256],
  ['lash', /FaceEyeline/, 1024, 256],
  ['lower', /FaceEyelash/, 1024, 256],
  ['brow', /FaceBrow/, 1024, 256],
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [i, sex] of ['female', 'male'].entries()) {
  const data = pack(from[i]);
  writeFileSync(`${OUT}${sex}.bin`, data);
  console.log(sex, data.length);
  const { image } = open(from[i]);
  for (const [name, title, w, h] of PICTURES) {
    const src = `data:image/png;base64,${image(title).toString('base64')}`;
    const { url, average } = await page.evaluate(
      async ({ src, name, w, h, sex }) => {
        const im = new Image();
        im.src = src;
        await im.decode();
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingQuality = 'high';
        g.drawImage(im, 0, 0, w, h);
        const d = g.getImageData(0, 0, w, h);
        const p = d.data;
        const sum = [0, 0, 0, 0];
        if (name === 'skin') {
          /* 襪子（小腿下面、腳）：很深的地方連同邊緣換成腿的膚色 */
          const leg = [0, 0, 0, 0];
          const low = (x, y) =>
            ((x < w * 0.241 || x > w * 0.759) && y >= h * 0.7) ||
            (x > w * 0.234 && x < w * 0.766 && y > h * 0.55 && y < h * 0.8);
          for (let y = Math.round(h * 0.6); y < h * 0.72; y++)
            for (let x = Math.round(w * 0.07); x < w * 0.17; x++) {
              const o = (y * w + x) * 4;
              for (let k = 0; k < 3; k++) leg[k] += p[o + k];
              leg[3]++;
            }
          const skin = leg.slice(0, 3).map((v) => v / leg[3]);
          const dark = new Uint8Array(w * h);
          for (let k = 0; k < w * h; k++)
            dark[k] = p[k * 4] + p[k * 4 + 1] + p[k * 4 + 2] < 420 ? 1 : 0;
          const R = 4;
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              if (!low(x, y)) continue;
              let near = 0;
              for (let b = -R; b <= R && !near; b++)
                for (let a = -R; a <= R && !near; a++)
                  near =
                    dark[
                      Math.min(h - 1, Math.max(0, y + b)) * w + Math.min(w - 1, Math.max(0, x + a))
                    ];
              if (near) for (let k = 0; k < 3; k++) p[(y * w + x) * 4 + k] = skin[k];
            }
          /* 肩膀上的細肩帶：和左右兩邊的皮膚接起來 */
          const pale = (o) => p[o] - p[o + 2] < 26;
          const bands = [
            [0, 0.236, 0.05],
            [0.764, 1, 0.05],
            [0.28, 0.325, 0.26],
            [0.41, 0.435, 0.26],
            [0.565, 0.59, 0.26],
            [0.675, 0.72, 0.26],
          ];
          for (const [a, b, low] of sex === 'female' ? bands : [])
            for (let y = 0; y < h * low; y++) {
              const [x0, x1] = [Math.round(a * w), Math.round(b * w)];
              const at = (x) => (y * w + Math.min(w - 1, Math.max(0, x))) * 4;
              for (let x = x0; x < x1; x++) {
                if (!pale(at(x))) continue;
                let end = x;
                while (end < x1 && pale(at(end))) end++;
                const [l, r] = [x - 4, end + 4];
                const ends = [l, r].map((q) => [0, 1, 2].map((k) => p[at(q) + k]));
                for (let q = l; q <= r; q++) {
                  const t = (q - l) / (r - l);
                  for (let k = 0; k < 3; k++) p[at(q) + k] = ends[0][k] * (1 - t) + ends[1][k] * t;
                }
                x = r;
              }
            }
          g.putImageData(d, 0, 0);
          sum.splice(0, 3, ...skin);
          sum[3] = 1;
        }
        /* 亮點只留白色；睫毛和眉毛的邊緣不要泛白 */
        if (['glint', 'lash', 'lower', 'brow'].includes(name)) {
          let [level, all] = [0, 0];
          for (let o = 0; o < p.length; o += 4)
            if (p[o + 3] > 200) {
              level += p[o];
              all++;
            }
          const most = name === 'glint' ? 255 : (level / all) * 0.4;
          for (let o = 0; o < p.length; o += 4)
            for (let k = 0; k < 3; k++) p[o + k] = name === 'glint' ? 255 : Math.min(most, p[o]);
          g.putImageData(d, 0, 0);
        }
        return {
          url: c.toDataURL('image/webp', 0.9),
          average: sum.slice(0, 3).map((v) => Math.round(v / (sum[3] || 1))),
        };
      },
      { src, name, w, h, sex },
    );
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(`${OUT}${sex}-${name}.webp`, bytes);
    console.log(` ${sex}-${name}.webp`, bytes.length, name === 'skin' ? average : '');
  }
}
await browser.close();
