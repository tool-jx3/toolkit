/** 地圖的右鍵選單：照點到的東西列出能做的事（同樣的事在設定欄、快捷鍵也做得到） */
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpToLine,
  Copy,
  Eye,
  EyeOff,
  LayoutGrid,
  Maximize,
  Minus,
  PenLine,
  Plus,
  Spline,
  Square,
  Trash2,
  Waypoints,
} from 'lucide-react';
import type { ContextMenuItem } from '@/ui';
import {
  addBend,
  addPlace,
  arrangePage,
  duplicateItems,
  findRoute,
  patchRoute,
  removeBend,
  removeItems,
  restackMark,
  setCorners,
  setSecret,
  snapTo,
  toPolygon,
} from './actions';
import { fitBoard, jumpAcross } from './boardHandle';
import type { PagePlan } from './draw/plan';
import { distanceToPath, outlineOf } from './geometry';
import type { Hit } from './hit';
import { DEFAULT_PLACE, LIMITS, type Page, type Pt } from './model';
import { askName, docNow, select, setTool, useUi, viewNow } from './store';
import { S } from './strings';

export interface MenuInput {
  hit: Hit | null;
  /** 選起來的（右鍵點到的東西在選取裡時是全部） */
  ids: readonly string[];
  /** 紙上的位置 */
  at: Pt;
  page: Page;
  plan: PagePlan;
  /** 點到角、彎算多近（紙上的 px） */
  near: number;
  complain: (reason: string | null) => void;
  made: (r: ReturnType<typeof addPlace>) => void;
}

/** at 最靠近折線的第幾段（多邊形加角、路線加彎） */
function nearestSegment(pts: readonly Pt[], at: Pt, closed: boolean): number {
  const list = closed ? [...pts, pts[0]] : pts;
  let best = 0;
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 1 < list.length; i++) {
    const d = distanceToPath([list[i], list[i + 1]], at);
    if (d < least) {
      least = d;
      best = i;
    }
  }
  return best;
}

export function boardMenu(m: MenuInput): ContextMenuItem[] {
  const { hit, ids, at, page, plan } = m;
  if (!hit)
    return [
      {
        label: S.menu.addPlace,
        icon: <Square />,
        onSelect: () => {
          const on = viewNow().snap;
          m.made(
            addPlace({
              x: snapTo(at.x - DEFAULT_PLACE.w / 2, on),
              y: snapTo(at.y - DEFAULT_PLACE.h / 2, on),
              shape: viewNow().shape,
            }),
          );
        },
      },
      {
        label: S.menu.arrange,
        icon: <LayoutGrid />,
        onSelect: () => m.complain(arrangePage()),
        disabled: page.places.length < 2,
      },
      { label: S.menu.fit, icon: <Maximize />, onSelect: fitBoard, separatorBefore: true },
    ];

  const d = docNow();
  const all = [...page.places, ...page.marks, ...page.doodles, ...d.routes].filter((x) =>
    ids.includes(x.id),
  );
  const hidden = all.length > 0 && all.every((x) => x.secret);
  const secret: ContextMenuItem = {
    label: hidden ? S.menu.reveal : S.menu.hide,
    icon: hidden ? <Eye /> : <EyeOff />,
    onSelect: () => setSecret(ids, !hidden),
  };
  const remove: ContextMenuItem = {
    label: S.menu.remove,
    icon: <Trash2 />,
    danger: true,
    separatorBefore: true,
    onSelect: () => removeItems(ids),
  };
  const copy: ContextMenuItem = {
    label: S.menu.duplicate,
    icon: <Copy />,
    onSelect: () => m.complain(duplicateItems(ids)),
  };
  if (ids.length > 1) return [secret, copy, remove];

  if (hit.type === 'place') {
    const p = page.places.find((x) => x.id === hit.id);
    if (!p) return [];
    const items: ContextMenuItem[] = [
      { label: S.menu.edit, icon: <PenLine />, onSelect: askName },
      {
        label: S.menu.connect,
        icon: <Waypoints />,
        onSelect: () => {
          setTool('route');
          useUi.setState({ from: p.id });
        },
      },
      secret,
      copy,
    ];
    if (p.shape === 'poly') {
      const pts = outlineOf(p);
      const i = pts.findIndex((q) => Math.hypot(q.x - at.x, q.y - at.y) <= m.near);
      if (i >= 0)
        items.push({
          label: S.menu.removeCorner,
          icon: <Minus />,
          disabled: pts.length <= 3,
          onSelect: () =>
            setCorners(
              p.id,
              pts.filter((_, k) => k !== i),
            ),
        });
      else
        items.push({
          label: S.menu.addCorner,
          icon: <Plus />,
          disabled: pts.length >= LIMITS.corners,
          onSelect: () => {
            const k = nearestSegment(pts, at, true) + 1;
            setCorners(p.id, [...pts.slice(0, k), at, ...pts.slice(k)]);
          },
        });
    } else items.push({ label: S.menu.toPoly, icon: <Spline />, onSelect: () => toPolygon(p.id) });
    return [...items, remove];
  }

  if (hit.type === 'route' || hit.type === 'badge') {
    const r = findRoute(d, hit.id);
    if (!r) return [];
    const items: ContextMenuItem[] = [];
    if (hit.type === 'badge')
      items.push({
        label: S.menu.jump,
        icon: <ArrowRight />,
        onSelect: () => jumpAcross(hit.id, hit.place),
      });
    const line = plan.lines.get(r.id);
    if (line && !line.touching) {
      const i = r.bends.findIndex((q) => Math.hypot(q.x - at.x, q.y - at.y) <= m.near);
      if (i >= 0)
        items.push({
          label: S.menu.removeBend,
          icon: <Minus />,
          onSelect: () => removeBend(r.id, i),
        });
      else
        items.push({
          label: S.menu.addBend,
          icon: <Spline />,
          disabled: r.bends.length >= LIMITS.bends,
          onSelect: () => {
            const a = plan.places.find((p) => p.place.id === r.a)?.center;
            const b = plan.places.find((p) => p.place.id === r.b)?.center;
            if (!a || !b) return;
            addBend(r.id, nearestSegment([a, ...r.bends, b], at, false), at);
            select([r.id]);
          },
        });
      if (r.bends.length)
        items.push({
          label: S.menu.straighten,
          icon: <Minus />,
          onSelect: () => patchRoute(r.id, { bends: [] }),
        });
    }
    if (r.way !== 'both')
      items.push({
        label: S.menu.swap,
        icon: <ArrowLeftRight />,
        onSelect: () => patchRoute(r.id, { way: r.way === 'go' ? 'back' : 'go' }),
      });
    return [...items, secret, remove];
  }

  if (hit.type === 'mark')
    return [
      copy,
      { label: S.item.front, icon: <ArrowUpToLine />, onSelect: () => restackMark(hit.id, true) },
      {
        label: S.item.toBack,
        icon: <ArrowDownToLine />,
        onSelect: () => restackMark(hit.id, false),
      },
      secret,
      remove,
    ];
  return [copy, secret, remove];
}
