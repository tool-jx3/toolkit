import type { SoundId } from './synth';

export const SOUND_NAME: Record<SoundId, string> = {
  knock: '敲門',
  creak: '門軸吱嘎',
  slam: '用力關門',
  lock: '上鎖',
  steps: '腳步聲',
  glass: '玻璃碎',
  thunder: '雷聲',
  gunshot: '槍聲',
  blade: '拔刀',
  punch: '重擊',
  heartbeat: '心跳',
  growl: '怪物低吼',
  shriek: '尖嘯',
  whisper: '耳語',
  bell: '鐘聲',
  phone: '電話鈴',
  alarm: '警報',
  magic: '施法',
  coins: '金幣',
  dice: '骰子',
};
export const S = {
  name: '音效板',
  usage: [
    '點一格就會響，也可以按鍵盤上標的那個鍵；再按一次會疊上去。設成「重複」的再按一次是停。',
    'Esc 把聲音全部停掉（慢慢淡出）。',
    '點過的那一格可以在左邊改名字、按鍵、音量、快慢，或換成自己的音檔。',
    '要給 CCFOLIA 用：在「匯出」下載 MP3，再上傳到房間的音效。',
    '內建的聲音都是程式算出來的，可以自由使用。',
  ],
} as const;
