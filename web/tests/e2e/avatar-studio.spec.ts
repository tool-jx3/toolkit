/** 立體捏角色：現成角色、隨機、留下來、換零件、弄頭髮、拖姿勢、表情、匯出、送姿勢、視覺回歸 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { RealTable } from '../../src/tools/avatar-studio/real/table';
import { bytesOf, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'avatar-studio';
test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: 'reduce' } });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
type Rec = Record<string, unknown>;
interface Doc {
  now: {
    name: string;
    body: Record<string, number>;
    hair: Record<string, string | number>;
    edits: Record<string, Rec>;
    extra: Rec[];
    ties: { kind: string; locks: string[]; pair: string; tight: number }[];
    dye: Rec;
    trinkets: { kind: string; lock: string; pair: string }[];
    outfit: { top: Rec; bottom: Rec; outer: Rec } & Record<string, unknown>;
    cloth: Record<string, Record<string, string>>;
    gear: Record<string, Record<string, string>>;
    face: Record<string, unknown>;
  };
  mood: string;
  x: Record<string, number>;
  pose: { pose: string; joints: Record<string, number[]>; held: Record<string, { kind: string }> };
  scene: Record<string, unknown>;
  kept: unknown[];
  set: string[];
  seconds: number;
  motion: string;
  pace: number;
  making: Rec;
}
interface Cam {
  yaw: number;
  pitch: number;
  span: number;
}
interface Hook {
  now(): Doc;
  edit(f: (d: Doc) => void): void;
  view(): {
    busy: boolean;
    shot: string;
    lock: string;
    mode: string;
    cam: Cam | null;
    ready: boolean;
  };
  patch(v: Rec): void;
  aim(shot: string): void;
  studio(): {
    stage: {
      project(p: unknown): { x: number; y: number };
      getCamera(): Cam;
      setCamera(c: Cam): void;
    };
    stand: {
      place: Record<string, { p: { clone(): { y: number; applyMatrix4(m: unknown): unknown } } }>;
      matrix: unknown;
    };
  };
}
const on = <T>(page: Page, f: (h: Hook) => T) =>
  page.evaluate(`(${f.toString()})(window.__avatar)`) as Promise<T>;
const doc = (page: Page) => on(page, (h) => h.now());
const ready = (page: Page) =>
  expect(page.getByTestId('avatar-canvas')).toHaveAttribute('data-ready', 'true', {
    timeout: 60_000,
  });
async function open(page: Page) {
  const errors = await openTool(page, ID);
  await ready(page);
  return errors;
}
/** 在畫面上拖曳（0～1 的位置） */
async function drag(page: Page, from: [number, number], to: [number, number]) {
  const canvas = page.getByTestId('avatar-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const b = await canvas.boundingBox();
  if (!b) throw new Error('沒有畫布');
  const at = ([x, y]: [number, number]) => [b.x + x * b.width, b.y + y * b.height] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down();
  await page.mouse.move(...at(to), { steps: 6 });
  await page.mouse.up();
}
async function save(page: Page, label: string) {
  await button(page, label).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const name = await link.getAttribute('download');
  const d = await download(page, () => link.click());
  return { name: name ?? '', bytes: await bytesOf(d) };
}
const output = async (page: Page, kind: string) => {
  await tab(page, '匯出');
  await radio(page, kind);
};

test('現成的角色、隨機、名字、留下來、復原', async ({ page }) => {
  const errors = await open(page);
  await page.getByTestId('avatar-sample-knight').click();
  await ready(page);
  let d = await doc(page);
  expect(d.pose.pose).toBe('sword-rest');
  expect(d.mood).toBe('serious');
  await page.getByRole('textbox', { name: '名字' }).fill('賽雷');
  await page.getByTestId('avatar-keep').click();
  expect((await doc(page)).kept).toHaveLength(1);
  await nextStep(page);
  const before = JSON.stringify(d.now.outfit);
  await page.getByTestId('avatar-roll-hair').click();
  d = await doc(page);
  expect(JSON.stringify(d.now.outfit)).toBe(before);
  await nextStep(page);
  await page.getByTestId('avatar-roll-all').click();
  await ready(page);
  expect(JSON.stringify((await doc(page)).now.outfit)).not.toBe(before);
  await page.getByRole('button', { name: '復原' }).click();
  expect(JSON.stringify((await doc(page)).now.outfit)).toBe(before);
  await page.getByTestId('avatar-kept').getByRole('button', { name: /賽雷/ }).click();
  expect((await doc(page)).now.name).toBe('賽雷');
  await button(page, '拿掉第 1 個').click();
  await expect(page.getByTestId('avatar-kept')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('身體、臉、表情、頭髮、衣服、配件', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '身體');
  await button(page, 'Q 版').click();
  await ready(page);
  expect((await doc(page)).now.body.height).toBeLessThan(130);
  await button(page, '膚色 5').click();

  await tab(page, '臉');
  expect((await on(page, (h) => h.view())).shot).toBe('face');
  await radio(page, '生氣');
  expect((await doc(page)).x.browTilt).toBe(1);
  await radio(page, '貓眼');
  await radio(page, '星芒');
  await radio(page, '分層上色');
  expect((await doc(page)).now).toMatchObject({ gleam: 'star', iris: 'layer' });
  await page.getByRole('switch', { name: '兩隻眼睛不同顏色' }).click();
  await expect(page.getByText('右眼（上）').first()).toBeVisible();

  await tab(page, '頭髮');
  await radio(page, '雙馬尾');
  expect((await doc(page)).now.hair.tail).toBe('twin');
  await page.getByRole('switch', { name: '髮尾漸層' }).click();

  await tab(page, '衣服');
  expect((await on(page, (h) => h.view())).shot).toBe('full');
  await radio(page, '泡泡袖');
  expect((await doc(page)).now.outfit.top.sleeve).toBe('puff');
  await radio(page, '愛心');
  expect((await doc(page)).now.cloth.top?.pattern).toBe('hearts');
  await button(page, '外套').click();
  await radio(page, '斗篷');
  await ready(page);
  expect((await doc(page)).now.outfit.outer.kind).toBe('cloak');
  await radio(page, '落肩長外套');
  await button(page, '機能配件').click();
  await button(page, '臂章').click();
  await button(page, '護膝').click();
  await button(page, '臂章').click();
  await ready(page);
  expect((await doc(page)).now.outfit.kit).toEqual(['knees']);

  await tab(page, '配件');
  await button(page, '翅膀').click();
  await radio(page, '惡魔');
  expect((await doc(page)).now.gear.wings).toMatchObject({ kind: 'devil', a: '#3a2b3f' });
  await ready(page);
  expect(errors).toEqual([]);
});

test('在畫面上剪頭髮、染頭髮、選一縷，可以復原', async ({ page }) => {
  const errors = await open(page);
  await on(page, (h) => {
    h.patch({ mode: 'hair', tool: 'cut' });
    h.aim('bust');
  });
  await page.waitForTimeout(400);
  await drag(page, [0.12, 0.72], [0.88, 0.7]);
  await expect
    .poll(async () => Object.values((await doc(page)).now.edits).some((e) => (e.cut as number) < 1))
    .toBe(true);
  await nextStep(page);
  const cut = Object.keys((await doc(page)).now.edits).length;
  await button(page, '染').click();
  await drag(page, [0.35, 0.3], [0.65, 0.32]);
  await expect
    .poll(async () => Object.values((await doc(page)).now.edits).filter((e) => e.color).length)
    .toBeGreaterThan(1);
  await page.getByRole('button', { name: '復原' }).click();
  expect(Object.values((await doc(page)).now.edits).filter((e) => e.color)).toHaveLength(0);
  expect(Object.keys((await doc(page)).now.edits)).toHaveLength(cut);
  await button(page, '選一縷').click();
  await drag(page, [0.45, 0.3], [0.45, 0.3]);
  await expect.poll(async () => (await on(page, (h) => h.view())).lock).not.toBe('');
  await button(page, '拿掉').click();
  expect(Object.values((await doc(page)).now.edits).some((e) => e.gone)).toBe(true);
  await button(page, '全部變回原本').click();
  expect((await doc(page)).now.edits).toEqual({});
  expect(errors).toEqual([]);
});

test('美容院：綁、現成的綁法、剪齊、整頭染、別髮飾；重新開頁還在', async ({ page }) => {
  const errors = await open(page);
  await on(page, (h) => {
    h.edit((d) => {
      d.now.hair.back = 'long';
      d.now.hair.tail = 'none';
    });
    h.patch({ mode: 'hair', tool: 'tie' });
    h.aim('bust');
  });
  await ready(page);
  const turn = () =>
    on(page, (h) => {
      const { stage } = h.studio();
      stage.setCamera({ ...stage.getCamera(), yaw: 150 });
    });
  await turn();
  await page.waitForTimeout(400);
  const ties = async () => (await doc(page)).now.ties;
  const pick = (group: string, name: string) =>
    page.getByLabel(group).getByRole('button', { name, exact: true }).click();

  /* 塗過頭髮再選綁法：左右一起 */
  await drag(page, [0.5, 0.25], [0.55, 0.5]);
  await pick('綁成', '三股辮');
  await expect.poll(async () => (await ties()).length).toBe(2);
  const [one, two] = await ties();
  expect(one?.kind).toBe('braid');
  expect(one?.pair).toBeTruthy();
  expect(one?.locks.length).toBeGreaterThan(2);
  expect(one?.locks.some((v) => two?.locks.includes(v))).toBe(false);
  await ready(page);

  /* 現成的綁法換掉自己綁的，只算一步 */
  await button(page, '公主頭反穿').click();
  await expect.poll(async () => (await ties()).map((t) => t.kind)).toEqual(['flip']);
  await page.getByRole('button', { name: '復原' }).click();
  expect(await ties()).toHaveLength(2);
  await ready(page);

  /* 別髮飾 */
  await button(page, '別髮飾').click();
  await radio(page, '櫻花');
  await drag(page, [0.5, 0.3], [0.5, 0.3]);
  await expect.poll(async () => (await doc(page)).now.trinkets[0]?.kind).toBe('sakura');
  await ready(page);

  /* 一刀剪齊 */
  await button(page, '剪齊').click();
  await drag(page, [0.08, 0.66], [0.92, 0.66]);
  await expect
    .poll(async () => Object.values((await doc(page)).now.edits).some((e) => e.blunt === true))
    .toBe(true);
  await nextStep(page);

  /* 整頭染 */
  await tab(page, '頭髮');
  await button(page, '內層染').click();
  const before = (await doc(page)).now;
  expect(before.dye.kind).toBe('inner');
  await ready(page);
  await page.waitForTimeout(1200);
  await page.reload();
  await ready(page);
  const after = (await doc(page)).now;
  expect(after.ties).toEqual(JSON.parse(JSON.stringify(before.ties)));
  expect(after.trinkets).toEqual(JSON.parse(JSON.stringify(before.trinkets)));
  expect(after.dye).toEqual(before.dye);
  expect(errors).toEqual([]);
});

test('頭髮的筆刷：撫平、捏成束、蓬鬆、長短；重新開頁還在；鬍子', async ({ page }) => {
  const errors = await open(page);
  await on(page, (h) => {
    h.edit((d) => {
      d.now.hair.messy = 90;
    });
    h.patch({ mode: 'hair' });
    h.aim('bust');
  });
  await page.waitForTimeout(400);
  const canvas = page.getByTestId('avatar-canvas');
  /** 按著不放一下 */
  const hold = async (x: number, y: number) => {
    await canvas.scrollIntoViewIfNeeded();
    const b = await canvas.boundingBox();
    if (!b) throw new Error('沒有畫布');
    await page.mouse.move(b.x + x * b.width, b.y + y * b.height);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
    await nextStep(page);
  };
  const edits = async () => Object.values((await doc(page)).now.edits);
  await button(page, '長短').click();
  await radio(page, '變短');
  await hold(0.5, 0.33);
  expect((await edits()).some((e) => (e.cut as number) < 0.95)).toBe(true);
  await radio(page, '變長');
  await hold(0.5, 0.3);
  for (const [name, x, y] of [
    ['撫平', 0.3, 0.4],
    ['捏成束', 0.66, 0.72],
    ['蓬鬆', 0.5, 0.2],
  ] as const) {
    const was = JSON.stringify(await edits());
    await button(page, name).click();
    await hold(x, y);
    const now = await edits();
    expect(JSON.stringify(now), name).not.toBe(was);
    expect(
      now.some((e) => (e.move as number[][] | undefined)?.flat().some((v) => Math.abs(v) > 0.05)),
      name,
    ).toBe(true);
  }
  await tab(page, '頭髮');
  await button(page, '鬍子').click();
  await radio(page, '絡腮鬍');
  await page.getByRole('switch', { name: '顏色和頭髮一樣' }).click();
  const before = (await doc(page)).now;
  expect(before.hair.beard).toBe('full');
  await page.waitForTimeout(1200);
  await page.reload();
  await ready(page);
  /* 存檔後 −0 會變成 0，先轉一次再比 */
  expect((await doc(page)).now.edits).toEqual(JSON.parse(JSON.stringify(before.edits)));
  expect((await doc(page)).now.hair.beard).toBe('full');
  expect(errors).toEqual([]);
});

test('換成比較高的角色，頭頂不會被切掉', async ({ page }) => {
  await open(page);
  for (const id of ['chibi', 'detective']) {
    await page.getByTestId(`avatar-sample-${id}`).click();
    await expect
      .poll(async () => (await on(page, (h) => h.view())).busy, { timeout: 20_000 })
      .toBe(false);
  }
  const head = await on(page, (h) => {
    const s = h.studio();
    const p = s.stand.place.head?.p.clone();
    if (!p) throw new Error('沒有頭');
    p.y += 27;
    return s.stage.project(p.applyMatrix4(s.stand.matrix));
  });
  expect(head.y).toBeGreaterThan(0.01);
});

test('姿勢：挑一個、拖圓點、手上拿東西、鏡頭', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '姿勢');
  await page.getByRole('searchbox', { name: '找姿勢' }).fill('雙手叉腰');
  await page
    .getByRole('button', { name: /雙手叉腰/ })
    .first()
    .click();
  const at = (await doc(page)).pose;
  expect(at.pose).not.toBe('contrapposto');
  await on(page, (h) => h.patch({ mode: 'pose' }));
  await page.waitForTimeout(400);
  const knee = await on(page, (h) => {
    const s = h.studio();
    return s.stage.project(s.stand.place.shinL?.p.clone().applyMatrix4(s.stand.matrix));
  });
  await drag(page, [knee.x, knee.y], [knee.x + 0.12, knee.y - 0.08]);
  await expect
    .poll(async () => JSON.stringify((await doc(page)).pose.joints.thighL))
    .not.toBe(JSON.stringify(at.joints.thighL));

  await page.getByRole('button', { name: /^右手/ }).click();
  await page.getByRole('combobox').first().click();
  await page.getByRole('option', { name: '長劍' }).click();
  expect((await doc(page)).pose.held.R?.kind).not.toBe('none');

  await tab(page, '畫面');
  await button(page, '背面').click();
  expect(Math.abs((await on(page, (h) => h.studio().stage.getCamera())).yaw)).toBeGreaterThan(150);
  await page.getByRole('switch', { name: '描邊' }).click();
  expect((await doc(page)).scene.lines).toBe(false);
  await page.getByTestId('avatar-canvas').press('ArrowRight');
  await button(page, '動起來').click();
  await page.waitForTimeout(500);
  await button(page, '動起來').click();
  expect(errors).toEqual([]);
});

