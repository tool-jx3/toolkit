/**
 * 把事件結果的韓文短句（limbus-vault 的 events.tsv）翻成一行行繁體中文。
 * 飾品寫成 `{g:9001}`，顯示時換成名稱與連結。
 */

export const SIN_KO = { 분노: 0, 색욕: 1, 나태: 2, 탐식: 3, 우울: 4, 오만: 5, 질투: 6 };
export const SIN_ZH = ['暴怒', '色慾', '怠惰', '暴食', '憂鬱', '傲慢', '嫉妒'];

const SINNER = { 돈키호테: '唐吉訶德', 그레고르: '格里高爾', 료슈: '良秀' };
const sin = (ko) => SIN_ZH[SIN_KO[ko]];

/** 誰受影響。 */
function who(ko) {
  const t = ko.trim();
  if (t === '') return '';
  if (t === '선택한 인격' || t === '선택한 아군' || t === '선택한 수감자') return '選擇的人格';
  if (t === '모든 아군') return '全體友方';
  if (t === '이전 효과들의 영향을 받지 않은 아군') return '沒有受到前面影響的友方';
  if (t === '무작위 아군') return '隨機 1 名友方';
  if (t === '체력이 낮은 아군') return '體力最低的友方';
  let m = t.match(/^무작위 인격 (\d+)명$/);
  if (m) return `隨機 ${m[1]} 名人格`;
  m = t.match(/^(..) 속성 죄를 보유하지 않은, (..) 속성 죄를 보유하지 않은 모든 아군$/);
  if (m) return `沒有${sin(m[1])}或${sin(m[2])}罪孽的友方`;
  m = t.match(/^(..) 속성 (죄|공격 스킬)를?을? ?보유(한|하지 않은) (인격|모든 아군)(?: (\d+)명)?$/);
  if (m) {
    const have = m[3] === '한' ? '有' : '沒有';
    const what = m[2] === '죄' ? `${sin(m[1])}罪孽` : `${sin(m[1])}攻擊技能`;
    return `${have}${what}的人格${m[5] ? `（${m[5]} 名）` : ''}`;
  }
  if (SINNER[t]) return SINNER[t];
  return null;
}

/** 固定的整句。 */
const FIXED = {
  '아무 일도 일어나지 않았다.': '沒有任何事發生',
  '전투 발생': '發生戰鬥',
  '집중 전투 발생': '發生集中遭遇戰',
  '모든 아군 체력 최대로 회복': '全體友方體力全滿',
  '모든 아군 정신력 최대로 회복': '全體友方理智值全滿',
  '전투 시작 시 속도 -2': '戰鬥開始時速度 −2',
  '전투 시작 시 스킬 위력 -1': '戰鬥開始時技能威力 −1',
  '턴 시작 시 10만큼 체력, 정신력 회복': '回合開始時體力與理智值各 +10',
  '다음 전투에서 모든 인격이 최종 스킬 위력 2 증가': '下一場戰鬥全體友方的技能最終威力 +2',
  '다음 전투에서 모든 아군 스킬 위력 1 증가': '下一場戰鬥全體友方的技能威力 +1',
};

const STAT = { 체력: '體力', 정신력: '理智值', '체력, 정신력': '體力與理智值' };

/**
 * 翻一句。`giftId(名稱)` 找不到時回傳 undefined；整句翻不出來就回傳 null，由呼叫的人補在 manual.mjs。
 */
