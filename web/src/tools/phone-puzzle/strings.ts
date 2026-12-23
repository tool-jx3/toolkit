import type { LineKind, Phone } from './model';

export const PHONE_LABEL: Record<Phone, string> = {
  rotary: '轉盤電話',
  push: '按鍵電話',
  booth: '公共電話',
};
export const KIND_LABEL: Record<LineKind, string> = {
  voice: '有人接',
  busy: '忙線',
  ring: '沒人接',
  fax: '傳真的雜音',
};
export const S = {
  name: '電話謎題',
  usage: [
    '玩家打開「玩家的 HTML」就有一支真的能撥的電話：撥對號碼會接通，聽到（看到）你寫的話；撥錯是空號。',
    '接通後可以做語音選單：一行寫一個，例如「1=門診時間是…」，玩家在通話中按 1 就會聽到。',
    '「印在電話簿上」的號碼會和湊數的人家混在一起，匯出成一頁電話簿給玩家查；沒打勾的號碼要靠別的線索。',
    '「唸出來」用的是玩家瀏覽器的語音，不同的電腦聲音不一樣，有的沒有中文語音；字一定會顯示。',
    '號碼和內容寫在 HTML 的原始碼裡，請玩家不要偷看。',
  ],
  player: {
    pickup: '拿起話筒',
    hangup: '掛斷',
    ready: '請撥號。',
    idle: '話筒掛著。',
    calling: '撥出中…',
    ringing: '嘟——嘟——',
    busy: '嘟、嘟、嘟、嘟。對方忙線中。',
    noanswer: '響了很久，沒有人接。',
    fax: '嗶——嘎嘎嘎——是傳真機的聲音。',
    ended: '電話斷了。',
    log: '撥過的電話',
    digit: '撥 {n}',
    screen: '撥出的號碼',
    mute: '聲音',
  },
} as const;