test('存透明圖、表情差分 @serial', async ({ page }) => {
  const errors = await open(page);
  await output(page, '圖片');
  const png = await save(page, '匯出 PNG');
  expect(png.name).toBe('立體角色.png');
  expect(png.bytes.readUInt32BE(16)).toBe(1200);
  expect(png.bytes.readUInt32BE(20)).toBe(1600);
  /* 角落是透明的、中間有角色 */
  const alpha = await page.evaluate(async (b64) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bin], { type: 'image/png' }));
    const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
    if (!c) return [];
    c.drawImage(bmp, 0, 0);
    let solid = 0;
    const { data } = c.getImageData(0, 0, bmp.width, bmp.height);
    for (let i = 3; i < data.length; i += 4) if (data[i] === 255) solid++;
    return [data[3], solid / (bmp.width * bmp.height)];
  }, png.bytes.toString('base64'));
  expect(alpha[0]).toBe(0);
  expect(alpha[1]).toBeGreaterThan(0.08);

  await on(page, (h) =>
    h.edit((d) => {
      d.now.name = '小夜';
      d.set = ['happy', 'cry'];
    }),
  );
  await radio(page, '表情差分');
  const zip = await save(page, '匯出 ZIP');
  expect(zip.name).toBe('小夜_表情 2 種.zip');
  const files = unzipSync(zip.bytes);
  expect(Object.keys(files).sort()).toEqual(
    ['小夜_哭.png', '小夜_總覽.png', '小夜_開心.png'].sort(),
  );
  expect(
    Buffer.from(files['小夜_哭.png'] ?? []).equals(Buffer.from(files['小夜_開心.png'] ?? [])),
  ).toBe(false);
  expect(errors).toEqual([]);
});

