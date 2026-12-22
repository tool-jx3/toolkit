/**
 * 謎題紙產生器：找字、迷宮、數織、數獨，答案裡藏得進線索；匯出題目與解答的 PNG、列印、玩家的 HTML、GM 說明。
 * 規格：docs/refactor/specs/puzzle-sheet.md。
 */
import { Grid3x3, LayoutTemplate, Redo2, Route, Search, Table2, Undo2 } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { downloadText } from '@/core/files';
import {
  resetToolStore,
  serializeProject,
  useSaveError,
  useSaveStatus,
  useUndoRedo,
} from '@/core/storage';
import {
  Button,
  Dialog,
  IconButton,
  ProjectMenu,
  type ProjectMenuHandle,
  Segmented,
  type Shortcut,
  Tabs,
  TemplateGallery,
  type ToastOptions,
  ToolShell,
  UsageSection,
  useToast,
  withShortcut,
} from '@/ui';
import { fileBase } from './exporting';
import { DATA_VERSION, KINDS, normalizeDoc, type PuzzleKind, TOOL_ID } from './model';
import { PlayerPanel } from './PlayerPanel';
import { Preview } from './Preview';
import { PuzzlePanel } from './PuzzlePanels';
import { SheetPanel } from './SheetPanel';
import { applySample, Start, sampleItems } from './Start';
import { docNow, nextSeed, patchView, start, step, type TabId, useDoc, useView } from './store';
import { S } from './strings';
import { adoptPuzzles, puzzlesToSave, usePuzzle } from './usePuzzle';

function Usage() {
  return (
    <>
      <p>{S.usage.intro}</p>
      <ol>
        {S.usage.steps.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
      <p className="mt-2 font-semibold">{S.usage.notesTitle}</p>
      <ul>
        {S.usage.notes.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </>
  );
}

/** 快捷鍵在 ToolShell 的通知範圍外綁定：由頁面裡的元件把 toast 交出來 */
const toastRef: { current: ((o: ToastOptions) => void) | null } = { current: null };
function ToastBridge() {
  toastRef.current = useToast();
  return null;
}

/** 專案檔的內容：設定與題號，加上做好的題目（以後換了產生的方法，還是同一張） */
const projectData = () => ({ ...docNow(), puzzles: puzzlesToSave(docNow()) });

function saveProjectNow(): void {
  try {
    const name = `${fileBase(docNow())}.json`;
    downloadText(serializeProject(TOOL_ID, DATA_VERSION, projectData()), name, 'application/json');
    toastRef.current?.({ title: S.project.saved, description: name, tone: 'success' });
  } catch (e) {
    toastRef.current?.({
      title: S.project.failed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
}

const KIND_ICONS = {
  words: <Search />,
  maze: <Route />,
  nonogram: <Grid3x3 />,
  sudoku: <Table2 />,
} satisfies Record<PuzzleKind, unknown>;

/** 分頁的內容：區塊一個一個往下排 */
const Panel = ({ children }: { children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-3">{children}</div>
);

/** 換成範例的對話框 */
function SamplesButton() {
  const [open, setOpen] = useState(false);
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  const toast = useToast();
  return (
    <>
      <Button
        ref={setButton}
        size="sm"
        icon={<LayoutTemplate />}
        onClick={() => setOpen(true)}
        data-testid="samples"
      >
        {S.start.again}
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={S.start.aria}
        size="lg"
        returnFocus={button}
      >
        <TemplateGallery
          templates={sampleItems}
          filter={false}
          aria-label={S.start.aria}
          onApply={(t) => {
            applySample(t.data);
            setOpen(false);
            toast({ title: S.start.applied, tone: 'success', replace: true });
          }}
        />
      </Dialog>
    </>
  );
}

export function App() {
  const doc = useDoc((s) => s.data);
  const tab = useView((s) => s.data.tab);
  const { open } = start.use();
  const { puzzle, pending, old, doc: shown } = usePuzzle(doc);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useDoc);
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const menu = useRef<ProjectMenuHandle>(null);

  useEffect(() => {
    if (saveError) toastRef.current?.({ title: S.project.saveFailed, tone: 'warning' });
  }, [saveError]);

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      {
        keys: 'n',
        label: S.keys.next,
        group: S.keys.puzzle,
        handler: () => {
          if (docNow().kind !== 'nonogram' && !start.get().open) nextSeed();
        },
      },
      {
        keys: 'a',
        label: S.keys.answer,
        group: S.keys.puzzle,
        handler: () => patchView({ answer: !useView.getState().data.answer }),
      },
      { keys: 'mod+z', label: S.undo, group: S.keys.puzzle, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.puzzle, handler: redo },
      {
        keys: 'mod+s',
        label: S.keys.save,
        group: S.keys.file,
        handler: (e) => {
          e.preventDefault();
          saveProjectNow();
        },
        allowInInput: true,
      },
    ],
    [undo, redo],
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
            onClick={undo}
            disabled={!canUndo}
          />
          <IconButton
            label={withShortcut(S.redo, 'shift+mod+z')}
            icon={<Redo2 />}
            onClick={redo}
            disabled={!canRedo}
          />
          <ProjectMenu<unknown>
            ref={menu}
            toolId={TOOL_ID}
            version={DATA_VERSION}
            getData={projectData}
            fileNameFor={() => fileBase(docNow())}
            onLoad={(data) => {
              if (typeof data !== 'object' || data === null || Array.isArray(data))
                throw new Error(S.project.bad);
              const next = normalizeDoc(data);
              adoptPuzzles((data as { puzzles?: unknown }).puzzles, next);
              useDoc.getState().replace(next);
              start.start();
            }}
            onReset={() => start.newWork(() => resetToolStore(useDoc, { clearHistory: false }))}
            resetText={{
              title: S.project.resetTitle,
              description: S.project.resetDesc,
              confirmLabel: S.project.resetConfirm,
            }}
            savedAt={savedAt}
            statusText={saveError ? S.project.saveFailed : undefined}
          />
        </>
      }
      settings={
        <div className="flex min-w-0 flex-col gap-3">
          <ToastBridge />
          <Segmented<PuzzleKind>
            aria-label={S.kindLabel}
            fullWidth
            value={doc.kind}
            onValueChange={(v) =>
              step((d) => {
                d.kind = v;
              })
            }
            options={KINDS.map((v) => ({ value: v, label: S.kinds[v], icon: KIND_ICONS[v] }))}
          />
          <Tabs<TabId>
            aria-label={S.tabs.aria}
            value={tab}
            onValueChange={(v) => patchView({ tab: v })}
            items={[
              {
                value: 'puzzle',
                label: S.tabs.puzzle,
                content: (
                  <Panel>
                    <PuzzlePanel nonogram={puzzle?.kind === 'nonogram' ? puzzle : null} />
                  </Panel>
                ),
              },
              {
                value: 'sheet',
                label: S.tabs.sheet,
                content: (
                  <Panel>
                    <SheetPanel />
                  </Panel>
                ),
              },
              {
                value: 'player',
                label: S.tabs.player,
                content: (
                  <Panel>
                    <PlayerPanel puzzle={puzzle} doc={shown} pending={pending} />
                  </Panel>
                ),
              },
            ]}
          />
          <div>
            <SamplesButton />
          </div>
          <UsageSection persistKey={TOOL_ID}>
            <Usage />
          </UsageSection>
        </div>
      }
      preview={
        open ? (
          <Start onOpenFile={() => menu.current?.openFile()} />
        ) : (
          <Preview puzzle={puzzle} doc={shown} pending={pending} old={old} />
        )
      }
    />
  );
}
