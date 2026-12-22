/**
 * 直播畫面包：內容的整理、每個場景的資料、OBS 場景群組的結構（這個環境沒有 OBS，用這些測試鎖住；規格 3.4、第 5 節）。
 */
import { describe, expect, it } from 'vitest';
import {
  hookupBox,
  hookupUrl,
  packCollection,
  sceneFile,
  scenePageUrl,
  sceneUrl,
} from '@/tools/stream-pack/exporting';
import {
  emptyPack,
  enabledScenes,
  hasOwnImages,
  normalizePack,
  type Pack,
  packImageIds,
  sceneImages,
  specOf,
} from '@/tools/stream-pack/model';
import { desktopSystem, folderPath, localFile, stableUuid } from '@/tools/stream-pack/obs';
import { firstPack, SAMPLES } from '@/tools/stream-pack/samples';
import { addressHash, readAddress } from '@/tools/stream-pack/scene/address';
import { SCENE_IDS } from '@/tools/stream-pack/scene/spec';
import { S } from '@/tools/stream-pack/strings';

const PAGE = 'https://tool-jx3.github.io/toolkit/tools/stream-pack/scene.html';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const pack = (change: (p: Pack) => void = () => undefined): Pack => {
  const p = structuredClone(firstPack());
  change(p);
  return p;
};

type Json = ReturnType<typeof packCollection>;
const scenesOf = (c: Json) => c.sources.filter((s) => s.id === 'scene') as SceneSource[];
const inputsOf = (c: Json) => c.sources.filter((s) => s.id === 'browser_source') as Input[];
interface Input {
  name: string;
  uuid: string;
  settings: {
    is_local_file: boolean;
    url?: string;
    local_file?: string;
    width: number;
    height: number;
    css: string;
    restart_when_active: boolean;
    shutdown: boolean;
    fps_custom: boolean;
    reroute_audio: boolean;
  };
}
interface SceneSource {
  name: string;
  uuid: string;
  settings: {
    id_counter: number;
    custom_size: boolean;
    items: {
      name: string;
      source_uuid: string;
      id: number;
      visible: boolean;
      locked: boolean;
      pos: { x: number; y: number };
      scale: { x: number; y: number };
      align: number;
    }[];
  };
}