test('動圖：GIF 有好幾格 @serial', async ({ page }) => {
  const errors = await open(page);
  await on(page, (h) =>
    h.edit((d) => {
      d.seconds = 1;
    }),
  );
  await output(page, '動圖');
  await page.getByRole('radio', { name: 'GIF', exact: true }).click();
  const gif = await save(page, '匯出 GIF');
  expect(gif.name).toBe('立體角色_待機.gif');
  let frames = 0;
  for (let i = 0; i < gif.bytes.length - 3; i++)
    if (gif.bytes[i] === 0x21 && gif.bytes[i + 1] === 0xf9 && gif.bytes[i + 2] === 4) frames++;
  expect(frames).toBeGreaterThan(8);
  expect(errors).toEqual([]);
});

test('步伐：選一種、拉速度、存成動圖 @serial', async ({ page }) => {
  const errors = await open(page);
  await output(page, '動圖');
  await page.getByRole('combobox', { name: '怎麼動' }).click();
  await page.getByRole('option', { name: '往前走、往前跑' }).click();
  await button(page, '衝刺').click();
  expect(await doc(page)).toMatchObject({ motion: 'gait', pace: 7 });
  await button(page, '散步').click();
  expect((await doc(page)).pace).toBe(0.75);
  await button(page, '快跑').click();
  await page.getByRole('radio', { name: 'GIF', exact: true }).click();
  const gif = await save(page, '匯出 GIF');
  expect(gif.name).toContain('立體角色_');
  expect(gif.bytes.length).toBeGreaterThan(20_000);
  expect(errors).toEqual([]);
});

