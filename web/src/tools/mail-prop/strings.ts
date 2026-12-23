import type { SceneKind, SceneTime } from '@/core/vector/scenery';
import type { Kind } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  postcard: '明信片',
  envelope: '西式信封',
  chinese: '直式紅框信封',
  telegram: '電報',
};
export const SCENE_LABEL: Record<SceneKind, string> = {
  mountain: '山',
  forest: '森林',
  city: '城市',
  village: '村莊',
  sea: '海邊',
  ruins: '廢墟',
  desert: '沙漠',
  snow: '雪地',
};
export const TIME_LABEL: Record<SceneTime, string> = {
  dawn: '清晨',
  day: '白天',
  dusk: '黃昏',
  night: '夜晚',
  blood: '血月',
  storm: '陰天',
};
export const S = {
  name: '明信片與電報',
  usage: [
    '選一種就會換上整份範例，再把字改成你的；換種類之前想留著，先用右上角的「專案」存起來。',
    '明信片有風景與寫字兩面，信封有正面與背面，上面的「預覽」可以切換，匯出時能一次全部存下來。',
    '明信片的風景可以選內建的剪影，也可以放自己的照片。',
    '郵戳的地點與日期很適合藏線索：信是從哪裡寄的、寄的那天寄件人還在不在。',
    '郵票是虛構的樣式，只當道具用。',
  ],
} as const;
