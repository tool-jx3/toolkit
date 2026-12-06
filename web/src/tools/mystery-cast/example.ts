/**
 * 範例（本站自己編的劇本與角色；規格 F05）：五個角色、五位玩家與他們的希望。
 */
import type { CastData, Player, Role } from './model';

const role = (
  id: string,
  name: string,
  intro: string,
  gender: Role['gender'],
  difficulty: Role['difficulty'],
  required = false,
  note = '',
): Role => ({ id, name, intro, gender, difficulty, required, note });

const player = (id: string, name: string, prefs: string[], ng: string[] = []): Player => ({
  id,
  name,
  prefs,
  ng,
  lock: null,
  message: '',
  replyId: '',
});

export function exampleData(keep: Pick<CastData, 'formId' | 'seed' | 'method'>): CastData {
  return {
    ...keep,
    title: '霧雨山莊的晚餐會',
    formNote: '請在週五晚上前回覆。每個角色的詳細介紹在頻道的置頂訊息。',
    roles: [
      role(
        'butler',
        '管家',
        '在山莊服侍了三十年，知道每一扇門的鑰匙放在哪裡。',
        'male',
        'normal',
        true,
      ),
      role(
        'hostess',
        '女主人',
        '晚餐會的主辦人，今晚要宣布一件大事。',
        'female',
        'hard',
        true,
        '犯人。最後的質問要撐得住，適合熟悉推理劇本的人。',
      ),
      role('reporter', '年輕記者', '為了一篇報導混進晚餐會，筆記本從不離身。', 'any', 'easy'),
      role('doctor', '家庭醫生', '主人家的老朋友，口袋裡有一份沒寄出的診斷書。', 'any', 'normal'),
      role('gardener', '新來的園丁', '三天前才到山莊，好像在找什麼東西。', 'male', 'hard'),
    ],
    players: [
      player('p1', '小林', ['reporter', 'doctor', 'butler'], ['hostess']),
      player('p2', '阿哲', ['butler', 'gardener']),
      player('p3', '小雨', ['hostess', 'reporter'], ['gardener']),
      player('p4', '米米', ['reporter', 'hostess', 'doctor']),
      player('p5', '大熊', ['gardener', 'butler', 'doctor'], ['hostess']),
    ],
  };
}
