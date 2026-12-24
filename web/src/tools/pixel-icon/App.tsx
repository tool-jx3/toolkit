/** 像素圖示：390 個可愛的像素圖示，可以換色、改格子、自己畫、排成一張。規格：docs/refactor/specs/pixel-icon.md */
import { useDeferredValue, useMemo, useState } from 'react';
import { ICON_IDS, ICON_SETS } from '@/core/pixelicon/catalog';
import { INK } from '@/core/pixelicon/ramps';
import { Field, Select } from '@/ui';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { FPS, iconClip, iconPicture, sheetPicture } from './art';
import { sizeOf } from './compose';
import type { Pencil } from './draw';
import { Editor } from './Editor';
import { nameOf, tool } from './model';
import { ColorTab, DrawTab, LookTab, PickTab, SheetTab } from './Settings';
import { S } from './strings';

const TABS = [
  { value: 'pick', label: '圖示', content: <PickTab /> },
  { value: 'color', label: '顏色', content: <ColorTab /> },
  { value: 'look', label: '樣子', content: <LookTab /> },
  { value: 'draw', label: '自己畫', content: <DrawTab /> },
  { value: 'sheet', label: '排成一張', content: <SheetTab /> },
];
type Scope = 'group' | 'sheet' | 'own' | 'all';

export function App() {
  const d = useDeferredValue(tool.use((v) => v));
  const [view, setView] = useState('icon');
  const [pencil, setPencil] = useState<Pencil>({
    brush: 'pen',
    color: INK,
    size: 1,
    mirror: false,
  });
  const [scope, setScope] = useState<Scope>('group');
  const views = useMemo(
    () => [
      { value: 'icon', label: '圖示', picture: () => iconPicture(d), name: nameOf(d, d.pick) },
      {
        value: 'sheet',
        label: '排成一張',
        picture: () => sheetPicture(d),
        name: d.sheetTitle.trim() || '像素圖示',
      },
    ],
    [d],
  );
  const motion = useMemo(
    () => ({
      label: '會動的',
      clip: iconClip(d),
      fps: FPS,
      fpsOptions: [FPS],
      scaleOptions: [1, 2, 3, 4],
    }),
    [d],
  );
  const group = ICON_SETS.find((s) => s.id === d.group) ?? ICON_SETS[0]!;
  const lists: Record<Scope, { label: string; ids: readonly string[] }> = {
    group: { label: group.label, ids: group.ids },
    sheet: { label: '排成一張的那些', ids: d.sheet.map((s) => s.icon) },
    own: { label: '自己畫的', ids: d.own.map((o) => o.id) },
    all: { label: '全部', ids: ICON_IDS },
  };
  const picked = lists[scope].ids.length ? scope : 'group';
  const { ids } = lists[picked];
  const size = sizeOf(d);
  return (
    <PictureToolShell
      tool={tool}
      id="icon"
      name={S.name}
      title={nameOf(d, d.pick)}
      usage={S.usage}
      start="icon"
      view={view}
      onView={setView}
      onTab={(t) => {
        if (t === 'draw') setView('live');
        else if (t === 'sheet') setView('sheet');
        else if (t !== 'output') setView((v) => (v === 'live' || v === 'sheet' ? 'icon' : v));
      }}
      tabs={TABS}
      live={{ label: '改格子', content: <Editor pencil={pencil} onPencil={setPencil} /> }}
      motion={motion}
      views={views}
      below={
        view === 'icon'
          ? `${size} × ${size} 格，存成 ${size * d.dot} × ${size * d.dot}`
          : view === 'sheet'
            ? `${d.sheet.length} 個`
            : null
      }
      bundle={{
        label: `打包下載 ${ids.length} 個（ZIP）`,
        pictures: () =>
          ids.map((id, i) => ({
            name: `${String(i + 1).padStart(3, '0')}-${nameOf(d, id)}`,
            picture: iconPicture(d, id),
          })),
      }}
      options={
        <Field label="打包哪些" hint="配色、白邊、底板照現在的設定；格式選 SVG 就全部存成 SVG。">
          <Select<Scope>
            value={picked}
            onValueChange={setScope}
            data-testid="icon-scope"
            options={(Object.keys(lists) as Scope[])
              .filter((k) => lists[k].ids.length)
              .map((value) => ({
                value,
                label: `${lists[value].label}（${lists[value].ids.length}）`,
              }))}
          />
        </Field>
      }
    />
  );
}
