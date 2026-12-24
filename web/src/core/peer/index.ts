/**
 * core/peer：不用伺服器的多人連線。一個人開房（host），其他人連到他；同一個瀏覽器的分頁走 BroadcastChannel，
 * 不同電腦走 WebRTC（Trystero，要用到才載入）。只負責「誰連上了、把訊息送到」，內容是什麼由工具決定。
 *
 * ```ts
 * const link = openRoom('abcd1234', handlers);      // 開房
 * const id = await link.roomId;                            // 邀請用的房號
 * const link = enterRoom(id, seat, handlers);     // 加入；連到開房的人時叫 onPeer
 * ```
 *
 * 收到的東西都是別人送來的：一律當成不可信的輸入，檢查過才能用。
 */
import { hostTabs, joinTabs, TAB_ID, tabsSupported } from './tab';
import type { HostLink, Link, LinkHandlers, TurnServer } from './types';

export * from './types';

/** 房名（`~` 前面那一段；同瀏覽器的分頁靠它找到彼此） */
export const roomBase = (roomId: string): string => roomId.split('~')[0] ?? '';

/** 看起來是不是邀請用的房號 */
export const isRoomId = (v: string): boolean => /^[a-z0-9]{6,20}~[A-Za-z0-9]{16,32}$/.test(v);

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newRoomBase = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => LETTERS[n % LETTERS.length]).join(
    '',
  );

/** 開房。網路那一邊連不上時（離線）同瀏覽器的分頁照樣能用，`roomId` 會失敗 */
export function openRoom(base: string, on: LinkHandlers, turn: TurnServer[] = []): HostLink {
  const tabs = tabsSupported() ? hostTabs(base, on) : null;
  let net: HostLink | null = null;
  let closed = false;
  const ready = import('./net').then(({ hostNet }) => {
    if (closed) throw new Error('closed');
    net = hostNet(base, on, turn);
    return net.roomId;
  });
  ready.catch(() => {});
  const pick = (id: string): Link | null => (id.startsWith(TAB_ID) ? tabs : net);
  return {
    roomId: ready,
    send: (to, m) => pick(to)?.send(to, m),
    sendBytes: async (to, name, bytes) => pick(to)?.sendBytes(to, name, bytes),
    drop: (id) => pick(id)?.drop(id),
    close: () => {
      closed = true;
      tabs?.close();
      net?.close();
    },
  };
}

/** 加入別人開的房間：先找同瀏覽器的分頁，0.6 秒內沒有回應才走網路 */
export function enterRoom(roomId: string, seat: number, on: LinkHandlers): Link {
  let link: Link | null = null;
  let closed = false;
  let found = false;
  const tabs = tabsSupported()
    ? joinTabs(roomBase(roomId), seat, {
        ...on,
        onPeer: (p) => {
          /* 已經走網路了就不換 */
          if (link && link !== tabs) return;
          found = true;
          link = tabs;
          on.onPeer(p);
        },
      })
    : null;
  const timer = setTimeout(
    () => {
      if (found || closed || !isRoomId(roomId)) return;
      void import('./net').then(({ joinNet }) => {
        if (found || closed) return;
        tabs?.close();
        link = joinNet(roomId, on);
      }, on.onBlocked);
    },
    tabs ? 600 : 0,
  );
  return {
    send: (to, m) => link?.send(to, m),
    sendBytes: async (to, name, bytes) => link?.sendBytes(to, name, bytes),
    drop: (id) => link?.drop(id),
    close: () => {
      closed = true;
      clearTimeout(timer);
      if (link !== tabs) link?.close();
      tabs?.close();
    },
  };
}
