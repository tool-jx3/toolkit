/**
 * 第一次打開時的範例：本站自己寫的短劇本《末班纜車》，順便示範每一種功能。
 */
import { arrange, newNode } from './flow';
import {
  type CalloutKind,
  type CardKind,
  DEFAULT_CHANNELS,
  type Doc,
  type FlowEdge,
  newId,
  newPage,
  type Scenario,
  type Speaker,
} from './model';

type Inline = string | Doc;
const t = (text: string, ...marks: NonNullable<Doc['marks']>): Doc => ({
  type: 'text',
  text,
  ...(marks.length ? { marks } : {}),
});
const inline = (xs: Inline[]): Doc[] => xs.map((x) => (typeof x === 'string' ? t(x) : x));
const p = (...xs: Inline[]): Doc => ({ type: 'paragraph', content: inline(xs) });
const h = (level: number, text: string): Doc => ({
  type: 'heading',
  attrs: { level },
  content: [t(text)],
});
const list = (type: 'bulletList' | 'orderedList', ...items: Inline[][]): Doc => ({
  type,
  content: items.map((i) => ({ type: 'listItem', content: [p(...i)] })),
});
const callout = (kind: CalloutKind, title: string, ...content: Doc[]): Doc => ({
  type: 'callout',
  attrs: { kind, title, folded: false },
  content,
});
const doc = (...content: Doc[]): Doc => ({ type: 'doc', content });

const bold = { type: 'bold' };
const tint = (color: string) => ({ type: 'tint', attrs: { color } });
const marker = (color: string) => ({ type: 'marker', attrs: { color } });
const ruby = (rt: string) => ({ type: 'ruby', attrs: { rt } });

