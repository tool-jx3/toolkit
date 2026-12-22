/** 範例：本站自己寫的虛構的團（團名、劇本、人名都不是真的） */

import { emptyPack, type Pack } from './model';
import type { LinkKind, Role } from './scene/spec';

export interface Sample {
  id: string;
  name: string;
  description: string;
  tags: string[];
  pack: Pack;
}

type Person = [Role, string, string];
const people = (list: Person[]) =>
  list.map(([role, name, pc], i) => ({ id: `c${i + 1}`, role, name, pc, face: null }));
const links = (list: [LinkKind, string][]) =>
  list.map(([kind, text], i) => ({ id: `l${i + 1}`, kind, text }));

function build(change: (p: Pack) => void): Pack {
  const p = structuredClone(emptyPack());
  change(p);
  return p;
}

const LIGHTHOUSE = build((p) => {
  p.name = '鹽霧旅社';
  p.scenario = '第七夜的守燈人';
  p.system = 'CoC 7 版';
  p.look = 'abyss';
  p.cast = people([
    ['KP', '阿燈', ''],
    ['PL', '栗子', '沈月琴'],
    ['PL', '小滿', '高志遠'],
    ['PL', '貓草', '林阿水'],
    ['PL', '十三', '艾達・莫里斯'],
  ]);
  p.links = links([
    ['twitch', 'saltfog_inn'],
    ['youtube', '@saltfog-inn'],
    ['plurk', 'saltfog'],
  ]);
  p.full.opening.line = '泡杯熱茶，檢查一下 SAN 值，我們馬上開始';
  p.full.break.line = '去倒杯水，順便想想誰在說謊';
  p.full.break.count = { ...p.full.break.count, mode: 'minutes', minutes: 10 };
  p.full.ending.line = '燈塔的燈還亮著，下個月同一時間見';
  p.live.play.cams = 5;
  p.topics = [{ label: '現在', text: '第二幕・退潮之後的石階' }];
});

const TAVERN = build((p) => {
  p.name = '三面骰酒館';
  p.scenario = '灰塔底下的債主';
  p.system = 'D&D 5e';
  p.look = 'tome';
  p.cast = people([
    ['GM', '老高', ''],
    ['PL', '米可', '布蘭妲'],
    ['PL', '阿茲', '灰羽'],
    ['PL', '豆沙', '托比・鐵壺'],
  ]);
  p.links = links([
    ['youtube', '@d3tavern'],
    ['discord', 'd3tavern'],
  ]);
  p.full.opening.count = { ...p.full.opening.count, mode: 'clock', at: '20:00' };
  p.full.opening.line = '找張桌子坐下，酒單在牆上';
  p.full.break.line = '長休中，請勿叫醒施法者';
  p.full.ending.line = '帳先記著，下次再算';
  p.live.play = { ...p.live.play, cams: 4, plan: 'side', board: true, cover: true };
  p.topics = [
    { label: '現在', text: '地下二層・賒帳的房間' },
    { label: '目標', text: '找到灰塔的地契' },
  ];
});

const RADIO = build((p) => {
  p.name = '凌晨兩點的電波';
  p.scenario = '第九中繼站沒有回應';
  p.system = '原創規則';
  p.look = 'terminal';
  p.cast = people([
    ['GM', 'K9', ''],
    ['PL', '橘子', '通訊員'],
    ['PL', '阿拓', '工程師'],
  ]);
  p.links = links([
    ['twitch', 'radio_0200'],
    ['x', '@radio_0200'],
  ]);
  p.full.opening.title = '等待連線';
  p.full.opening.line = '請確認你的頻率是 88.7';
  p.full.break.title = '訊號中斷';
  p.full.break.line = '五分鐘後重新連線';
  p.full.break.count = { ...p.full.break.count, mode: 'minutes', minutes: 5 };
  p.full.ending.title = '連線結束';
  p.full.ending.line = '如果你聽得到，請不要回答';
  p.live.play = { ...p.live.play, cams: 3, ratio: 'classic' };
  p.clock = { h12: false, seconds: true, date: false };
});

const CASE = build((p) => {
  p.name = '週三沒有證人';
  p.scenario = '雨傘架上的第八把傘';
  p.system = '推理劇本';
  p.look = 'dossier';
  p.cast = people([
    ['GM', '梅乾', ''],
    ['PL', '阿布', '房東太太'],
    ['PL', '小葵', '夜班警衛'],
    ['PL', '老貝', '郵差'],
    ['PL', '七七', '退休教師'],
    ['PL', '土豆', '實習記者'],
  ]);
  p.links = links([
    ['youtube', '@no-witness-wed'],
    ['threads', '@no_witness_wed'],
  ]);
  p.full.opening.line = '請先不要在聊天室講兇手';
  p.full.break.line = '蒐證中，請勿移動現場';
  p.full.ending.title = '本案偵結';
  p.full.ending.line = '感謝各位證人';
  p.live.play = { ...p.live.play, cams: 6, ratio: 'classic' };
  p.live.talk = { ...p.live.talk, cams: 4, title: '感想會' };
});

export const SAMPLES: readonly Sample[] = [
  {
    id: 'lighthouse',
    name: '鹽霧旅社',
    description: '克蘇魯・KP＋4 PL・深海',
    tags: ['跑團'],
    pack: LIGHTHOUSE,
  },
  {
    id: 'tavern',
    name: '三面骰酒館',
    description: '奇幻冒險・框外鋪滿背景・古書',
    tags: ['跑團'],
    pack: TAVERN,
  },
  {
    id: 'radio',
    name: '凌晨兩點的電波',
    description: '科幻恐怖・3 格 4:3・終端機',
    tags: ['跑團'],
    pack: RADIO,
  },
  {
    id: 'case',
    name: '週三沒有證人',
    description: '推理・6 格鏡頭・調查檔案',
    tags: ['跑團'],
    pack: CASE,
  },
  {
    id: 'empty',
    name: '空白',
    description: '只有場景的標題',
    tags: ['空白'],
    pack: emptyPack(),
  },
];

/** 第一次開頁的內容（範例 1） */
export const firstPack = (): Pack => LIGHTHOUSE;