test('VRM 與 GLB @serial', async ({ page }) => {
  const errors = await open(page);
  await output(page, '3D 檔');
  await page.getByRole('textbox', { name: '名字' }).fill('小夜');
  const read = (b: Buffer) => {
    expect(b.subarray(0, 4).toString()).toBe('glTF');
    expect(b.readUInt32LE(8)).toBe(b.length);
    return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  };
  const vrm = await save(page, '匯出 VRM');
  expect(vrm.name).toBe('小夜.vrm');
  const j = read(vrm.bytes);
  const v = j.extensions.VRMC_vrm;
  expect(v.specVersion).toBe('1.0');
  expect(v.meta.name).toBe('小夜');
  expect(v.meta.authors).toHaveLength(1);
  for (const b of ['hips', 'spine', 'head', 'leftHand', 'rightFoot', 'leftThumbMetacarpal'])
    expect(j.nodes[v.humanoid.humanBones[b].node], b).toBeTruthy();
  for (const e of [
    'happy',
    'angry',
    'sad',
    'relaxed',
    'surprised',
    'aa',
    'blink',
    'blinkLeft',
    'lookUp',
  ])
    expect(v.expressions.preset[e]?.morphTargetBinds, e).toHaveLength(1);
  expect(v.expressions.custom).toHaveProperty('害羞');
  expect(j.extensions.VRMC_springBone.springs.length).toBeGreaterThan(8);
  /* 每一塊臉的表情數量都一樣 */
  const face = j.meshes.find((m: { name: string }) => m.name === 'Face');
  const counts = face.primitives.map((p: { targets: unknown[] }) => p.targets.length);
  expect(new Set(counts).size).toBe(1);
  expect(counts[0]).toBe(face.extras.targetNames.length);
  /* 雙腳左右對稱、頭在最上面 */
  const world = (n: number): number[] => {
    const up = j.nodes.findIndex((m: { children?: number[] }) => m.children?.includes(n));
    const t = j.nodes[n].translation ?? [0, 0, 0];
    return up < 0 ? t : world(up).map((x, i) => x + t[i]);
  };
  const [l, r] = ['leftFoot', 'rightFoot'].map((b) => world(v.humanoid.humanBones[b].node));
  expect((l?.[0] ?? 0) + (r?.[0] ?? 0)).toBeCloseTo(0, 3);
  expect(l?.[0]).toBeGreaterThan(0.02);
  expect(world(v.humanoid.humanBones.head.node)[1]).toBeGreaterThan(1.2);

  await page.getByRole('radio', { name: 'GLB', exact: true }).click();
  const glb = await save(page, '匯出 GLB');
  const g = read(glb.bytes);
  expect(g.meshes[0].primitives.length).toBeGreaterThan(8);
  expect(g.skins).toBeUndefined();

  /* 少面數：在要的數量以內，骨架、表情照樣在 */
  const faces = (x: { meshes: Rec[]; accessors: { count: number }[] }) =>
    x.meshes
      .flatMap((m) => m.primitives as { indices: number }[])
      .reduce((s, p) => s + (x.accessors[p.indices]?.count ?? 0) / 3, 0);
  await page.getByRole('radio', { name: '1.5 萬以內', exact: true }).click();
  const small = await save(page, '匯出 GLB');
  expect(small.name).toBe('小夜-low.glb');
  expect(faces(g)).toBeGreaterThan(60_000);
  expect(faces(read(small.bytes))).toBeLessThanOrEqual(15_000);
  expect(faces(read(small.bytes))).toBeGreaterThan(8000);
  await page.getByRole('radio', { name: 'VRM', exact: true }).click();
  const thin = read((await save(page, '匯出 VRM')).bytes);
  expect(faces(thin)).toBeLessThanOrEqual(15_000);
  expect(thin.skins).toHaveLength(1);
  const mini = thin.meshes.find((m: { name: string }) => m.name === 'Face');
  expect(mini.primitives[0].targets).toHaveLength(face.extras.targetNames.length);
  expect(errors).toEqual([]);
});

