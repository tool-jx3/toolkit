import {
  changed,
  type Drawn,
  type Hexagram,
  hexagram,
  isMoving,
  isYang,
  type Line,
  type Toss,
} from './rules';

export const KINDS = ['blocks', 'iching', 'runes'] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABEL: Record<Kind, string> = {
  blocks: '擲筊',
  iching: '易經',
  runes: '盧恩符文',
};
export const ASK_LABEL: Record<Kind, string> = {
  blocks: '擲一次',
  iching: '搖六次銅錢',
  runes: '抽符文',
};
export const S = {
  name: '卜卦與擲筊',
  usage: [
    '在角色去廟裡、找算命師、翻開祖母的符文袋時用：按大按鈕出一次結果。',
    '想要指定結果，直接改左邊的選項；圖會跟著變，存成圖片就能貼給玩家。',
    '擲筊可以一直往下擲，連續三次聖筊才算數的規矩也會幫忙算。',
    '意思是給劇情用的白話摘要，可以自己改寫；不想讓玩家看到，就關掉「把意思寫在圖上」。',
  ],
} as const;
export const TOSS: Record<Toss, { name: string; say: string }> = {
  yes: { name: '聖筊', say: '一平一凸：神明答應了。' },
  laugh: { name: '笑筊', say: '兩個平面朝上：神明在笑，問題沒說清楚，或是還沒決定。' },
  no: { name: '陰筊', say: '兩個凸面朝上：神明不同意。' },
};
export const runLength = (list: readonly Toss[]): number => {
  let n = 0;
  for (let i = list.length - 1; i >= 0 && list[i] === 'yes'; i--) n++;
  return n;
};
export const TRIGRAM = [
  ['乾', '天'],
  ['震', '雷'],
  ['坎', '水'],
  ['艮', '山'],
  ['坤', '地'],
  ['巽', '風'],
  ['離', '火'],
  ['兌', '澤'],
] as const;
/** 卦名｜給劇情用的一句話 */
const HEX = `乾|力量正在頂點。可以主動出手，但別忘了停下來。
坤|順著走，不要搶第一。有人會來帶路。
屯|剛開始就卡住。先找幫手，不要一個人往前衝。
蒙|還有事情沒看懂。去問那個知道的人，而且只問一次。
需|時候還沒到。吃飽、休息、等下去。
訟|會起爭執。贏了也沒好處，能退就退。
師|要靠一群人，而且要有一個能服人的人帶頭。
比|有人願意站在你這邊。晚到的人會被留在外面。
小畜|雲很厚，雨還沒下。先攢一點小東西。
履|踩到老虎的尾巴，牠沒咬你。小心，有禮貌。
泰|上下通了，事情會順。趁現在把難的做完。
否|門都關著，說什麼都沒人聽。先保護自己。
同人|和別人走在一起，走到開闊的地方去。
大有|手上的東西比想像中多。要分出去才留得住。
謙|低調一點，結果反而最好。
豫|大家都很高興。高興的時候最容易漏掉警訊。
隨|跟著情況改變做法。放掉一個，才能抓住另一個。
蠱|壞掉很久的事情該收拾了，多半是上一代留下的。
臨|有人正在靠近，是好事。但好日子有期限。
觀|先看，不要動手。你也正被人看著。
噬嗑|中間卡著一個東西，要用力咬斷它。
賁|外表很漂亮。看看漂亮的下面是什麼。
剝|一層一層剝落，只剩最後一塊。現在不要出發。
復|走遠的會回來。第七天會有轉機。
无妄|照實去做就好。貪心會招來沒道理的災禍。
大畜|存夠了，可以去遠的地方。
頤|注意吃進去的、說出來的。
大過|樑彎了，撐不了太久。要做非常的決定。
坎|一個坑之後還有一個坑。相信同伴，繼續往前。
離|光要附著在東西上才亮。找到可以依靠的。
咸|兩個人互相有了感應。不要用說的，用感覺的。
恆|照原來的樣子做久一點。這時候不要改變方向。
遯|該離開了。早走的人能保住東西。
大壯|力氣很大，小心像公羊一樣把角卡在籬笆上。
晉|太陽升起來，會有人看見你做的事。
明夷|光被埋在地下。把你知道的藏起來。
家人|答案在家裡，去問家裡的那個人。
睽|看法不同的兩個人。小事能成，大事不要。
蹇|前面是水，後面是山。回頭找人幫忙。
解|雷雨過後，結鬆開了。該原諒的就原諒。
損|先失去一點，以後會補回來。
益|現在得到的比付出的多，可以過大河。
夬|要當眾說清楚，不要自己動手。
姤|意外遇見一個人。這個人比看起來厲害。
萃|人都聚過來了。要防備沒想到的事。
升|一步一步往上，不用怕。去見那個大人物。
困|被困住，說的話沒有人信。撐過去的人會變強。
井|城換了，井還在。水要打上來才有用。
革|該換掉了。到了那一天，大家才會相信。
鼎|新的東西正在鍋裡，會很好，別打翻。
震|嚇了一大跳，之後笑出來。手上的東西別掉。
艮|停下來。不要看背後。
漸|像大雁一步一步靠岸，急不得。
歸妹|位置不對，出發會有麻煩。
豐|正中午，最亮的時候。之後就會往下。
旅|你是外地人。住處要小心，話要少。
巽|像風一樣一點一點吹進去。小步前進。
兌|好好說話，大家都會開心。別被甜話騙了。
渙|散開的要重新聚起來。去有神明的地方。
節|要有界線，但太苦的規矩守不住。
中孚|真心連豬和魚都感動得了。約定可以相信。
小過|飛過的鳥留下聲音：往下，不要往上。
既濟|已經完成了。一開始順利，最後會亂。
未濟|就差一步。小狐狸快過河時弄濕了尾巴。`
  .split('\n')
  .map((l) => l.split('|') as [string, string]);
