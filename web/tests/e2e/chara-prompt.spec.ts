/** 角色提示詞（復原、專案檔、四種圖檔在 docTools.spec.ts） */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'chara-prompt';
test.describe.configure({ timeout: 60_000 });

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const prompt = (page: Page) => page.getByRole('textbox', { name: '提示詞', exact: true });
const shot = (page: Page) => canvasPrint(page, 'chara-canvas');
/** 做了之後預覽會變 */
async function changes(page: Page, act: () => Promise<unknown>): Promise<void> {
  const before = await shot(page);
  await act();
  await expect.poll(() => shot(page)).not.toBe(before);
}

/** 一張單色的圖 */
const plainPng = async (page: Page, color: string): Promise<Buffer> => {
  const url = await page.evaluate((c) => {
    const el = document.createElement('canvas');
    el.width = 120;
    el.height = 160;
    const ctx = el.getContext('2d')!;
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 120, 160);
    return el.toDataURL('image/png');
  }, color);
  return Buffer.from(url.split(',')[1]!, 'base64');
};

test.describe('角色提示詞', () => {
  /* 立體人偶每台電腦畫得不太一樣，設定圖上不放姿勢 */
  visualTests(ID, async (page) => {
    await tab(page, '匯出');
    await changes(page, () => page.getByRole('switch', { name: '姿勢' }).click());
    await tab(page, '現成');
    await page.evaluate(() => document.fonts.ready);
    /* 「已自動儲存（時間）」每次不同 */
    await page
      .getByRole('status')
      .filter({ hasText: '自動儲存' })
      .evaluateAll((list) => {
        for (const e of list as HTMLElement[]) e.style.visibility = 'hidden';
      });
  });

  test('現成角色：分類、搜尋、套用；留下來再拿掉', async ({ page }) => {
    const errors = await openTool(page, ID);
    const ready = page.getByTestId('chara-ready');
    await expect(ready.getByRole('button', { name: '私家偵探' })).toBeVisible();
    await page.getByRole('button', { name: '奇幻', exact: true }).click();
    await expect(ready.getByRole('button', { name: '私家偵探' })).toHaveCount(0);
    await page.getByRole('textbox', { name: '找角色' }).fill('護士帽');
    await expect(ready.getByRole('button').first()).toBeVisible();
    await changes(page, () => ready.getByRole('button', { name: '護理師' }).click());
    await expect(prompt(page)).toHaveValue(/護士帽/);
    await page.getByRole('textbox', { name: '找角色' }).fill('沒有這種東西');
    await expect(page.getByText('找不到。')).toBeVisible();

    await page.getByTestId('chara-keep').click();
    await nextStep(page);
    await changes(page, () => page.getByTestId('chara-roll').click());
    const kept = page.getByTestId('chara-kept');
    await changes(page, () => kept.getByRole('button', { name: '護理師', exact: true }).click());
    await expect(prompt(page)).toHaveValue(/護士帽/);
    await kept.getByRole('button', { name: '拿掉護理師' }).click();
    await expect(kept).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('依性別挑、只拿一部分：頭髮、衣服、姿勢各拿各的', async ({ page }) => {
    const errors = await openTool(page, ID);
    const ready = page.getByTestId('chara-ready');
    const lines = async () => {
      const list = (await prompt(page).inputValue()).split('\n');
      const at = (head: string) => list.find((l) => l.startsWith(head));
      return { hair: at('頭髮'), wear: at('服裝'), pose: at('姿勢') };
    };
    await ready.getByRole('button', { name: '富家千金' }).waitFor();
    await page.getByRole('button', { name: '男性', exact: true }).click();
    await expect(ready.getByRole('button', { name: '富家千金' })).toHaveCount(0);
    await page.getByRole('button', { name: '不分性別', exact: true }).click();
    await page.getByRole('button', { name: '日常穿搭', exact: true }).click();

    const take = page.getByRole('group', { name: '點角色時拿' });
    const a = await lines();
    await take.getByRole('button', { name: '衣服與配件' }).click();
    await changes(page, () => ready.getByRole('button', { name: '逛書店的人' }).click());
    const b = await lines();
    expect([b.hair, b.pose]).toEqual([a.hair, a.pose]);
    expect(b.wear).not.toBe(a.wear);
    await take.getByRole('button', { name: '頭髮與臉' }).click();
    await changes(page, () => ready.getByRole('button', { name: '牛仔外套女孩' }).click());
    const c = await lines();
    expect([c.wear, c.pose]).toEqual([b.wear, b.pose]);
    expect(c.hair).not.toBe(b.hair);
    await take.getByRole('button', { name: '姿勢與場景' }).click();
    await ready.getByRole('button', { name: '逛書店的人' }).click();
    await expect.poll(async () => (await lines()).pose).not.toBe(c.pose);
    expect({ ...(await lines()), pose: c.pose }).toEqual(c);
    expect(errors).toEqual([]);
  });

  test('隨機時不換的留著', async ({ page }) => {
    await openTool(page, ID);
    const lines = async (head: string) =>
      (await prompt(page).inputValue()).split('\n').find((l) => l.startsWith(head));
    const hair = await lines('頭髮');
    const wear = await lines('服裝');
    await page.getByRole('button', { name: '頭髮', exact: true }).click();
    await page.getByRole('button', { name: '衣服', exact: true }).click();
    for (let i = 0; i < 4; i++) {
      await changes(page, () => page.getByTestId('chara-roll').click());
      expect(await lines('頭髮')).toBe(hair);
      expect(await lines('服裝')).toBe(wear);
    }
  });

  test('人物：性別、髮型、表情、異色瞳、種族、自己補的特徵', async ({ page }) => {
    const errors = await openTool(page, ID);
    await tab(page, '人物');
    await changes(page, () => page.getByRole('radio', { name: '男性' }).click());
    await expect(prompt(page)).toHaveValue(/年輕男性/);
    await changes(page, () => page.getByRole('radio', { name: '鮑伯頭' }).click());
    await expect(prompt(page)).toHaveValue(/鮑伯頭/);
    await changes(page, () => page.getByRole('switch', { name: '異色瞳' }).click());
    await expect(prompt(page)).toHaveValue(/右眼.*左眼/);
    await page.getByRole('spinbutton', { name: /身高/ }).fill('168');
    await expect(prompt(page)).toHaveValue(/身高約 168 公分/);
    await page.getByRole('textbox', { name: '還有什麼特徵' }).fill('左手少一根手指');
    await expect(prompt(page)).toHaveValue(/左手少一根手指/);
    await page.getByRole('button', { name: /^種族/ }).click();
    await changes(page, () => page.getByRole('radio', { name: /狐/ }).first().click());
    await expect(prompt(page)).toHaveValue(/狐/);
    expect(errors).toEqual([]);
  });

  test('衣服與配件：換、不穿、花紋、整套換色、加上、拿掉', async ({ page }) => {
    const errors = await openTool(page, ID);
    await tab(page, '衣服');
    await changes(page, () => page.getByRole('radio', { name: '高領毛衣' }).click());
    await expect(prompt(page)).toHaveValue(/高領毛衣/);
    await page.getByRole('combobox', { name: '花紋' }).click();
    await changes(page, () => page.getByRole('option', { name: '直條紋' }).click());
    await page.getByRole('button', { name: /^外套/ }).click();
    await changes(page, () => page.getByRole('radio', { name: '不穿' }).click());
    await expect(prompt(page)).not.toHaveValue(/風衣/);
    await page.getByRole('button', { name: '連身', exact: true }).click();
    await changes(page, () => page.getByRole('radio').nth(2).click());
    await expect(prompt(page)).not.toHaveValue(/高領毛衣/);
    await page.getByRole('button', { name: '整套換色' }).click();
    await changes(page, () => page.getByRole('button', { name: '酒紅', exact: true }).click());

    await tab(page, '配件');
    const worn = page.getByTestId('chara-extras').getByRole('listitem');
    await expect(worn).toHaveCount(2);
    await changes(page, () => page.getByRole('button', { name: '巫師帽' }).click());
    await expect(worn).toHaveCount(3);
    await expect(prompt(page)).toHaveValue(/巫師帽/);
    await changes(page, () => page.getByRole('button', { name: '拿掉紳士帽' }).click());
    await expect(prompt(page)).not.toHaveValue(/紳士帽/);
    expect(errors).toEqual([]);
  });

  test('畫面：畫風、姿勢、要求；三種提示詞、複製', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors = await openTool(page, ID);
    await tab(page, '畫面');
    await page.getByRole('combobox', { name: '畫風' }).click();
    await page.getByRole('option', { name: '水彩' }).first().click();
    await expect(prompt(page)).toHaveValue(/畫風：.*水彩/);
    await page.getByRole('searchbox', { name: '找姿勢' }).fill('立正');
    await page.getByRole('button', { name: '立正' }).first().click();
    await expect(prompt(page)).toHaveValue(/姿勢：立正/);
    await page.getByRole('button', { name: '不指定姿勢' }).click();
    await expect(prompt(page)).not.toHaveValue(/姿勢：/);
    await page.getByRole('button', { name: '其他要求' }).click();
    await page.getByRole('textbox', { name: '還有什麼要求' }).fill('手上拿著燒焦的信');
    await expect(prompt(page)).toHaveValue(/燒焦的信/);
    await page.getByRole('button', { name: '三視圖設定圖' }).click();
    await expect(page.getByText('用固定的站姿，不用挑姿勢')).toBeVisible();
    await page.getByRole('button', { name: '角色設定卡' }).click();
    await expect(prompt(page)).toHaveValue(/每件都畫正面和背面[\s\S]*配色：.*#/);
    await page.getByRole('radio', { name: '標籤' }).click();
    await expect(page.getByRole('textbox', { name: '負面提示詞' })).toHaveValue(/watermark/);
    await page.getByRole('radio', { name: '英文' }).click();
    await expect(prompt(page)).toHaveValue(/trench coat/);
    await page.getByRole('button', { name: '複製提示詞' }).click();
    await expect(page.getByText('已複製到剪貼簿').first()).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await prompt(page).inputValue(),
    );
    expect(errors).toEqual([]);
  });

  test('設定圖上要有什麼、背面是透明的、一次存四張', async ({ page }) => {
    const errors = await openTool(page, ID);
    await tab(page, '匯出');
    await changes(page, () => page.getByRole('switch', { name: '配色' }).click());
    await changes(page, () => page.getByRole('switch', { name: '衣服的背面與細節' }).click());
    await changes(page, () => page.getByRole('switch', { name: '側面' }).click());
    await changes(page, () => page.getByRole('radio', { name: '直式' }).click());
    const zip = await download(page, () =>
      page.getByRole('button', { name: '設定圖、正面、側面、背面（ZIP）' }).click(),
    );
    expect(Object.keys(unzipSync(new Uint8Array(await bytesOf(zip))))).toHaveLength(4);
    await changes(page, () => page.getByRole('radio', { name: '側面', exact: true }).click());
    await changes(page, () => page.getByRole('radio', { name: '背面', exact: true }).click());
    const corner = await page.getByTestId('chara-canvas').evaluate((el) => {
      const c = el as HTMLCanvasElement;
      return c.getContext('2d')!.getImageData(3, 3, 1, 1).data[3];
    });
    expect(corner).toBe(0);
    expect(errors).toEqual([]);
  });

  test('參考圖：分類放進來、標籤、裁一塊、混搭、拼成一張、打包；重新整理還在', async ({ page }) => {
    const errors = await openTool(page, ID);
    await tab(page, '參考');
    const kinds = page.getByRole('group', { name: '參考圖的分類' });
    const refs = page.getByTestId('chara-refs');
    for (const [kind, name] of [
      ['角色', '調查員'],
      ['服裝', '黑色大衣'],
    ] as const) {
      await kinds.getByRole('button', { name: kind }).click();
      await page
        .getByRole('group', { name: `放進${kind}` })
        .locator('input[type=file]')
        .setInputFiles({
          name: `${name}.png`,
          mimeType: 'image/png',
          buffer: await plainPng(page, kind === '角色' ? '#aa3344' : '#223355'),
        });
      await refs.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    }
    await expect(prompt(page)).toHaveValue(/第 1 張（角色）[\s\S]*第 2 張（服裝）/);
    await expect(prompt(page)).not.toHaveValue(/風衣/);
    await page.getByRole('button', { name: '用人偶當姿勢' }).click();
    await page.getByRole('button', { name: '把這些圖合成一張出場圖' }).click();
    await expect(prompt(page)).toHaveValue(/單人出場圖[\s\S]*第 3 張（姿勢）/);

    const zip = await download(page, () =>
      page.getByRole('button', { name: '下載編好號的圖和提示詞（ZIP）' }).click(),
    );
    expect(Object.keys(unzipSync(new Uint8Array(await bytesOf(zip)))).sort()).toEqual([
      '1-角色.png',
      '2-服裝.png',
      '3-姿勢.png',
      '提示詞.txt',
    ]);

    await refs.getByRole('button', { name: '編輯黑色大衣' }).click();
    await page.getByRole('textbox', { name: '標籤' }).fill('冬天 正式');
    await page.getByRole('textbox', { name: '重點' }).fill('只要外套');
    await page.getByRole('button', { name: '從這張裁一塊出來' }).click();
    await page.getByRole('spinbutton', { name: '寬' }).fill('40');
    await page.getByRole('spinbutton', { name: '寬' }).press('Tab');
    await page.getByRole('button', { name: '變成新的一張' }).click();
    await expect(refs.getByRole('listitem')).toHaveCount(2);
    await expect(prompt(page)).toHaveValue(/重點：只要外套/);
    await page.getByRole('textbox', { name: '找參考圖' }).fill('冬天');
    await expect(refs.getByRole('listitem')).toHaveCount(2);
    await kinds.getByRole('button', { name: '全部' }).click();
    await expect(refs.getByRole('listitem')).toHaveCount(2);
    await page.getByRole('textbox', { name: '找參考圖' }).fill('');
    await expect(refs.getByRole('listitem')).toHaveCount(3);

    await changes(page, () => page.getByRole('radio', { name: '正面', exact: true }).click());
    await changes(page, () => page.getByRole('radio', { name: '參考圖', exact: true }).click());
    await page.getByRole('radio', { name: '拼成一張' }).click();
    await expect(prompt(page)).toHaveValue(/一張拼圖，裡面有 3 格/);

    await nextStep(page);
    await expect(page.getByText(/已自動儲存/)).toBeVisible();
    await page.reload();
    await tab(page, '參考');
    await expect(refs.getByRole('listitem')).toHaveCount(3);
    await page.getByRole('button', { name: '不用服裝的圖' }).click();
    await expect(prompt(page)).toHaveValue(/2 號（姿勢）/);
    expect(errors).toEqual([]);
  });

  test('設定卡的版型和個人資料；拆圖提示詞', async ({ page }) => {
    const errors = await openTool(page, ID);
    await tab(page, '人物');
    await page.getByRole('button', { name: /^個人資料/ }).click();
    await page.getByRole('button', { name: '＋職業' }).click();
    await page.getByRole('textbox', { name: '職業', exact: true }).fill('鐘錶匠');
    await page.getByRole('button', { name: '角色設定卡' }).click();
    const layouts = page.getByRole('group', { name: '設定卡的版型' });
    await changes(page, () => layouts.getByRole('button', { name: '經典設定表' }).click());
    await expect(prompt(page)).toHaveValue(/個人資料欄：.*職業 鐘錶匠/);
    await changes(page, () => layouts.getByRole('button', { name: '攝影棚四格' }).click());
    await changes(page, () => layouts.getByRole('button', { name: '白底並排' }).click());
    await expect(prompt(page)).toHaveValue(/16:9/);
    await tab(page, '匯出');
    await expect(page.getByRole('switch', { name: '配色' })).toHaveCount(0);
    await tab(page, '參考');
    await page.getByRole('button', { name: /^請 AI 把一張圖拆開/ }).click();
    await page
      .getByRole('group', { name: '要拆出什麼' })
      .getByRole('button', { name: '鞋子' })
      .click();
    await expect(page.getByRole('textbox', { name: '拆圖提示詞' })).toHaveValue(/只把鞋子/);
    expect(errors).toEqual([]);
  });

  test('和人物姿勢參考互相送姿勢', async ({ page, context }) => {
    await openTool(page, ID);
    await tab(page, '畫面');
    const [doll] = await Promise.all([
      context.waitForEvent('page'),
      page.getByTestId('chara-to-pose').click(),
    ]);
    await expect(doll.getByText('收到姿勢了').first()).toBeVisible({ timeout: 20_000 });
    await doll.getByRole('searchbox', { name: '找姿勢' }).fill('雙手叉腰');
    await doll.getByRole('button', { name: '雙手叉腰' }).first().click();
    await doll.getByRole('tab', { name: '匯出', exact: true }).click();
    await doll.getByRole('radio', { name: '提示詞' }).click();
    await expect(doll.getByRole('textbox', { name: '角色的樣子' })).toHaveValue(/風衣/);
    await nextStep(doll);
    const [back] = await Promise.all([
      context.waitForEvent('page'),
      doll.getByTestId('pose-to-chara').click(),
    ]);
    await expect(back.getByText('收到姿勢了').first()).toBeVisible({ timeout: 20_000 });
    await expect(prompt(back)).toHaveValue(/姿勢：雙手叉腰/);
    await back.getByRole('button', { name: '不用了' }).click();
    await expect(prompt(back)).toHaveValue(/姿勢：三七步/);
  });
});
