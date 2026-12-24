/** 加入的那一邊：送出「我要做什麼」，照開房的人送來的更新畫面。圖用到才要。 */
import { assetIdFor } from '@/core/assets';
import { enterRoom, type Link, type LinkHandlers } from '@/core/peer';
import { type Files, readFileName } from './host';
import type { Ask, Fx } from './live';
import { emptyTables, type Role, type Tables, WIRE_VERSION } from './model';
import type { Op } from './ops';
import type { Speech } from './say';
import { applyDiff, type Diff } from './view';

export interface Door {
  room: string;
  lock: boolean;
  watch: boolean;
  full: boolean;
}
export type NoReason = 'pass' | 'full' | 'kicked' | 'version' | 'watch';
export interface GuestEvents {
  /** 找到房間了（門口的資訊） */
  onDoor(door: Door): void;
  onIn(me: string, t: Tables): void;
  onTables(t: Tables): void;
  onNo(why: NoReason): void;
  onFx(fx: Fx): void;
  onError(text: string): void;
  onAsset(id: string): void;
  /** 開房的人斷線了；會自己再連 */
  onLost(bye: boolean): void;
  onBlocked(): void;
}
export interface Hello {
  name: string;
  color: string;
  role: Extract<Role, 'player' | 'watch'>;
  pass: string;
}

export class Guest {
  private readonly link: Link;
  private host = '';
  private tables: Tables = emptyTables('', '');
  private hello: Hello | null = null;
  private inside = false;
  private readonly asked = new Set<string>();

  constructor(
    roomId: string,
    private readonly seat: number,
    private readonly files: Files,
    private readonly on: GuestEvents,
    open: (id: string, seat: number, on: LinkHandlers) => Link = enterRoom,
  ) {
    this.link = open(roomId, seat, {
      onPeer: (p) => {
        this.host = p.id;
        this.asked.clear();
      },
      onGone: (id) => {
        if (id !== this.host) return;
        this.host = '';
        this.lost(false);
      },
      onMessage: (_, m) => this.receive(m),
      onBytes: (_, name, bytes) => void this.gotFile(name, bytes),
      onBlocked: () => {
        if (!this.host) on.onBlocked();
      },
    });
  }

  private lost(bye: boolean): void {
    const was = this.inside;
    this.inside = false;
    if (was) this.on.onLost(bye);
  }

  /** 報上名字進房間；斷線後重新連上時會自己再報一次 */
  enter(hello: Hello): void {
    this.hello = hello;
    if (this.host)
      this.link.send(this.host, { t: 'hi', v: WIRE_VERSION, seat: this.seat, ...hello });
  }

  private receive(raw: unknown): void {
    const m = (raw ?? {}) as Record<string, unknown> & { t?: string };
    if (m.t === 'door') {
      this.on.onDoor(m as unknown as Door);
      if (Number(m.v) !== WIRE_VERSION) this.on.onNo('version');
      else if (this.hello) this.enter(this.hello);
    } else if (m.t === 'in') {
      this.inside = true;
      const t = emptyTables('', '');
      this.tables = applyDiff({ ...t, tabs: {} }, (m.all ?? {}) as Diff);
      this.on.onIn(String(m.me), this.tables);
    } else if (m.t === 'up') {
      this.tables = applyDiff(this.tables, (m.d ?? {}) as Diff);
      this.on.onTables(this.tables);
    } else if (m.t === 'fx') this.on.onFx(m.fx as Fx);
    else if (m.t === 'err') this.on.onError(String(m.text));
    else if (m.t === 'no') {
      this.inside = false;
      if (m.why !== 'pass') this.hello = null;
      this.on.onNo(m.why as NoReason);
    } else if (m.t === 'bye') this.lost(true);
  }

  send(op: Op): void {
    if (this.host) this.link.send(this.host, { t: 'op', op });
  }
  speak(s: Speech): void {
    if (this.host) this.link.send(this.host, { t: 'say', s });
  }
  request(a: Ask): void {
    if (this.host) this.link.send(this.host, { t: 'ask', a });
  }

  /** 跟開房的人要這些圖（要過的不再要） */
  want(ids: readonly string[]): void {
    const need = ids.filter((id) => !this.asked.has(id));
    if (!need.length || !this.host || !this.inside) return;
    for (const id of need) this.asked.add(id);
    this.link.send(this.host, { t: 'want', ids: need });
  }
  private async gotFile(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    const file = readFileName(name);
    if (!file || (await assetIdFor(bytes)) !== file.id) return;
    await this.files.put(file.id, new Blob([bytes], { type: file.type }));
    this.on.onAsset(file.id);
  }
  /** 自己放進來一張新的圖：送給開房的人，他再給別人 */
  async upload(id: string): Promise<void> {
    const blob = await this.files.get(id);
    if (!blob || !this.host) return;
    this.asked.add(id);
    await this.link.sendBytes(
      this.host,
      `${id}|${blob.type}`,
      new Uint8Array(await blob.arrayBuffer()),
    );
  }
  close(): void {
    this.link.close();
  }
}
