/** 圖片：封面、封底、內文前後整頁的圖、內文裡的插圖 */
import { Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { type AssetImageRef, addImageFiles } from '@/core/assets';
import { Button, Field, ImageDrop, Section, Segmented, Select, Toggle, useToast } from '@/ui';
import {
  assets,
  type BookImage,
  IMAGE_PLACES,
  type ImageFit,
  type ImagePlace,
  nextNo,
  tool,
} from './model';
import { useBookCtx } from './useBook';

/** A5 滿版加出血印 350 dpi 要 2,975 px，留一點餘地 */
const IMAGE_SIDE = 3600;

export const PLACE_LABEL: Record<ImagePlace, string> = {
  cover: '封面',
  before: '內文前面（整頁）',
  inline: '內文裡',
  after: '內文後面（整頁）',
  back: '封底',
};
const FIT: readonly { value: ImageFit; label: string }[] = [
  { value: 'bleed', label: '滿版' },
  { value: 'page', label: '整頁' },
  { value: 'frame', label: '留邊' },
];

function Thumb({ image }: { image: AssetImageRef }) {
  const { images } = useBookCtx();
  const bmp = images.get(image.id);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx || !bmp) return;
    const k = Math.min(112 / bmp.width, 144 / bmp.height);
    ctx.clearRect(0, 0, 112, 144);
    const [w, h] = [bmp.width * k, bmp.height * k];
    ctx.drawImage(bmp, (112 - w) / 2, (144 - h) / 2, w, h);
  }, [bmp]);
  return (
    <canvas
      ref={ref}
      width={112}
      height={144}
      aria-hidden
      className="h-[72px] w-14 shrink-0 rounded-sm bg-surface-2"
    />
  );
}

/** 封面和封底各一張：換位置時擠掉的那張改到內文裡 */
export function movePlace(list: BookImage[], no: number, place: ImagePlace): void {
  for (const i of list)
    if (i.no !== no && i.place === place && (place === 'cover' || place === 'back'))
      i.place = 'inline';
  const it = list.find((i) => i.no === no);
  if (!it) return;
  if ((place === 'cover' || place === 'back') && it.place !== place) it.fit = 'bleed';
  it.place = place;
}

function ImageCard({ image: it }: { image: BookImage }) {
  const { book, setPage } = useBookCtx();
  const page = book.pages.findIndex((p) => p.image?.no === it.no);
  const edit = (fn: (i: BookImage) => void) =>
    tool.edit((d) => {
      const i = d.images.find((x) => x.no === it.no);
      if (i) fn(i);
    });
  return (
    <li
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-3"
      data-testid="image-card"
    >
      <div className="flex min-w-0 gap-3">
        <Thumb image={it.image} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <strong>圖 {it.no}</strong>
          <span className="truncate text-muted text-sm" title={it.image.name}>
            {it.image.name}（{it.image.width} × {it.image.height}）
          </span>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={page < 0} onClick={() => setPage(page)}>
              看這一頁
            </Button>
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() =>
                tool.edit((d) => {
                  d.images = d.images.filter((x) => x.no !== it.no);
                })
              }
            >
              拿掉
            </Button>
          </div>
        </div>
      </div>
      <Field
        label="放在"
        hint={
          it.place === 'inline'
            ? page < 0
              ? `在原稿要出現的地方寫一行 [插圖:${it.no}]。`
              : `原稿的 [插圖:${it.no}] 那裡。`
            : undefined
        }
      >
        <Select<ImagePlace>
          value={it.place}
          onValueChange={(v) => tool.edit((d) => movePlace(d.images, it.no, v))}
          options={IMAGE_PLACES.map((p) => ({ value: p, label: PLACE_LABEL[p] }))}
        />
      </Field>
      <Field label="大小" hint={it.fit === 'bleed' ? '鋪滿整頁，超出的地方裁掉。' : undefined}>
        <Segmented<ImageFit>
          fullWidth
          value={it.fit}
          onValueChange={(v) =>
            edit((i) => {
              i.fit = v;
            })
          }
          options={FIT}
        />
      </Field>
      {it.place === 'inline' || it.place === 'after' ? (
        <Field label="這一頁也印頁碼" layout="inline">
          <Toggle
            checked={it.folio}
            onCheckedChange={(v) =>
              edit((i) => {
                i.folio = v;
              })
            }
          />
        </Field>
      ) : null}
    </li>
  );
}

export function ImagesTab() {
  const images = tool.use((d) => d.images);
  const toast = useToast();
  return (
    <Section
      title="圖片"
      fixed
      description="每張圖佔一整頁。加進來之後再選要當封面、插圖還是整頁的圖。"
    >
      <ImageDrop
        library="photo"
        multiple
        label="拖放或貼上圖片"
        hint={`長邊超過 ${IMAGE_SIDE.toLocaleString('en-US')} px 會縮小。`}
        onFiles={async (files) => {
          const { loaded, failed } = await addImageFiles(assets, files, { maxSide: IMAGE_SIDE });
          if (loaded.length)
            tool.edit((d) => {
              for (const l of loaded)
                d.images.push({
                  no: nextNo(d.images),
                  image: l.ref,
                  place: 'inline',
                  fit: 'page',
                  folio: false,
                });
            });
          if (failed.length) toast({ title: `讀不了「${failed.join('」「')}」`, tone: 'danger' });
          if (loaded.some((l) => !l.persisted))
            toast({ title: '圖沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
        }}
      />
      {images.length ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0" aria-label="圖片">
          {images.map((i) => (
            <ImageCard key={i.no} image={i} />
          ))}
        </ul>
      ) : null}
    </Section>
  );
}
