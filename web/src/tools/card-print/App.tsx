/**
 * 卡牌與小冊子列印：卡片的圖排成可以雙面列印、裁切的 PDF；PDF 拼成騎馬釘或分台的小冊子。
 * 規格：docs/refactor/specs/card-print.md。
 */

import { Crosshair, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStaleAssetCleanup } from '@/core/assets';
import type { Handoff } from '@/core/handoff';
import { readHandoffCards } from '@/core/handoff/cards';
import { useSaveError, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  Button,
  IconButton,
  ProjectMenu,
  type Shortcut,
  Tabs,
  ToolShell,
  useToast,
  WindowDrop,
  withShortcut,
} from '@/ui';
import { HandoffInbox } from '@/ui/HandoffInbox';
import {
  BindingSection,
  BookletDuplexSection,
  BookletPaperSection,
  PdfSection,
} from './BookletPanel';
import { BookletPreview } from './BookletPreview';
import { bookletPaper } from './bookletPdf';
import {
  addCardFiles,
  CardListSection,
  CutSection,
  DuplexSection,
  ImageSection,
  PaperSection,
  SharedBackSection,
  SizeSection,
  useNotify,
} from './CardsPanel';
import { CardsPreview } from './CardsPreview';
import {
  bookletCalibrationMatrix,
  cardsCalibrationMatrix,
  exportCalibration,
  savePdf,
} from './exporter';
import { addSentCards, loadPdfFile, syncPdf } from './media';
import { DATA_VERSION, initialDoc, paperSize } from './model';
import { hasAttachments, importProject, projectFiles } from './project';
import {
  assets,
  docNow,
  historyStep,
  pdfAssets,
  referencedImages,
  referencedPdfs,
  replaceDoc,
  setView,
  TOOL_ID,
  useDoc,
  useRuntime,
  useView,
} from './store';
import { type Mode, S } from './strings';

/** 目前的 PDF 變了（開頁、復原、開專案檔、拿掉）：重新讀頁面資訊 */
function usePdfSync() {
  const id = useDoc((s) => s.data.booklet.source?.id ?? null);
  useEffect(() => {
    void syncPdf(id);
  }, [id]);
}

/** 檔名裡的紙張名稱（自訂、原稿兩頁並排寫中文） */
const paperName = (preset: string): string =>
  preset === 'custom' ? S.custom : preset === 'match' ? S.paperLabels.match : preset;

/** 下載對位測試頁（照目前分頁的紙與翻頁方式） */
function CalibrationButton({ mode }: { mode: Mode }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Button
        size="sm"
        icon={<Crosshair />}
        loading={busy}
        disabled={busy}
        wrap
        onClick={async () => {
          setBusy(true);
          try {
            const d = docNow();
            let r: { bytes: Uint8Array; fileName: string };
            if (mode === 'cards') {
              const page = paperSize(d.cards.settings.paper);
              r = await exportCalibration(
                page,
                cardsCalibrationMatrix(d.cards.settings, page),
                paperName(d.cards.settings.paper.preset),
              );
            } else {
              const boxes = useRuntime.getState().pdf?.boxes ?? [];
              const page = bookletPaper(d.booklet.settings, boxes);
              r = await exportCalibration(
                page,
                bookletCalibrationMatrix(d.booklet.settings, page),
                paperName(d.booklet.settings.paper.preset),
              );
            }
            savePdf(r.bytes, r.fileName);
          } catch (e) {
            toast({
              title: S.exportFailed,
              description: String((e as Error)?.message ?? e),
              tone: 'danger',
            });
          } finally {
            setBusy(false);
          }
        }}
      >
        {S.calibration}
      </Button>
      <p className="m-0 text-muted text-xs">{S.calibrationHint}</p>
    </div>
  );
}