export const hexName = (no: number): string => HEX[no - 1]?.[0] ?? '';
export const hexSay = (no: number): string => HEX[no - 1]?.[1] ?? '';
/** 「水雷屯」「乾為天」 */
export function hexTitle(h: Hexagram): string {
  const [u, l] = [TRIGRAM[h.upper]!, TRIGRAM[h.lower]!];
  return h.upper === h.lower ? `${u[0]}為${u[1]}` : `${u[1]}${l[1]}${hexName(h.no)}`;
}
/** 「初九」「六二」「上六」 */
export function lineName(v: Line, i: number): string {
  const n = isYang(v) ? '九' : '六';
  if (i === 0) return `初${n}`;
  return i === 5 ? `上${n}` : `${n}${['', '二', '三', '四', '五'][i]}`;
}
export const RUNE: Record<string, { name: string; sense: string; up: string; down: string }> = {
  fehu: {
    name: '費胡',
    sense: '牲口、財富',
    up: '會有收穫，記得分給別人。',
    down: '錢或信任正在流失。',
  },
  uruz: {
    name: '烏魯茲',
    sense: '野牛、力氣',
    up: '身體撐得住，用力推。',
    down: '力氣用錯地方，或病了。',
  },
  thurisaz: {
    name: '圖里薩茲',
    sense: '巨人、尖刺',
    up: '門口有危險，也能拿來防身。',
    down: '別碰，會傷到自己。',
  },
  ansuz: {
    name: '安蘇茲',
    sense: '神、話語',
    up: '有消息要來，仔細聽。',
    down: '有人在說謊，或話傳錯了。',
  },
  raidho: {
    name: '萊多',
    sense: '騎行、旅途',
    up: '該上路了，路是對的。',
    down: '路上會耽擱，或走錯方向。',
  },
  kenaz: {
    name: '肯納茲',
    sense: '火把',
    up: '看清楚了，知道該怎麼做。',
    down: '火熄了，有東西看不見。',
  },
  gebo: { name: '蓋伯', sense: '禮物', up: '收下就要還，這是一場交換。', down: '' },
  wunjo: { name: '溫約', sense: '喜悅', up: '有好事，和大家一起。', down: '高興得太早。' },
  hagalaz: { name: '哈加拉茲', sense: '冰雹', up: '突如其來的破壞，躲不掉，會過去。', down: '' },
  nauthiz: { name: '瑙提茲', sense: '缺乏、需要', up: '現在缺東西，忍耐會教你方法。', down: '' },
  isa: { name: '伊薩', sense: '冰', up: '凍住了，等。冰面下有東西。', down: '' },
  jera: { name: '耶拉', sense: '一年、收成', up: '種下什麼，就收什麼。時間到了。', down: '' },
  eihwaz: { name: '艾瓦茲', sense: '紫杉', up: '站得住，生與死之間的那棵樹。', down: '' },
  perthro: {
    name: '佩斯羅',
    sense: '骰杯、秘密',
    up: '藏著的事會掉出來。',
    down: '秘密不該在這時候知道。',
  },
  algiz: {
    name: '阿爾吉茲',
    sense: '麋鹿、保護',
    up: '有東西在保護你。',
    down: '保護不見了，小心身後。',
  },
  sowilo: { name: '索維洛', sense: '太陽', up: '會贏，看得到路。', down: '' },
  tiwaz: {
    name: '提瓦茲',
    sense: '戰神提爾',
    up: '正當的事會贏，要付代價。',
    down: '不公平，或勇氣用完了。',
  },
  berkano: {
    name: '貝爾卡諾',
    sense: '樺樹、出生',
    up: '新的開始，要照顧它。',
    down: '家裡有事，長不大。',
  },
  ehwaz: {
    name: '埃瓦茲',
    sense: '馬、夥伴',
    up: '和夥伴一起走才到得了。',
    down: '夥伴之間不同調。',
  },
  mannaz: {
    name: '曼納茲',
    sense: '人',
    up: '答案在人身上，也可能是你自己。',
    down: '孤立，或有人不是他說的那個人。',
  },
  laguz: { name: '拉古茲', sense: '水', up: '順著水流，相信直覺。', down: '害怕，被水拖著走。' },
  ingwaz: { name: '英瓦茲', sense: '種子', up: '準備好了，可以結束一段事。', down: '' },
  dagaz: { name: '達加茲', sense: '白天', up: '天亮了，一切會變。', down: '' },
  othala: {
    name: '奧薩拉',
    sense: '祖產、家鄉',
    up: '祖先留下的東西會幫你。',
    down: '家不是家了，或遺產有問題。',
  },
};
export const SPOTS: Record<1 | 3 | 5, readonly string[]> = {
  1: ['回答'],
  3: ['過去', '現在', '接下來'],
  5: ['過去', '現在', '接下來', '阻礙', '可以幫忙的'],
};
export const runeSay = (r: Drawn): string => {
  const v = RUNE[r.id]!;
  return r.turned && v.down ? v.down : v.up;
};
/** 變爻怎麼看 */
export const movingNote = (lines: readonly Line[]): string => {
  const list = lines.map((v, i) => [v, i] as const).filter(([v]) => isMoving(v));
  if (!list.length) return '沒有變爻，看這一卦就好。';
  return `變爻：${list.map(([v, i]) => lineName(v, i)).join('、')}。先看現在這一卦，再看之後變成的卦。`;
};
export function resultText(
  kind: Kind,
  question: string,
  tosses: readonly Toss[],
  lines: readonly Line[],
  runes: readonly Drawn[],
): string {
  const head = question.trim() ? `問：${question.trim()}\n\n` : '';
  if (kind === 'blocks')
    return `${head}${tosses.map((t, i) => `第 ${i + 1} 次　${TOSS[t].name}　${TOSS[t].say}`).join('\n')}`;
  if (kind === 'runes') {
    const spots = SPOTS[runes.length as 1 | 3 | 5] ?? [];
    return `${head}${runes
      .map((r, i) => {
        const v = RUNE[r.id]!;
        return `${spots[i] ?? i + 1}：${v.name}${r.turned ? '（倒著）' : ''}，${v.sense}。${runeSay(r)}`;
      })
      .join('\n')}`;
  }
  const a = hexagram(lines.map(isYang));
  const next = changed(lines);
  const b = next && hexagram(next);
  return [
    `${head}第 ${a.no} 卦　${hexTitle(a)}`,
    hexSay(a.no),
    movingNote(lines),
    ...(b ? [`之後變成第 ${b.no} 卦　${hexTitle(b)}`, hexSay(b.no)] : []),
  ].join('\n');
}
