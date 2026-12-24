/** 檔名與「今天」用的日期時間：照使用者電腦的時區，不用 UTC（台灣早上 8 點以前 UTC 還是前一天） */
const pad2 = (n: number) => String(n).padStart(2, '0');

/** `YYYY-MM-DD` */
export const localIsoDate = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** 檔名用的日期時間：`YYYY-MM-DDTHH-MM-SS`（檔名不能有冒號） */
export const localFileStamp = (d: Date = new Date()): string =>
  `${localIsoDate(d)}T${pad2(d.getHours())}-${pad2(d.getMinutes())}-${pad2(d.getSeconds())}`;
