/**
 * 同一個瀏覽器的分頁之間（BroadcastChannel）：不經過網路，所以離線也能用，也讓開房的人在同一台電腦開第二個視窗。
 */
import type { Link, LinkHandlers } from './types';

type Wire =
  | { k: 'here'; from: string }
  | { k: 'hi'; from: string; to: string; seat: number }
  | { k: 'bye'; from: string; to: string }
  | { k: 'msg'; from: string; to: string; m: unknown }
  | { k: 'bin'; from: string; to: string; name: string; bytes: Uint8Array<ArrayBuffer> }
  | { k: 'who'; from: string };

const channelName = (base: string) => `trpg-toolkit:peer:${base}`;
/** 分頁的代號的開頭（網路來的代號只有英數字，不會撞） */
export const TAB_ID = 'tab-';
const newId = () => `${TAB_ID}${crypto.randomUUID()}`;

export const tabsSupported = (): boolean => typeof BroadcastChannel !== 'undefined';

/** 開房的那個分頁 */
export function hostTabs(base: string, on: LinkHandlers): Link {
  const me = newId();
  const ch = new BroadcastChannel(channelName(base));
  const peers = new Set<string>();
  const post = (w: Wire) => ch.postMessage(w);
  ch.onmessage = ({ data }: MessageEvent<Wire>) => {
    if (data.k === 'who') post({ k: 'here', from: me });
    else if (data.k === 'here' || data.to !== me) return;
    else if (data.k === 'hi') {
      if (peers.has(data.from)) return;
      peers.add(data.from);
      on.onPeer({ id: data.from, identity: `tab:${data.seat}`, via: 'tab' });
    } else if (!peers.has(data.from)) return;
    else if (data.k === 'bye') {
      peers.delete(data.from);
      on.onGone(data.from);
    } else if (data.k === 'msg') on.onMessage(data.from, data.m);
    else if (data.k === 'bin') on.onBytes(data.from, data.name, data.bytes);
  };
  const bye = () => {
    for (const to of peers) post({ k: 'bye', from: me, to });
  };
  const show = (e: PageTransitionEvent) => {
    if (e.persisted) post({ k: 'here', from: me });
  };
  window.addEventListener('pagehide', bye);
  window.addEventListener('pageshow', show);
  post({ k: 'here', from: me });
  return {
    send: (to, m) => post({ k: 'msg', from: me, to, m }),
    sendBytes: async (to, name, bytes) => post({ k: 'bin', from: me, to, name, bytes }),
    drop: (to) => {
      post({ k: 'bye', from: me, to });
      peers.delete(to);
    },
    close: () => {
      bye();
      window.removeEventListener('pagehide', bye);
      window.removeEventListener('pageshow', show);
      ch.close();
    },
  };
}

/** 加入的分頁：房間就開在同一個瀏覽器時會叫 onPeer */
export function joinTabs(base: string, seat: number, on: LinkHandlers): Link {
  const me = newId();
  const ch = new BroadcastChannel(channelName(base));
  let host = '';
  const post = (w: Wire) => ch.postMessage(w);
  ch.onmessage = ({ data }: MessageEvent<Wire>) => {
    if (data.k === 'here') {
      if (host === data.from) return;
      if (host) on.onGone(host);
      host = data.from;
      post({ k: 'hi', from: me, to: host, seat });
      on.onPeer({ id: host, identity: 'tab:host', via: 'tab' });
    } else if (data.k === 'who' || data.k === 'hi' || data.to !== me || data.from !== host) return;
    else if (data.k === 'bye') {
      const gone = host;
      host = '';
      on.onGone(gone);
    } else if (data.k === 'msg') on.onMessage(host, data.m);
    else on.onBytes(host, data.name, data.bytes);
  };
  const bye = () => {
    if (host) post({ k: 'bye', from: me, to: host });
  };
  const show = (e: PageTransitionEvent) => {
    if (!e.persisted) return;
    host = '';
    post({ k: 'who', from: me });
  };
  window.addEventListener('pagehide', bye);
  window.addEventListener('pageshow', show);
  post({ k: 'who', from: me });
  return {
    send: (to, m) => post({ k: 'msg', from: me, to, m }),
    sendBytes: async (to, name, bytes) => post({ k: 'bin', from: me, to, name, bytes }),
    drop: () => bye(),
    close: () => {
      bye();
      window.removeEventListener('pagehide', bye);
      window.removeEventListener('pageshow', show);
      ch.close();
    },
  };
}
