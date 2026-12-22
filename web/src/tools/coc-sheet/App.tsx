/**
 * CoC 調查員角色卡（7 版、6 版；舊版 trpg-lab 的「CoC 7 版自訂調查員角色卡」）：
 * 角色卡清單（新增、複製、重新命名、刪除、切換）→ 表單（基本資料、屬性與狀態、技能、戰鬥、背景與物品）→
 * A4 兩頁的角色卡預覽 → 列印／存成 PDF、匯出 PNG、複製 CCFOLIA 角色資料。
 * 寬畫面兩欄（左：清單＋表單；右：固定的預覽＋輸出），窄畫面由上而下：清單 → 預覽 → 輸出 → 表單。
 * 規格：docs/refactor/specs/coc-sheet.md。
 */
import { Copy, FileUp, Plus, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { jsonRepairNote } from '@/ccfolia';
import { importAssetFiles } from '@/core/assets';
import { pickFiles } from '@/core/files';
import { clearShareHash } from '@/core/share';
import { useShareHash } from '@/core/share/react';
import { resetToolStore, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  Button,
  Dialog,
  DialogClose,
  Field,
  IconButton,
  Notice,
  ProjectMenu,
  Section,
  type Shortcut,
  Tabs,
  TextArea,
  type ToastOptions,
  ToolShell,
  UsageSection,
  useToast,
  withShortcut,
} from '@/ui';
import { ItemListEditor } from '@/ui/ItemListEditor';
import { addSheet, copySheet, insertSheet, removeSheet, renameSheet, selectSheet } from './actions';
import { CombatTab } from './CombatTab';
import { sheetFromCcfolia } from './ccfoliaImport';
import { inspectEmbeddedSheet, isPngBytes } from './embed';
import { InfoTab } from './InfoTab';
import {
  currentSheet,
  DATA_VERSION,
  portraitIds,
  readProject,
  type Sheet,
  type SheetProject,
  sheetLabel,
  sheetPersonName,
  TOOL_ID,
} from './model';
import { OutputPanel, runPrint } from './OutputPanel';
import { Preview } from './Preview';
import { SKILL_TABLE_CSS, SkillsTab } from './SkillsTab';
import { StatsTab } from './StatsTab';
import { StoryTab } from './StoryTab';
import { readShare } from './share';
import {
  assets,
  collectPortraits,
  type EditorTab,
  imageSaves,
  useMigrationNotice,
  usePortraitWarning,
  useSheets,
  useView,
} from './store';
import { S } from './strings';

function Usage() {
  return (
    <ul>
      {S.usage.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

/** 表單用的樣式（技能表的版面） */
function useFormStyle(): void {
  useLayoutEffect(() => {
    let el = document.getElementById('coc-sheet-form-style') as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement('style');
      el.id = 'coc-sheet-form-style';
      document.head.appendChild(el);
    }
    el.textContent = SKILL_TABLE_CSS;
  }, []);
}

const narrowAtStart = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(max-width: 1023px)').matches;

function MigrationNotice() {
  const n = useMigrationNotice();
  if (!n.shown) return null;
  return (
    <Notice
      tone="info"
      action={
        <Button
          size="sm"
          variant="ghost"
          onClick={() => useMigrationNotice.setState({ shown: false })}
        >
          {S.migrate.dismiss}
        </Button>
      }
    >
      <span data-testid="migration-notice" className="flex flex-col gap-1">
        <strong>{S.migrate.title(n.titles.length)}</strong>
        <span>{S.migrate.names(n.titles.map((t) => `「${t}」`).join('、'))}</span>
        {n.skipped.map((s) => (
          <span key={s.title}>
            「{s.title}」：{S.migrate.unparsed(s.items.join('；'))}
          </span>
        ))}
      </span>
    </Notice>
  );
}

/** 讀入 CCFOLIA 的角色資料或聊天面板（規格 F86）；讀不懂時 false */
function readCcfoliaText(text: string, toast: ReturnType<typeof useToast>): boolean {
  const r = sheetFromCcfolia(text);
  if (!r) {
    toast({ title: S.importer.failed, description: S.importer.notSheet, tone: 'danger' });
    return false;
  }
  insertSheet(r.sheet);
  const notes = [
    r.unparsed.length ? S.importer.unparsed(r.unparsed.length, r.unparsed[0]) : '',
    r.repairs ? jsonRepairNote(r.repairs) : '',
  ].filter(Boolean);
  toast({
    title: S.importer.ccfoliaDone(
      sheetPersonName(r.sheet),
      r.edition === 6 ? S.edition.v6 : S.edition.v7,
    ),
    description: notes.join('') || S.importer.doneHint,
    tone: notes.length ? 'warning' : 'success',
  });
  return true;
}

/**
 * 讀入（規格 F85、F86）：本站匯出、嵌了角色卡的 PNG → 加在目前的角色卡下面（頭像放進資產庫，裁切範圍＝整張）；
 * 其他檔案當成 CCFOLIA 的角色資料或聊天面板。讀進來了回傳 true。
 */
async function readSheetFile(file: File, toast: ReturnType<typeof useToast>): Promise<boolean> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isPngBytes(bytes)) return readCcfoliaText(new TextDecoder().decode(bytes), toast);
  const e = inspectEmbeddedSheet(bytes);
  if (e.kind === 'broken') {
    toast({ title: S.importer.broken, description: S.importer.brokenHint, tone: 'danger' });
    return false;
  }
  if (e.kind !== 'ok') {
    toast({
      title: S.importer.noData,
      description: e.kind === 'foreign' ? S.importer.foreignHint : S.importer.noDataHint,
      tone: 'warning',
    });
    return false;
  }
  let sheet = e.sheet;
  let lost = false;
  if (e.portrait) {
    const blob = new Blob([e.portrait.bytes as Uint8Array<ArrayBuffer>], { type: e.portrait.type });
    try {
      const bmp = await createImageBitmap(blob);
      const crop = { x: 0, y: 0, width: bmp.width, height: bmp.height };
      bmp.close();
      const r = await assets.add(blob);
      if (!r.persisted) usePortraitWarning.setState({ reason: r.reason ?? 'unavailable' });
      sheet = { ...sheet, portrait: { assetId: r.id, crop } };
    } catch {
      lost = true;
    }
  }
  insertSheet(sheet);
  const notes = [lost && S.importer.portraitLost, e.newer && S.importer.newer].filter(Boolean);
  toast({
    title: S.importer.done(sheetPersonName(sheet)),
    description: notes.length ? notes.join('') : S.importer.doneHint,
    tone: notes.length ? 'warning' : 'success',
  });
  return true;
}

/** 「讀入」：選擇檔案（PNG、JSON、文字），或貼上 CCFOLIA 的角色資料 */
function ImportDialog() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const I = S.importer;
  const choose = () =>
    void pickFiles({ accept: I.accept }).then(async ([file]) => {
      if (!file) return;
      try {
        if (await readSheetFile(file, toast)) setOpen(false);
      } catch (err) {
        toast({
          title: I.failed,
          description: err instanceof Error ? err.message : String(err),
          tone: 'danger',
        });
      }
    });
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setText('');
      }}
      title={I.dialogTitle}
      description={I.dialogLead}
      size="md"
      trigger={
        <Button size="sm" variant="secondary" icon={<FileUp />} aria-label={I.aria}>
          {/* 窄畫面只顯示圖示（標題後面的「編輯中：名稱」才放得下） */}
          <span className="max-sm:sr-only">{I.button}</span>
        </Button>
      }
      footer={
        <>
          <DialogClose />
          <Button
            variant="primary"
            disabled={!text.trim()}
            onClick={() => {
              if (readCcfoliaText(text, toast)) {
                setOpen(false);
                setText('');
              }
            }}
          >
            {I.pasteRead}
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-3">
        <div>
          <Button icon={<FileUp />} onClick={choose}>
            {I.chooseFile}
          </Button>
        </div>
        <Field label={I.pasteLabel}>
          <TextArea
            rows={6}
            value={text}
            placeholder={I.pastePlaceholder}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      </div>
    </Dialog>
  );
}

