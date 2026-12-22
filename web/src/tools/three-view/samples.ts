/** 範本 3 個（跑團情境，本站自己寫）。顏色在深淺的底、解答圖上對比都有 3 以上（單元測試會算）。 */
import { type Doc, newDoc, newFace } from './model';

export interface Sample {
  id: string;
  name: string;
  description: string;
  doc: Doc;
}

const base = newDoc();

export const SAMPLES: readonly Sample[] = [
  {
    id: 'paperweight',
    name: '書房的紙鎮',
    description: '三位數的保險箱密碼：3、6、4。',
    doc: newDoc({
      faces: {
        front: newFace({ text: '3', note: '密碼第一位：3。桌上的燈正對著這一面。' }),
        side: newFace({ text: '6', note: '密碼第二位：6。' }),
        top: newFace({ text: '4', note: '密碼第三位：4。「最後低頭」指的是從上面看。' }),
      },
      look: {
        ...base.look,
        colors: { front: '#ab7529', side: '#a5603a', top: '#8f7a3c' },
        finish: 'metal',
      },
      riddle: {
        ...base.riddle,
        title: '書房的紙鎮',
        lead: '壓著遺書的黃銅紙鎮，底下刻著一行小字：「先正對著我，再往右走，最後低頭。」',
        answer: '364',
        reveal: '喀噠一聲，保險箱開了。裡面只有一張船票，出發的日期是明天。',
      },
    }),
  },
  {
    id: 'idol',
    name: '祭壇上的石像',
    description: '三個符號：鑰匙、骷髏、月亮，對應三道門。',
    doc: newDoc({
      faces: {
        front: newFace({ kind: 'glyph', glyph: 'key', note: '鑰匙：第一道門，鑰匙在神父身上。' }),
        side: newFace({ kind: 'glyph', glyph: 'skull', note: '骷髏：第二道門，後面是墓穴。' }),
        top: newFace({ kind: 'glyph', glyph: 'moon', note: '月亮：第三道門，晚上才打得開。' }),
      },
      look: {
        ...base.look,
        split: false,
        colors: { front: '#78836f', side: '#6f807c', top: '#7d8470' },
        finish: 'stone',
        smooth: true,
        baseColor: '#2b322f',
      },
      base: 'round',
      longest: 70,
      riddle: {
        ...base.riddle,
        title: '祭壇上的石像',
        lead: '說不出像什麼的石像。把它轉過來轉過去，好像有什麼東西一閃而過。三道門要照順序開。',
        answer: '鑰骷月\n鑰匙骷髏月亮',
        reveal: '石像沉進祭壇裡，牆後面傳來三道門鎖依序打開的聲音。',
      },
    }),
  },
  {
    id: 'oracle',
    name: '兩面的神諭',
    description: '只用兩面：正面是「生」，從右邊看是「死」。',
    doc: newDoc({
      faces: {
        front: newFace({ text: '生', note: '信徒看到的神諭。' }),
        side: newFace({ text: '死', note: '站在祭司的位置（右邊）才看得到。' }),
        top: newFace({ on: false, text: '' }),
      },
      look: {
        ...base.look,
        colors: { front: '#2e8b74', side: '#c0392f', top: '#857a82' },
        finish: 'matte',
      },
      motion: { kind: 'spin', seconds: 6, hold: true },
      riddle: {
        ...base.riddle,
        title: '兩面的神諭',
        lead: '大廳中央的神諭寫著「生」。可是祭司每次看著它，臉色都很難看。',
      },
    }),
  },
];
