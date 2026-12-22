/** 範本 3 個（跑團情境，本站自己寫）。 */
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
    description: '三位數的保險箱密碼：4、7、2。',
    doc: newDoc({
      faces: {
        front: newFace({ text: '4', note: '密碼第一位：4。桌上的燈正對著這一面。' }),
        side: newFace({ text: '7', note: '密碼第二位：7。' }),
        top: newFace({ text: '2', note: '密碼第三位：2。「最後低頭」指的是從上面看。' }),
      },
      look: {
        ...base.look,
        colors: { front: '#d9a441', side: '#b7793a', top: '#f0d9a0' },
        finish: 'metal',
      },
      riddle: {
        ...base.riddle,
        title: '書房的紙鎮',
        lead: '壓著遺書的黃銅紙鎮，底下刻著一行小字：「先看著我，再走到我的右手邊，最後低頭。」',
        answer: '472',
        reveal: '喀噠一聲，保險箱開了。裡面只有一張船票，出發的日期是明天。',
      },
    }),
  },
  {
    id: 'idol',
    name: '祭壇上的石像',
    description: '三個符號：眼睛、月亮、鑰匙，對應三道門。',
    doc: newDoc({
      faces: {
        front: newFace({ kind: 'glyph', glyph: 'eye', bold: 2, note: '眼睛：第一道門上的記號。' }),
        side: newFace({ kind: 'glyph', glyph: 'moon', note: '月亮：第二道門，晚上才打得開。' }),
        top: newFace({
          kind: 'glyph',
          glyph: 'key',
          bold: 3,
          note: '鑰匙：第三道門，鑰匙在神父身上。',
        }),
      },
      look: {
        ...base.look,
        split: false,
        colors: { front: '#8f9a8c', side: '#7d8a86', top: '#a9b0a0' },
        finish: 'stone',
        smooth: true,
        baseColor: '#565f5b',
      },
      base: 'round',
      riddle: {
        ...base.riddle,
        title: '祭壇上的石像',
        lead: '說不出像什麼的石像。把它轉過來轉過去，好像有什麼東西一閃而過。三道門要照順序開。',
        answer: '眼月鑰\n眼睛月亮鑰匙',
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
        colors: { front: '#e8e2d2', side: '#a8322d', top: '#3a3437' },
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