export function translate(ko, giftId) {
  const t = ko.trim();
  if (FIXED[t]) return FIXED[t];
  let m = t.match(/^코스트 (\d+) (획득|소멸)$/);
  if (m) return `經費 ${m[2] === '획득' ? '+' : '−'}${m[1]}`;
  m = t.match(/^이번 전투 동안 속도 \+(\d+)$/);
  if (m) return `這場戰鬥中速度 +${m[1]}`;
  m = t.match(/^편성한 모든 인격 레벨 (\d+) 증가$/);
  if (m) return `編成的所有人格等級 +${m[1]}`;

  m = t.match(/^(전투 승리 시, )?기프트 (.+?)(?: 획득)?$/);
  if (m) {
    const ids = giftList(m[2], giftId);
    if (ids) return `${m[1] ? '戰鬥勝利後獲得' : '獲得'}${ids.map((id) => `{g:${id}}`).join('與')}`;
  }
  m = t.match(/^(.*?) ?최대 체력의 (\d+)%만큼 체력 회복$/);
  if (m && who(m[1])) return `${who(m[1])}恢復體力上限的 ${m[2]}%`;
  m = t.match(/^(.*?) ?(\d+)만큼 체력 피해, (\d+)만큼 정신력 피해$/);
  if (m && who(m[1])) return `${who(m[1])}體力 −${m[2]}、理智值 −${m[3]}`;
  m = t.match(/^(.*?) ?(\d+)만큼 체력 회복, (\d+)만큼 정신력 피해$/);
  if (m && who(m[1])) return `${who(m[1])}體力 +${m[2]}、理智值 −${m[3]}`;
  m = t.match(/^(.*?) ?(\d+)(%?)만큼 (체력, 정신력|체력|정신력) (피해|회복)$/);
  if (m) {
    const target = who(m[1]);
    if (target === null) return null;
    const sign = m[5] === '피해' ? '−' : '+';
    const both = m[4] === '체력, 정신력' && !m[3];
    if (both) return `${target}體力與理智值各 ${sign}${m[2]}`;
    return `${target}${STAT[m[4]]} ${sign}${m[2]}${m[3]}`;
  }
  return null;
}

/** 「A, B」拆成飾品；名字裡本來就有逗號的先整個找。 */
function giftList(text, giftId) {
  const whole = giftId(text);
  if (whole) return [whole];
  const cut = text.split(', ');
  for (let i = 1; i < cut.length; i += 1) {
    const left = giftId(cut.slice(0, i).join(', '));
    const right = left && giftList(cut.slice(i).join(', '), giftId);
    if (right) return [left, ...right];
  }
  return null;
}

/** 失敗時的結果（maalc-resource 的 event_table.json，遊戲資料）翻成同一種句子。 */
export function fromClient(gets) {
  const target = (t) =>
    ({
      EveryAlly: '全體友方',
      ChosenPersonality: '選擇的人格',
      NotAffectedAlly: '沒有受到前面影響的友方',
      LowestMpAlly_1: '理智值最低的友方',
      RandomAlly: '隨機 1 名友方',
      RandomAlly_3: '隨機 3 名友方',
      Donquixote: '唐吉訶德',
    })[t] ?? null;
  const out = [];
  for (let i = 0; i < gets.length; i += 1) {
    const [kind, a, b] = gets[i];
    const next = gets[i + 1];
    if (kind === 'hp' || kind === 'sp' || kind === 'hp%' || kind === 'sp%') {
      const name = kind.startsWith('hp') ? '體力' : '理智值';
      const amount = (n) => `${n < 0 ? '−' : '+'}${Math.abs(n)}${kind.endsWith('%') ? '%' : ''}`;
      if (a === 'max' && next?.[1] === 'max' && next[2] === b) {
        out.push(`${target(b)}體力與理智值全滿`);
        i += 1;
      } else if (a === 'max') out.push(`${target(b)}${name}全滿`);
      else if (kind === 'hp' && next?.[0] === 'sp' && next[1] === a && next[2] === b) {
        out.push(`${target(b)}體力與理智值各 ${amount(a)}`);
        i += 1;
      } else out.push(`${target(b)}${name} ${amount(a)}`);
    } else if (kind === 'cost') out.push(`經費 ${a < 0 ? '−' : '+'}${Math.abs(a)}`);
    else if (kind === 'gift') out.push(`獲得{g:${a}}`);
    else if (kind === 'win_gift') {
      const line = `戰鬥勝利後獲得{g:${a}}`;
      if (!out.includes(line)) out.push(line);
    } else if (kind === 'battle') out.push('發生戰鬥');
    else if (kind === 'next') out.push('進入下一個選擇');
    else if (kind !== 'buff' && kind !== 'win_buff') throw new Error(`不認得的結果 ${kind}`);
  }
  return out.length ? out : ['沒有任何事發生'];
}
