/** 現成的外觀（只換樣子與動態，不動內容）、現成的內容（加一張新的） */
import type { FontValue } from '@/core/fonts';
import { base, type Colors, newPage, type Page, type PopupDoc } from './model';

type Look = Partial<Omit<PopupDoc, 'pages' | 'current' | 'preset' | 'polish'>>;
export interface Preset {
  id: string;
  name: string;
  look: Look;
}
const font = (family: string, weight: number): FontValue => ({ source: 'google', family, weight });
const colors = (main: string, sub: string, bg: string, ink: string, alert = '#ff4d73'): Colors => ({
  main,
  sub,
  base: bg,
  ink,
  alert,
});

export const PRESETS: readonly Preset[] = [
  { id: 'cyan', name: '青色投影', look: {} },
  {
    id: 'alert',
    name: '紅色警報',
    look: {
      frame: 'warn',
      pattern: 'slant',
      colors: colors('#ff3b4e', '#ff9a3c', '#1b0509', '#ffe9e6', '#ffd23c'),
      opening: 'glitch',
      idle: 'breath',
      glitch: 140,
    },
  },
  {
    id: 'terminal',
    name: '綠色終端機',
    look: {
      frame: 'window',
      pattern: 'lines',
      colors: colors('#4dff88', '#c8ff4d', '#04140a', '#d3ffe0', '#ffb13c'),
      titleFont: font('DotGothic16', 400),
      font: font('Noto Sans TC', 500),
      codeFont: font('VT323', 400),
      opening: 'scan',
      typing: true,
      keep: 30,
      split: 40,
    },
  },
  {
    id: 'glass',
    name: '毛玻璃',
    look: {
      frame: 'glass',
      pattern: 'none',
      colors: colors('#a9c8ff', '#e6b8ff', '#1c2540', '#ffffff'),
      fill: 62,
      glow: 50,
      titleFont: font('Noto Sans TC', 700),
      codeFont: font('Rajdhani', 500),
      opening: 'zoom',
      closing: 'fade',
      glitch: 0,
      split: 50,
      scan: 20,
    },
  },
  {
    id: 'amber',
    name: '琥珀儀表',
    look: {
      frame: 'bracket',
      pattern: 'dots',
      colors: colors('#ffb02e', '#ff6a2a', '#191003', '#fff3da', '#ff5247'),
      codeFont: font('Chakra Petch', 500),
      opening: 'frame',
      idle: 'flicker',
      keep: 18,
    },
  },
  {
    id: 'violet',
    name: '霓虹紫',
    look: {
      frame: 'double',
      pattern: 'plus',
      colors: colors('#ff5fd2', '#7a5cff', '#14082a', '#fdeaff', '#4df3ff'),
      codeFont: font('Orbitron', 500),
      opening: 'side',
      glow: 150,
      split: 160,
      idle: 'sweep',
    },
  },
  {
    id: 'bridge',
    name: '艦橋',
    look: {
      frame: 'notch',
      pattern: 'grid',
      colors: colors('#6ab7ff', '#7dffe0', '#060f22', '#eef6ff', '#ff7a59'),
      codeFont: font('Michroma', 400),
      opening: 'shutter',
      closing: 'back',
    },
  },
  {
    id: 'hexa',
    name: '六角防護',
    look: {
      frame: 'hex',
      pattern: 'hex',
      colors: colors('#38e8c6', '#b6ff5e', '#041a1c', '#e7fffa', '#ff6a5c'),
      codeFont: font('Chakra Petch', 500),
      opening: 'iris',
    },
  },
  {
    id: 'console',
    name: '彩條控制台',
    look: {
      frame: 'bars',
      pattern: 'none',
      colors: colors('#ff9f6b', '#c79bff', '#0c0a12', '#fff2e6', '#ff5a5a'),
      codeFont: font('Rajdhani', 700),
      opening: 'shutter',
      fill: 94,
      glow: 30,
      glitch: 30,
      split: 40,
      scan: 40,
    },
  },
  {
    id: 'board',
    name: '電路板',
    look: {
      frame: 'circuit',
      pattern: 'dots',
      colors: colors('#e8d36a', '#5ad1a0', '#08160f', '#fffbe0', '#ff6d4d'),
      opening: 'blocks',
      typing: true,
    },
  },
  {
    id: 'scope',
    name: '狙擊鏡',
    look: {
      frame: 'scope',
      pattern: 'none',
      colors: colors('#9cff57', '#e9ff8a', '#0a1406', '#f1ffe4', '#ff5b4a'),
      fill: 74,
      opening: 'frame',
      keep: 25,
    },
  },
  {
    id: 'rain',
    name: '資料雨',
    look: {
      frame: 'cut',
      pattern: 'rain',
      colors: colors('#3cf07a', '#a8ffcf', '#020b06', '#e2ffec', '#ff4d73'),
      codeFont: font('DotGothic16', 400),
      opening: 'blocks',
      typing: true,
      idle: 'flicker',
    },
  },
  {
    id: 'lab',
    name: '白色研究所',
    look: {
      frame: 'tab',
      pattern: 'grid',
      colors: colors('#0f7fb8', '#1fb7a6', '#f3f8fb', '#17313f', '#d92f4b'),
      fill: 94,
      glow: 0,
      codeFont: font('Chakra Petch', 600),
      opening: 'beam',
      glitch: 60,
      split: 60,
      scan: 40,
    },
  },
  {
    id: 'ghost',
    name: '殘缺的投影',
    look: {
      frame: 'bracket',
      pattern: 'lines',
      colors: colors('#8fd8ff', '#ffffff', '#0a1a2c', '#e9f8ff', '#ff6f91'),
      fill: 45,
      glow: 130,
      tint: 85,
      opening: 'project',
      idle: 'flicker',
      closing: 'glitch',
      keep: 55,
      split: 170,
    },
  },
  {
    id: 'mono',
    name: '黑白機密',
    look: {
      frame: 'double',
      pattern: 'slant',
      colors: colors('#f2f2f2', '#9c9c9c', '#0b0b0c', '#ffffff', '#ff3040'),
      glow: 25,
      tint: 100,
      titleFont: font('Noto Serif TC', 900),
      codeFont: font('Special Elite', 400),
      opening: 'side',
      typing: true,
      closing: 'off',
      split: 60,
    },
  },
  {
    id: 'candy',
    name: '粉彩手機',
    look: {
      frame: 'glass',
      pattern: 'plus',
      colors: colors('#ff7fb2', '#7fc8ff', '#fff4fa', '#5a2f4a', '#ff3f7d'),
      fill: 92,
      glow: 20,
      titleFont: font('Huninn', 400),
      font: font('Huninn', 400),
      codeFont: font('Chakra Petch', 600),
      opening: 'zoom',
      idle: 'sweep',
      glitch: 0,
      split: 60,
      scan: 0,
    },
  },
];

