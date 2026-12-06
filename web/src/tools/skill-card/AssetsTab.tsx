/**
 * 「素材」分頁（規格 F60～F73）：
 * - 素材包：選 ZIP 或資料夾，依資料夾結構對到卡片上的位置，存在這個瀏覽器（IndexedDB）；用不用、清除；
 * - 我的圖示：任何資料夾、ZIP 或圖片都可以載入，名字是檔名。
 * 權利的說明寫在這裡（F68）。
 */
import { FileArchive, FolderOpen, ImagePlus, Trash2, X } from 'lucide-react';
import { pickFiles } from '@/core/files';
import {
  Button,
  Field,
  IconButton,
  Notice,
  ProgressBar,
  Section,
  Toggle,
  useConfirm,
  useToast,
} from '@/ui';
import { MINE_LIMIT } from './model';
import { packCount } from './pack';
import {
  filePath,
  type LooseImage,
  PackReadError,
  readLooseFiles,
  readLooseZip,
  readPackFiles,
  readPackZip,
} from './packio';
import { RefIcon } from './parts';
import { addMine, clearMine, clearPack, removeMine, storePack, useLibrary, useUi } from './store';
import { S } from './strings';

/** 選資料夾（webkitdirectory）。取消時回傳空陣列；檔案不先讀進記憶體（只讀認得的圖） */
export function pickFolder(): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.setAttribute('webkitdirectory', '');
    input.setAttribute('directory', '');
    input.style.display = 'none';
    const done = (files: File[]) => {
      input.remove();
      resolve(files);
    };
    input.addEventListener('change', () => done(Array.from(input.files ?? [])), { once: true });
    input.addEventListener('cancel', () => done([]), { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

const folderName = (files: readonly File[]): string =>
  filePath(files[0]).split('/')[0] || files[0].name;

function errorText(e: unknown): string {
  return e instanceof PackReadError ? S.assets.errors[e.kind] : S.assets.errors.unknown;
}

function usePackLoader() {
  const toast = useToast();
  return async (kind: 'zip' | 'folder') => {
    const files =
      kind === 'zip'
        ? await pickFiles({ accept: '.zip,application/zip', readNow: false })
        : await pickFolder();
    if (!files.length) return;
    useUi.setState({ loading: { done: 0, all: 0 } });
    try {
      const read =
        kind === 'zip'
          ? readPackZip(new Uint8Array(await files[0].arrayBuffer()))
          : await readPackFiles(files);
      const source = kind === 'zip' ? files[0].name : folderName(files);
      const r = await storePack(read, source, (done, all) =>
        useUi.setState({ loading: { done, all } }),
      );
      toast({
        title: S.assets.packDone(r.count, read.skipped),
        description: r.notSaved ? S.assets.notSaved : source,
        tone: r.notSaved ? 'warning' : 'success',
      });
    } catch (e) {
      toast({ title: errorText(e), tone: 'danger' });
    } finally {
      useUi.setState({ loading: null });
    }
  };
}

function useMineLoader() {
  const toast = useToast();
  return async (kind: 'zip' | 'folder' | 'files') => {
    const room = Math.max(0, MINE_LIMIT - useLibrary.getState().data.mine.length);
    const files =
      kind === 'zip'
        ? await pickFiles({ accept: '.zip,application/zip', readNow: false })
        : kind === 'folder'
          ? await pickFolder()
          : await pickFiles({
              accept: 'image/png,image/jpeg,image/webp,image/gif',
              multiple: true,
            });
    if (!files.length) return;
    if (!room) {
      toast({ title: S.assets.mineFull(MINE_LIMIT), tone: 'warning' });
      return;
    }
    useUi.setState({ loading: { done: 0, all: 0 } });
    try {
      let list: LooseImage[];
      let overflow = 0;
      if (kind === 'zip') {
        const r = readLooseZip(new Uint8Array(await files[0].arrayBuffer()), room);
        list = r.images;
        overflow = r.overflow;
      } else {
        const r = await readLooseFiles(files, room);
        list = r.images;
        overflow = r.overflow;
      }
      const r = await addMine(list);
      toast({
        title: S.assets.mineAdded(r.added),
        description: [
          overflow || r.full ? S.assets.mineFull(MINE_LIMIT) : '',
          r.notSaved ? S.assets.notSaved : '',
        ]
          .filter(Boolean)
          .join(''),
        tone: overflow || r.full || r.notSaved ? 'warning' : 'success',
      });
    } catch (e) {
      toast({ title: errorText(e), tone: 'danger' });
    } finally {
      useUi.setState({ loading: null });
    }
  };
}

function Loading() {
  const loading = useUi((u) => u.loading);
  if (!loading) return null;
  return (
    <Notice tone="progress">
      <span className="flex min-w-0 flex-col gap-1">
        {loading.all ? S.assets.loading(loading.done, loading.all) : S.assets.reading}
        {loading.all ? <ProgressBar value={loading.done / loading.all} /> : null}
      </span>
    </Notice>
  );
}

function PackSection() {
  const lib = useLibrary((l) => l.data);
  const busy = useUi((u) => !!u.loading);
  const load = usePackLoader();
  const confirm = useConfirm();
  const toast = useToast();
  const pack = lib.pack;
  return (
    <Section
      title={S.assets.packTitle}
      description={S.assets.packDesc}
      persistKey="skill-card:pack"
    >
      <Notice tone="info">
        <span data-testid="rights">{S.assets.rights}</span>
      </Notice>
      <p className="m-0 text-sm text-muted">{S.assets.packHow}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon={<FileArchive />}
          disabled={busy}
          onClick={() => void load('zip')}
        >
          {S.assets.loadZip}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<FolderOpen />}
          disabled={busy}
          onClick={() => void load('folder')}
        >
          {S.assets.loadFolder}
        </Button>
      </div>
      {pack ? (
        <div className="flex min-w-0 flex-col gap-2" data-testid="pack-status">
          <p className="m-0 text-sm">{S.assets.loaded(pack.source, packCount(pack))}</p>
          <p className="m-0 text-xs text-muted">
            {S.assets.loadedDirs}：{pack.dirs.map((d) => S.assets.dirNames[d]).join('、')}
          </p>
          <Field label={S.assets.usePack} hint={S.assets.usePackHint} layout="inline">
            <Toggle
              checked={lib.usePack}
              onCheckedChange={(v) => useLibrary.getState().patch({ usePack: v })}
            />
          </Field>
          <div>
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 />}
              disabled={busy}
              onClick={async () => {
                if (
                  !(await confirm({
                    title: S.assets.clearTitle,
                    description: S.assets.clearDesc,
                    danger: true,
                  }))
                )
                  return;
                await clearPack();
                toast({ title: S.assets.cleared });
              }}
            >
              {S.assets.clear}
            </Button>
          </div>
        </div>
      ) : (
        <p className="m-0 text-sm text-muted">{S.assets.notLoaded}</p>
      )}
    </Section>
  );
}

