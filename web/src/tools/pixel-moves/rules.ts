/** 十四個招式各用哪些欄位、一開始的內容與範例（純資料；e2e 也會用到）。規格：docs/refactor/specs/pixel-moves.md */
import type { Item, MoveData, MoveId } from './types';

export const MOVE_IDS = [
  'beam',
  'bolt',
  'sunburst',
  'ward',
  'status',
  'poison',
  'claw',
  'steel',
  'drain',
  'mind',
  'tide',
  'dig',
  'ghost',
  'decoy',
] as const satisfies readonly MoveId[];
export const RAMPS = ['auto', 'fire', 'volt', 'sun', 'ward', 'ice', 'blood', 'shade'] as const;
export type RampChoice = (typeof RAMPS)[number];

export interface TextField {
  kind: 'text';
  key: 'name' | 'a' | 'b' | 'c';
  label: string;
  hint?: string;
  max: number;
}
export interface NumField {
  kind: 'num';
  key: 'from' | 'to' | 'amount';
  label: string;
  hint?: string;
  unit?: string;
  min: number;
  max: number;
  step?: number;
}
/** amount 當開關用：0 或 1 */
export interface FlagField {
  kind: 'flag';
  key: 'amount';
  label: string;
  hint?: string;
}
export interface ItemsField {
  /** 清單的名稱與每一項兩欄的名稱；note 空的是沒有第二欄 */
  label: string;
  text: string;
  note: string;
  textMax: number;
  noteMax: number;
  noteRows?: number;
  min: number;
  max: number;
  /** 固定的那幾項（不能增減） */
  fixed?: readonly string[];
  /** 選一項當目標時的標籤 */
  pick?: string;
}
export interface MoveForm {
  /** 招式的名字與它演什麼 */
  label: string;
  about: string;
  /** 主角的顏色叫什麼；空的是沒有用到 */
  hue: string;
  fields: readonly (TextField | NumField | FlagField)[];
  items?: ItemsField;
  /** 訊息列依序的每一句：什麼時候說 */
  says: readonly string[];
  /** 可以寫在訊息裡、會換成內容的代號 */
  words: readonly string[];
  /** 能不能換特效的顏色 */
  ramp: boolean;
}
const button = (label = '按鈕'): TextField => ({ kind: 'text', key: 'name', label, max: 12 });

