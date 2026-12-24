/**
 * 拍史萊姆捏捏樂的縮圖（src/tools/slime-squish/thumbs/）。改了造型、質感、動作、範本就重拍：
 *   npx vite --port 5199            # 另一個終端機
 *   node scripts/slime-squish-thumbs.mjs [種類,種類…]   # body core hat skin light move sample；不寫就全部
 * 每一種是橫的一整條，第幾格就是第幾個選項；範本一張一個檔。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PORT = process.env.PORT ?? '5199';
const only = process.argv[2]?.split(',') ?? [
  'body',
  'core',
  'hat',
  'skin',
  'light',
  'move',
  'sample',
];
const out = new URL('../src/tools/slime-squish/thumbs/', import.meta.url);
mkdirSync(new URL('samples/', out), { recursive: true });

/** 在頁面裡跑：拍一種，傳回 [檔名, 資料網址] 的清單 */
async function shootAll(kind) {
  const from = (f) => import(`/tools/slime-squish/${f}.ts`);
  const [engineMod, faceMod, jellyMod, lookMod, model, playMod, samples, shaders, shapesMod] =
    await Promise.all(
      ['engine', 'face', 'jelly', 'look', 'model', 'play', 'samples', 'shaders', 'shapes'].map(
        from,
      ),
    );
  const shapes = shapesMod.shapeKit();
  const engine = engineMod.slimeEngine(
    document.createElement('canvas'),
    shapes,
    faceMod.faceKit(),
    shaders.shaderKit(),
  );
  const kit = playMod.playKit();
  const toy = kit.create(shapes, jellyMod.jellyKit());
  const first = model.initialDoc();
  const back = { backdrop: 'fade', backA: '#f3f6f1', backB: '#d9e4d3' };
  const plain = { ...first.look, ...back };
  const cell = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const put = (look, feel) => {
    toy.setLook(look);
    toy.setFeel(feel ?? first.feel);
    toy.setPlay('still', 60, true);
    toy.reset();
    engine.setLook(look, toy.body, toy.mesh);
  };
  const cam = { yaw: -16, pitch: 11, zoom: 1.04 };
  const still = (look, feel, w = 144, h = 144) => {
    put(look, feel);
    const c = cell(w, h);
    const shot = toy.shot(cam, 'skin');
    kit.fit(toy, engine, [shot], w / h);
    engine.shoot(c.getContext('2d'), w, h, shot);
    return c;
  };
  /** 動作：挑一格看得出在做什麼的 */
  const AT = {
    still: 0,
    breathe: 0.25,
    sway: 0.25,
    bounce: 0.42,
    hops: 0.3,
    jiggle: 0.55,
    stretch: 0.5,
    poked: 0.3,
    pat: 0.18,
    squash: 0.36,
    cheer: 0.3,
    spin: 0.14,
    attack: 0.42,
    hurt: 0.1,
    drop: 0.05,
    melt: 0.8,
  };
  const moving = (move) => {
    put(plain);
    const shots = toy.bake({
      move,
      take: null,
      fps: 20,
      laps: 1,
      cam: { yaw: -24, pitch: 9, zoom: 1 },
    });
    kit.fit(toy, engine, shots, 1);
    const c = cell(144, 144);
    engine.shoot(
      c.getContext('2d'),
      144,
      144,
      shots[Math.min(shots.length - 1, Math.round(AT[move] * shots.length))],
    );
    return c;
  };
  const strip = (list, draw) => {
    const all = cell(144 * list.length, 144);
    const ctx = all.getContext('2d');
    list.forEach((v, i) => {
      ctx.drawImage(draw(v), i * 144, 0);
    });
    return [[`${kind}.webp`, all.toDataURL('image/webp', 0.86)]];
  };
  const bare = { ...plain.face, eyes: 'none', mouth: 'none', cheek: 'none' };
  switch (kind) {
    case 'body':
      return strip(shapesMod.BODIES, (body) => still({ ...plain, body }));
    case 'core': {
      /* 「自己的圖」放一張小風景 */
      const p = cell(96, 96);
      const g = p.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 96, 96);
      g.fillStyle = '#8fd0f5';
      g.fillRect(8, 8, 80, 80);
      g.fillStyle = '#ffd34d';
      g.beginPath();
      g.arc(66, 30, 10, 0, 7);
      g.fill();
      g.fillStyle = '#3f8f5a';
      g.beginPath();
      g.moveTo(8, 88);
      g.lineTo(38, 44);
      g.lineTo(58, 70);
      g.lineTo(70, 58);
      g.lineTo(88, 88);
      g.fill();
      engine.setPicture(p, 96, 96);
      return strip(shapesMod.CORES, (core) =>
        still({
          ...plain,
          body: 'cube',
          colorA: '#8fdcc0',
          colorB: '#e4fff4',
          clear: 98,
          bubbles: 0,
          face: bare,
          core,
          coreSize: 120,
          coreColor: { heart: '#f0405e', gem: '#3a8cf0', berry: '#e8304a' }[core] ?? '#ffd34d',
        }),
      );
    }
    case 'hat':
      return strip(shapesMod.HATS, (hat) =>
        still({
          ...plain,
          hat,
          hatColor:
            {
              witch: '#5a3f9a',
              tophat: '#2c2f3a',
              ribbon: '#e8506e',
              flower: '#ff9ac0',
              sprout: '#4aa843',
              cherry: '#d8203a',
              cream: '#fff8ee',
              candle: '#ff9a3d',
              horns: '#7a2a2a',
              santa: '#d8202e',
              sword: '#cfd8e6',
            }[hat] ?? '#f2bd3d',
        }),
      );
    case 'skin':
      return strip(samples.SKIN_IDS, (id) =>
        still({ ...plain, colorA: '#4fb4f0', colorB: '#d8f4ff', ...samples.SKINS[id] }),
      );
    case 'light':
      return strip(lookMod.LIGHTS, (light) => still({ ...plain, light }));
    case 'move':
      return strip(playMod.MOVES, moving);
    default:
      return samples.SAMPLES.map((s) => {
        const d = model.withSample(first, s.data);
        const c = still({ ...d.look, backdrop: 'fade' }, d.feel, 320, 180);
        return [`samples/${s.id}.webp`, c.toDataURL('image/webp', 0.86)];
      });
  }
}

const browser = await chromium.launch();
await Promise.all(
  only.map(async (kind) => {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(kind, e.message));
    await page.goto(`http://localhost:${PORT}/tools/slime-squish/`);
    /* 頁面自己的預覽停下來，快一點 */
    await page.evaluate(async () => {
      (await import('/tools/slime-squish/session.ts')).lease.busy = true;
    });
    for (const [name, url] of await page.evaluate(shootAll, kind)) {
      writeFileSync(new URL(name, out), Buffer.from(url.split(',')[1], 'base64'));
      console.log(name);
    }
    await page.close();
  }),
);
await browser.close();
