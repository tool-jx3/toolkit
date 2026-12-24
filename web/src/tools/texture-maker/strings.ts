import type { Group } from './kinds';
import type { MapId } from './make';
import type { ShapeId } from './model';

export const GROUP_LABEL: Record<Group, string> = {
  stone: '石頭與磚',
  wood: '木頭',
  metal: '金屬',
  nature: '大自然',
  cloth: '布、皮、紙',
  odd: '其他',
};
export const MAP_LABEL: Record<MapId, string> = {
  lit: '底紋（有光影）',
  base: '原色（沒有光影）',
  normal: '法線',
  rough: '粗糙度',
  ao: '環境遮蔽',
  height: '高低',
  metal: '金屬度',
  glow: '發光',
};
/** 打包時的檔名：3D 軟體看得懂的英文 */
export const MAP_FILE: Record<MapId, string> = {
  lit: 'preview',
  base: 'basecolor',
  normal: 'normal',
  rough: 'roughness',
  ao: 'ao',
  height: 'height',
  metal: 'metallic',
  glow: 'emissive',
};
export const SHAPE_LABEL: Record<ShapeId, string> = {
  ball: '球',
  cube: '方塊',
  floor: '走在地上',
};
export const S = {
  name: '材質底紋',
  usage: [
    '先從「現成的」挑一個最像的，或在「材質」自己選一種，再調顏色、大小和起伏。',
    '「老舊」把它弄舊：磨損、裂縫、髒污、青苔、積水都可以疊在一起。',
    '四邊接得起來：「鋪開看」是好幾張排在一起的樣子，拿來鋪滿背景不會看到接縫。',
    '要用在 3D 軟體或遊戲引擎：切到「3D 用的貼圖」看法線、粗糙度這些圖，匯出時一次打包。',
    '也可以放自己的圖（布料、牆壁的照片）：自動把四邊接起來，再做出高低和法線。',
  ],
} as const;
