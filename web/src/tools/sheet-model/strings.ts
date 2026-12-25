/** 設定圖與 3D 模型的介面文字 */
import type { Overlay, Source, Style, TurnKind } from './model';

export const S = {
  name: '設定圖與 3D 模型',
  usage: [
    '把角色設定圖（三視圖、四視圖、八面圖都可以）放進來，會自動切成一個一個角度，並檢查各個角度的外形有沒有互相矛盾：矛盾的地方，誰來建模都沒辦法兩邊都像，最好先改圖。',
    '「草模」是照各個角度的剪影在瀏覽器裡捏出來的立體，顏色直接從設定圖貼上去，可以轉、可以存成 GLB 放進 Blender。它是比例參考與替身，不是成品：臉、手指、衣服沒有分件，也沒有骨架，看不到的地方是猜的。',
    '做好自己的模型之後，在「模型」放 GLB、VRM、FBX、OBJ、STL、PLY，會自動對齊設定圖，同一個角度疊起來比：哪裡多一塊、哪裡少一塊、差幾 % 都看得到。',
    '「檢查破洞」把面的背面塗成洋紅色；有骨架的模型可以在「姿勢」擺幾個動作，找出皮膚穿出衣服的地方。',
    '預覽的「動畫」會做成設定圖、灰模、上色、每個角度對照、轉一圈的短片，可以存動圖或影片。',
    '圖和模型都只留在這個瀏覽器裡，不會上傳。',
  ],
  noWebgl: '這個瀏覽器開不了 3D 畫面，請換一個瀏覽器，或打開「硬體加速」。',
  draftNote:
    '照剪影捏的，凹進去的地方、手指縫、頭髮和臉之間的空隙捏不出來。適合拿來抓比例、擺場景、當建模時的對照。',
} as const;
export const SOURCE_LABEL: Record<Source, string> = {
  draft: '草模',
  sample: '範例模型',
  file: '自己的模型',
};
export const OVERLAY_LABEL: Record<Overlay, string> = {
  none: '只看模型',
  line: '外框線',
  blend: '疊在一起',
  wipe: '左右各半',
  diff: '差在哪裡',
};
export const STYLE_LABEL: Record<Style, string> = {
  look: '原本的顏色',
  clay: '灰模',
  holes: '檢查破洞',
  parts: '一件一色',
};
export const TURN_LABEL: Record<TurnKind, string> = {
  eight: '八個方向',
  sixteen: '十六個方向',
  below: '從下面看',
  above: '從上面看',
};
/** 找穿模用的姿勢（姿勢庫的編號） */
export const POSES: readonly { id: string; label: string }[] = [
  { id: '', label: '原本的站姿' },
  { id: 'attention', label: '立正' },
  { id: 'walk', label: '走路' },
  { id: 'run', label: '跑步' },
  { id: 'jump-joy', label: '跳起來' },
  { id: 'arms-overhead', label: '雙手高舉' },
  { id: 'half-crossed', label: '抱胸' },
  { id: 'push', label: '往前推' },
  { id: 'kick-front', label: '前踢' },
  { id: 'land-crouch', label: '蹲低' },
];
