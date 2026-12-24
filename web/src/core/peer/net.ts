/**
 * 網路上的連線（WebRTC，用 Trystero）：兩邊的瀏覽器直接互連，內容不經過伺服器、一路加密。
 * 「找到對方」靠公開的 Nostr 中繼站交換加密過的連線資訊，不用帳號。這個檔案（與 Trystero）要用到才載入。
 *
 * 房號後面的 `~<代號>` 是開房者的公鑰代號：加入的人的瀏覽器會驗證，別人知道房號也冒充不了開房者。
 */
import { joinRoom, type Room, roles } from 'trystero';
import { type HostLink, type LinkHandlers, MAX_FILE, MAX_MESSAGE, type TurnServer } from './types';

const APP = 'trpg-toolkit/online-room';

interface Packet {
  m: unknown;
}

function wire(room: Room, on: LinkHandlers, accept: (peerId: string, admin: boolean) => boolean) {
  // biome-ignore lint/suspicious/noExplicitAny: Trystero 的泛型要 JSON 型別，這裡傳的是檢查過才用的 unknown
  const talk = room.makeAction<any>('talk');
  // biome-ignore lint/suspicious/noExplicitAny: 同上
  const file = room.makeAction<any>('file');
  const known = new Map<string, { user: string; admin: boolean }>();
  talk.onReceive(({ byteLength }) => byteLength <= MAX_MESSAGE);
  file.onReceive(({ byteLength }) => byteLength <= MAX_FILE);
  talk.onMessage((data: unknown, { peerId }) => {
    const who = known.get(peerId);
    if (who && accept(peerId, who.admin) && data && typeof data === 'object')
      on.onMessage(peerId, (data as Packet).m);
  });
  file.onMessage((data: unknown, { peerId, metadata }) => {
    const who = known.get(peerId);
    const name = (metadata as { name?: unknown } | undefined)?.name;
    if (!who || !accept(peerId, who.admin) || typeof name !== 'string') return;
    if (data instanceof Uint8Array) on.onBytes(peerId, name, new Uint8Array(data));
    else if (data instanceof ArrayBuffer) on.onBytes(peerId, name, new Uint8Array(data));
  });
  room.onError((e) => {
    if (e.code === 'peer-connect-failed') on.onBlocked?.();
  });
  return {
    known,
    send: (to: string, m: unknown) => {
      void talk.send({ m } as never, { target: to }).catch(() => {});
    },
    sendBytes: async (to: string, name: string, bytes: Uint8Array<ArrayBuffer>) => {
      await file.send(bytes as never, { target: to, metadata: { name } });
    },
  };
}

export function hostNet(base: string, on: LinkHandlers, turn: TurnServer[]): HostLink {
  const room = joinRoom(
    {
      appId: APP,
      use: [roles({ selfAsAdmin: true })],
      ...(turn.length ? { turnConfig: turn } : {}),
    },
    base,
  );
  const w = wire(room, on, () => true);
  room.onPeerJoin(({ peerId, userId }) => {
    w.known.set(peerId, { user: userId, admin: false });
    /* 房裡的人彼此也會連上；加入的人聽到這一聲才知道誰是開房的分頁 */
    w.send(peerId, { t: 'here' });
    on.onPeer({ id: peerId, identity: `net:${userId}`, via: 'net' });
  });
  room.onPeerLeave(({ peerId }) => {
    if (w.known.delete(peerId)) on.onGone(peerId);
  });
  return {
    roomId: room.getSelf().then((s) => s.roomId),
    send: w.send,
    sendBytes: w.sendBytes,
    drop: (id) => {
      const user = w.known.get(id)?.user;
      if (user) void room.ban(user).catch(() => {});
    },
    close: () => void room.leave().catch(() => {}),
  };
}

export function joinNet(roomId: string, on: LinkHandlers) {
  const room = joinRoom({ appId: APP, use: [roles()] }, roomId);
  let host = '';
  const w = wire(
    room,
    {
      ...on,
      onMessage: (id, m) => {
        if (!host && (m as { t?: string } | null)?.t === 'here') {
          host = id;
          on.onPeer({ id, identity: 'net:host', via: 'net' });
        } else if (id === host) on.onMessage(id, m);
      },
      onBytes: (id, name, bytes) => {
        if (id === host) on.onBytes(id, name, bytes);
      },
    },
    (_, admin) => admin,
  );
  room.onPeerJoin(({ peerId, userId, roles: r }) => {
    w.known.set(peerId, { user: userId, admin: r.includes('admin') });
  });
  room.onPeerLeave(({ peerId }) => {
    w.known.delete(peerId);
    if (peerId !== host) return;
    host = '';
    on.onGone(peerId);
  });
  return {
    send: w.send,
    sendBytes: w.sendBytes,
    drop: () => {},
    close: () => void room.leave().catch(() => {}),
  };
}