describe('場景群組的結構', () => {
  it('每個勾選的場景一個、順序相同、每個項目用 uuid 與名稱都找得到來源', () => {
    const c = packCollection(pack(), null, PAGE);
    const scenes = scenesOf(c);
    const inputs = inputsOf(c);
    expect(c.sources).toHaveLength(scenes.length + inputs.length);
    expect(scenes.map((s) => s.name)).toEqual(['開場', '休息', '結尾', '跑團中', '雜談']);
    expect(c.scene_order).toEqual(scenes.map((s) => ({ name: s.name })));
    expect(c.current_scene).toBe('開場');
    expect(c.current_program_scene).toBe('開場');
    expect(c.name).toBe('鹽霧旅社 直播畫面包');
    /* 名稱與 uuid 整份不重複（OBS 的來源與場景共用一個名稱空間） */
    const all = c.sources as { name: string; uuid: string }[];
    expect(new Set(all.map((s) => s.name)).size).toBe(all.length);
    expect(new Set(all.map((s) => s.uuid)).size).toBe(all.length);
    for (const s of all) expect(s.uuid).toMatch(UUID);
    const byUuid = new Map(inputs.map((s) => [s.uuid, s]));
    for (const s of scenes) {
      expect(s.settings.custom_size).toBe(false);
      expect(s.settings.id_counter).toBe(s.settings.items.length);
      s.settings.items.forEach((item, i) => {
        expect(byUuid.get(item.source_uuid)?.name).toBe(item.name);
        expect(item.id).toBe(i + 1);
        expect(item).toMatchObject({
          visible: true,
          locked: i === 0,
          align: 5,
          scale: { x: 1, y: 1 },
        });
      });
    }
  });

  it('OBS 讀檔要的欄位與型別', () => {
    const c = packCollection(pack(), null, PAGE);
    expect(c).toMatchObject({
      resolution: { x: 1920, y: 1080 },
      transition_duration: 300,
      groups: [],
      transitions: [],
      quick_transitions: [],
      saved_projectors: [],
      preview_locked: false,
      scaling_enabled: false,
    });
    /* 沒有 version：OBS 31 起照 resolution 換算到使用者的畫布 */
    expect(c).not.toHaveProperty('version');
    for (const s of c.sources as Record<string, unknown>[]) {
      expect(s.versioned_id).toBe(s.id);
      expect(typeof s.mixers).toBe('number');
      expect(s).toMatchObject({
        enabled: true,
        muted: false,
        flags: 0,
        volume: 1,
        balance: 0.5,
        sync: 0,
        hotkeys: {},
        private_settings: {},
      });
    }
    for (const s of inputsOf(c)) {
      expect(s.settings).toMatchObject({
        is_local_file: false,
        width: 1920,
        height: 1080,
        restart_when_active: true,
        shutdown: false,
        fps_custom: false,
        reroute_audio: false,
      });
      expect(s.settings).not.toHaveProperty('local_file');
      expect(s.settings.url).toMatch(/^https:\/\/tool-jx3\.github\.io\/toolkit\/.*scene\.html#1\./);
    }
    /* 純 JSON：來回之後相同（沒有 undefined） */
    expect(JSON.parse(JSON.stringify(c))).toEqual(c);
    expect(JSON.stringify(packCollection(pack(), null, PAGE))).toBe(JSON.stringify(c));
  });

  it('只勾兩個場景；網址就是那個場景的資料', () => {
    const p = pack((d) => {
      d.on = { opening: false, break: true, ending: false, play: true, talk: false };
      d.name = '';
    });
    const c = packCollection(p, null, PAGE);
    expect(c.scene_order).toEqual([{ name: '休息' }, { name: '跑團中' }]);
    expect(c.current_scene).toBe('休息');
    expect(c.name).toBe('直播畫面包');
    const url = inputsOf(c)[1].settings.url ?? '';
    const read = readAddress(url.slice(url.indexOf('#')));
    expect(read).toEqual({ ok: true, spec: specOf(p, 'play') });
  });

  it('離線包：用本機檔案；沒填資料夾時是「./檔名」', () => {
    const files = (folder: string) =>
      inputsOf(packCollection(pack(), folder, PAGE)).map((s) => s.settings);
    expect(files('').map((s) => s.local_file)).toEqual([
      './1-opening.html',
      './2-break.html',
      './3-ending.html',
      './4-play.html',
      './5-talk.html',
    ]);
    for (const s of files('C:/直播/畫面包')) {
      expect(s.is_local_file).toBe(true);
      expect(s.local_file).toMatch(/^C:\/直播\/畫面包\/\d-\w+\.html$/);
      expect(s).not.toHaveProperty('url');
    }
  });

  it('stableUuid：同名同一個、不同名不同', () => {
    expect(stableUuid('a')).toBe(stableUuid('a'));
    expect(new Set(Array.from({ length: 500 }, (_, i) => stableUuid(`s${i}`))).size).toBe(500);
  });
});

describe('接上聊天視窗與通話立繪', () => {
  const ROOM = 'https://ccfolia.com/rooms/Abc_123-x';
  const VOICE = 'https://streamkit.discord.com/overlay/voice/111/222?icon=true';
  const linked = (change: (p: Pack) => void = () => undefined) =>
    pack((p) => {
      p.chat = { url: `${ROOM}/chat?x=1`, css: '.chat{}', play: true, talk: true };
      p.voice = { url: VOICE, css: '.voice{}', play: true, talk: false };
      change(p);
    });

  it('多出的來源：網址、CSS、大小、位置（照畫面的版面），疊在畫面上面', () => {
    const p = linked();
    const c = packCollection(p, null, PAGE);
    const play = scenesOf(c).find((s) => s.name === '跑團中');
    expect(play?.settings.items.map((i) => i.name)).toEqual([
      '跑團中・畫面',
      'Discord 通話立繪',
      'CCFOLIA 聊天視窗（跑團中）',
    ]);
    const chat = inputsOf(c).find((s) => s.name === 'CCFOLIA 聊天視窗（跑團中）');
    const box = hookupBox(p, 'chat', 'play');
    expect(chat?.settings).toMatchObject({
      url: `${ROOM}/chat`,
      css: '.chat{}',
      width: box?.w,
      height: box?.h,
      restart_when_active: false,
    });
    expect(play?.settings.items[2].pos).toEqual({ x: box?.x, y: box?.y });
    const voice = inputsOf(c).find((s) => s.name === 'Discord 通話立繪');
    expect(voice?.settings).toMatchObject({ url: VOICE, css: '.voice{}' });
    const talk = scenesOf(c).find((s) => s.name === '雜談');
    expect(talk?.settings.items.map((i) => i.name)).toEqual([
      '雜談・畫面',
      'CCFOLIA 聊天視窗（雜談）',
    ]);
  });

  it('兩個場景的聊天區一樣大時共用一個來源', () => {
    const c = packCollection(
      linked((p) => {
        p.topics = [];
      }),
      null,
      PAGE,
    );
    const chats = inputsOf(c).filter((s) => s.name.startsWith('CCFOLIA'));
    expect(chats.map((s) => s.name)).toEqual(['CCFOLIA 聊天視窗']);
    const using = scenesOf(c).filter((s) =>
      s.settings.items.some((i) => i.source_uuid === chats[0].uuid),
    );
    expect(using.map((s) => s.name)).toEqual(['跑團中', '雜談']);
  });

  it('關掉聊天區、沒有鏡頭、網址看不懂時不放', () => {
    const names = (p: Pack) => inputsOf(packCollection(p, null, PAGE)).map((s) => s.name);
    expect(
      names(
        linked((p) => {
          p.live.play.chat = false;
          p.live.play.cams = 0;
        }),
      ).filter((n) => !n.endsWith('畫面')),
    ).toEqual(['CCFOLIA 聊天視窗']);
    expect(
      names(
        linked((p) => {
          p.chat.url = 'https://example.com/';
          p.voice.url = 'https://evil.example/overlay/voice/1/2';
        }),
      ).filter((n) => !n.endsWith('畫面')),
    ).toEqual([]);
    expect(hookupUrl('voice', { url: ` ${VOICE} `, css: '', play: true, talk: true })).toBe(VOICE);
  });

  it('房間網址、CSS、資料夾不會出現在畫面的網址裡', () => {
    const p = linked((d) => {
      d.folder = 'C:\\秘密';
    });
    const bare = pack();
    for (const id of SCENE_IDS)
      expect(addressHash(specOf(p, id))).toBe(addressHash(specOf(bare, id)));
  });
});

describe('內容的整理', () => {
  it('壞的資料補齊；整理過的再整理一次不變；範例都是整理好的', () => {
    expect(normalizePack(null)).toEqual(emptyPack());
    expect(normalizePack([1])).toEqual(emptyPack());
    const odd = normalizePack({
      name: 5,
      cast: [{ id: 'a', role: 'x' }, { id: 'a' }, 7],
      on: { opening: false, break: false, ending: false, play: false, talk: false },
      full: {
        opening: { count: { mode: 'clock', at: '7:5' } },
        ending: { count: { mode: 'minutes' } },
      },
      live: { play: { cams: 99 } },
      font: { source: 'google', family: '沒有這個字型' },
      photo: { id: '../x' },
      shade: 500,
      folder: 'a\nb',
    });
    expect(normalizePack(odd)).toEqual(odd);
    expect(new Set(odd.cast.map((c) => c.id)).size).toBe(3);
    expect(enabledScenes(odd)).toEqual(['opening']);
    expect(odd.full.opening.count).toMatchObject({ mode: 'clock', at: '07:05' });
    expect(odd.full.ending.count.mode).toBe('off');
    expect(odd.live.play.cams).toBe(6);
    expect([odd.font.family, odd.photo, odd.shade, odd.folder]).toEqual(['', null, 90, 'a b']);
    for (const s of SAMPLES) expect(normalizePack(s.pack), s.id).toEqual(s.pack);
  });

  it('打字途中的空白留著，畫面的資料去掉', () => {
    const p = normalizePack({ ...emptyPack(), name: '鹽霧 ', cast: [{ id: 'q', name: ' ' }] });
    expect(p.name).toBe('鹽霧 ');
    expect(specOf(p, 'opening').name).toBe('鹽霧');
    expect(specOf(p, 'opening').cast).toEqual([]);
  });

  it('每個場景只帶看得到的資料', () => {
    const p = pack();
    expect(specOf(p, 'break').cast).toEqual([]);
    expect(specOf(p, 'opening').cast).toHaveLength(5);
    expect(specOf(p, 'talk').cast).toHaveLength(2);
    expect(specOf(p, 'play').topics).toHaveLength(1);
    expect(specOf(p, 'talk')).toMatchObject({ topics: [], title: '雜談' });
    expect(specOf(p, 'ending').count.mode).toBe('off');
    expect(
      specOf(
        pack((d) => (d.font = { source: 'google', family: 'Iansui', weight: 900 })),
        'play',
      ).font,
    ).toEqual({
      family: 'Iansui',
      weight: 400,
      web: true,
    });
  });

  it('自己的圖：id、頭像和名單對齊、只有頭像也算', () => {
    const face = { id: 'a1', name: 'x.png', width: 10, height: 10 };
    const p = pack((d) => {
      d.cast.unshift({ id: 'blank', role: 'PL', name: ' ', pc: '', face: null });
      d.cast[2].face = face;
    });
    expect(hasOwnImages(pack())).toBe(false);
    expect(hasOwnImages(p)).toBe(true);
    expect(packImageIds(p)).toEqual(['a1']);
    const images = sceneImages(p, 'opening', (id) => `u:${id}`);
    expect(images.faces?.[1]).toBe('u:a1');
    expect(specOf(p, 'opening').cast[1].name).toBe('栗子');
  });
});

describe('網址與資料夾', () => {
  it('畫面頁的網址在工具頁旁邊，去掉 ? 與 #', () => {
    expect(scenePageUrl('https://tool-jx3.github.io/toolkit/tools/stream-pack/?a=1#x')).toBe(PAGE);
    expect(scenePageUrl('http://127.0.0.1:8123/next/stream-pack/index.html')).toBe(
      'http://127.0.0.1:8123/next/stream-pack/scene.html',
    );
    expect(sceneUrl(pack(), 'opening', PAGE)).toMatch(/scene\.html#1\.[\w-]+$/);
  });

  it('desktopSystem：電腦的三種系統；手機、平板、看不出來時 null', () => {
    const at = (platform: string, userAgent = '', maxTouchPoints = 0, hint?: string) =>
      desktopSystem({
        platform,
        userAgent,
        maxTouchPoints,
        userAgentData: hint === undefined ? undefined : { platform: hint },
      });
    expect(at('Win32')).toBe('windows');
    expect(at('MacIntel')).toBe('macos');
    expect(at('Linux x86_64')).toBe('linux');
    expect(at('Win32', '', 0, 'macOS')).toBe('macos');
    /* iPadOS 自稱 MacIntel；Android 的 platform 也是 Linux */
    expect(at('MacIntel', '', 5)).toBeNull();
    expect(at('Linux armv8l', 'Mozilla/5.0 (Linux; Android 16)')).toBeNull();
    expect(at('iPhone')).toBeNull();
    expect(at('')).toBeNull();
  });

  it('說明.txt：分系統寫、填過資料夾、有接上的網址時提醒', () => {
    const facts = { fontsMissing: false, folder: '', hookup: false };
    const plain = S.offline.readme(facts);
    expect(plain).toContain('macOS、Linux 會跳出「檔案遺失」視窗：按「搜尋目錄…」');
    expect(plain).toContain('Windows 不用');
    expect(plain).not.toContain('房間');
    expect(plain.split('\r\n').length).toBe(plain.split('\n').length);
    const placed = S.offline.readme({ ...facts, folder: '/Users/kp/包', hookup: true });
    expect(placed).toContain('解壓縮到「/Users/kp/包」');
    expect(placed).toContain('要把這包給別人時，先清掉網址再匯出');
  });

  it('folderPath', () => {
    expect(folderPath('')).toBe('');
    expect(folderPath('  ')).toBe('');
    expect(folderPath('"C:\\直播\\畫面包\\"')).toBe('C:/直播/畫面包');
    expect(folderPath('d:/obs')).toBe('d:/obs');
    expect(folderPath('\\\\nas\\obs')).toBe('//nas/obs');
    expect(folderPath('/Users/a/obs/')).toBe('/Users/a/obs');
    expect(folderPath('/')).toBe('/');
    expect(folderPath('畫面包')).toBeNull();
    expect(localFile('', sceneFile('talk'))).toBe('./5-talk.html');
  });
});