test('建模過程：在預覽裡播、停下來回到原本的畫面、存成 GIF @serial', async ({ page }) => {
  const errors = await open(page);
  await on(page, (h) =>
    h.edit((d) => {
      d.making = { build: 3, dance: 1, motion: 'doll:step', words: true };
    }),
  );
  await output(page, '建模過程');
  const film = page.getByTestId('avatar-film');
  await expect(film).toBeVisible({ timeout: 30_000 });
  await button(page, '停下來').click();
  await expect(film).toBeHidden();
  await expect(page.getByTestId('avatar-canvas')).toHaveCSS('opacity', '1');
  await page.getByRole('radio', { name: 'GIF', exact: true }).click();
  await page.getByRole('combobox', { name: '尺寸' }).click();
  await page.getByRole('option', { name: /^50%/ }).click();
  const gif = await save(page, '匯出 GIF');
  expect(gif.name).toBe('立體角色_建模過程.gif');
  expect(gif.bytes.subarray(0, 3).toString()).toBe('GIF');
  expect(gif.bytes.length).toBeGreaterThan(50_000);
  await output(page, '圖片');
  await expect(film).toBeHidden();
  expect(errors).toEqual([]);
});

test('從人物姿勢參考把姿勢送過來', async ({ page, context }) => {
  await openTool(page, 'pose-doll');
  await page.getByRole('searchbox', { name: '找姿勢' }).fill('雙手叉腰');
  await page
    .getByRole('button', { name: /雙手叉腰/ })
    .first()
    .click();
  await page.getByRole('tab', { name: '匯出', exact: true }).click();
  await page.getByRole('radio', { name: '提示詞' }).click();
  const [next] = await Promise.all([
    context.waitForEvent('page'),
    page.getByTestId('pose-to-avatar').click(),
  ]);
  await expect(next.getByText('收到姿勢了').first()).toBeVisible({ timeout: 40_000 });
  await ready(next);
  expect((await doc(next)).pose.pose).not.toBe('contrapposto');
});

