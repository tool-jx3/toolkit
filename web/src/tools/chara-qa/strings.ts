import type { PageSize } from './model';

export const PAGE_LABEL: Record<PageSize, string> = {
  auto: '一張到底',
  square: '方形 1:1',
  post: '直的 4:5',
  a4: '紙張 A4',
};
export const S = {
  name: '角色一問一答',
  usage: [
    '在「題目」選一套，或按「隨機抽」，也可以貼上自己的題目。',
    '在「回答」幫角色一題一題寫。沒寫的會留空線，可以印出來手寫。',
    '「角色」可以改成兩個人一起答，並放上立繪。',
    '「樣子」有 10 種。題目多的時候選固定大小，會自動分成好幾頁。',
    '想請別人回答時，在「匯出」複製分享連結，對方打開就有同一套題目。',
  ],
  share: {
    title: '把題目傳給別人',
    lead: '打開連結的人會拿到同一套題目，回答是空白的。',
    note: '題目都在連結裡，不會上傳到任何地方。你的回答不會一起傳出去。',
    generating: '正在產生…',
    tooLong: '題目太多，放不進連結。請少幾題，或改用複製文字。',
    link: '連結',
    copy: '複製連結',
    copied: '已複製分享連結',
    open: '開啟連結',
    count: (n: number, max: number) =>
      `內容 ${n.toLocaleString('en-US')} 字（上限 ${max.toLocaleString('en-US')} 字）`,
  },
} as const;
