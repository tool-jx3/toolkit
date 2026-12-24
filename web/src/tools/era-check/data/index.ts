/** 全部的考證資料。加一樣東西：寫進對應主題的檔案，出處加進 sources.ts */
import { ARMS } from './arms';
import { CASE } from './case';
import { COMM } from './comm';
import { DESK } from './desk';
import { FOOD } from './food';
import { HOME } from './home';
import { LIGHT } from './light';
import { MEDIA } from './media';
import { MOVE } from './move';
import { TOWN } from './town';
import type { Item } from './types';
import { WEAR } from './wear';

export * from './types';

export const ITEMS: readonly Item[] = [
  ...LIGHT,
  ...COMM,
  ...MEDIA,
  ...MOVE,
  ...CASE,
  ...ARMS,
  ...FOOD,
  ...HOME,
  ...WEAR,
  ...DESK,
  ...TOWN,
];