/** 打開分享連結（規格 F87）：上方說明連結裡的角色卡，「加到角色卡清單」或「略過」（兩個都會清掉網址的 #） */
function SharedSheetNotice() {
  const share = useShareHash(readShare);
  const toast = useToast();
  const [done, setDone] = useState<unknown>(null);
  if (share === 'none' || share === done) return null;
  const H = S.share;
  const close = () => {
    clearShareHash();
    setDone(share);
  };
  if (share === 'broken')
    return (
      <Notice
        tone="danger"
        action={
          <Button size="sm" variant="ghost" onClick={close}>
            {H.dismiss}
          </Button>
        }
      >
        <span data-testid="share-notice">{H.broken}</span>
      </Notice>
    );
  return (
    <Notice
      tone="info"
      action={
        <span className="flex flex-wrap gap-1">
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              insertSheet(share.sheet);
              toast({
                title: H.added(sheetPersonName(share.sheet)),
                description: share.newer ? S.importer.newer : undefined,
                tone: share.newer ? 'warning' : 'success',
              });
              close();
            }}
          >
            {H.add}
          </Button>
          <Button size="sm" variant="ghost" onClick={close}>
            {H.dismiss}
          </Button>
        </span>
      }
    >
      <span data-testid="share-notice" className="flex flex-col gap-1">
        <strong>{H.received(sheetPersonName(share.sheet))}</strong>
        <span>{H.receivedHint}</span>
        {share.newer ? <span>{S.importer.newer}</span> : null}
      </span>
    </Notice>
  );
}

