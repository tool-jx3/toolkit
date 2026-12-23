/** 素材分頁：把動畫裡的圖片與聲音取出來 */
import { Download, FolderDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { wavBlob } from '@/core/audio';
import { downloadBlob, safeFileName, zipFiles } from '@/core/files';
import { Button, Section, ThumbnailList } from '@/ui';
import { AudioPlayer } from '@/ui/AudioFile';
import type { MovieFile } from './engine/host';
import { useSession } from './store';
import { S } from './strings';
import { extractSwf, type SwfPicture, type SwfSound } from './swf/extract';
import { readSwf } from './swf/parse';

interface Item {
  name: string;
  blob: Blob;
}
interface Found {
  pictures: (Item & { width: number; height: number })[];
  sounds: Item[];
  locked: number;
}

/** 一次列太多縮圖會卡 */
const SHOWN = 120;
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
};

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png');
  });

async function pictureItem(p: SwfPicture): Promise<Found['pictures'][number]> {
  if (p.kind === 'file') {
    const blob = new Blob([p.data as Uint8Array<ArrayBuffer>], { type: p.mime });
    const bitmap = await createImageBitmap(blob);
    const { width, height } = bitmap;
    bitmap.close();
    return { name: `${p.name}.${EXT[p.mime]}`, blob, width, height };
  }
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('canvas');
  if (p.kind === 'pixels') {
    canvas.width = p.width;
    canvas.height = p.height;
    g.putImageData(
      new ImageData(p.rgba as Uint8ClampedArray<ArrayBuffer>, p.width, p.height),
      0,
      0,
    );
  } else {
    const bitmap = await createImageBitmap(
      new Blob([p.data as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }),
    );
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    g.drawImage(bitmap, 0, 0);
    bitmap.close();
    const image = g.getImageData(0, 0, canvas.width, canvas.height);
    const d = image.data;
    /* 顏色存的時候已經乘上透明度，要除回來 */
    for (let i = 0; i < p.alpha.length && i * 4 < d.length; i++) {
      const a = p.alpha[i] as number;
      const k = a ? 255 / a : 0;
      for (let c = 0; c < 3; c++) d[i * 4 + c] = (d[i * 4 + c] as number) * k;
      d[i * 4 + 3] = a;
    }
    g.putImageData(image, 0, 0);
  }
  return {
    name: `${p.name}.png`,
    blob: await toPng(canvas),
    width: canvas.width,
    height: canvas.height,
  };
}

const soundItem = (s: SwfSound): Item =>
  s.kind === 'mp3'
    ? {
        name: `${s.name}.mp3`,
        blob: new Blob([s.data as Uint8Array<ArrayBuffer>], { type: 'audio/mpeg' }),
      }
    : { name: `${s.name}.wav`, blob: wavBlob(s.pcm) };

/** 名字是動畫作者取的：換成能當檔名的，重複的加號碼（ZIP 裡不能同名） */
function tidyNames(items: readonly Item[]): void {
  const used = new Set<string>();
  for (const item of items) {
    const dot = item.name.lastIndexOf('.');
    const [base, ext] = [safeFileName(item.name.slice(0, dot)), item.name.slice(dot)];
    let name = base + ext;
    for (let n = 2; used.has(name); n++) name = `${base}_${n}${ext}`;
    used.add(name);
    item.name = name;
  }
}

/** 找出全部素材；特殊壓縮、讀不懂的回傳 null */
async function findContents(file: MovieFile, alive: () => boolean): Promise<Found | null> {
  const swf = readSwf(file.data);
  if (!swf) return null;
  const { pictures, sounds, lockedSounds } = extractSwf(swf);
  const found: Found = { pictures: [], sounds: sounds.map(soundItem), locked: lockedSounds };
  for (const p of pictures) {
    if (!alive()) break;
    /* 壞掉的圖跳過，其他照樣列出來 */
    const item = await pictureItem(p).catch(() => null);
    if (item) found.pictures.push(item);
  }
  tidyNames([...found.pictures, ...found.sounds]);
  return found;
}

async function downloadAll(name: string, found: Found): Promise<void> {
  const files = await Promise.all(
    [...found.pictures, ...found.sounds].map(async (f) => ({
      name: f.name,
      data: new Uint8Array(await f.blob.arrayBuffer()),
    })),
  );
  downloadBlob(new Blob([zipFiles(files)], { type: 'application/zip' }), `${name}.zip`);
}

export function Contents() {
  const file = useSession((s) => s.movie?.file);
  const [found, setFound] = useState<Found | null | 'reading'>('reading');
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    if (!file) return;
    let alive = true;
    setFound('reading');
    /* 先讓「正在找」畫出來 */
    const id = setTimeout(async () => {
      const result = await findContents(file, () => alive).catch(() => null);
      if (alive) setFound(result);
    }, 30);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [file]);
  useEffect(() => {
    if (!found || found === 'reading') return;
    const list = found.pictures.slice(0, SHOWN).map((p) => URL.createObjectURL(p.blob));
    setUrls(list);
    return () => {
      for (const u of list) URL.revokeObjectURL(u);
    };
  }, [found]);

  if (!file) return null;
  if (found === 'reading')
    return (
      <p role="status" className="m-0 py-4 text-center text-sm text-muted">
        {S.contentsReading}
      </p>
    );
  if (!found) return <p className="m-0 py-4 text-sm text-muted">{S.lzma}</p>;
  const { pictures, sounds, locked } = found;
  return (
    <>
      {pictures.length + sounds.length > 0 ? (
        <Button
          icon={<FolderDown />}
          className="self-start"
          onClick={() =>
            void downloadAll(file.name.replace(/^.*\//, '').replace(/\.[^.]+$/, ''), found)
          }
        >
          {S.allPictures}
        </Button>
      ) : null}
      <Section title={S.pictures(pictures.length)} fixed>
        {pictures.length > SHOWN ? (
          <p className="m-0 text-xs text-muted">{S.shown(SHOWN)}</p>
        ) : null}
        <ThumbnailList
          aria-label={S.pictures(pictures.length)}
          items={pictures.slice(0, SHOWN).map((p, i) => ({
            id: String(i),
            name: p.name,
            image: urls[i],
            meta: `${p.width} × ${p.height}`,
          }))}
          minItemWidth={96}
          thumbFit="contain"
          empty={<p className="m-0 text-sm text-muted">{S.noPictures}</p>}
          renderFields={(item) => (
            <Button
              size="sm"
              variant="ghost"
              icon={<Download />}
              aria-label={S.download(item.name)}
              onClick={() => {
                const p = pictures[Number(item.id)];
                if (p) downloadBlob(p.blob, p.name);
              }}
            />
          )}
        />
      </Section>
      <Section title={S.sounds(sounds.length)} fixed>
        {sounds.length ? (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {sounds.map((s) => (
              <li key={s.name} className="flex flex-col gap-1">
                <span className="text-sm">{s.name}</span>
                <AudioPlayer
                  blob={s.blob}
                  fileName={s.name}
                  aria-label={s.name}
                  downloadLabel={S.soundDownload}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-muted">{S.noSounds}</p>
        )}
        {locked ? <p className="m-0 text-xs text-muted">{S.locked(locked)}</p> : null}
      </Section>
    </>
  );
}
