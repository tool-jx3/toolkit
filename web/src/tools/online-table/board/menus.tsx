/** 桌面上按右鍵（手機長按）的選單 */
import {
  Copy,
  Eye,
  EyeOff,
  FlipVertical,
  Hand,
  Layers,
  Lock,
  MapPin,
  Package,
  Pencil,
  Plus,
  RotateCw,
  Square,
  StickyNote,
  Trash2,
  Users,
} from 'lucide-react';
import type { ContextMenuItem } from '@/ui';
import { uid } from '../chance';
import type { Member, Tables } from '../model';
import { mayAdd, mayEdit } from '../rights';
import { act, request } from '../session';
import { type ItemRef, openDialog, useBoard } from '../ui';
import { type Pt, snapTo } from './camera';

/** 有哪些棋子蓋在這一點上（拿牌以外的東西疊住時，從選單裡選） */
export function copyPiece(t: Tables, id: string): void {
  const p = t.pieces[id];
  if (!p) return;
  const { id: _id, z: _z, ...rest } = p;
  /* 名字尾巴的數字加一：哥布林 → 哥布林 2 → 哥布林 3 */
  const base = p.name.replace(/\s*\d+$/, '');
  const used = Object.values(t.pieces).flatMap((o) => {
    const m = /^(.*?)\s*(\d*)$/.exec(o.name);
    return m && m[1] === base ? [Number(m[2] || 1)] : [];
  });
  act({
    k: 'put',
    table: 'pieces',
    id: uid(),
    v: { ...rest, name: `${base} ${Math.max(1, ...used) + 1}`, x: p.x + 1 },
  });
}

export function menuFor(t: Tables, me: Member, it: ItemRef | null, at: Pt): ContextMenuItem[] {
  const gm = me.role === 'gm';
  const out: ContextMenuItem[] = [];
  const add = (
    label: string,
    icon: React.ReactNode,
    onSelect: () => void,
    more: Partial<ContextMenuItem> = {},
  ) => out.push({ label, icon, onSelect, ...more });
  if (!it) {
    const cell = snapTo({ x: at.x - 0.5, y: at.y - 0.5 }, 1);
    if (mayAdd(t, me)) {
      add('在這裡加棋子', <Plus />, () =>
        openDialog({ kind: 'edit', table: 'pieces', id: null, at: cell }),
      );
      add('在這裡放範圍', <Square />, () =>
        openDialog({
          kind: 'edit',
          table: 'areas',
          id: null,
          at: { x: cell.x + 0.5, y: cell.y + 0.5 },
        }),
      );
      add('在這裡放牌子', <StickyNote />, () =>
        openDialog({ kind: 'edit', table: 'notes', id: null, at: cell }),
      );
    }
    if (me.id) add('指一下這裡', <MapPin />, () => request({ t: 'ping', ...at }));
    return out;
  }
  if (!mayEdit(t, me, it)) return out;
  if (it.table === 'cards') {
    const c = t.cards[it.id];
    if (!c) return out;
    add(c.open ? '蓋起來' : '翻開', <FlipVertical />, () =>
      act({ k: 'card', id: c.id, do: c.open ? 'close' : 'open' }),
    );
    add('拿到手上', <Hand />, () => act({ k: 'card', id: c.id, do: 'take' }));
    add('轉 90 度', <RotateCw />, () =>
      act({ k: 'card', id: c.id, do: 'move', x: c.x, y: c.y, rot: c.rot + 90 }),
    );
    add('放回牌堆最上面', <Layers />, () => act({ k: 'card', id: c.id, do: 'top' }), {
      separatorBefore: true,
    });
    add('放進用過的牌', <Trash2 />, () => act({ k: 'card', id: c.id, do: 'used' }));
    return out;
  }
  const { table, id } = it;
  const set = (v: Record<string, unknown>) => () => act({ k: 'put', table, id, v });
  add('編輯', <Pencil />, () => openDialog({ kind: 'edit', table, id }));
  if (table === 'pieces') {
    const p = t.pieces[id]!;
    for (const f of [...(p.faces.length ? [{ label: '' }] : []), ...p.faces.slice(0, 8)])
      if (f.label !== p.face) add(`差分：${f.label || '通常'}`, <Users />, set({ face: f.label }));
    const top = Math.max(0, ...Object.values(t.pieces).map((o) => o.z));
    add('放到最上面', <Layers />, set({ z: top + 1 }), { separatorBefore: true });
    add('轉 45 度', <RotateCw />, set({ rot: (p.rot + 45) % 360 }));
    if (gm) {
      add(
        p.hidden ? '給玩家看' : '藏起來（只有 GM 看得到）',
        p.hidden ? <Eye /> : <EyeOff />,
        set({ hidden: !p.hidden }),
      );
      add(p.locked ? '解除鎖定' : '鎖住不讓人動', <Lock />, set({ locked: !p.locked }));
    }
    if (mayAdd(t, me)) add('複製一個', <Copy />, () => copyPiece(t, id));
    add('收進待機區', <Package />, set({ place: 'wait' }));
  } else if (table === 'areas') {
    const a = t.areas[id]!;
    if (a.shape !== 'circle' && a.shape !== 'diamond')
      add('轉 45 度', <RotateCw />, set({ rot: (a.rot + 45) % 360 }));
  } else if (table === 'covers') {
    const c = t.covers[id]!;
    if (c.mask)
      add(
        c.open ? '重新蓋住' : '打開（給玩家看底下）',
        c.open ? <EyeOff /> : <Eye />,
        set({ open: !c.open }),
      );
  } else {
    const n = t.notes[id]!;
    add(n.open ? '蓋起來' : '翻開給大家看', <FlipVertical />, set({ open: !n.open }));
    if (gm)
      add(
        n.hidden ? '給玩家看' : '藏起來（只有 GM 看得到）',
        n.hidden ? <Eye /> : <EyeOff />,
        set({ hidden: !n.hidden }),
      );
  }
  add(
    '刪除',
    <Trash2 />,
    () => {
      act({ k: 'del', table, id });
      useBoard.setState({ picked: null });
    },
    { danger: true, separatorBefore: true },
  );
  return out;
}