test('動漫人體：附作者的下載頁，選錯檔案會說原因，換回內建照舊', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '身體');
  await radio(page, '動漫人體');
  await expect(page.getByTestId('avatar-model-page')).toHaveAttribute(
    'href',
    /^https:\/\/github\.com\/aigamedev916\/anime-body\/releases\//,
  );
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'body_gen.bin', mimeType: '', buffer: Buffer.from('hello, world') });
  await expect(page.getByText('這不是 anime-body 的 body_gen.bin。')).toBeVisible();
  /* 還沒載入前，畫面上還是內建的，內建的滑桿也在 */
  await expect(page.getByText('頭的大小', { exact: true })).toBeVisible();
  await tab(page, '開始');
  await page.getByTestId('avatar-roll-all').click();
  await tab(page, '身體');
  await expect(page.getByRole('radio', { name: '動漫人體', exact: true })).toBeChecked();
  await radio(page, '內建');
  await expect(page.getByTestId('avatar-model-page')).toHaveCount(0);
  await ready(page);
  expect(errors).toEqual([]);
});

test('載入髮型檔與服裝檔：讀得到出處、戴上穿上、重新整理還在、可以刪掉 @serial', async ({
  page,
}) => {
  const errors = await open(page);
  const pick = (name: string, buffer: Buffer) =>
    page.locator('input[type=file]').first().setInputFiles({ name, mimeType: '', buffer });
  /* 拿工具自己存的 VRM 當「下載來的檔案」 */
  await output(page, '3D 檔');
  await page.getByRole('textbox', { name: '名字' }).fill('小夜');
  const { bytes } = await save(page, '匯出 VRM');

  await tab(page, '頭髮');
  await page.getByRole('button', { name: /載入髮型檔/ }).click();
  await expect(page.getByRole('link', { name: 'AnyHair 的範例髮型' })).toHaveAttribute(
    'href',
    /^https:\/\/github\.com\//,
  );
  await pick('notes.vrm', Buffer.from('hello, world'));
  await expect(page.getByText(/讀不出來|不是|打不開/).first()).toBeVisible();
  await pick('小夜.vrm', bytes);
  await expect(button(page, '戴著')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('瀏海往上收', { exact: true })).toBeVisible();
  await ready(page);

  /* 同一個檔案，衣服分頁直接可以穿 */
  await tab(page, '衣服');
  await page.getByRole('button', { name: /載入服裝檔/ }).click();
  await button(page, '穿上').click();
  await expect(button(page, '穿著')).toBeVisible();
  await expect(page.getByText('寬鬆', { exact: true }).first()).toBeVisible();
  await ready(page);

  await output(page, '3D 檔');
  await expect(page.getByText('載入的髮型與服裝的使用條件')).toBeVisible();
  const again = await save(page, '匯出 VRM');
  const j = JSON.parse(
    again.bytes.subarray(20, 20 + again.bytes.readUInt32LE(12)).toString('utf8'),
  );
  expect(j.extensions.VRMC_vrm.meta.creditNotation).toBe('required');
  expect(j.extensions.VRMC_springBone.springs.length).toBeGreaterThan(8);

  await page.waitForTimeout(1200);
  await page.reload();
  await ready(page);
  await tab(page, '衣服');
  await expect(button(page, '穿著')).toBeVisible({ timeout: 30_000 });
  await button(page, '穿著').click();
  await expect(button(page, '穿上')).toBeVisible();
  await page.getByRole('button', { name: '從這個瀏覽器刪掉「小夜」' }).click();
  await button(page, '刪掉').click();
  await expect(button(page, '穿上')).toHaveCount(0);
  await tab(page, '頭髮');
  await expect(button(page, '戴著')).toHaveCount(0);
  await ready(page);
  expect(errors).toEqual([]);
});

