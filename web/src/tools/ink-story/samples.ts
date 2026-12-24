/** 內建的範例：都是本站自己寫的 */

import type { InkDoc } from './model';
import dungeon from './samples/dungeon.ink?raw';
import hotel from './samples/hotel.ink?raw';
import interrogation from './samples/interrogation.ink?raw';
import lesson from './samples/lesson.ink?raw';
import library from './samples/library.ink?raw';

export interface Sample {
  id: string;
  label: string;
  note: string;
  source: string;
  set: Partial<InkDoc>;
}
export const SAMPLES: readonly Sample[] = [
  {
    id: 'hotel',
    label: '雨夜旅館',
    note: '變數、條件、三個結局',
    source: hotel,
    set: { title: '雨夜旅館', look: 'night', layout: 'scroll', show: '膽量' },
  },
  {
    id: 'lesson',
    label: '三分鐘學會 ink',
    note: '第一次寫從這裡看',
    source: lesson,
    set: { title: '三分鐘學會 ink', look: 'paper', layout: 'page', show: '心情' },
  },
  {
    id: 'interrogation',
    label: '偵訊室',
    note: '聊天的樣子、好感度',
    source: interrogation,
    set: {
      title: '偵訊室',
      look: 'terminal',
      layout: 'chat',
      show: '信任',
      speakers: [
        { id: 's1', name: '林警官', color: '#7fc8ff', right: true, image: null },
        { id: 's2', name: '阿澈', color: '#ffc27a', right: false, image: null },
      ],
    },
  },
  {
    id: 'dungeon',
    label: '地城一晚',
    note: '擲骰、體力、金幣',
    source: dungeon,
    set: { title: '地城一晚', look: 'parchment', layout: 'scroll', show: '體力、金幣' },
  },
  {
    id: 'library',
    label: '閉館之後',
    note: '收集線索的清單',
    source: library,
    set: { title: '閉館之後', look: 'crimson', layout: 'scroll', show: '線索、時間' },
  },
];
