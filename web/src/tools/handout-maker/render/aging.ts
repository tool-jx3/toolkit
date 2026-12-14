/**
 * 紙張老化（2026-12-07，規格 F48～F51、3.13；畫法本站自己設計）：2026-12-13 搬進 `@/core/paperAging`
 * （畫法不變，這裡轉呼叫）。疊在主題的內容上面、證據小物下面（外形之內）。
 */
export { noise1, paintPaperAging as paintAging } from '@/core/paperAging';
