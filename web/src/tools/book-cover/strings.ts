import type { EmblemId } from '@/core/vector/emblems';
import type { BookText, Kind } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  tome: '皮面古書',
  novel: '小說',
  journal: '學術期刊',
  kids: '童書',
  magazine: '雜誌',
  notebook: '筆記本',
};
type Preset = BookText & {
  color: string;
  accent: string;
  emblem: EmblemId;
  thick: number;
  wear: number;
};
export const PRESETS: Record<Kind, Preset> = {
  tome: {
    title: '北谷異聞錄',
    sub: '卷之三　水中之月',
    author: '周慕寒 輯',
    publisher: '光緒廿六年 北谷書局',
    extra: '',
    blurb: '讀至月圓處，請闔上。',
    color: '#4a1f1a',
    accent: '#d2a64a',
    emblem: 'crescent',
    thick: 170,
    wear: 45,
  },
  novel: {
    title: '最後一班纜車',
    sub: '長篇推理小說',
    author: '林硯秋',
    publisher: '霧燈出版',
    extra: '「上車的有七個人，下車的有八個。」',
    blurb:
      '暴風雪封山的夜裡，纜車停在半空。\n車廂裡的七個人都說自己是最後一個上車的。\n\n而車票，只賣出了六張。',
    color: '#1d2b36',
    accent: '#d8472f',
    emblem: 'skull',
    thick: 90,
    wear: 8,
  },
  journal: {
    title: '海岸民俗學報',
    sub: 'Journal of Coastal Folklore',
    author: '密斯卡大學 人類學系',
    publisher: 'ISSN 0000-1928',
    extra:
      '第 17 卷 第 4 期\n沿海村落的「不點名」習俗|3\n漁船編號缺漏之統計|21\n論潮間帶石碑上的七種符號|48\n失蹤者名冊之再校訂|77\n書評：《深水的語法》|102',
    blurb: '本期第 48 至 76 頁應作者家屬要求抽除。\n如您手上的這一冊仍有該頁，請與編輯部聯絡。',
    color: '#e9e4d4',
    accent: '#1f4e5f',
    emblem: 'book',
    thick: 60,
    wear: 22,
  },
  kids: {
    title: '小兔子不要回頭',
    sub: '晚安故事繪本',
    author: '文．圖／棉花阿姨',
    publisher: '月亮書房',
    extra: '3～6 歲',
    blurb:
      '小兔子走在回家的路上，\n後面有人叫牠的名字。\n\n媽媽說過，聽到第三聲以前都不可以回頭。\n一聲。兩聲。',
    color: '#5bb7c9',
    accent: '#f2b632',
    emblem: 'wolf',
    thick: 40,
    wear: 12,
  },
  magazine: {
    title: '怪談月刊',
    sub: 'KAIDAN MONTHLY',
    author: '10 月號',
    publisher: '定價 120 元',
    extra:
      '獨家！第十三號倉庫的守夜人說話了\n讀者投稿：電梯多出來的那一樓\n特別企劃 全台凶宅地圖\n附錄：可以剪下來用的護身符',
    blurb: '下期預告\n\n我們收到一封沒有寄件人的信，\n裡面是下一期的校樣。',
    color: '#20242c',
    accent: '#ffd23c',
    emblem: 'eye',
    thick: 36,
    wear: 14,
  },
  notebook: {
    title: '調查紀錄',
    sub: '第 4 本',
    author: '陳以安',
    publisher: '',
    extra: '撿到請不要翻開\n請直接寄回警局',
    blurb: '',
    color: '#23272e',
    accent: '#b23a2e',
    emblem: 'key',
    thick: 70,
    wear: 35,
  },
};
/** 每一種的欄位名稱；null 是用不到 */
export const FIELDS: Record<Kind, Record<keyof BookText, string | null>> = {
  tome: {
    title: '書名',
    sub: '卷次或副標',
    author: '作者',
    publisher: '年代、出版',
    extra: null,
    blurb: '封底的字',
  },
  novel: {
    title: '書名',
    sub: '副標',
    author: '作者',
    publisher: '出版社',
    extra: '書腰的字（空白就沒有書腰）',
    blurb: '封底的介紹',
  },
  journal: {
    title: '刊名',
    sub: '外文刊名',
    author: '編者',
    publisher: '刊號',
    extra: '卷期與目錄',
    blurb: '封底的字',
  },
  kids: {
    title: '書名',
    sub: '系列',
    author: '作者',
    publisher: '出版社',
    extra: '圓標的字',
    blurb: '封底的故事',
  },
  magazine: {
    title: '刊名',
    sub: '外文刊名',
    author: '期數',
    publisher: '價錢',
    extra: '封面標題（一行一則）',
    blurb: '封底的字',
  },
  notebook: {
    title: '標籤的字',
    sub: '第幾本',
    author: '名字',
    publisher: null,
    extra: '便條紙（空白就沒有）',
    blurb: '封底的字',
  },
};
export const S = {
  name: '書封製作',
  usage: [
    '先選哪一種書；換種類時，你改過的字會留著，沒改過的換成那一種的範例。',
    '小說、童書、雜誌可以放自己的圖當封面；古書、期刊、筆記本用圖案。',
    '「立體」適合當線索圖，「整張展開」有封底、書脊、封面，可以印出來包在真的書上。',
    '期刊的目錄一行一篇，用「|」隔開頁碼；第一行是卷期。',
  ],
} as const;
