/** 瀏覽器之間直接互連的共用型別（見 index.ts） */

/** 連進來的另一個分頁或另一台電腦 */
export interface Peer {
  id: string;
  /** 認得出是同一個人的代號：同瀏覽器的分頁是 `tab:<席位>`，連線來的是 `net:<驗證過的代號>:<席位>` */
  identity: string;
  /** tab＝同一個瀏覽器的另一個分頁；net＝經過網路 */
  via: 'tab' | 'net';
}

export interface LinkHandlers {
  onPeer(peer: Peer): void;
  onGone(id: string): void;
  onMessage(id: string, message: unknown): void;
  onBytes(id: string, name: string, bytes: Uint8Array<ArrayBuffer>): void;
  /** 某個人連不上（大多是對方的網路擋住了直接連線） */
  onBlocked?(): void;
}

export interface Link {
  send(to: string, message: unknown): void;
  sendBytes(to: string, name: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>;
  /** 請對方離開並且不再讓他連進來 */
  drop(id: string): void;
  close(): void;
}

/** 開房的人的連線：同瀏覽器的分頁與網路上的人一起管 */
export interface HostLink extends Link {
  /** 邀請用的房號（`<房名>~<開房者的代號>`）；網路那一邊準備好才有 */
  readonly roomId: Promise<string>;
}

export interface TurnServer {
  urls: string;
  username?: string;
  credential?: string;
}

/** 一則訊息、一個檔案最大多少（超過不收） */
export const MAX_MESSAGE = 8 * 1024 * 1024;
export const MAX_FILE = 24 * 1024 * 1024;
