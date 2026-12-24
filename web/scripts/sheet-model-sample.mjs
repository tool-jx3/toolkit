/**
 * 做「設定圖與 3D 模型」的範例（src/tools/sheet-model/samples/）：用立體捏角色的角色拍八個角度的設定圖，
 * 再把同一個角色改掉幾個地方存成模型，當作「照設定圖做、但有幾處不像」的例子。
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/sheet-model-sample.mjs
 * 模型沒壓縮的約 5 MB，先存在暫存資料夾，再用 @gltf-transform/cli 4 一步一步壓成 samples/model.glb：
 *   weld → simplify --error 0.0008 --ratio 0 → webp → meshopt（各是 `npx @gltf-transform/cli@4 <步驟> 進 出`）。
 * 不要用 `optimize`：它會把同色的材質併起來，「誰穿出誰」的名字就亂了。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const WHO = process.argv[2] ?? 'chibi';
const out = new URL('../src/tools/sheet-model/samples/', import.meta.url);
mkdirSync(out, { recursive: true });

async function make(who) {
  const from = (f) => import(`/tools/avatar-studio/${f}.ts`);
  const [chars, model, moods, studioMod, dress, modeling, skeleton, hands] = await Promise.all([
    ...['characters', 'model', 'moods', 'studio', 'dress', 'modeling'].map(from),
    import('/core/doll/skeleton.ts'),
    import('/core/doll/hands.ts'),
  ]);
  const doc = model.initialDoc();
  const sample = chars.SAMPLES.find((s) => s.id === who);
  doc.now = chars.sampleAvatar(who);
  doc.x = moods.faceOf('calm');
  doc.pose = {
    ...model.stanceOf('natural'),
    joints: { ...skeleton.zeroJoints(), armL: [0, 0, 90], armR: [0, 0, 90] },
    hands: { L: hands.hand('flat'), R: hands.hand('flat') },
    hip: [0, 0],
    lift: 0,
  };
  doc.scene = {
    ...doc.scene,
    floor: false,
    backdrop: false,
    wind: 0,
    shade: 20,
    rim: 0,
    lineWidth: 170,
  };
  const canvas = document.createElement('canvas');
  const studio = studioMod.createStudio(canvas);
  const order = { body: doc.now.body, outfit: doc.now.outfit };
  studio.stage.controls.maxDistance = 1e5;
  studio.stage.controls.minDistance = 0;
  studio.stage.camera.far = 1e5;
  studio.show(doc);
  studio.dress(order, dress.dressUp(order.body, order.outfit));
  /* 兩排四個：正面、左前、左側、左後｜背面、右後、右側、右前 */
  const [W, H] = [720, 780];
  const sheet = document.createElement('canvas');
  sheet.width = W * 4;
  sheet.height = H * 2;
  const g = sheet.getContext('2d');
  g.fillStyle = '#d3e8da';
  g.fillRect(0, 0, sheet.width, sheet.height);
  g.imageSmoothingQuality = 'high';
  const big = document.createElement('canvas');
  big.width = W * 2;
  big.height = H * 2;
  const b = big.getContext('2d');
  /* 從袖口會看穿到背後：被人圍起來的洞墊一層袖子裡面的暗色 */
  const patchHoles = () => {
    const img = b.getImageData(0, 0, big.width, big.height);
    const [w, h] = [img.width, img.height];
    const seen = new Uint8Array(w * h);
    const stack = [0];
    seen[0] = 1;
    while (stack.length) {
      const n = stack.pop();
      const x = n % w;
      for (const [m, ok] of [
        [n - 1, x > 0],
        [n + 1, x < w - 1],
        [n - w, n >= w],
        [n + w, n < w * (h - 1)],
      ])
        if (ok && !seen[m] && img.data[m * 4 + 3] < 200) {
          seen[m] = 1;
          stack.push(m);
        }
    }
    for (let n = 0; n < w * h; n++) {
      const a = img.data[n * 4 + 3] / 255;
      if (seen[n] || a === 1) continue;
      [0x6e, 0x50, 0x1e].forEach((c, k) => {
        img.data[n * 4 + k] = img.data[n * 4 + k] * a + c * (1 - a);
      });
      img.data[n * 4 + 3] = 255;
    }
    b.putImageData(img, 0, 0);
  };
  let tall;
  let at;
  for (let i = 0; i < 8; i++) {
    const yaw = i * 45;
    doc.scene = { ...doc.scene, sun: yaw + 20, sunHeight: 35 };
    studio.show(doc);
    const cam = studio.frame('full', yaw, 0);
    tall ??= cam.span * 0.9;
    at ??= cam.at;
    studio.stage.setCamera({ ...cam, fov: 5, span: tall, at });
    b.clearRect(0, 0, big.width, big.height);
    studio.stage.shoot(b, big.width, big.height);
    patchHoles();
    g.drawImage(big, (i % 4) * W, Math.floor(i / 4) * H, W, H);
  }
  /* 模型：少了兩個丸子頭、裙子比較長，和設定圖不一樣 */
  const now = structuredClone(doc.now);
  now.hair.tail = 'none';
  now.outfit.bottom = { ...now.outfit.bottom, kind: 'flare', length: 135 };
  const o2 = { body: now.body, outfit: now.outfit };
  const vrm = await modeling.makeVrm(now, o2, dress.dressUp(o2.body, o2.outfit, true), doc.scene, {
    name: '範例',
    author: '',
    cover: null,
  });
  const text = (bytes) =>
    new Promise((r) => {
      const f = new FileReader();
      f.onload = () => r(f.result);
      f.readAsDataURL(new Blob([bytes]));
    });
  return {
    sheet: sheet.toDataURL('image/webp', 0.86),
    model: await text(vrm.bytes),
    info: { sample: sample.name, faces: vrm.faces },
  };
}
/** 每一件的中文名字（材質的名字就是工具裡的件名）；存 VRM 時同樣顏色的會併成一件，所以有的一件有兩樣東西 */
const NAMES = {
  head: '臉',
  chin: '下巴',
  ear: '皮膚',
  'ear-in': '耳朵裡面',
  whiteL: '眼白',
  nose: '鼻子',
  blush: '腮紅',
  irisL: '眼睛',
  mouthIn: '嘴巴裡面',
  blushLine: '腮紅線',
  lidShadeL: '眼影',
  creaseL: '雙眼皮',
  tongue: '舌頭',
  teeth: '牙齒',
  lashL: '睫毛',
  mouthUp: '嘴巴',
  browL: '眉毛',
  gloom: '陰影',
  tears: '眼淚',
  anger: '生氣記號',
  cap: '頭皮',
  'hair-main': '頭髮',
  'suit:suit:0': '褲邊',
  'socks:band:0': '襪子的線',
  'socks:sock:1': '白衣服和襪子',
  'shoes:sole:0': '鞋底',
  'shoes:cuff:2': '鞋口',
  'shoes:shoe:3': '雨鞋',
  'bottom:skirt:0': '黃外套和裙子',
  'bottom:waist:1': '扣環',
  'outer:hood:1': '帽子',
};
function renamed(glb) {
  const n = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + n).toString('utf8'));
  for (const m of json.materials) m.name = NAMES[m.name] ?? m.name;
  let text = Buffer.from(JSON.stringify(json), 'utf8');
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const out = Buffer.concat([glb.subarray(0, 20), text, glb.subarray(20 + n)]);
  out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(text.length, 12);
  return out;
}
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
await page.route('**/sheet-model-sample', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
);
await page.goto(`http://localhost:${PORT}/sheet-model-sample`);
const r = await page.evaluate(make, WHO);
for (const [name, url] of [
  [new URL('sheet.webp', out), r.sheet],
  [join(tmpdir(), 'sheet-model-raw.glb'), r.model],
]) {
  const raw = Buffer.from(url.split(',')[1], 'base64');
  const bytes = url === r.model ? renamed(raw) : raw;
  writeFileSync(name, bytes);
  console.log(String(name), `${Math.round(bytes.length / 1024)} KB`);
}
console.log(JSON.stringify(r.info));
await browser.close();
