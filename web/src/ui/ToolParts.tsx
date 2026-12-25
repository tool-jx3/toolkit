/**
 * 合併的工具的頁面（registry 的 `parts`；2026-12-25）：一頁裡有好幾個部分，各有自己的設定、預覽與自動儲存。
 *
 * ```tsx
 * const PARTS = {
 *   'coin-clash': lazyPart(() => import('./MainPart')),
 *   'combat-page': lazyPart(() => import('./combat-page/App')),
 * };
 * export const App = () => <ToolParts tool="coin-clash" parts={PARTS} />;
 * ```
 *
 * 每個部分照樣用自己的 `ToolShell`（`toolId` 給部分的 id），切換列由 ToolShell 自動放（`PartNav`）。
 * 用到才載入（載入時先顯示頁首）；切走時畫面留著（`Activity`），切回來還在原本的地方。
 * `links`（`@/core/parts` 的 `linkParts`）：兩邊都有的東西跟著走（例：格子大小）。
 */
import { Activity, type ComponentType, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { type PartLinks, partFromUrl, rememberPart } from '@/core/parts';
import { getTool, type ToolEntry } from '@/registry';
import { ToolShell } from './ToolShell';

/** 用到才載入的部分（檔案匯出 `App`） */
export const lazyPart = (load: () => Promise<{ App: ComponentType }>) =>
  lazy(() => load().then((m) => ({ default: m.App })));

export interface ToolPartsProps {
  /** registry 裡的工具 id */
  tool: string;
  /** 部分的 id → 畫面（`lazyPart(...)`） */
  parts: Readonly<Record<string, ComponentType>>;
  /** 切換時把兩邊都有的東西帶過去（`linkParts`；出錯不影響切換） */
  links?: PartLinks;
}

export function ToolParts({ tool: id, parts, links }: ToolPartsProps) {
  const tool = getTool(id) as ToolEntry;
  const [current, setCurrent] = useState(() => partFromUrl(tool, location.hash));
  const [opened, setOpened] = useState<readonly string[]>([current]);
  const now = useRef(current);
  /** 網址沒有寫是哪一部分時看的是哪一個：按瀏覽器的上一頁回到那裡時要打開它，不是「上次看的」 */
  const home = useRef(current);
  useEffect(() => {
    /* 一開始就先記下來，之後才知道改了什麼 */
    rememberPart(tool.id, now.current);
    let ready = links?.enter(now.current).catch(() => undefined);
    const go = async () => {
      /* 頁內的連結（例如「跳到預覽」）不是切換 */
      if (location.hash && !(location.hash.slice(1) in parts)) return;
      const next = location.hash ? partFromUrl(tool, location.hash) : home.current;
      const from = now.current;
      if (next === from) return;
      now.current = next;
      try {
        await ready;
        ready = links?.carry(from, next);
        await ready;
      } catch {
        /* 帶不過去就各自照舊 */
      }
      /* 等的時候又切走了 */
      if (now.current !== next) return;
      rememberPart(tool.id, next);
      setOpened((list) => (list.includes(next) ? list : [...list, next]));
      setCurrent(next);
      window.scrollTo(0, 0);
    };
    const onHash = (e: HashChangeEvent) => {
      if (!(new URL(e.oldURL || location.href).hash.slice(1) in parts)) home.current = now.current;
      void go();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [tool, parts, links]);
  return opened.map((part) => {
    const Part = parts[part];
    return Part ? (
      <Activity key={part} mode={part === current ? 'visible' : 'hidden'}>
        <Suspense fallback={<ToolShell toolId={part} body={null} />}>
          <Part />
        </Suspense>
      </Activity>
    ) : null;
  });
}
