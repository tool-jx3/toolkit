/** 讀入 Tiled、LDtk 的地圖（對話框）：地圖檔和它用到的檔案一起選；少了什麼會列出來，再加進來就好 */
import { useEffect, useMemo, useState } from 'react';
import { Button, Dialog, DialogClose, Field, ImageDrop, Notice, Select } from '@/ui';
import {
  ExchangeError,
  type ExchangeProblem,
  type Incoming,
  imagesOf,
  levelNames,
  MissingFiles,
  readMap,
} from '../model/exchange';
import { S } from '../strings';
import { addFiles, type Bag, EMPTY_BAG, fileIn, imageIn, takeMap } from './exchange';
import { setEditor, useEditor } from './store';

const ACCEPT =
  '.zip,.json,.tmj,.tmx,.tsx,.tsj,.ldtk,.ldtkl,image/png,image/jpeg,image/webp,application/zip';
type Read =
  | { ok: true; map: Incoming; lost: string[] }
  | { ok: false; need: string[]; problem: ExchangeProblem | null };

export function MapsDialog() {
  const open = useEditor((s) => s.dialog === 'maps');
  const first = useEditor((s) => s.importFiles);
  const [bag, setBag] = useState<Bag>(EMPTY_BAG);
  const [pick, setPick] = useState('');
  const [level, setLevel] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const add = async (from: Bag, files: readonly File[]) => {
    setFailed(false);
    try {
      setBag(await addFiles(from, files));
    } catch {
      setFailed(true);
    }
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: 打開時才重設
  useEffect(() => {
    if (!open) return;
    setBag(EMPTY_BAG);
    setPick('');
    setLevel(0);
    setFailed(false);
    if (first.length) void add(EMPTY_BAG, first);
  }, [open]);

  const file = bag.maps.find((m) => m.name === pick) ?? bag.maps[0];
  const bytes = file && fileIn(bag)(file.name);
  const levels = useMemo(
    () => (file?.kind === 'ldtk' && bytes ? levelNames(bytes) : []),
    [file, bytes],
  );
  const read = useMemo((): Read | null => {
    if (!file || !bytes) return null;
    try {
      const find = fileIn(bag);
      const map = readMap(bytes, file.name, find, level);
      return { ok: true, map, lost: imagesOf(map).filter((n) => !imageIn(bag)(n)) };
    } catch (e) {
      if (e instanceof MissingFiles) return { ok: false, need: e.names, problem: null };
      return { ok: false, need: [], problem: e instanceof ExchangeError ? e.code : 'format' };
    }
  }, [bag, file, bytes, level]);
  const need = !read ? [] : read.ok ? read.lost : read.need;
  const submit = async () => {
    if (!read?.ok) return;
    setBusy(true);
    try {
      await takeMap(read.map, bag);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && setEditor({ dialog: null, importFiles: [] })}
      title={S.maps.title}
      description={S.maps.desc}
      size="md"
      footer={
        <>
          <DialogClose>{S.cancel}</DialogClose>
          <Button
            variant="primary"
            disabled={!read?.ok || busy}
            onClick={() => void submit()}
            data-testid="maps-take"
          >
            {read?.ok && read.lost.length ? S.maps.skipImages : S.maps.submit}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3" data-testid="maps-dialog">
        <ImageDrop
          compact={bag.files.size > 0}
          accept={ACCEPT}
          filterByAccept={false}
          multiple
          mine={false}
          label={S.maps.drop}
          hint={S.maps.accept}
          onFiles={(files) => add(bag, files)}
        />
        {bag.maps.length > 1 && file ? (
          <Field label={S.maps.map}>
            <Select
              value={file.name}
              onValueChange={(v) => {
                setPick(v);
                setLevel(0);
              }}
              options={bag.maps.map((m) => ({ value: m.name, label: m.name }))}
            />
          </Field>
        ) : null}
        {levels.length > 1 ? (
          <Field label={S.maps.level}>
            <Select
              value={String(level)}
              onValueChange={(v) => setLevel(Number(v))}
              options={levels.map((n, i) => ({ value: String(i), label: n || `${i + 1}` }))}
            />
          </Field>
        ) : null}
        {read?.ok ? (
          <p className="m-0 text-sm tabular-nums" data-testid="maps-status">
            {file?.name}：{S.maps.ready(read.map.width, read.map.height, read.map.layers.length)}
          </p>
        ) : null}
        {need.length ? (
          <Notice tone="warning">
            {S.maps.need}
            <ul className="m-0 pl-5" data-testid="maps-need">
              {need.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            {need.some((n) => !/\.(png|jpe?g|webp|tsx|tsj|json|ldtkl)$/i.test(n))
              ? S.maps.needPng
              : null}
          </Notice>
        ) : null}
        {failed || (read && !read.ok && read.problem) ? (
          <Notice tone="danger">
            {S.maps.errors[read && !read.ok && read.problem ? read.problem : 'format']}
          </Notice>
        ) : bag.files.size && !file ? (
          <Notice tone="warning">{S.maps.noMap}</Notice>
        ) : null}
      </div>
    </Dialog>
  );
}