test('寫實人體：現成的樣子、滑桿、隨機的臉、從照片對臉型、存成 VRM', async ({ page }) => {
  /* 不下載認臉的模型：直接給標準的人的特徵點 */
  const data = 'src/tools/avatar-studio/real/data';
  const { points } = new RealTable(new Uint8Array(readFileSync(`${data}/body.bin`)));
  const spots = JSON.parse(readFileSync(`${data}/landmarks.json`, 'utf8')) as number[][];
  const face = spots.map(([a = 0, b = 0, c = 0, wa = 0, wb = 0]) => {
    const [x, y, z] = [0, 1, 2].map(
      (k) =>
        (points[a * 3 + k] as number) * wa +
        (points[b * 3 + k] as number) * wb +
        (points[c * 3 + k] as number) * (1 - wa - wb),
    ) as [number, number, number];
    return { x: 0.5 + x * 2, y: 3.5 - y * 2, z: -z * 2 };
  });
  await page.addInitScript((f) => {
    (window as unknown as { __avatarFaces: unknown }).__avatarFaces = [f];
  }, face);
  const errors = await open(page);
  await tab(page, '身體');
  await radio(page, '寫實人體');
  const height = page.getByRole('slider', { name: '身高' });
  await expect(height).toHaveAttribute('aria-valuemax', '210');
  await ready(page);
  await button(page, '壯漢').click();
  await expect(height).toHaveAttribute('aria-valuenow', '186');
  await expect(page.getByRole('slider', { name: '胸部大小' })).toHaveCount(0);
  await ready(page);

  await tab(page, '臉');
  await button(page, '隨機一張臉').click();
  await page.getByRole('textbox', { name: '找滑桿' }).fill('鼻子寬');
  const nose = page.getByRole('slider', { name: '鼻子寬窄' });
  await expect(nose).toBeVisible();
  await button(page, '臉回到原本的樣子').click();
  await expect(nose).toHaveAttribute('aria-valuenow', '0');
  await page.getByRole('radio', { name: '濃密' }).click();
  await ready(page);

  await button(page, '從照片對臉型').click();
  const dialog = page.getByRole('dialog', { name: '從照片對臉型' });
  await expect(dialog.getByRole('button', { name: '用這張臉' })).toBeDisabled();
  await dialog.locator('input[type=file]').setInputFiles({
    name: '臉.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAT0lEQVR42u3PQQkAAAgEsItvFCMZxwi+hcEKLNP1WgQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQELgskLYHhMbXTsgAAAABJRU5ErkJggg==',
      'base64',
    ),
  });
  await expect(dialog.getByRole('img', { name: '對出來的臉' })).toHaveAttribute(
    'data-drawn',
    'true',
    { timeout: 20_000 },
  );
  await dialog.getByRole('button', { name: '用這張臉' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(nose).not.toHaveAttribute('aria-valuenow', '0');
  await ready(page);

  await output(page, '3D 檔');
  const { bytes } = await save(page, '匯出 VRM');
  const j = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
  /* CC0 的資料，不用附出處 */
  expect(j.extensions.VRMC_vrm.meta.copyrightInformation ?? '').not.toContain('anime-body');
  expect(j.extensions.VRMC_vrm.expressions.preset.happy.morphTargetBinds.length).toBeGreaterThan(0);

  await page.waitForTimeout(1200);
  await page.reload();
  await ready(page);
  await tab(page, '身體');
  await expect(page.getByRole('slider', { name: '身高' })).toHaveAttribute('aria-valuenow', '186');
  await radio(page, '內建');
  await expect(page.getByText('比例', { exact: true })).toBeVisible();
  await ready(page);
  expect(errors).toEqual([]);
});

test('VRoid 素體：男女、身材、膚色、眼睛、存成 VRM', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '身體');
  await radio(page, 'VRoid 素體');
  const height = page.getByRole('slider', { name: '身高' });
  await expect(height).toHaveAttribute('aria-valuenow', '160');
  await expect(page.getByRole('slider', { name: '胸部' })).toBeVisible();
  await ready(page);
  await radio(page, '男性');
  await expect(height).toHaveAttribute('aria-valuenow', '175');
  await expect(page.getByRole('slider', { name: '胸部' })).toHaveCount(0);
  const shoulder = page.getByRole('slider', { name: '肩寬' });
  await shoulder.focus();
  await page.keyboard.press('ArrowRight');
  await expect(shoulder).toHaveAttribute('aria-valuenow', '101');
  await button(page, '身材回到原本的樣子').click();
  await expect(shoulder).toHaveAttribute('aria-valuenow', '100');
  await ready(page);

  await tab(page, '臉');
  const own = page.getByRole('switch', { name: '用模型原本的顏色' });
  if ((await own.getAttribute('aria-checked')) === 'true') await own.click();
  await page.getByRole('switch', { name: '兩隻眼睛不同顏色' }).click();
  await expect(page.getByText('右眼（上）')).toBeVisible();
  await own.click();
  await expect(page.getByRole('switch', { name: '兩隻眼睛不同顏色' })).toHaveCount(0);
  await ready(page);

  await output(page, '3D 檔');
  const { bytes } = await save(page, '匯出 VRM');
  const j = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
  /* CC0 的資料，不用附出處 */
  expect(j.extensions.VRMC_vrm.meta.copyrightInformation ?? '').not.toContain('anime-body');
  for (const n of ['happy', 'blinkLeft', 'aa', 'lookUp'])
    expect(j.extensions.VRMC_vrm.expressions.preset[n].morphTargetBinds.length, n).toBeGreaterThan(
      0,
    );

  await page.waitForTimeout(1200);
  await page.reload();
  await ready(page);
  await tab(page, '身體');
  await expect(page.getByRole('radio', { name: '男性' })).toBeChecked();
  expect(errors).toEqual([]);
});