export const FORMS: Record<MoveId, MoveForm> = {
  beam: {
    label: '破壞光束',
    about: '按鈕吸光、轟出光束，選到的那一項碎成像素。',
    hue: '按鈕',
    ramp: true,
    fields: [button()],
    items: {
      label: '清單',
      text: '名稱',
      note: '右邊的小字',
      textMax: 14,
      noteMax: 8,
      min: 1,
      max: 4,
      pick: '轟掉哪一項',
    },
    says: ['按下時', '消失之後'],
    words: ['招', '項'],
  },
  bolt: {
    label: '打雷',
    about: '三道閃電打在開關上，電流灌進電池。',
    hue: '',
    ramp: true,
    fields: [
      button('開關'),
      { kind: 'text', key: 'a', label: '沒電時的說明', max: 14 },
      { kind: 'text', key: 'b', label: '通電後的說明', max: 14 },
    ],
    says: ['打開時', '通電之後', '關掉時（玩家才看得到）'],
    words: ['招'],
  },
  sunburst: {
    label: '日光束',
    about: '按住吸收光，放出去之後灰色的風景上色、開花。',
    hue: '按鈕',
    ramp: true,
    fields: [
      button(),
      { kind: 'text', key: 'a', label: '畫的名字', max: 10 },
      { kind: 'text', key: 'b', label: '之前的標籤', max: 4 },
      { kind: 'text', key: 'c', label: '之後的標籤', max: 4 },
      { kind: 'num', key: 'amount', label: '要按住多久', unit: '秒', min: 0.6, max: 6, step: 0.1 },
    ],
    items: {
      label: '按鈕上面的提示',
      text: '提示',
      note: '',
      textMax: 12,
      noteMax: 0,
      min: 1,
      max: 1,
      fixed: ['提示'],
    },
    says: ['開始吸光', '放出去', '上色之後'],
    words: ['招', '名'],
  },
  ward: {
    label: '結界',
    about: '飛過來的字撞在蜂巢結界上碎掉；玩家打對通關的字才會打開。',
    hue: '',
    ramp: true,
    fields: [
      { kind: 'text', key: 'a', label: '欄位的名字', max: 6 },
      { kind: 'text', key: 'b', label: '還沒打字時', max: 10 },
      {
        kind: 'text',
        key: 'c',
        label: '通關的字',
        hint: '玩家打對這個字，結界就會打開；空的就永遠打不開。',
        max: 16,
      },
      button('送出（報讀軟體念的）'),
    ],
    items: { label: '飛過來的字', text: '字', note: '', textMax: 8, noteMax: 0, min: 1, max: 3 },
    says: ['彈開時', '打開時（玩家才看得到）'],
    words: ['名', '詞'],
  },
  status: {
    label: '異常狀態',
    about: '同一顆按鈕中了睡眠、冰凍、麻痺、灼傷或混亂。',
    hue: '名牌',
    ramp: false,
    fields: [button('名字')],
    items: {
      label: '狀態',
      text: '名稱',
      note: '中了之後的訊息',
      textMax: 4,
      noteMax: 22,
      min: 5,
      max: 5,
      fixed: ['睡眠', '冰凍', '麻痺', '灼傷', '混亂'],
      pick: '中哪一種',
    },
    says: ['中了還去按（玩家才看得到）', '治好時（玩家才看得到）'],
    words: ['名', '狀'],
  },
  poison: {
    label: '劇毒',
    about: '訊息中毒，每過一回合被咬掉更大一塊，最後消失。',
    hue: '按鈕',
    ramp: false,
    fields: [
      button(),
      { kind: 'text', key: 'b', label: '解毒的按鈕', hint: '空的就不能解毒。', max: 12 },
      { kind: 'num', key: 'amount', label: '一回合', unit: '秒', min: 0.3, max: 5, step: 0.1 },
    ],
    items: {
      label: '訊息',
      text: '內容',
      note: '',
      textMax: 16,
      noteMax: 0,
      min: 1,
      max: 3,
      pick: '哪一則中毒',
    },
    says: ['中毒時', '過了三回合', '消失之後', '解毒時（玩家才看得到）'],
    words: ['招', '項'],
  },
  claw: {
    label: '暗爪',
    about: '三道爪痕把白天撕開，底下是黑夜與另一張紙；玩家再按一次會天亮。',
    hue: '',
    ramp: true,
    fields: [
      button('開關'),
      { kind: 'flag', key: 'amount', label: '從黑夜開始', hint: '動畫改成天亮的那一半。' },
    ],
    items: {
      label: '紙上的字',
      text: '標題',
      note: '內容',
      textMax: 12,
      noteMax: 60,
      noteRows: 3,
      min: 2,
      max: 2,
      fixed: ['白天', '黑夜'],
    },
    says: ['撕開時', '天黑之後', '天亮時', '天亮之後'],
    words: ['招'],
  },
  steel: {
    label: '鋼鐵拳套',
    about: '彈簧拳套打過來，紙、木、石、鐵、鋼各有各的下場。',
    hue: '按鈕',
    ramp: false,
    fields: [button(), { kind: 'text', key: 'a', label: '被打的東西', max: 12 }],
    items: {
      label: '材質',
      text: '名稱',
      note: '打下去之後',
      textMax: 3,
      noteMax: 22,
      min: 5,
      max: 5,
      fixed: ['紙', '木', '石', '鐵', '鋼'],
      pick: '打哪一種',
    },
    says: ['出拳時'],
    words: ['招', '名', '材'],
  },
  drain: {
    label: '吸取',
    about: '藤蔓纏住對方，數值一點一點流過來，養出一朵花。',
    hue: '按鈕',
    ramp: false,
    fields: [
      button(),
      { kind: 'text', key: 'a', label: '左邊是誰', max: 8 },
      { kind: 'num', key: 'from', label: '左邊的數值', min: 0, max: 9999 },
      { kind: 'text', key: 'b', label: '右邊是誰', max: 8 },
      { kind: 'num', key: 'to', label: '右邊的數值', min: 1, max: 9999 },
      { kind: 'num', key: 'amount', label: '吸多少', min: 1, max: 9999 },
      { kind: 'text', key: 'c', label: '單位', max: 4 },
    ],
    says: ['丟種子時', '吸取時', '吸完之後'],
    words: ['招', '甲', '乙', '量', '單'],
  },
  mind: {
    label: '念力',
    about: '整份名單浮起來互相讓路，照右邊的數字排好放回去。',
    hue: '按鈕',
    ramp: false,
    fields: [
      button(),
      { kind: 'text', key: 'a', label: '按鈕下面的字', max: 12 },
      { kind: 'flag', key: 'amount', label: '由小排到大' },
    ],
    items: { label: '名單', text: '名字', note: '數字', textMax: 9, noteMax: 8, min: 2, max: 6 },
    says: ['浮起來時', '排好之後', '再按一次、反過來排之後（玩家才看得到）'],
    words: ['招', '首'],
  },
  tide: {
    label: '衝浪',
    about: '拉到哪裡，浪就湧到哪裡，拉到底會打上岸。',
    hue: '',
    ramp: true,
    fields: [
      button('名稱'),
      { kind: 'num', key: 'from', label: '原本', unit: '%', min: 0, max: 100 },
      { kind: 'num', key: 'to', label: '湧到', unit: '%', min: 0, max: 100 },
    ],
    says: ['開始時', '升高之後', '退下之後'],
    words: ['名', '值', '差'],
  },
  dig: {
    label: '挖洞',
    about: '信鑽進時間軸，拱起一條土往前跑，在選的那一站冒出來。',
    hue: '',
    ramp: false,
    fields: [
      { kind: 'text', key: 'a', label: '誰的信', max: 5 },
      { kind: 'text', key: 'b', label: '信的內容', max: 6 },
    ],
    items: {
      label: '時間軸',
      text: '站名',
      note: '路過時的字',
      textMax: 6,
      noteMax: 10,
      min: 2,
      max: 4,
      pick: '在哪一站冒出來',
    },
    says: ['鑽進去時', '冒出來時'],
    words: ['名', '項', '時'],
  },
  ghost: {
    label: '幽靈按鈕',
    about: '條件沒做完，按鈕是透明的幽靈，按下去它會去舔漏掉的那一項。',
    hue: '按鈕',
    ramp: false,
    fields: [
      button(),
      {
        kind: 'flag',
        key: 'amount',
        label: '最後補上',
        hint: '動畫的最後把漏掉的打勾，按鈕現出原形。',
      },
    ],
    items: {
      label: '條件',
      text: '條件',
      note: '漏掉時的訊息',
      textMax: 11,
      noteMax: 22,
      min: 1,
      max: 4,
      pick: '漏掉哪一項',
    },
    says: ['按不到時', '都做完時', '按下時（玩家才看得到）'],
    words: ['招', '項'],
  },
  decoy: {
    label: '替身',
    about: '換一隻布偶上場，本尊在後面一針一針縫好再跳回來。',
    hue: '按鈕',
    ramp: false,
    fields: [
      button(),
      { kind: 'text', key: 'a', label: '名字', max: 8 },
      { kind: 'text', key: 'b', label: '之前的樣子', max: 8 },
      { kind: 'num', key: 'from', label: '之前的血量', unit: '%', min: 0, max: 100 },
      { kind: 'text', key: 'c', label: '之後的樣子', max: 8 },
      { kind: 'num', key: 'to', label: '之後的血量', unit: '%', min: 0, max: 100 },
      { kind: 'num', key: 'amount', label: '要縫多久', unit: '秒', min: 1, max: 10, step: 0.1 },
    ],
    says: ['換上替身時', '跳回來時'],
    words: ['招', '名'],
  },
};

