import type { Style } from './model';

export const STYLE_LABEL: Record<Style, string> = {
  award: '獎狀',
  diploma: '畢業證書（直式）',
  western: '西式證書',
  contract: '契約書（直式）',
  demon: '惡魔的契約',
};
export const S = {
  name: '證書與契約',
  usage: [
    '選一種樣子就會換上整份範例，再把字改成你的；換樣子之前想留著，先用右上角的「專案」存起來。',
    '內容按 Enter 換行。直式的由右往左排，字太多會自動縮小。',
    '簽名一行一位，寫成「職稱｜姓名」；姓名會用手寫的字簽上去。',
    '「多舊」拉高會變黃、起斑點、磨破邊；「換一種破損」只換破的位置。',
    '都是虛構的樣式，只當道具用，不要拿來冒充真的證書或契約。',
  ],
} as const;
export const signList = (t: string): { role: string; name: string }[] =>
  t
    .split('\n')
    .map((l) => l.split(/[｜|]/))
    .filter((p) => p.some((v) => v.trim()))
    .slice(0, 4)
    .map((p) =>
      p.length > 1
        ? { role: p[0]!.trim(), name: p.slice(1).join(' ').trim() }
        : { role: '', name: p[0]!.trim() },
    );