test('Siroino 素體：自己的滑桿、換回 VRoid 素體、重新整理還在', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '身體');
  await radio(page, 'Siroino 素體');
  for (const name of ['手臂粗細', '胸部', '腰和軀幹', '臀部', '腿的粗細'])
    await expect(page.getByRole('slider', { name })).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByRole('slider', { name: '胖瘦' })).toHaveCount(0);
  await expect(page.getByRole('radio', { name: '男性' })).toHaveCount(0);
  await ready(page);
  const hip = page.getByRole('slider', { name: '臀部' });
  await hip.focus();
  await page.keyboard.press('Home');
  await expect(hip).toHaveAttribute('aria-valuenow', '-100');
  await ready(page);
  await page.waitForTimeout(1200);
  await page.reload();
  await ready(page);
  await tab(page, '身體');
  await expect(page.getByRole('radio', { name: 'Siroino 素體' })).toBeChecked();
  await expect(hip).toHaveAttribute('aria-valuenow', '-100');
  await radio(page, 'VRoid 素體');
  await expect(page.getByRole('radio', { name: '女性' })).toBeChecked();
  await expect(page.getByRole('slider', { name: '胖瘦' })).toBeVisible();
  await ready(page);
  expect(errors).toEqual([]);
});

test('整頂髮型與整套服裝：分開選、拿掉一塊、換一套、存 VRM、重新整理還在、拿掉', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '頭髮');
  await radio(page, '貓耳雙馬尾');
  await expect(page.getByText('瀏海往上收', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('現在戴的是「貓耳雙馬尾」', { exact: false })).toBeVisible();
  await tab(page, '衣服');
  await radio(page, '禮服洋裝');
  await expect(page.getByText('寬鬆', { exact: true }).first()).toBeVisible({ timeout: 30_000 });
  await radio(page, '黑色長大衣');
  const parts = page.getByRole('group', { name: '要用哪幾塊' });
  await expect(parts.getByRole('button', { name: '褲襪' })).toBeVisible({ timeout: 30_000 });
  /* 內建的整套一次只穿一套 */
  await expect(parts).toHaveCount(1);
  await parts.getByRole('button', { name: '鞋子' }).click();
  await ready(page);

  await output(page, '3D 檔');
  /* 內建的沒有使用條件要看 */
  await expect(page.getByText('載入的髮型與服裝的使用條件')).toHaveCount(0);
  const { bytes } = await save(page, '匯出 VRM');
  const j = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
  expect(j.extensions.VRMC_vrm.meta.creditNotation).not.toBe('required');

  await page.waitForTimeout(1200);
  await page.reload();
  await ready(page);
  await tab(page, '衣服');
  await expect(page.getByRole('radio', { name: '黑色長大衣' })).toBeChecked();
  await expect(parts.getByRole('button', { name: '鞋子' })).toHaveAttribute(
    'aria-pressed',
    'false',
    { timeout: 30_000 },
  );
  await radio(page, '不穿');
  await expect(parts).toHaveCount(0);
  await tab(page, '頭髮');
  await expect(page.getByRole('radio', { name: '貓耳雙馬尾' })).toBeChecked();
  await radio(page, '不用');
  await expect(page.getByText('現在戴的是', { exact: false })).toHaveCount(0);
  await ready(page);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await ready(page);
  await page.waitForTimeout(500);
});