const BLANK: MoveData = {
  name: '',
  hue: '#e63a3f',
  items: [],
  pick: 0,
  a: '',
  b: '',
  c: '',
  from: 0,
  to: 0,
  amount: 0,
  says: [],
  ramp: 'auto',
};
const it = (text: string, note = ''): Item => ({ text, note });
const make = (o: Partial<MoveData>): MoveData => ({ ...BLANK, ...o });

/** 每一招的第一個範例就是一開始的內容 */
export const SAMPLES: Record<MoveId, readonly { name: string; data: MoveData }[]> = {
  beam: [
    {
      name: '銷毀證物',
      data: make({
        name: '破壞光束',
        items: [
          it('沾血的收據', '3 樓'),
          it('匿名信', '信箱'),
          it('現場照片', '12 張'),
          it('借書證', '圖書館'),
        ],
        pick: 1,
        says: ['使出了{招}！', '{項}化成了灰。'],
      }),
    },
    {
      name: '討伐目標',
      data: make({
        name: '殲滅',
        hue: '#8a5cd0',
        items: [it('骷髏兵', 'Lv.3'), it('骷髏弓手', 'Lv.4'), it('巫妖', 'Lv.12')],
        pick: 2,
        says: ['{招}！', '{項}消失了。'],
        ramp: 'shade',
      }),
    },
    {
      name: '刪掉記憶',
      data: make({
        name: '遺忘',
        hue: '#3b7be0',
        items: [it('她的名字'), it('那天的雨聲'), it('家的地址')],
        pick: 0,
        says: ['你閉上眼睛。', '你再也想不起「{項}」。'],
        ramp: 'ice',
      }),
    },
  ],
  bolt: [
    {
      name: '復電',
      data: make({
        name: '地下室總電源',
        a: '整棟樓一片漆黑',
        b: '監視器也醒了',
        says: ['扳下了開關！', '電來了。有東西跟著醒了。', '又暗下來了。'],
      }),
    },
    {
      name: '啟動儀器',
      data: make({
        name: '復活裝置',
        a: '線圈沒有反應',
        b: '手指動了一下',
        says: ['打雷了！', '它活過來了！', '它又不動了。'],
        ramp: 'ice',
      }),
    },
    {
      name: '召喚陣',
      data: make({
        name: '第七個符文',
        a: '還差一點',
        b: '門後有光',
        says: ['符文亮了起來！', '召喚陣接通了。', '符文熄滅了。'],
        ramp: 'blood',
      }),
    },
  ],
  sunburst: [
    {
      name: '復甦的庭院',
      data: make({
        name: '淨化',
        hue: '#2fa35a',
        a: '枯掉的庭院',
        b: '死寂',
        c: '復甦',
        amount: 1.5,
        items: [it('按住，收集光')],
        says: ['正在吸收光……', '{招}！', '{名}開出了花。'],
      }),
    },
    {
      name: '解開封印',
      data: make({
        name: '解封',
        hue: '#e08a1c',
        a: '月下的墓園',
        b: '封印',
        c: '解開',
        amount: 2,
        items: [it('按住不要放')],
        says: ['封印開始鬆動。', '{招}！', '{名}醒過來了。'],
        ramp: 'fire',
      }),
    },
    {
      name: '魔法少女變身',
      data: make({
        name: '變身',
        hue: '#d04a90',
        a: '失去顏色的街',
        b: '灰色',
        c: '繽紛',
        amount: 1.2,
        items: [it('按住，許下願望')],
        says: ['光聚集過來了……', '{招}！', '{名}找回了顏色。'],
        ramp: 'ward',
      }),
    },
  ],
  ward: [
    {
      name: '說錯咒語',
      data: make({
        name: '念出來',
        a: '咒語',
        b: '門在等你開口',
        c: '芝麻開門',
        items: [it('開門'), it('拜託'), it('送貨的')],
        says: ['「{詞}」被彈開了。', '門緩緩打開了。'],
      }),
    },
    {
      name: '答錯名字',
      data: make({
        name: '回答',
        a: '真名',
        b: '我是誰？',
        c: '艾琳',
        items: [it('瑪莉'), it('伊蓮娜')],
        says: ['「{詞}」？不是。', '她笑了。「你想起來了。」'],
        ramp: 'blood',
      }),
    },
    {
      name: '禁止事項',
      data: make({
        name: '進去',
        a: '入館',
        b: '輸入會員編號',
        c: '',
        items: [it('閃光燈'), it('食物'), it('活人')],
        says: ['{詞}不能帶進去。', ''],
        ramp: 'ice',
      }),
    },
  ],
  status: [
    {
      name: '調查員',
      data: make({
        name: '調查員',
        hue: '#3b7be0',
        pick: 4,
        items: [
          it('睡眠', '{名}睡著了。'),
          it('冰凍', '{名}被冰凍，動不了！'),
          it('麻痺', '{名}身體麻痺了！'),
          it('灼傷', '{名}被火焰灼傷了。'),
          it('混亂', '{名}看見了不該看的東西。'),
        ],
        says: ['{名}因為{狀}，沒辦法行動！', '{名}恢復正常了。'],
      }),
    },
    {
      name: '敵人',
      data: make({
        name: '守門巨人',
        hue: '#8a5cd0',
        pick: 1,
        items: [
          it('沉睡', '{名}打起呼來了。'),
          it('冰封', '{名}凍成了冰塊！'),
          it('感電', '{名}全身發麻！'),
          it('燃燒', '{名}身上著火了！'),
          it('暈眩', '{名}搞不清楚東南西北。'),
        ],
        says: ['{名}還在{狀}。', '{名}醒過來了！'],
      }),
    },
  ],
  poison: [
    {
      name: '閱後即焚',
      data: make({
        name: '下毒',
        hue: '#8a3fb0',
        b: '解毒',
        amount: 0.6,
        pick: 1,
        items: [it('今晚誰在書房？'), it('兇手是管家'), it('當我沒說')],
        says: ['這句話中毒了！', '毒越來越重。', '這句話沒有人記得了。', '毒解開了。'],
      }),
    },
    {
      name: '逐漸消失的線索',
      data: make({
        name: '過一回合',
        hue: '#5a319c',
        b: '抄下來',
        amount: 1,
        pick: 0,
        items: [it('牆上的字：不要回頭')],
        says: ['字跡開始剝落！', '只剩一半了。', '牆上什麼都沒有。', '你把它抄下來了。'],
      }),
    },
    {
      name: '中毒的隊友',
      data: make({
        name: '劇毒',
        hue: '#8a3fb0',
        b: '',
        amount: 0.5,
        pick: 2,
        items: [it('戰士 HP 24'), it('法師 HP 11'), it('盜賊 HP 16')],
        says: ['{項}中毒了！', '毒素擴散了！', '有人倒下了。', ''],
      }),
    },
  ],
  claw: [
    {
      name: '表世界與裏世界',
      data: make({
        name: '夜晚',
        items: [
          it('溫泉旅館', '晚餐六點開始。\n泡湯請先沖洗身體。'),
          it('◯◯旅館', '晚餐是最後一位客人。\n請不要數房間。'),
        ],
        says: ['{招}降臨！', '黑暗裡有東西在看。', '天亮了。', '好像什麼都沒發生過。'],
      }),
    },
    {
      name: '翻開真相',
      data: make({
        name: '撕開',
        items: [
          it('失蹤啟事', '黑貓一隻，名叫小夜。\n看到請聯絡。'),
          it('牠寫的', '不要再找我了。\n我在你的影子裡。'),
        ],
        says: ['有什麼把紙撕開了！', '紙的背面還有字。', '紙合起來了。', '你決定當作沒看到。'],
        ramp: 'blood',
      }),
    },
  ],
  steel: [
    {
      name: '破門',
      data: make({
        name: '出拳',
        a: '上鎖的房門',
        pick: 1,
        items: [
          it('紙', '一拳就破了！'),
          it('木', '打穿一個洞！'),
          it('石', '裂開了，再一拳就好。'),
          it('鐵', '凹下去一塊。'),
          it('鋼', '拳頭好痛。門沒事。'),
        ],
        says: ['{招}！'],
      }),
    },
    {
      name: '護甲測試',
      data: make({
        name: '重擊',
        hue: '#e08a1c',
        a: '新買的盾牌',
        pick: 4,
        items: [
          it('紙', '這不是盾牌。'),
          it('木', '{名}開了一扇窗。'),
          it('石', '有裂痕了。'),
          it('鐵', '{名}多了一個拳印。'),
          it('鋼', '鏘！毫髮無傷。'),
        ],
        says: ['使出{招}！'],
      }),
    },
  ],
  drain: [
    {
      name: '吸取生命',
      data: make({
        name: '吸取',
        hue: '#2fa35a',
        a: '花妖',
        from: 12,
        b: '調查員',
        to: 15,
        amount: 6,
        c: 'HP',
        says: ['種子飛了過去！', '藤蔓纏住了{乙}！', '{甲}吸走了 {量} {單}。'],
      }),
    },
    {
      name: '理智交易',
      data: make({
        name: '交換',
        hue: '#8a5cd0',
        a: '祂',
        from: 0,
        b: '你',
        to: 55,
        amount: 10,
        c: 'SAN',
        says: ['你點了頭。', '有什麼正在被抽走……', '{乙}失去了 {量} 點 {單}。'],
      }),
    },
    {
      name: '付錢',
      data: make({
        name: '結帳',
        hue: '#e08a1c',
        a: '黑市商人',
        from: 300,
        b: '隊伍',
        to: 800,
        amount: 500,
        c: '金幣',
        says: ['成交。', '錢袋越來越輕。', '付了 {量} {單}。'],
      }),
    },
  ],
  mind: [
    {
      name: '行動順序',
      data: make({
        name: '念力',
        hue: '#d04a90',
        a: '依 DEX 排序',
        items: [it('老警探', '45'), it('記者', '70'), it('考古學家', '55'), it('食屍鬼', '65')],
        says: ['使出了{招}！名單浮起來了。', '{首}最先行動。', '名單反過來了。'],
      }),
    },
    {
      name: '先攻',
      data: make({
        name: '擲先攻',
        hue: '#8a5cd0',
        a: '由高到低',
        items: [
          it('戰士', '14'),
          it('法師', '9'),
          it('哥布林甲', '17'),
          it('哥布林乙', '6'),
          it('盜賊', '21'),
        ],
        says: ['骰子落地！', '{首}先攻！', '順序倒過來了！'],
      }),
    },
    {
      name: '剩下的時間',
      data: make({
        name: '倒數',
        hue: '#3b7be0',
        a: '誰先走',
        amount: 1,
        items: [it('1 號房', '3 天'), it('2 號房', '11 天'), it('3 號房', '1 天')],
        says: ['名單自己動了起來。', '下一個是{首}。', '名單又動了。'],
      }),
    },
  ],
  tide: [
    {
      name: '船艙進水',
      data: make({
        name: '水位',
        from: 20,
        to: 78,
        says: ['浪打進來了！', '{名}升到 {值}%！', '{名}退到 {值}%。'],
      }),
    },
    {
      name: '瘋狂度',
      data: make({
        name: '瘋狂',
        from: 35,
        to: 100,
        says: ['有什麼湧上來了！', '{名}上升 {差}，來到 {值}%。', '{名}降到 {值}%。'],
        ramp: 'shade',
      }),
    },
    {
      name: '岩漿',
      data: make({
        name: '岩漿',
        from: 10,
        to: 90,
        says: ['地面開始搖晃！', '{名}漲到 {值}%！', '{名}退下去了。'],
        ramp: 'fire',
      }),
    },
  ],
  dig: [
    {
      name: '遲來的信',
      data: make({
        name: '挖洞',
        a: '叔叔',
        b: '別回來',
        pick: 2,
        items: [it('案發前', '3 月 2 日'), it('案發當晚', '3 月 9 日'), it('守靈夜', '3 月 15 日')],
        says: ['{名}的信鑽進了地底！', '{項}，信出現在門口。'],
      }),
    },
    {
      name: '寄給未來',
      data: make({
        name: '挖洞',
        a: '自己',
        b: '記得我',
        pick: 3,
        items: [
          it('現在', '第 1 輪'),
          it('三年後', '第 2 輪'),
          it('十年後', '第 3 輪'),
          it('最後', '第 4 輪'),
        ],
        says: ['信往未來去了。', '{項}的你收到了信。'],
      }),
    },
  ],
  ghost: [
    {
      name: '開始儀式',
      data: make({
        name: '開始儀式',
        hue: '#8a5cd0',
        pick: 2,
        amount: 1,
        items: [
          it('點亮蠟燭', '蠟燭還沒點。'),
          it('畫好圓', '圓還沒畫好。'),
          it('七個人到齊', '還少一個人……'),
        ],
        says: ['手穿過去了！', '人到齊了。', '儀式開始了。'],
      }),
    },
    {
      name: '離開房間',
      data: make({
        name: '離開',
        hue: '#e63a3f',
        pick: 1,
        amount: 0,
        items: [
          it('拿到鑰匙', '門鎖著。'),
          it('關掉收音機', '收音機還在響。'),
          it('沒有回頭', '你回頭了。'),
        ],
        says: ['門把摸不到。', '門打得開了。', '你離開了房間。'],
      }),
    },
  ],
  decoy: [
    {
      name: '包紮',
      data: make({
        name: '替身',
        hue: '#e08a1c',
        a: '前衛',
        b: '重傷',
        c: '縫好了',
        from: 18,
        to: 100,
        amount: 2.6,
        says: ['派出了布偶替身！', '{名}回到場上！'],
      }),
    },
    {
      name: '修理玩偶',
      data: make({
        name: '修理',
        hue: '#2fa35a',
        a: '會說話的熊',
        b: '棉花跑出來',
        c: '多了一顆扣子',
        from: 30,
        to: 85,
        amount: 2.6,
        says: ['先讓別的玩偶代班。', '{名}說：「謝謝。」'],
      }),
    },
  ],
};
export const sample = (id: MoveId, i = 0): MoveData =>
  structuredClone(SAMPLES[id][i]?.data ?? SAMPLES[id][0]!.data);

/** 內容裡會畫出來的所有字（挑字的點陣用） */
export const allText = (d: MoveData): string =>
  [d.name, d.a, d.b, d.c, ...d.says, ...d.items.flatMap((x) => [x.text, x.note])].join('');