function SheetList({ sheet, sheets }: { sheet: Sheet; sheets: readonly Sheet[] }) {
  const [open, setOpen] = useState(() => !narrowAtStart());
  return (
    <Section
      title={
        <>
          {S.list.title}（{sheets.length}）
          {open ? null : (
            <span className="ml-1 font-normal text-muted" data-testid="collapsed-current">
              {S.list.current(sheetLabel(sheet))}
            </span>
          )}
        </>
      }
      open={open}
      onOpenChange={setOpen}
      actions={
        <>
          <ImportDialog />
          <Button size="sm" icon={<Plus />} onClick={addSheet} aria-label={S.list.add}>
            {S.list.addShort}
          </Button>
        </>
      }
    >
      <ItemListEditor<Sheet>
        aria-label={S.list.aria}
        items={sheets}
        getId={(s) => s.id}
        getName={(s) => s.title}
        placeholder={S.list.unnamed}
        getPlaceholder={(s) => s.info.name.trim() || S.list.unnamed}
        renameLabel={S.list.rename}
        onRename={renameSheet}
        selectedId={sheet.id}
        onSelect={selectSheet}
        onRemove={sheets.length > 1 ? removeSheet : undefined}
        confirmRemove={(s) => ({
          title: S.list.removeTitle(sheetLabel(s)),
          description: S.list.removeDescription,
        })}
        renderMeta={(s) =>
          s.edition === 6
            ? `${S.edition.badge6}・${S.list.meta(s.info.name.trim(), s.info.occupation.trim())}`
            : S.list.meta(s.info.name.trim(), s.info.occupation.trim())
        }
        renderActions={(s) => (
          <IconButton
            size="sm"
            label={S.list.duplicate(sheetLabel(s))}
            icon={<Copy />}
            onClick={() => copySheet(s.id)}
          />
        )}
      />
    </Section>
  );
}

function Editor({ sheet }: { sheet: Sheet }) {
  const tab = useView((v) => v.data.tab);
  return (
    <Tabs<EditorTab>
      aria-label={S.tabs.aria}
      value={tab}
      onValueChange={(t) => useView.getState().patch({ tab: t })}
      items={[
        { value: 'info', label: S.tabs.info, content: <InfoTab sheet={sheet} /> },
        { value: 'stats', label: S.tabs.stats, content: <StatsTab sheet={sheet} /> },
        { value: 'skills', label: S.tabs.skills, content: <SkillsTab sheet={sheet} /> },
        { value: 'combat', label: S.tabs.combat, content: <CombatTab sheet={sheet} /> },
        { value: 'story', label: S.tabs.story, content: <StoryTab sheet={sheet} /> },
      ]}
    />
  );
}

const printRef: { run: () => void } = { run: () => {} };

/** 在 ToolShell 的 Provider 裡面：列印快捷鍵、頁首選單要顯示的通知 */
const useNotify = create<{ queue: ToastOptions[] }>(() => ({ queue: [] }));
const notify = (t: ToastOptions) => useNotify.setState((s) => ({ queue: [...s.queue, t] }));

function Bridge() {
  const toast = useToast();
  const queue = useNotify((s) => s.queue);
  useEffect(() => {
    printRef.run = () => void runPrint(toast);
  });
  useEffect(() => {
    if (!queue.length) return;
    for (const t of queue) toast(t);
    useNotify.setState({ queue: [] });
  }, [queue, toast]);
  return null;
}