function MineSection() {
  const lib = useLibrary((l) => l.data);
  const busy = useUi((u) => !!u.loading);
  const load = useMineLoader();
  const confirm = useConfirm();
  return (
    <Section
      title={S.assets.mineTitle}
      description={S.assets.mineDesc}
      persistKey="skill-card:mine"
    >
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon={<FileArchive />}
          disabled={busy}
          onClick={() => void load('zip')}
        >
          {S.assets.mineZip}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<FolderOpen />}
          disabled={busy}
          onClick={() => void load('folder')}
        >
          {S.assets.mineFolder}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<ImagePlus />}
          disabled={busy}
          onClick={() => void load('files')}
        >
          {S.assets.mineFiles}
        </Button>
      </div>
      <p className="m-0 text-xs text-muted">{S.assets.mineCount(lib.mine.length, MINE_LIMIT)}</p>
      {lib.mine.length ? (
        <ul
          aria-label={S.assets.mineListLabel}
          className="m-0 grid max-h-72 list-none grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5 overflow-y-auto p-0"
        >
          {lib.mine.map((m) => (
            <li
              key={m.id}
              className="relative flex min-w-0 flex-col items-center gap-1 rounded-md border border-border bg-surface-2 p-1.5"
              title={m.name}
            >
              <RefIcon value={`mine:${m.id}`} size={32} />
              <span className="w-full truncate text-center text-xs text-muted">{m.name}</span>
              <IconButton
                label={S.assets.mineRemove(m.name)}
                icon={<X />}
                size="sm"
                variant="ghost"
                className="absolute -top-1 -right-1"
                onClick={() => removeMine(m.id)}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {lib.mine.length ? (
        <div>
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 />}
            onClick={async () => {
              if (
                await confirm({
                  title: S.assets.mineClearTitle,
                  description: S.assets.mineClearDesc,
                  danger: true,
                })
              )
                clearMine();
            }}
          >
            {S.assets.mineClear}
          </Button>
        </div>
      ) : null}
      <Field label={S.assets.mineInProject} hint={S.assets.mineInProjectHint} layout="inline">
        <Toggle
          checked={lib.mineInProject}
          onCheckedChange={(v) => useLibrary.getState().patch({ mineInProject: v })}
        />
      </Field>
    </Section>
  );
}

export function AssetsTab() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Loading />
      <PackSection />
      <MineSection />
    </div>
  );
}
