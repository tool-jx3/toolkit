/**
 * 把幾個動作排成一張看（檢查用，不會放進網站）。先開著 `npm run dev -- --port 5199`，再跑
 *   node scripts/gym-motion/sheet.mjs out.png '[{"id":"barbell-squat","sex":"male","phase":0.5,"kind":"doll"}]'
 * 每一格可以給：id、sex、phase、kind、yaw、pitch（不給就用原作的角度）、form、wrong、mirror、marks、w、h、cols。
 */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [file, text] = process.argv.slice(2);
const cells = JSON.parse(text);
const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('頁面錯誤', e.message));
page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await page.goto(`http://localhost:${process.env.PORT ?? 5199}/tools/hand-motion/index.html`);
const url = await page.evaluate(async (list) => {
  const { GymStage, aimLook } = await import('/tools/gym-motion/stage.ts');
  const { loadKit, LIST } = await import('/tools/gym-motion/library.ts');
  const { initialDoc } = await import('/core/doll/doc.ts');
  const {
    width: w,
    height: h,
    cols = Math.ceil(Math.sqrt(list.length * 1.4)),
    doc = {},
    folds = 45,
  } = {
    width: 360,
    height: 400,
    ...list[0].sheet,
  };
  const stage = new GymStage(document.createElement('canvas'));
  const can = document.createElement('canvas');
  can.width = w * cols;
  can.height = h * Math.ceil(list.length / cols);
  const x = can.getContext('2d');
  x.fillStyle = '#f3f1ec';
  x.fillRect(0, 0, can.width, can.height);
  for (const [i, c] of list.entries()) {
    const kit = await loadKit(c.id, c.sex ?? 'male');
    const clip = LIST.clips.find((v) => v.id === c.id);
    const shot = {
      kit,
      phase: c.phase ?? 0,
      form: c.form ?? null,
      wrong: c.wrong ?? 0,
      mirror: !!c.mirror,
      muscles: clip.muscles,
      mark: c.mark ?? null,
      gear: c.gear ?? 'all',
      folds,
      colors: { body: '#cad5e1', muscle: '#ff5a4e' },
    };
    const aim = aimLook(
      (c.guide && kit.take.guides[c.guide]) || kit.take.aim,
      28,
      w / h,
      shot.mirror,
    );
    const look =
      c.yaw === undefined
        ? aim
        : stage.frameLook(
            [0, 0.25, 0.5, 0.75].map((phase) => ({ ...shot, phase })),
            { yaw: c.yaw, pitch: c.pitch ?? 5, fov: 28 },
            w / h,
          );
    const pic = stage.shoot({
      kind: c.kind ?? 'doll',
      look,
      width: w,
      height: h,
      shot,
      figures: [],
      doc: {
        ...initialDoc(),
        figures: [],
        things: [],
        shadow: true,
        backdrop: false,
        lines: true,
        ink: '#2b2622',
        sun: -35,
        sunHeight: 50,
        sunPower: 100,
        props: true,
        grid: false,
        ...doc,
      },
    });
    x.drawImage(pic, (i % cols) * w, Math.floor(i / cols) * h);
  }
  return can.toDataURL('image/png');
}, cells);
writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
