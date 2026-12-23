/** 選一張圖：內建圖庫（館藏物品、老照片、程式畫的景）或上傳自己的 */
import { ImagePlus, Shuffle, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { createAssetStore } from '@/core/assets';
import { Button, cn, Dialog, Tabs } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { ARTS } from './arts';
import { noPic, type Pic, TOOL_ID } from './model';
import { PLATES, parsePlate } from './photo';
import { artLabel } from './sources';
import { S } from './strings';
import atlas from './thumbs/pics.webp';

export const assets = createAssetStore(TOOL_ID);

const COLS = 12;
const PLATE_IDS = Object.keys(PLATES);
const COUNT = ARTS.length + PLATE_IDS.length;
const ROWS = Math.ceil(COUNT / COLS);
const PLATE_GROUP = '天空透明的景';
const PLATE_FULL = '整張的景';
/** 整個畫面都有東西的（其他的天空是透明的） */
const FULL_PLATES = new Set(['corridor', 'moon', 'stars', 'abyss', 'bokeh']);
function cell(art: string): number {
  const p = parsePlate(art);
  return p ? ARTS.length + PLATE_IDS.indexOf(p.id) : ARTS.findIndex((a) => a.id === art);
}
/** 圖庫的小圖（全部拼在一張檔裡） */
export function ArtThumb({ art, className }: { art: string; className?: string }) {
  const i = cell(art);
  return (
    <span
      aria-hidden="true"
      className={cn('block aspect-square w-full bg-surface-3', className)}
      style={
        i < 0
          ? undefined
          : {
              backgroundImage: `url(${atlas})`,
              backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
              backgroundPosition: `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`,
            }
      }
    />
  );
}

interface Group {
  label: string;
  items: { art: string; label: string }[];
}
function groupsOf(kind: 'item' | 'photo'): Group[] {
  const out: Group[] = [];
  const put = (label: string, item: { art: string; label: string }) => {
    const g = out.find((v) => v.label === label);
    if (g) g.items.push(item);
    else out.push({ label, items: [item] });
  };
  if (kind === 'photo')
    for (const id of PLATE_IDS)
      put(FULL_PLATES.has(id) ? PLATE_FULL : PLATE_GROUP, {
        art: `plate:${id}:1`,
        label: PLATES[id]![0],
      });
  for (const a of ARTS) if (a.kind === kind) put(a.group, { art: a.id, label: a.label });
  return out;
}
const GROUPS = { photo: groupsOf('photo'), item: groupsOf('item') };
type Kind = keyof typeof GROUPS;

function Gallery({
  kind,
  now,
  onPick,
}: {
  kind: Kind;
  now: string;
  onPick: (art: string) => void;
}) {
  const cur = parsePlate(now);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {GROUPS[kind].map((g) => (
        <div key={g.label} className="flex min-w-0 flex-col gap-1.5">
          <h3 className="m-0 text-xs font-semibold text-muted">{g.label}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2">
            {g.items.map((q) => {
              const on = cur ? q.art.startsWith(`plate:${cur.id}:`) : q.art === now;
              return (
                <button
                  key={q.art}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPick(q.art)}
                  className={cn(
                    'focus-visible:focus-ring flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent',
                    on ? 'border-accent ring-1 ring-accent' : 'border-border',
                  )}
                >
                  <ArtThumb art={q.art} />
                  <span className="truncate px-1.5 py-1 text-xs">{q.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** 現在的圖、「換圖」（圖庫或上傳）；程式畫的景可以換一種 */
export function PicField({
  label,
  value,
  onChange,
  prefer = 'photo',
  onReset,
}: {
  label: string;
  value: Pic;
  onChange: (v: Pic) => void;
  /** 圖庫先開哪一頁 */
  prefer?: Kind;
  /** 有給時多一顆「改回範本的」 */
  onReset?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const plate = value.image ? null : parsePlate(value.art);
  const pick = (art: string) => {
    onChange(noPic(art));
    setOpen(false);
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一張圖的幾顆按鈕，不是表單分組
    <div role="group" aria-label={label} className="flex min-w-0 items-center gap-3">
      <span className="w-16 shrink-0 overflow-hidden rounded-md border border-border">
        <ArtThumb art={value.image ? '' : value.art} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate text-sm">
          <span className="font-medium">{label}</span>
          <span className="text-muted">
            ：{value.image ? value.image.name || '自己的圖' : artLabel(value.art) || '沒有圖'}
          </span>
        </span>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<ImagePlus />} onClick={() => setOpen(true)}>
            換圖
          </Button>
          {plate ? (
            <Button
              size="sm"
              icon={<Shuffle />}
              onClick={() => onChange(noPic(`plate:${plate.id}:${(plate.seed % 99) + 1}`))}
            >
              換一種長相
            </Button>
          ) : null}
          {onReset ? (
            <Button size="sm" icon={<Undo2 />} onClick={onReset}>
              改回範本的
            </Button>
          ) : null}
        </div>
      </div>
      <Dialog title={`換圖：${label}`} open={open} onOpenChange={setOpen} size="lg">
        <Tabs<Kind | 'upload'>
          aria-label="圖片來源"
          defaultValue={value.image ? 'upload' : prefer}
          items={[
            {
              value: 'item',
              label: '去背物品',
              content: <Gallery kind="item" now={value.image ? '' : value.art} onPick={pick} />,
            },
            {
              value: 'photo',
              label: '照片與景',
              content: <Gallery kind="photo" now={value.image ? '' : value.art} onPick={pick} />,
            },
            {
              value: 'upload',
              label: '上傳',
              content: (
                <div className="flex min-w-0 flex-col gap-2">
                  <DocImage
                    assets={assets}
                    value={value.image}
                    maxSide={2000}
                    onChange={(image) => {
                      onChange({ ...value, image });
                      if (image) setOpen(false);
                    }}
                  />
                  <p className="m-0 text-sm text-muted">
                    去背物品請用透明背景的 PNG 或 WebP。{S.uploadNote}
                  </p>
                </div>
              ),
            },
          ]}
        />
      </Dialog>
    </div>
  );
}
