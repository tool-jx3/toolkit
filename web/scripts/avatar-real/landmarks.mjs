/**
 * MediaPipe 的 478 個臉部特徵點，各在寫實人體的皮膚上的哪裡（src/tools/avatar-studio/real/data/landmarks.json）。
 * 做法：把幾個現成的人的臉正面畫出來、拿去認，再看每個特徵點打到皮膚的哪個三角形，取平均。
 * 改了 body.bin（build.mjs）之後重跑：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/avatar-real/landmarks.mjs <face_landmarker.task> [檢查用的圖的資料夾]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const PORT = process.env.PORT ?? '5199';
const [model, look] = process.argv.slice(2);
if (!model)
  throw new Error('用法：node scripts/avatar-real/landmarks.mjs <face_landmarker.task> [資料夾]');
const OUT = new URL('../../src/tools/avatar-studio/real/data/landmarks.json', import.meta.url);

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.route('**/blank.html', (r) =>
  r.fulfill({ body: '<!doctype html><body>', contentType: 'text/html' }),
);
await page.route('**/face.task', (r) => r.fulfill({ body: readFileSync(model) }));
await page.goto(`http://localhost:${PORT}/blank.html`);
const { list, shots } = await page.evaluate(async () => {
  const from = (f) => import(`/tools/avatar-studio/${f}.ts`);
  const [{ headShot, headReady }, { RealTable }, { PEOPLE }, store, { openFaceReader }] =
    await Promise.all([
      from('real/headShot'),
      from('real/table'),
      from('real/people'),
      from('real/store'),
      import('/core/vision/face.ts'),
    ]);
  await store.openReal();
  const t = new RealTable(store.realBytes());
  const reader = await openFaceReader(
    null,
    async () => new Uint8Array(await (await fetch('/face.task')).arrayBuffer()),
  );
  const people = PEOPLE.map((p) => p.sizes);
  /* 圖要先讀好 */
  for (const s of people) while (!headReady(s)) await new Promise((r) => setTimeout(r, 50));
  const sums = Array.from({ length: 478 }, () => [0, 0, 0, 0]);
  const shots = [];
  for (const s of people) {
    const shot = headShot(t, s, 768);
    const face = reader.read(shot.canvas)[0];
    if (!face) continue;
    const g = shot.canvas.getContext('2d');
    face.forEach((p, i) => {
      const hit = shot.hit(p.x, p.y);
      if (hit) {
        for (let k = 0; k < 3; k++) sums[i][k] += hit[k];
        sums[i][3]++;
      }
      g.fillStyle = hit ? '#00e0ff' : '#ff0040';
      g.fillRect(p.x * 768 - 1, p.y * 768 - 1, 3, 3);
    });
    shots.push(shot.canvas.toDataURL('image/jpeg', 0.9));
  }
  const near = headShot(t, people[0], 8).nearest;
  const list = sums.map((v) =>
    v[3] < people.length / 2 ? null : near(v.slice(0, 3).map((c) => c / v[3])),
  );
  return { list, shots };
});
await browser.close();
writeFileSync(OUT, `${JSON.stringify(list)}\n`);
console.log('找到', list.filter(Boolean).length, '個');
if (look)
  shots.forEach((s, i) => {
    writeFileSync(join(look, `face${i}.jpg`), Buffer.from(s.split(',')[1], 'base64'));
  });