/** 只換外觀與動態；內容、尺寸、重播、停多久照舊 */
export function applyLook(d: PopupDoc, id: string): PopupDoc {
  const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0]!;
  const f = base();
  return {
    ...f,
    ...p.look,
    preset: p.id,
    pages: d.pages,
    current: d.current,
    width: d.width,
    ratio: d.ratio,
    size: d.size,
    margin: d.margin,
    speed: d.speed,
    hold: d.hold,
    repeat: d.repeat,
    seed: d.seed,
    ...(d.polish ? { polish: d.polish } : {}),
  };
}

type Words = Partial<Omit<Page, 'id' | 'kind' | 'image'>>;
export const CONTENTS: readonly { id: string; name: string; page: Words }[] = [
  {
    id: 'secret',
    name: '秘密 HO',
    page: {
      tag: 'HANDOUT 02',
      title: '你的秘密',
      slot: 'lock',
      body: '你其實**見過兇手**。\n三年前的那場事故裡，是對方把你從車裡拖出來的。你欠他一條命。\n\n# 使命\n- 查出他為什麼回來\n- 不讓其他人知道你們認識\n\n!這張只有你看得到，請不要念出來。',
      foot: '僅限本人閱覽',
    },
  },
  {
    id: 'mission',
    name: '任務簡報',
    page: {
      tag: '任務簡報',
      title: '回收失聯的列車',
      slot: 'target',
      rows: '地點：環狀線 地下四層\n時限：120 分鐘\n報酬：每人 40 萬',
      body: '- 確認七號車廂的乘客人數\n- 關掉車頭的發報機\n- 帶回駕駛的紀錄卡\n\n!列車不在時刻表上。看到它進站時，先確認車門上的編號。',
      buttons: '接受｜再想想',
      foot: '看完後自動刪除',
    },
  },
  {
    id: 'warning',
    name: '系統警告',
    page: {
      tag: '系統警告',
      title: '偵測到未登錄的生命反應',
      slot: 'radar',
      rows: '數量：1\n距離：11 公尺\n方向：正在靠近',
      body: '!請立刻離開目前的位置。',
      buttons: '知道了',
    },
  },
  {
    id: 'profile',
    name: '身分檔案',
    page: {
      tag: '市民資料庫',
      title: '林曜',
      slot: 'body',
      rows: '編號：TW-2207-118\n年齡：27\n職業：義肢技師\n權限：B 級\n狀態：失蹤',
      body: '最後一次刷卡紀錄在**舊港區 14 號倉庫**，兩分鐘後全區停電。',
      foot: '資料更新於 03:12',
    },
  },
  {
    id: 'call',
    name: '通訊來電',
    page: {
      tag: '來電中',
      title: '未知的號碼',
      slot: 'wave',
      body: '「……聽得到嗎？不要說話，聽我說就好。」\n「站在你旁邊的那個人，**昨天就已經死了**。」',
      buttons: '接聽｜掛斷',
      foot: '訊號強度 12%',
    },
  },
  {
    id: 'record',
    name: '研究紀錄',
    page: {
      tag: '觀察紀錄 第 31 天',
      title: '樣本開始模仿聲音',
      slot: 'dna',
      rows: '樣本：C-09\n體溫：36.4 度\n紀錄者：陳博士',
      body: '早上它說了我女兒的名字。\n我沒有在實驗室提過她。\n\n---\n下午開始，觀察窗的**裡面**多了一層霧。',
      foot: '第 31 頁，共 31 頁',
    },
  },
  {
    id: 'scan',
    name: '物品掃描',
    page: {
      tag: '掃描結果',
      title: '不明的金屬片',
      slot: 'globe',
      rows: '材質：無法辨識\n年代：約 1 萬 2 千年前\n輻射：安全範圍',
      body: '表面的刻痕和你手機的電路**完全一樣**。',
      buttons: '收下｜放回去',
    },
  },
  {
    id: 'lockdown',
    name: '封鎖倒數',
    page: {
      tag: '自動封鎖程序',
      title: '00:10:00',
      slot: 'matrix',
      body: '!十分鐘後，本區所有出口將永久關閉。\n要取消，請在中控室**同時**輸入兩組不同的密碼。',
      buttons: '輸入密碼',
      foot: '本程序無法從外部中止',
    },
  },
  {
    id: 'vital',
    name: '生命徵象',
    page: {
      tag: '遠端監測',
      title: '心跳停止',
      slot: 'pulse',
      rows: '對象：隊員 03\n心跳：0\n位置：移動中',
      body: '!心跳已經停止，但是訊號仍在往你的方向移動。',
    },
  },
  {
    id: 'city',
    name: '城市廣播',
    page: {
      tag: '全區廣播',
      title: '今晚請不要抬頭',
      slot: 'city',
      body: '受天候影響，今晚 22:00 到 04:00 之間，請拉上窗簾，並**不要回應窗外的光**。\n感謝您的配合。',
      foot: '市政府 防災中心',
    },
  },
  {
    id: 'auth',
    name: '指紋驗證',
    page: {
      tag: '驗證',
      title: '身分確認完成',
      slot: 'finger',
      rows: '使用者：管理員\n上次登入：今天 04:44',
      body: '歡迎回來。\n!上次登入的人，用的是**同一根手指**。',
      buttons: '進入｜登出',
    },
  },
  { id: 'blank', name: '空白', page: { title: '標題', body: '在這裡打字。' } },
];
export const contentPage = (id: string): Page =>
  newPage(CONTENTS.find((c) => c.id === id)?.page ?? {});
