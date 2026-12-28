/**
 * MakeHuman 素材包（CC0）的皮膚、眉毛、睫毛 → 寫實人體用的圖（src/tools/avatar-studio/real/data/*.webp）。
 *
 *   node scripts/avatar-real/pictures.mjs <素材包的資料夾>
 *
 * 皮膚只留臉、手、腳的細節：衣服蓋住的地方（素材包「special_suit」畫了衣服的範圍）一律換成抹平的膚色，
 * 沒有用到的地方塗成一樣的顏色。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const pack = process.argv[2];
if (!pack) throw new Error('用法：node scripts/avatar-real/pictures.mjs <素材包的資料夾>');
const OUT = fileURLToPath(new URL('../../src/tools/avatar-studio/real/data/', import.meta.url));
/** 選單的小圖 */
const THUMBS = join(OUT, '../../thumbs');
const SKINS = {
  'skin-asian-female': 'young_asian_female/young_lightskinned_female_diffuse3.png',
  'skin-asian-male': 'young_asian_male/young_lightskinned_male_diffuse3.png',
  'skin-caucasian-female': 'young_caucasian_female/young_lightskinned_female_diffuse.png',
  'skin-caucasian-male': 'young_caucasian_male/young_lightskinned_male_diffuse.png',
  'skin-african-female': 'young_african_female/young_darkskinned_female_diffuse.png',
  'skin-african-male': 'young_african_male/young_darkskinned_male_diffuse.png',
  'skin-old-female': 'old_caucasian_female/old_lightskinned_female_diffuse.png',
  'skin-old-male': 'old_caucasian_male/old_lightskinned_male_diffuse.png',
};
const SUIT = [
  'young_caucasian_female_special_suit/young_caucasian_female_special_suit.png',
  'young_caucasian_female/young_lightskinned_female_diffuse.png',
];
const url = (file) => `data:image/png;base64,${readFileSync(join(pack, file)).toString('base64')}`;