function Settings() {
  const mode = useView((s) => s.data.mode);
  const notify = useNotify();
  const addCards = async (files: File[]) => notify(await addCardFiles(files));
  const receive = async (h: Handoff) => {
    const sent = readHandoffCards(h.meta);
    if (!sent) return null;
    setView({ mode: 'cards' });
    notify(await addSentCards(sent));
    return null;
  };
  const addPdf = async (files: File[]) => notify(await loadPdfFile(files));
  const items: { value: Mode; label: string; content: React.ReactNode }[] = [
    {
      value: 'cards',
      label: S.modes.cards,
      content: (
        <div className="flex min-w-0 flex-col gap-3">
          <CardListSection onFiles={(f) => void addCards(f)} />
          <SharedBackSection />
          <SizeSection />
          <ImageSection />
          <PaperSection />
          <CutSection />
          <DuplexSection calibration={<CalibrationButton mode="cards" />} />
        </div>
      ),
    },
    {
      value: 'booklet',
      label: S.modes.booklet,
      content: (
        <div className="flex min-w-0 flex-col gap-3">
          <PdfSection onFiles={(f) => void addPdf(f)} />
          <BindingSection />
          <BookletPaperSection />
          <BookletDuplexSection calibration={<CalibrationButton mode="booklet" />} />
        </div>
      ),
    },
  ];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <HandoffInbox tool={TOOL_ID} ask="送來的卡片會加到卡片清單的最後面。" onHandoff={receive} />
      <Tabs<Mode>
        aria-label={S.modesLabel}
        value={mode}
        onValueChange={(v) => setView({ mode: v })}
        items={items}
      />
      <WindowDrop
        label={mode === 'cards' ? S.cardsDrop : S.pdfDrop}
        hint={mode === 'cards' ? S.cardsDropHint : S.pdfDropHint}
        onDrop={(files) => void (mode === 'cards' ? addCards(files) : addPdf(files))}
      />
    </div>
  );
}

function ProjectActions() {
  const toast = useToast();
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const attach = useDoc((s) => hasAttachments(s.data));
  return (
    <ProjectMenu<unknown>
      toolId={TOOL_ID}
      version={DATA_VERSION}
      fileName={S.projectFile}
      getData={() => docNow()}
      getFiles={attach ? () => projectFiles(docNow()) : undefined}
      confirmOpen={{
        title: S.openConfirmTitle,
        description: S.openConfirmDesc,
        confirmLabel: S.openConfirmLabel,
      }}
      onLoad={async (data, _file, files) => {
        const r = await importProject(data, files);
        replaceDoc(r.doc);
        return { warnings: [r.notSaved && S.projectNotSaved] };
      }}
      onNotify={(n) => {
        if (n.kind === 'opened')
          toast(
            n.warnings
              ? { title: S.projectOpened, description: n.warnings.join(''), tone: 'warning' }
              : { title: S.projectOpened, description: n.fileName, tone: 'success' },
          );
        else if (n.kind === 'saved')
          toast({ title: S.projectSaved, description: n.fileName, tone: 'success' });
        else if (n.kind === 'open-failed')
          toast({ title: S.projectOpenFailed, description: n.message, tone: 'danger' });
        else toast({ title: S.projectReset });
      }}
      onReset={() => replaceDoc(initialDoc())}
      resetText={{
        label: S.resetLabel,
        title: S.resetTitle,
        description: S.resetDesc,
        confirmLabel: S.resetConfirm,
      }}
      savedAt={savedAt}
      statusText={saveError ? S.saveFailed : undefined}
    />
  );
}

function PreviewArea() {
  const mode = useView((s) => s.data.mode);
  return mode === 'cards' ? <CardsPreview /> : <BookletPreview />;
}

function Usage() {
  return (
    <ol className="m-0 flex flex-col gap-1.5 pl-5">
      {S.usage.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ol>
  );
}

declare global {
  interface Window {
    __cardPrint?: unknown;
  }
}

/** 測試與對等驗證用的入口（讀狀態） */
function useTestHook() {
  useEffect(() => {
    window.__cardPrint = {
      doc: () => docNow(),
      runtime: () => useRuntime.getState(),
    };
  }, []);
}

export function App() {
  const { canUndo, canRedo } = useUndoRedo(useDoc);
  useStaleAssetCleanup(() =>
    Promise.all([assets.gcStale(referencedImages()), pdfAssets.gcStale(referencedPdfs())]),
  );
  usePdfSync();
  useTestHook();
  const shortcuts = useMemo<Shortcut[]>(
    () => [
      { keys: 'mod+z', label: S.undo, group: S.shortcutGroup, handler: () => historyStep('undo') },
      {
        keys: ['shift+mod+z', 'mod+y'],
        label: S.redo,
        group: S.shortcutGroup,
        handler: () => historyStep('redo'),
      },
    ],
    [],
  );
  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={<Usage />}
      shortcuts={shortcuts}
      headerActions={
        <>
          <IconButton
            label={withShortcut(S.undo, 'mod+z')}
            icon={<Undo2 />}
            onClick={() => historyStep('undo')}
            disabled={!canUndo}
          />
          <IconButton
            label={withShortcut(S.redo, 'shift+mod+z')}
            icon={<Redo2 />}
            onClick={() => historyStep('redo')}
            disabled={!canRedo}
          />
          <ProjectActions />
        </>
      }
      settings={<Settings />}
      preview={<PreviewArea />}
    />
  );
}