export function sampleScenario(): Scenario {
  const pages = [
    ['先讀這裡', 0],
    ['真相與人物', 1],
    ['山下的車站', 0],
    ['車廂裡', 0],
    ['檢查控制箱', 1],
    ['和車掌說話', 1],
    ['停在半空', 0],
    ['結局：抵達山頂', 0],
    ['結局：回到山下', 0],
  ].map(([title, depth]) => newPage(title as string, depth as number));
  const [readme, truth, station, car, box, talk, stop, top, down] = pages;
  const link = (page: { id: string; title: string }, text = page.title) =>
    t(text, { type: 'pageLink', attrs: { page: page.id } });

  const speakers: Speaker[] = [
    { id: newId('k'), name: '車掌・何敏', tint: 'blue', image: null, avatar: '' },
    { id: newId('k'), name: '廣播', tint: 'orange', image: null, avatar: '' },
  ];
  const [he, radio] = speakers;
  const card = (
    kind: CardKind,
    title: string,
    speaker: string,
    channel: string,
    ...content: Doc[]
  ): Doc => ({
    type: 'sendCard',
    attrs: { id: newId('d'), kind, title, speaker, channel },
    content,
  });

  const docs: Record<string, Doc> = {
    [readme.id]: doc(
      p('這是一份短短的範例劇本，也是這個工具的示範。看過之後可以整份刪掉，或直接改成自己的。'),
      list(
        'bulletList',
        ['左邊是', t('頁', bold), '：一個場景一頁，可以往裡縮成階層，用拖曳或 ⋯ 選單搬動。'],
        ['有顏色、有送出按鈕的框是', t('卡片', bold), '：要唸給玩家聽的描寫、NPC 的台詞、情報。'],
        ['打開右上角的', t('主持模式', bold), '，按一下卡片就複製，或直接送到 Discord。'],
        ['有底線的字可以連到別頁，例如 ', link(station), '。'],
      ),
      callout('tip', '寫劇本時', p('選取一段文字，再按工具列的「卡片」，那一段就變成卡片。')),
    ),
    [truth.id]: doc(
      callout(
        'gm',
        '真相',
        p(
          '纜車在三十年前的',
          t('同一天', marker('yellow')),
          '停在半空，最後一班的車掌',
          t('何敏', tint('blue')),
          '沒有回來。她一直在等人把控制箱裡的那張車票交還給她。',
        ),
      ),
      h(2, '登場人物'),
      {
        type: 'table',
        content: [
          ['名字', '身分', '怎麼演'],
          ['何敏', '車掌，二十四歲', '說話客氣，提到時間就會停頓'],
          ['廣播', '山頂站的聲音', '沒有感情，句子很短'],
        ].map((row, r) => ({
          type: 'tableRow',
          content: row.map((c) => ({
            type: r ? 'tableCell' : 'tableHeader',
            content: [p(c)],
          })),
        })),
      },
    ),
    [station.id]: doc(
      p('玩家在末班車發車前五分鐘抵達。先唸描寫，等大家自我介紹完再讓車掌出場。'),
      card(
        'desc',
        '月台',
        '',
        'main',
        p('月台上只剩一盞燈還亮著。'),
        p(
          '纜車停在軌道邊，門開著，車廂裡的座椅鋪著',
          t('褪色', ruby('ㄊㄨㄟˋ ㄙㄜˋ')),
          '的紅色絨布。',
        ),
      ),
      card('line', '招呼', he.id, 'main', p('「末班車要開了。各位，請往裡面坐。」')),
      callout(
        'check',
        '觀察',
        p('成功：車掌的制服是三十年前的款式。把下面的情報送到「情報」分頁。'),
      ),
      card(
        'info',
        '車掌的制服',
        '',
        'info',
        list(
          'bulletList',
          ['胸前的名牌寫著「何敏」'],
          ['領口的徽章是舊公司的標誌，公司早就換了名字'],
        ),
      ),
      p('全員上車後進入 ', link(car), '。'),
    ),
    [car.id]: doc(
      card(
        'desc',
        '出發',
        '',
        'main',
        p('車門關上，山下的燈火慢慢變小。'),
        p('大約十分鐘後，車廂輕輕晃了一下。'),
      ),
      card('line', '廣播', radio.id, 'main', p('「本列車即將停車。請勿離開座位。」')),
      p(
        '讓玩家自由行動：',
        link(box),
        '，或 ',
        link(talk),
        '。兩邊都做完，或時間超過三十分鐘就到 ',
        link(stop),
        '。',
      ),
    ),
    [box.id]: doc(
      p('控制箱在車廂前端，沒有上鎖，但是卡住了。'),
      card('cmd', '力量檢定', '', 'main', p('CCB<=50 【力量】')),
      card(
        'info',
        '一張舊車票',
        '',
        'info',
        p('箱子裡夾著一張車票，日期是三十年前的今天。背面用鉛筆寫著：「到了山頂再還我。」'),
      ),
    ),
    [talk.id]: doc(
      card(
        'line',
        '問她在等誰',
        he.id,
        'main',
        p('「我嗎？我在等……一位客人。他把票忘在我這裡了。」'),
      ),
      card(
        'secret',
        '只給發現車票的人',
        he.id,
        'main',
        p('她看著你的手，沒有說話。你知道她認得那張票。'),
      ),
    ),
    [stop.id]: doc(
      card(
        'desc',
        '停車',
        '',
        'main',
        p('燈熄了。車廂停在半空，腳下什麼都看不見。'),
        p('只有車掌的手電筒還亮著，照著你們每一個人的臉。'),
      ),
      p('把車票還給她 → ', link(top), '。沒有還，或根本沒找到 → ', link(down), '。'),
    ),
    [top.id]: doc(
      card('line', '收下車票', he.id, 'main', p('「謝謝。這一班，總算可以收班了。」')),
      card('desc', '山頂', '', 'main', p('門開的時候，天已經亮了。駕駛座上只放著一頂車掌的帽子。')),
    ),
    [down.id]: doc(
      card('line', '廣播', radio.id, 'main', p('「本列車折返。感謝您的搭乘。」')),
      card('desc', '月台', '', 'main', p('你們回到山下的月台。牆上的時鐘，停在發車前五分鐘。')),
    ),
  };

  const node = (page: { id: string }, extra: object) => ({
    ...newNode({ x: 0, y: 0 }, page.id),
    ...extra,
  });
  const nodes = [
    node(station, { shape: 'round', tint: 'blue' }),
    node(car, { shape: 'diamond', tint: 'yellow' }),
    node(box, { tint: 'green' }),
    node(talk, { tint: 'green', dashed: true }),
    node(stop, { shape: 'diamond', tint: 'orange' }),
    node(top, { shape: 'round', tint: 'purple' }),
    node(down, { shape: 'round', tint: 'red' }),
  ];
  const [n1, n2, n3, n4, n5, n6, n7] = nodes;
  const edges: FlowEdge[] = (
    [
      [n1, n2, '上車'],
      [n2, n3, '找線索'],
      [n2, n4, '搭話', true],
      [n3, n5, ''],
      [n4, n5, '', true],
      [n5, n6, '還車票'],
      [n5, n7, '沒有還'],
    ] as const
  ).map(([from, to, label, dashed = false]) => ({
    id: newId('e'),
    from: from.id,
    to: to.id,
    label,
    dashed,
    both: false,
  }));

  return {
    id: newId('s'),
    work: {
      title: '末班纜車（範例）',
      system: '不限系統',
      folder: '',
      pages,
      nodes: arrange(nodes, edges),
      edges,
      speakers,
      channels: DEFAULT_CHANNELS.map((c) => ({ ...c })),
    },
    docs,
    sent: {},
    page: readme.id,
  };
}
