/**
 * 範例的一桌（本站自己編的兩個角色；不是規則書的範例角色，特技與弱點也是自己編的）。
 * 兩個角色互相連結緣分（兩人時深度 2），另有一位鎮上的 NPC。
 */
import {
  type Character,
  defaultRules,
  newCharacter,
  newConnection,
  newExtra,
  newPower,
  type TableData,
} from './model';

function power(name: string, cost: string, effect: string) {
  return { ...newPower(), name, cost, effect };
}

export function exampleTable(): TableData {
  const a: Character = {
    ...newCharacter('栗栗'),
    trueForm: '刺蝟',
    age: '外表約 8 歲',
    gender: '女',
    player: '小安',
    stats: { henge: 1, kemono: 2, otona: 1, kodomo: 3 },
    powers: [
      power('縮成一團', '2', '把身體縮成刺球，這個場景裡不會被抓起來。'),
      power('夜路的燈', '4', '在黑暗中讓背上的刺發出微光，照亮自己周圍。'),
    ],
    extras: [
      {
        ...newExtra(),
        name: '落葉被窩',
        cost: '3',
        effect: '把落葉堆成小被窩，讓一個人安心地睡著。',
        weakness: '怕冷',
        weaknessEffect: '冬天的場景一開始就想睡，要有人叫醒才會行動。',
      },
    ],
    resources: { wonder: 0, feelings: 0, dreams: 3, memories: 0 },
    intro: '住在神社後面樹叢裡的刺蝟。化成人形時是頭髮翹翹的小女孩，喜歡撿漂亮的落葉。',
  };
  const b: Character = {
    ...newCharacter('小紅'),
    trueForm: '金魚',
    age: '外表約 12 歲',
    gender: '男',
    player: '阿哲',
    stats: { henge: 3, kemono: 0, otona: 2, kodomo: 2 },
    powers: [
      power('水面的倒影', '3', '在水面上映出自己想讓人看的景色。'),
      power('泡泡傳話', '2', '吐出一個泡泡，把一句話帶給看得見的地方的人。'),
    ],
    extras: [
      {
        ...newExtra(),
        name: '金魚燈籠',
        cost: '5',
        effect: '化成一盞紅色的燈籠，替迷路的人帶路到天亮。',
        weakness: '離不開水',
        weaknessEffect: '離開水邊太久會沒有精神；每個場景要喝一杯水。',
      },
    ],
    resources: { wonder: 0, feelings: 0, dreams: 6, memories: 0 },
    intro: '夏日祭典撈到的金魚，在雜貨店的水缸住了好幾年。說話慢條斯理，很照顧比自己小的孩子。',
  };
  a.connections[0].mine.content = '愛情';
  b.connections[0].mine.content = '保護';
  /* 兩人互相連結（各自的「你→對方」＝對方的「對方→你」） */
  const ab = { ...newConnection('小紅'), targetId: b.id };
  const ba = { ...newConnection('栗栗'), targetId: a.id };
  ab.mine = { content: '好意', depth: 2 };
  ab.theirs = { content: '保護', depth: 2 };
  ba.mine = { content: '保護', depth: 2 };
  ba.theirs = { content: '好意', depth: 2 };
  a.connections.push(ab);
  b.connections.push(ba);
  a.connections.push({
    ...newConnection('柿子樹下的老爺爺'),
    mine: { content: '尊敬', depth: 1 },
    theirs: { content: '好意', depth: 1 },
    memo: '每天傍晚在柿子樹下下棋。',
  });
  return { characters: [a, b], rules: defaultRules() };
}
