/**
 * 謀殺之謎配役：角色、玩家與每位玩家的希望順位 → 配對結果（總名次最小或公平隨機）。
 * 規格：docs/refactor/specs/mystery-cast.md。
 *
 * 版面：設定欄三個分頁（角色、玩家、收集希望）；預覽欄是配對結果。
 * 網址有填寫連結（#f=…）時是玩家的填寫頁（不動這個瀏覽器裡 GM 的配役）。
 */
import { ClipboardList, Redo2, Undo2, UserRound, VenetianMask } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { clearShareHash } from '@/core/share';
import { useShareHash } from '@/core/share/react';
import { resetToolStore, useSaveError, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  IconButton,
  ProjectMenu,
  type Shortcut,
  Tabs,
  ToolShell,
  UsageSection,
  useToast,
  withShortcut,
} from '@/ui';
import { CollectTab } from './CollectTab';
import { FormView } from './FormView';
import { type CastData, DATA_VERSION, normalizeData, randomId, TOOL_ID } from './model';
import { PlayersTab } from './PlayersTab';
import { ResultPanel } from './ResultPanel';
import { RolesTab } from './RolesTab';
import { readForm } from './share';
import { castNow, type TabId, useCast, useView } from './store';
import { S } from './strings';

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

/** 專案檔的檔名（不含副檔名）：<劇本名>_配役_YYYYMMDD */
export function projectFileBase(d: CastData, now: Date): string {
  const p2 = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}`;
  const title = d.title.trim();
  return title ? `${title}_${S.project.fileWord}_${date}` : `${S.project.fileWord}_${date}`;
}

/** 讀不出來的填寫連結：通知一次、清掉網址的 #，照一般開頁 */
function BrokenForm({ broken }: { broken: boolean }) {
  const toast = useToast();
  useEffect(() => {
    if (!broken) return;
    toast({ title: S.form.broken, description: S.form.brokenHint, tone: 'warning' });
    clearShareHash();
  }, [broken, toast]);
  return null;
}

function Settings() {
  const tab = useView((s) => s.data.tab);
  const patch = useView((s) => s.patch);
  return (
    <Tabs<TabId>
      aria-label={S.tabs.aria}
      value={tab}
      onValueChange={(v) => patch({ tab: v })}
      items={[
        { value: 'roles', label: S.tabs.roles, icon: <VenetianMask />, content: <RolesTab /> },
        { value: 'players', label: S.tabs.players, icon: <UserRound />, content: <PlayersTab /> },
        {
          value: 'collect',
          label: S.tabs.collect,
          icon: <ClipboardList />,
          content: <CollectTab />,
        },
      ]}
    />
  );
}

function Editor({ brokenForm }: { brokenForm: boolean }) {
  const savedAt = useSaveStatus(TOOL_ID);
  const saveError = useSaveError(TOOL_ID);
  const { undo, redo, canUndo, canRedo } = useUndoRedo(useCast);
  const shortcuts = useMemo<Shortcut[]>(
    () => [
      { keys: 'mod+z', label: S.undo, group: S.keys.edit, handler: undo },
      { keys: ['shift+mod+z', 'mod+y'], label: S.redo, group: S.keys.edit, handler: redo },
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
      <ProjectMenu<unknown>
        toolId={TOOL_ID}
        version={DATA_VERSION}
        getData={() => castNow()}
        fileNameFor={(now) => projectFileBase(castNow(), now)}
        confirmOpen={{
          title: S.project.openTitle,
          description: S.project.openDesc,
          confirmLabel: S.project.openConfirm,
        }}
        onLoad={(data) => {
          if (typeof data !== 'object' || data === null || Array.isArray(data))
            throw new Error(S.project.bad);
          useCast.getState().replace(normalizeData(data));
          useView.getState().patch({ openPlayer: null });
        }}
        onReset={() => {
          resetToolStore(useCast, { clearHistory: false });
          /* 重設＝新的一份配役：填寫連結換一個識別碼（舊連結的回覆碼不會被誤讀進來） */
          useCast.getState().patch({ formId: randomId(6) });
          useView.getState().patch({ openPlayer: null });
        }}
        resetText={{
          label: S.project.resetLabel,
          title: S.project.resetTitle,
          description: S.project.resetDesc,
          confirmLabel: S.project.resetConfirm,
        }}
        savedAt={savedAt}
        statusText={saveError ? S.project.saveFailed : undefined}
      />
    </>
  );
  return (
    <ToolShell
      toolId={TOOL_ID}
      pictureFonts
      usage={<Usage />}
      shortcuts={shortcuts}
      headerActions={headerActions}
      settings={
        <div className="flex flex-col gap-3">
          <BrokenForm broken={brokenForm} />
          <UsageSection persistKey={TOOL_ID}>
            <Usage />
          </UsageSection>
          <Settings />
        </div>
      }
      preview={<ResultPanel />}
    />
  );
}

export function App() {
  const form = useShareHash(readForm);
  const [exited, setExited] = useState(false);
  /* 同一頁換了別的填寫連結時重新顯示填寫頁 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 填寫內容（form）換了就要重設
  useEffect(() => {
    setExited(false);
  }, [form]);
  if (typeof form === 'object' && !exited)
    return (
      <ToolShell
        toolId={TOOL_ID}
        usage={<Usage />}
        body={
          <FormView
            form={form}
            onExit={() => {
              clearShareHash();
              setExited(true);
            }}
          />
        }
      />
    );
  return <Editor brokenForm={form === 'broken'} />;
}