/** 皮膚用到的貼圖範圍 */
const raw = gunzipSync(readFileSync(join(OUT, 'body.bin')));
const size = raw.readUInt32LE(0);
const head = JSON.parse(raw.subarray(4, 4 + size).toString());
const wide = (name) => {
  let at = 4 + size;
  for (const [n, len] of head.sections) {
    if (n === name) {
      const half = len / 2;
      return Array.from({ length: half }, (_, i) => raw[at + i] | (raw[at + half + i] << 8));
    }
    at += len;
  }
  return [];
};
const uv = wide('uv').map((v) => v / 65535);
const skin = wide('triangles').slice(0, head.parts[0].to * 3);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.evaluate(
  async ([suit, plain, uvs, tri]) => {
    const load = async (src) => {
      const i = new Image();
      i.src = src;
      await i.decode();
      return i;
    };
    const canvas = (n = 2048) => {
      const c = document.createElement('canvas');
      c.width = n;
      c.height = n;
      return [c, c.getContext('2d', { willReadFrequently: true })];
    };
    const N = 2048;
    const read = async (src) => {
      const [, g] = canvas();
      g.drawImage(await load(src), 0, 0, N, N);
      return g.getImageData(0, 0, N, N).data;
    };
    const [a, b] = [await read(suit), await read(plain)];
    /* 衣服的範圍：兩張不一樣的地方，再往外長一點、邊緣柔和 */
    const [rough, rg] = canvas();
    const px = rg.createImageData(N, N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const o = (y * N + x) * 4;
        const d =
          Math.abs(a[o] - b[o]) + Math.abs(a[o + 1] - b[o + 1]) + Math.abs(a[o + 2] - b[o + 2]);
        /* 頭在右半邊、手腳在最下面：不算 */
        const on = d > 40 && x < N * 0.7 && y < N * 0.875 && !(x > N * 0.62 && y > N * 0.19);
        px.data.set([255, 255, 255, on ? 255 : 0], o);
      }
    rg.putImageData(px, 0, 0);
    const [cloth, cg] = canvas();
    cg.filter = 'blur(9px)';
    for (let i = 0; i < 5; i++) cg.drawImage(rough, 0, 0);
    /* 皮膚用到的範圍（往外多塗一點，縮小時才不會露出邊） */
    const [used, ug] = canvas();
    ug.fillStyle = ug.strokeStyle = '#fff';
    ug.lineWidth = 14;
    ug.lineJoin = 'round';
    ug.beginPath();
    for (let t = 0; t < tri.length; t += 3) {
      for (let k = 0; k < 3; k++) {
        const i = tri[t + k];
        ug[k ? 'lineTo' : 'moveTo'](uvs[i * 2] * N, (1 - uvs[i * 2 + 1]) * N);
      }
      ug.closePath();
    }
    ug.fill();
    ug.stroke();
    window.makeSkin = async (src) => {
      const image = await load(src);
      const [c, g] = canvas();
      g.drawImage(image, 0, 0, N, N);
      /* 平均的膚色：小腿與手臂 */
      const list = [];
      for (const [x, y] of [
        [0.16, 0.8],
        [0.6, 0.8],
        [0.1, 0.17],
        [0.68, 0.17],
      ]) {
        const d = g.getImageData(x * N - 40, y * N - 40, 80, 80).data;
        for (let i = 0; i < d.length; i += 16) list.push([d[i], d[i + 1], d[i + 2]]);
      }
      const mid = [0, 1, 2].map(
        (k) => list.map((v) => v[k]).sort((p, q) => p - q)[list.length >> 1],
      );
      const plainColour = `rgb(${mid.join(',')})`;
      /* 抹平：縮到很小再放大，再和平均的膚色混在一起 */
      const [soft, sg] = canvas();
      const [tiny, tg] = canvas(24);
      tg.imageSmoothingQuality = 'high';
      tg.drawImage(image, 0, 0, 24, 24);
      sg.filter = 'blur(70px)';
      sg.drawImage(tiny, -60, -60, N + 120, N + 120);
      sg.filter = 'none';
      sg.globalAlpha = 0.72;
      sg.fillStyle = plainColour;
      sg.fillRect(0, 0, N, N);
      sg.globalAlpha = 1;
      /* 一點點皮膚的顆粒，才不會和手腳的質感差太多 */
      const grain = sg.getImageData(0, 0, N, N);
      let seed = 7;
      for (let i = 0; i < grain.data.length; i += 4) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        const v = ((seed >> 16) % 7) - 3;
        for (let k = 0; k < 3; k++) grain.data[i + k] += v;
      }
      sg.putImageData(grain, 0, 0);
      sg.globalCompositeOperation = 'destination-in';
      sg.drawImage(cloth, 0, 0);
      g.drawImage(soft, 0, 0);
      /* 嘴巴裡面與舌頭：畫得太亮，壓暗一點 */
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = '#7a5c60';
      g.fillRect(0, N * 0.35, N * 0.152, N * 0.115);
      g.fillRect(N * 0.752, N * 0.858, N * 0.18, N * 0.135);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(used, 0, 0);
      g.globalCompositeOperation = 'destination-over';
      g.fillStyle = plainColour;
      g.fillRect(0, 0, N, N);
      return [c.toDataURL('image/webp', 0.8), mid];
    };
    /** 眉毛、睫毛：只留多濃，顏色在工具裡選 */
    window.makeHair = async (src, n) => {
      const image = await load(src);
      const [c, g] = canvas(n);
      g.drawImage(image, 0, 0, n, n);
      const d = g.getImageData(0, 0, n, n);
      for (let i = 0; i < d.data.length; i += 4) d.data.set([255, 255, 255], i);
      g.putImageData(d, 0, 0);
      return c.toDataURL('image/webp', 0.85);
    };
    /** 選單的小圖：一張裡有左右兩條眉毛，只畫上面那條 */
    window.makeThumb = async (src) => {
      const image = await load(src);
      const [c, g] = canvas(256);
      g.drawImage(image, 0, 0, 256, 256);
      const d = g.getImageData(0, 0, 256, 256).data;
      let [x0, x1, y0, y1] = [256, 0, -1, 0];
      for (let y = 0; y < 256; y++) {
        const row = [...Array(256).keys()].filter((x) => d[(y * 256 + x) * 4 + 3] > 40);
        /* 太矮的是飛出去的一兩根毛，不是眉毛 */
        if (!row.length && y1 - y0 > 6 && y0 >= 0) break;
        if (!row.length) [x0, x1, y0] = [256, 0, -1];
        if (!row.length) continue;
        if (y0 < 0) y0 = y;
        y1 = y + 1;
        x0 = Math.min(x0, row[0]);
        x1 = Math.max(x1, row.at(-1) + 1);
      }
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#2b2026';
      g.fillRect(0, 0, 256, 256);
      const [out, o] = canvas(160);
      o.fillStyle = '#f0d3bd';
      o.fillRect(0, 0, 160, 160);
      const k = 140 / (x1 - x0);
      const h = (y1 - y0) * k;
      o.drawImage(c, x0, y0, x1 - x0, y1 - y0, 10, 80 - h / 2, 140, h);
      return out.toDataURL('image/webp', 0.85);
    };
  },
  [...SUIT.map((f) => url(`skins/${f}`)), uv, skin],
);
const save = (name, data, to = OUT) => {
  const b = Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(join(to, `${name}.webp`), b);
  console.log(name, `${Math.round(b.length / 1024)} KB`);
};
for (const [name, file] of Object.entries(SKINS)) {
  const [data, mid] = await page.evaluate((s) => window.makeSkin(s), url(`skins/${file}`));
  save(name, data);
  console.log('  平均的膚色', mid.join(' '));
}
for (const { name } of head.cards) {
  const n = String(name.replace(/\D+/, ''));
  const [dir, id] = name.startsWith('lash')
    ? ['eyelashes', `eyelashes${n.padStart(2, '0')}`]
    : ['eyebrows', `eyebrow${n.padStart(3, '0')}`];
  const file = url(`${dir}/${id}/${id}.png`);
  if (dir === 'eyebrows')
    save(`brow-${name}`, await page.evaluate((s) => window.makeThumb(s), file), THUMBS);
  save(name, await page.evaluate(([s, k]) => window.makeHair(s, k), [file, 256]));
}
await browser.close();
