/** 可以自己下載、拿來載入的模型（使用者指定要附連結）。逐一確認過授權；檔案都在作者的頁面，本站沒有附。 */
export interface Source {
  id: string;
  kind: 'hair' | 'wear';
  name: string;
  /** 有什麼 */
  what: string;
  /** 下載哪一個檔案 */
  pick: string;
  license: string;
  url: string;
}
export const SOURCES: readonly Source[] = [
  {
    id: 'any-hair',
    kind: 'hair',
    name: 'AnyHair 的範例髮型',
    what: '27 種做好的髮型：雙馬尾、丸子頭、辮子、長髮、短髮',
    pick: '檔名有 P2 或 p2 的比較小，手機也順；h35 開頭的很大',
    license: '專案是 Apache-2.0；髮型是 AI 產生的，作者沒有另外寫來源',
    url: 'https://github.com/baitouwuya/any-hair/tree/main/web/public/samples',
  },
  {
    id: 'vroid-samples',
    kind: 'hair',
    name: 'VRoid 官方的 CC0 範例角色',
    what: '髮型最適合動漫人體：男、女髮型範例，還有 Vita、千駄ヶ谷篠等角色',
    pick: 'HairSample_Female.vrm、HairSample_Male.vrm，按檔名再按下載',
    license: 'CC0，可以自由使用',
    url: 'https://github.com/madjin/vrm-samples/tree/master/vroid/beta',
  },
  {
    id: 'vroid-samples-wear',
    kind: 'wear',
    name: 'VRoid 官方的 CC0 範例角色',
    what: '同一批角色身上的上衣、褲子、裙子、鞋子可以單獨拿來穿',
    pick: 'Sendagaya_Shino.vrm、Victoria_Rubin.vrm、Vita.vrm（不是 clothes 資料夾，那裡的衣服沒有骨架）',
    license: 'CC0，可以自由使用',
    url: 'https://github.com/madjin/vrm-samples/tree/master/vroid/beta',
  },
  {
    id: 'seed-san',
    kind: 'wear',
    name: 'Seed-san（VRM 官方的示範角色）',
    what: '連身的機能服、背包與機械手臂，也有短髮',
    pick: '按檔案頁右上角的下載按鈕',
    license: '要標出作者（株式会社バーチャルキャスト）',
    url: 'https://github.com/madjin/vrm-samples/blob/master/Seed-san/vrm/Seed-san.vrm',
  },
  {
    id: 'vroid-studio',
    kind: 'hair',
    name: 'VRoid Studio（免費軟體）',
    what: '自己捏髮型，或用裡面附的；電腦與 iPad 都有',
    pick: '在軟體裡存成 VRM，再放進來',
    license: '自己做的歸自己；附的項目照官方的說明',
    url: 'https://vroid.com/studio',
  },
  {
    id: 'vroid-studio-wear',
    kind: 'wear',
    name: 'VRoid Studio（免費軟體）',
    what: '自己畫衣服，或買、下載別人做的 VRoid 衣服穿上去',
    pick: '在軟體裡存成 VRM，再放進來',
    license: '自己做的歸自己；別人做的衣服照作者的說明',
    url: 'https://vroid.com/studio',
  },
];
