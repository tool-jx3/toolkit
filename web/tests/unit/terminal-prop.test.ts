/** 復古終端機：上鎖、登入、玩家的檔案裡看不到密碼、畫面圖片、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import { openSealed } from '@/core/interactive/seal';
import { normalizeInput, type TermData } from '@/tools/terminal-prop/engine';
import { buildConfig, buildHtml, screenPicture } from '@/tools/terminal-prop/exportHtml';
import {
  cleanFolder,
  initialDoc,
  newCommand,
  newFile,
  normalize,
  problems,
} from '@/tools/terminal-prop/model';

it('打的字：全形半形、大小寫、多餘的空白不分', () => {
  expect(normalizeInput('  Ｏｐｅｎ　　DOOR ')).toBe('open door');
  expect(cleanFolder(' /人事 / 2024//../')).toBe('人事/2024');
});

describe('上鎖', () => {
  it('沒有密碼的直接放、有密碼的加密，密碼寫法不分', async () => {
    const { data } = await buildConfig(initialDoc(), { iterations: 10 });
    const [open, locked] = data!.files;
    expect(open).toMatchObject({ name: '1102.txt', folder: '觀測日誌', lock: null });
    expect(locked!.body).toBe('');
    expect(await openSealed(normalizeInput(' 四樓 '), locked!.lock!)).toContain('我要把窗戶關');
    expect(await openSealed('三樓', locked!.lock!)).toBeNull();
    expect(data!.commands[0]!.names).toEqual(['關閉觀測窗', 'close window']);
  });
  it('有登入密碼時整份內容都加密，裡面上鎖的還要再解一次', async () => {
    const d = { ...initialDoc(), password: 'North', passwordHint: '方位' };
    const cfg = await buildConfig(d, { iterations: 10 });
    expect(cfg.data).toBeNull();
    const data = JSON.parse((await openSealed('north', cfg.login!.lock))!) as TermData;
    expect(data.files).toHaveLength(3);
    expect(data.files[1]!.lock).not.toBeNull();
  });
  it('玩家的 HTML 裡沒有密碼；上鎖的內容看不到', async () => {
    const d = initialDoc();
    d.files[1]!.password = '通關密語甲';
    const open = (await buildHtml(d)).standalone;
    expect(open).not.toContain('通關密語甲');
    expect(open).not.toContain('我要把窗戶關');
    expect(open).toContain('值班表.txt');
    d.password = '登入密語乙';
    const closed = (await buildHtml(d)).standalone;
    for (const t of ['登入密語乙', '值班表.txt', '關於上個月']) expect(closed).not.toContain(t);
  });
  it('不列出的指令：說明裡沒有，但是能用', async () => {
    const d = initialDoc();
    d.commands = [newCommand({ names: '打開閘門\n開門', listed: false, body: '開了' })];
    const { data } = await buildConfig(d, { iterations: 10 });
    expect(data!.commands[0]).toMatchObject({
      shown: '',
      names: ['打開閘門', '開門'],
      body: '開了',
    });
  });
});

it('會提醒玩家打不開的檔案', () => {
  const d = initialDoc();
  expect(problems(d)).toEqual([]);
  d.files.push(
    newFile({ folder: '觀測日誌/', name: '1102.TXT' }),
    newFile({ name: ' ' }),
    newFile({ name: 'a/b' }),
  );
  d.commands.push(newCommand());
  expect(problems(d)).toHaveLength(4);
});

it('畫面圖片：長的內容會變高，字都在', () => {
  const d = initialDoc();
  const item = { title: '1.txt', echo: '打開 1.txt', body: '第一行\n\n第三行' };
  const a = screenPicture(d, item);
  const b = screenPicture(d, { ...item, body: '很長的一行字。'.repeat(80) });
  expect(b.height).toBeGreaterThan(a.height);
  const texts = JSON.stringify(a.items);
  for (const t of ['第一行', '第三行', '1.txt', d.title]) expect(texts).toContain(t);
});

it('讀回壞資料；清單可以是空的', () => {
  expect(normalize(null).files).toHaveLength(3);
  const d = normalize({ files: [], mails: 3, commands: [{ id: 'a' }, { id: 'a' }], speed: -5 });
  expect(d.files).toEqual([]);
  expect(d.mails).toHaveLength(1);
  expect(new Set(d.commands.map((c) => c.id)).size).toBe(2);
  expect(d.speed).toBe(0);
  const good = initialDoc();
  expect(normalize(JSON.parse(JSON.stringify(good)))).toEqual(good);
});
