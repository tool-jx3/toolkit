/**
 * 拍健身與運動動作的縮圖（web/src/tools/gym-motion/thumbs/<編號>.webp）。
 * 先開著 `npm run dev -- --port 5199`，再跑 `node scripts/gym-motion/thumbs.mjs`；
 * 後面加編號只拍那幾張（例：`barbell-squat jump-rope`；`--part 0/3` 是分三份的第一份）。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? 5199;
const args = process.argv.slice(2);
const [part, parts] = args[0] === '--part' ? args.splice(0, 2)[1].split('/').map(Number) : [0, 1];
const only = args;
const out = new URL('../../src/tools/gym-motion/thumbs/', import.meta.url);
mkdirSync(out, { recursive: true });

/** 在頁面裡畫：放大三倍再縮小，邊緣才平順 */
async function shoot(ids) {
  const { shotAt, doc, stage, clips } = window.__gym;
  const [w, h, big] = [224, 126, 3];
  const { dollOf } = await import('/tools/gym-motion/model.ts');
  const { loadKit } = await import('/tools/gym-motion/library.ts');
  const { aimLook } = await import('/tools/gym-motion/stage.ts');
  const d = { ...doc(), lineWidth: 150, folds: 40, shadow: false };
  const can = document.createElement('canvas');
  [can.width, can.height] = [w, h];
  const x = can.getContext('2d');
  x.imageSmoothingQuality = 'high';
  const out = [];
  for (const id of ids) {
    const c = clips.find((v) => v.id === id);
    /* 男女輪流，縮圖才不會都是同一個人 */
    const sex = clips.indexOf(c) % 2 ? 'female' : 'male';
    const kit = await loadKit(id, sex);
    const own = { ...d, clip: id, sex, mistake: '' };
    const shot = shotAt(own, kit, c.peak);
    const { yaw, pitch } = aimLook(kit.take.aim, 28, w / h, false);
    const look = stage().frameLook([shot], { yaw, pitch, fov: 28 }, w / h, 18);
    const pic = stage().shoot({
      kind: 'doll',
      doc: dollOf(own),
      figures: [],
      look,
      width: w * big,
      height: h * big,
      shot,
    });
    x.clearRect(0, 0, w, h);
    x.drawImage(pic, 0, 0, w, h);
    out.push(can.toDataURL('image/webp', 0.8));
  }
  return out;
}

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
await page.goto(`http://localhost:${PORT}/tools/gym-motion/`);
await page.waitForFunction(() => window.__gym?.ready());
await page.evaluate(() => window.__gym.stage().view.stop());
const ids = (await page.evaluate(() => window.__gym.clips.map((c) => c.id))).filter((id, i) =>
  only.length ? only.includes(id) : Math.floor(i / 8) % parts === part,
);
for (let i = 0; i < ids.length; i += 8) {
  const some = ids.slice(i, i + 8);
  const urls = await page.evaluate(shoot, some);
  urls.forEach((url, k) => {
    writeFileSync(new URL(`${some[k]}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
  });
}
await browser.close();
console.log(`拍好 ${ids.length} 張`);
