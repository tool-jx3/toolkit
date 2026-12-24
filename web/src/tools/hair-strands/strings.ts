/** 介面文字 */
import type { Trouble } from './engine';
import type { Role, Up } from './load';
import type { Aspect, HeadShow } from './model';
import type { MotionId } from './motion';
import type { AngleId, Target, ViewId } from './session';
import type { ShellKind } from './shell';
import type { Parting } from './solve/flow';
import type { Kind, Progress } from './solve/groom';
import type { Front } from './solve/head';
import type { Back } from './stage';

export const S = {
  file: '髮絲',
  canvas: '髮絲的立體預覽。拖曳轉動，滾輪縮放；方向鍵也能轉，加減鍵縮放。',
  noWebgl: '這個瀏覽器沒辦法顯示 3D 畫面（WebGL 2），請換一個瀏覽器或更新顯示卡驅動程式。',
  noCanvas: '瀏覽器沒辦法建立畫布，請重新整理頁面再試一次。',
  noMotion: '現在沒有晃動。請到「晃動」選一種，或改存「轉一圈」。',
  noScalp: '這個模型沒有附頭，沒有頭皮可以存。',
  notReady: '髮絲還沒長好，請等一下再試。',
  usage: [
    '在「模型」選一個內建的頭髮，或放進自己的頭髮模型（GLB、VRM、FBX、OBJ）。放進來就會自動長出一根一根的髮絲。',
    '長得不順時，先看預覽的「髮流」：線的方向不對，就改分線、臉的方向，或把「髮流整齊」調高。',
    '在「造型」調毛躁、波浪、長短；在「顏色」換髮色、光澤；在「晃動」選風吹、甩頭。',
    '在「匯出」存圖片、動圖，或存給 Blender、Unreal、Maya 用的髮絲檔，或給遊戲用的髮片。',
  ],
} as const;

export const TROUBLE: Record<Trouble, string> = {
  gone: '找不到之前放的模型，請再放一次。',
  bad: '讀不懂這個檔案。可以用 GLB、VRM、FBX、OBJ；分開存貼圖的 glTF 請先轉成 GLB。',
  empty: '這個檔案裡沒有可以長頭髮的面，請換一個模型。',
  big: '這個模型太大（超過 150 萬個面），請先減面再放進來。',
  nohair: '還沒有選哪一塊是頭髮，請在下面把頭髮那一塊改成「頭髮」。',
  failed: '沒有長成功。請確認選到的是頭髮，或換一個模型試試。',
};
export const STEP: Record<Parameters<Progress>[1], string> = {
  surface: '整理模型的表面',
  flow: '找頭髮往哪裡流',
  grow: '長出一根一根的頭髮',
  lock: '分成一束一束',
};
export const VIEW_LABEL: Record<ViewId, string> = {
  fiber: '髮絲',
  compare: '對照',
  source: '原本的模型',
  flow: '髮流',
  shell: '髮片',
};
export const VIEW_HINT: Record<ViewId, string> = {
  fiber: '長好的髮絲。',
  compare: '左邊是髮絲，右邊是原本的模型；拖中間的線。',
  source: '放進來的模型。',
  flow: '每一束往哪裡長：從髮根到髮尾由暗到亮。',
  shell: '給遊戲用的輕量模型：帶透明貼圖的髮片，或實心髮束。',
};
export const KIND_LABEL: Record<Kind, string> = { hair: '頭髮', beard: '鬍子' };
export const ROLE_LABEL: Record<Role, string> = { hair: '頭髮', head: '頭', skip: '不用' };
export const UP_LABEL: Record<Up, string> = {
  y: '不用轉',
  z: '往前躺的，扶起來',
  '-z': '往後躺的，扶起來',
  '-y': '上下顛倒，翻過來',
};
export const FRONT_LABEL: Record<Front, string> = {
  auto: '自動',
  z: '+Z（大部分的 GLB）',
  '-z': '−Z（舊版 VRM）',
  x: '+X',
  '-x': '−X',
};
export const PARTING_LABEL: Record<Parting, string> = {
  auto: '自動',
  center: '中分',
  left: '左邊',
  right: '右邊',
  whorl: '不分線',
};
export const MOTION_LABEL: Record<MotionId, string> = {
  still: '不動',
  breeze: '微風',
  wind: '強風',
  turn: '左右轉頭',
  flip: '甩頭',
  nod: '點頭',
  jump: '跳一下',
};
export const HEAD_LABEL: Record<HeadShow, string> = {
  show: '畫出來',
  mask: '只擋住後面',
  none: '不要',
};
export const BACK_LABEL: Record<Back, string> = { studio: '攝影棚', plain: '單色', clear: '透明' };
export const ASPECT_LABEL: Record<Aspect, string> = {
  '3:4': '3:4 直式',
  '1:1': '1:1 正方形',
  '4:3': '4:3 橫式',
  '9:16': '9:16 手機直式',
  '16:9': '16:9 寬螢幕',
};
export const ANGLE_LABEL: Record<AngleId, string> = {
  now: '現在的角度',
  front: '正面',
  quarter: '斜前方',
  side: '側面',
  back: '背面',
  top: '頭頂',
};
export const SHELL_LABEL: Record<ShellKind, string> = { card: '髮片', tube: '實心髮束' };
export const TARGET_LABEL: Record<Target, string> = {
  blender: 'Blender',
  unreal: 'Unreal',
  maya: 'Maya',
};
export const TARGET_HINT: Record<Target, string> = {
  blender: '檔案 → 匯入 → Alembic，選這個檔。會變成一個「Curves」物件，粗細也在裡面。',
  unreal:
    '開啟 Groom 與 Alembic Groom Importer 外掛後，把檔案拖進內容瀏覽器，選 Groom。單位是公分、上面是 Z；引導線、粗細、顏色都在裡面。',
  maya: '快取 → Alembic 快取 → 匯入 Alembic。會變成曲線，可以再轉成 XGen 的引導線。單位是公分。',
};
