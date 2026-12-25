/** 選一張圖：內建圖庫（館藏物品、老照片、程式畫的景、古典版畫）或上傳自己的 */
import { ImagePlus, Shuffle, Undo2 } from 'lucide-react';
import { useState } from 'react';
import type { ArtKind as Kind } from '@/core/artlib/gallery';
import { parsePlate } from '@/core/artlib/photo';
import { artLabel } from '@/core/artlib/sources';
import { createAssetStore } from '@/core/assets';
import { Button, Dialog, Tabs } from '@/ui';
import { ArtGallery, ArtThumb } from '@/ui/ArtGallery';
import { DocImage } from '@/ui/DocImage';
import { noPic, type Pic, TOOL_ID } from './model';
import { S } from './strings';

export const assets = createAssetStore(TOOL_ID);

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
              content: <ArtGallery kind="item" now={value.image ? '' : value.art} onPick={pick} />,
            },
            {
              value: 'photo',
              label: '照片與景',
              content: <ArtGallery kind="photo" now={value.image ? '' : value.art} onPick={pick} />,
            },
            {
              value: 'print',
              label: '古典版畫',
              content: <ArtGallery kind="print" now={value.image ? '' : value.art} onPick={pick} />,
            },
            {
              value: 'upload',
              label: '上傳',
              content: (
                <div className="flex min-w-0 flex-col gap-2">
                  <DocImage
                    cutout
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
