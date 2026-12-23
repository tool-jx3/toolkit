import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'browser-page';
export const KINDS = ['search', 'history', 'wiki', 'news', 'gone'] as const;
export type Kind = (typeof KINDS)[number];
export const DEVICES = ['desktop', 'phone'] as const;
export type Device = (typeof DEVICES)[number];
export interface PageDoc {
  kind: Kind;
  device: Device;
  dark: boolean;
  /** 網站的名字 */
  site: string;
  url: string;
  /** 搜尋的字、條目或新聞的標題 */
  title: string;
  /** 搜尋結果的說明、作者與日期、錯誤代碼 */
  sub: string;
  /** 每一種的寫法不一樣，見 BODY_HINT */
  body: string;
  /** 旁邊的小表（條目的資料、相關搜尋、相關新聞）：一行一個 */
  side: string;
  /** 其他分頁的名字，一行一個 */
  tabs: string;
  time: string;
  accent: string;
  battery: number;
  seed: number;
}
type Preset = Omit<PageDoc, 'kind' | 'device' | 'dark' | 'time' | 'battery' | 'seed'>;
export const PRESET: Record<Kind, Preset> = {
  search: {
    site: '尋跡',
    url: 'xunji.example/search?q=北谷鎮',
    title: '北谷鎮 地圖上找不到',
    sub: '約有 3 項結果（搜尋時間：0.09 秒）',
    body: '北谷鎮－消失的山中小鎮｜beigu-archive.example/history｜1969 年 10 月 9 日之後，這個鎮不再出現在任何一張官方地圖上。留下來的照片只有四張……\n有人去過北谷鎮嗎？（已鎖定）｜forum.example/t/90917｜17 樓：不要再問了。18 樓：我昨天才從那裡回來，鎮上的人都很好客。19 樓：我也是。20 樓：我也是。\n北谷療養院 訪客須知｜beigu-hospital.example/visit｜請於天黑前離開。若聽見有人叫您的名字，請勿回頭。',
    side: '北谷鎮 怎麼離開\n北谷鎮 鐘聲\n為什麼一直夢到同一條路\n1969 10 9 發生什麼事',
    tabs: '北谷鎮 地圖上找不到\n火車時刻表',
    accent: '#3d63c9',
  },
  history: {
    site: '瀏覽紀錄',
    url: 'browser://history',
    title: '10 月 9 日 星期四',
    sub: '',
    body: '03:33｜你還在看嗎｜localhost\n03:32｜你還在看嗎｜localhost\n02:58｜怎麼把門從裡面封起來｜xunji.example\n02:41｜敲門聲 三下 意思｜xunji.example\n02:12｜即時影像 - 門口攝影機｜cam.example\n01:50｜房東 電話 沒有人接｜xunji.example\n23:47｜租屋 北谷鎮 三樓 便宜｜rent.example\n22:05｜音樂 睡前｜video.example',
    side: '',
    tabs: '瀏覽紀錄\n即時影像 - 門口攝影機\n你還在看嗎',
    accent: '#3d63c9',
  },
  wiki: {
    site: '自由百科',
    url: 'wiki.example/北谷溪怪',
    title: '北谷溪怪',
    sub: '本條目需要更多來源佐證。',
    body: '北谷溪怪是流傳於北谷鎮一帶的未確認生物，最早的記載見於 1887 年的傳教士日記。目擊者的描述互相矛盾，但都提到「牠的影子比牠先到」。\n【歷史】\n1887 年，傳教士在日記中寫下「溪裡有東西在學我說話」。此後的二十年間，至少有九名村民在溪邊失蹤。\n1969 年的搜索行動沒有任何結果，搜索隊的無線電紀錄至今沒有公開。\n【特徵】\n身長估計三至五公尺。沒有眼睛。會模仿聽過的聲音，通常是最後一個受害者的聲音。\n【參見】\n北谷鎮、北谷療養院、集體失蹤事件',
    side: '分類｜未確認生物\n首次記載｜1887 年\n出沒地｜北谷溪上游\n目擊次數｜37\n最近一次｜昨天',
    tabs: '北谷溪怪 - 自由百科',
    accent: '#2f5fb3',
  },
  news: {
    site: '北谷日報',
    url: 'beigu-daily.example/local/19691010',
    title: '療養院三樓一夜清空　三十七人下落不明',
    sub: '記者 陳志明／北谷報導　10 月 10 日 06:12',
    body: '【本報訊】北谷慈恩療養院三樓昨夜發生集體失蹤事件，三十七名病患與兩名護理師在凌晨三點三十三分之後失去蹤影，房門全部由內反鎖。\n院方表示，監視畫面中看不到任何人離開。值班警衛則說，他整晚都聽到樓上有人在唱歌。\n警方已封鎖現場。截至發稿為止，失蹤者的家屬都表示「昨晚才接到他們的電話」。',
    side: '溪水一夜變紅　水利局：藻類所致\n鐘樓停擺第三天　鎮民：聲音還在\n尋人啟事增至十二張\n氣象：今夜濃霧，請勿外出',
    tabs: '北谷日報\n尋人啟事',
    accent: '#a3262b',
  },
  gone: {
    site: '網誌',
    url: 'blog.example/miehui/1009',
    title: '找不到這個頁面',
    sub: '404',
    body: '這篇文章已經被作者刪除。\n最後更新：10 月 9 日 03:33\n\n頁庫存檔裡只剩下一句話：\n「如果你看得到這一頁，表示它也看得到你。」',
    side: '',
    tabs: '找不到這個頁面',
    accent: '#6a5acd',
  },
};
export const initialDoc = (): PageDoc => ({
  kind: 'search',
  device: 'desktop',
  dark: false,
  time: '03:33',
  battery: 13,
  seed: 1,
  ...PRESET.search,
});
export function normalize(raw: unknown): PageDoc {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, KINDS, 'search');
  const f = PRESET[kind];
  return {
    kind,
    device: asOneOf(d.device, DEVICES, 'desktop'),
    dark: asBool(d.dark, false),
    site: asText(d.site, f.site, 20),
    url: asText(d.url, f.url, 120),
    title: asText(d.title, f.title, 60),
    sub: asText(d.sub, f.sub, 100),
    body: asText(d.body, f.body, 2000),
    side: asText(d.side, f.side, 400),
    tabs: asText(d.tabs, f.tabs, 200),
    time: asText(d.time, '03:33', 12),
    accent: asHex(d.accent, f.accent),
    battery: asInt(d.battery, 13, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<PageDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