export function App() {
  useFormStyle();
  const data = useSheets((s) => s.data);
  const currentId = useView((v) => v.data.currentId);
  const sheet = currentSheet(data, currentId);
  const savedAt = useSaveStatus(TOOL_ID);
  const { undo, redo, canUndo, canRedo, clear } = useUndoRedo(useSheets);

  /* 開頁：讀回頭像、清掉以前留下、沒有用到的圖 */
  useEffect(() => {
    void assets.preload(portraitIds(useSheets.getState().data)).then(() => collectPortraits());
  }, []);

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      { keys: 'mod+z', label: S.undo, group: S.keysGroup, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keysGroup, handler: redo },
      {
        keys: 'mod+p',
        label: S.output.printKey,
        group: S.outputGroup,
        allowInInput: true,
        handler: () => printRef.run(),
      },
    ],
    [undo, redo],
  );

  const headerActions = (
    <>
      <IconButton
        label={withShortcut(S.undo, 'mod+z')}
        icon={<Undo2 />}
        onClick={undo}
        disabled={!canUndo}
      />
      <IconButton
        label={withShortcut(S.redo, 'shift+mod+z')}
        icon={<Redo2 />}
        onClick={redo}
        disabled={!canRedo}
      />
      <ProjectMenu<SheetProject>
        toolId={TOOL_ID}
        version={DATA_VERSION}
        getData={() => ({ ...useSheets.getState().data, currentId: sheet.id })}
        getFiles={() => assets.exportFiles(portraitIds(useSheets.getState().data))}
        pending={imageSaves}
        onLoad={async (raw, _project, files) => {
          const project = readProject(raw);
          if (!project) throw new Error(S.project.invalid);
          const { notPersisted } = await importAssetFiles(assets, files);
          const ids = project.sheets.flatMap((s) => (s.portrait ? [s.portrait.assetId] : []));
          const { missing } = await assets.preload(ids);
          useSheets.getState().replace({ sheets: project.sheets });
          selectSheet(project.currentId ?? project.sheets[0].id);
          clear();
          if (missing.length)
            notify({ title: S.project.missingImages(missing.length), tone: 'warning' });
          /* 頭像存不進瀏覽器：和「已開啟專案檔」合成一則 */
          return { warnings: [notPersisted > 0 && S.project.notSaved] };
        }}
        onReset={() => {
          resetToolStore(useSheets, { clearHistory: false });
          selectSheet(useSheets.getState().data.sheets[0].id);
        }}
        savedAt={savedAt}
        fileName={S.project.fileName}
        resetText={{
          label: S.project.resetLabel,
          confirmLabel: S.project.resetLabel,
          title: S.project.resetTitle,
          description: S.project.resetDescription,
        }}
      />
    </>
  );

  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={<Usage />}
      shortcuts={shortcuts}
      headerActions={headerActions}
      body={
        <>
          <Bridge />
          <UsageSection persistKey={`${TOOL_ID}:usage`}>
            <Usage />
          </UsageSection>
          <MigrationNotice />
          <SharedSheetNotice />
          <div className="grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="min-w-0 lg:col-start-1 lg:row-start-1">
              <SheetList sheet={sheet} sheets={data.sheets} />
            </div>
            {/*
              寬畫面：固定欄的高度就是可用的高度，預覽佔掉輸出區以外的空間（輸出區不用捲；D40）。
              開頁時這一欄的頂端在「使用方式」區塊下面，比 --sticky-top＋--sticky-bottom 低一點，所以再少 0.25 rem 留餘裕
              （2026-12-14：區塊標題改成 14/700 後「使用方式」高 2.4 px，輸出區底部超出畫面 0.58 px）
            */}
            <div className="flex min-w-0 flex-col gap-3 lg:sticky-pane lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[calc(100dvh-var(--sticky-top)-var(--sticky-bottom)-0.25rem)]">
              <Preview sheet={sheet} />
              <OutputPanel sheet={sheet} />
            </div>
            <div className="min-w-0 lg:col-start-1 lg:row-start-2">
              <Editor key={sheet.id} sheet={sheet} />
            </div>
          </div>
        </>
      }
    />
  );
}
