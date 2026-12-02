/**
 * 夕色染空角色卡（ゆうやけこやけ）：一桌的角色卡（基本資料、能力值、特技、緣分）、奇妙・思念・夢・回憶的增減與紀錄、
 * 依緣分的幕間結算、花費夢加強緣分、夢的分配；角色卡的預覽 → 列印／PNG、CCFOLIA 棋子。
 * 參考 mrkb-fvtt-modules/fvtt-gss（MIT，`UPSTREAM_LICENSE`）改寫；規則書的特技、弱點清單與說明文不內建。
 * 寬畫面兩欄（左：角色清單、點數、表單、這一桌、規則設定；右：固定的預覽＋輸出），
 * 窄畫面由上而下：清單 → 預覽 → 輸出 → 點數 → 表單 → 這一桌。
 * 規格：docs/refactor/specs/yuyake-sheet.md。
 */
import { BookOpen, Copy, FileUp, Plus, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { pickFiles } from '@/core/files';
import { ProjectFileError, resetToolStore, useSaveStatus, useUndoRedo } from '@/core/storage';
import {
  Button,
  IconButton,
  ProjectMenu,
  ProjectMenuItem,
  Section,
  type Shortcut,
  Tabs,
  ToolShell,
  UsageSection,
  useConfirm,
  useToast,
  withShortcut,
} from '@/ui';
import { ItemListEditor } from '@/ui/ItemListEditor';
import {
  addCharacter,
  appendCharacters,
  deleteCharacter,
  duplicateCharacter,
  replaceTable,
  selectCharacter,
  setName,
} from './actions';
import { ConnectionsTab } from './ConnectionsTab';
import { exampleTable } from './example';
import { fromFvttGss } from './fvtt';
import { InfoTab } from './InfoTab';
import { LogTab } from './LogTab';
import {
  CHARACTER_LIMIT,
  type Character,
  characterLabel,
  currentCharacter,
  DATA_VERSION,
  readProject,
  type TableData,
  type TableProject,
  TOOL_ID,
} from './model';
import { OutputPanel, runPrint } from './OutputPanel';
import { PowersTab } from './PowersTab';
import { Preview } from './Preview';
import { ResourceBar } from './ResourceBar';
import { type EditorTab, useTable, useView } from './store';
import { S } from './strings';
import { RulesSection, TablePanel } from './TablePanel';

function Usage() {
  return (
    <ul>
      {S.usage.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

const narrowAtStart = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(max-width: 1023px)').matches;

function CharacterList({
  current,
  characters,
}: {
  current: Character;
  characters: readonly Character[];
}) {
  const toast = useToast();
  const [open, setOpen] = useState(() => !narrowAtStart());
  const add = () => {
    if (!addCharacter()) toast({ title: S.list.limit(CHARACTER_LIMIT), tone: 'warning' });
  };
  return (
    <Section
      title={
        <>
          {S.list.title}（{characters.length}）
          {open ? null : (
            <span className="ml-1 font-normal text-muted" data-testid="collapsed-current">
              {S.list.current(characterLabel(current))}
            </span>
          )}
        </>
      }
      open={open}
      onOpenChange={setOpen}
      actions={
        <Button size="sm" icon={<Plus />} onClick={add} aria-label={S.list.add}>
          {S.list.addShort}
        </Button>
      }
    >
      <ItemListEditor<Character>
        aria-label={S.list.aria}
        items={characters}
        getId={(c) => c.id}
        getName={(c) => c.name}
        placeholder={S.model.unnamed}
        renameLabel={S.list.rename}
        onRename={setName}
        selectedId={current.id}
        onSelect={selectCharacter}
        onRemove={characters.length > 1 ? deleteCharacter : undefined}
        confirmRemove={(c) => ({
          title: S.list.removeTitle(characterLabel(c)),
          description: S.list.removeDescription,
        })}
        renderMeta={(c) => S.list.meta(c.trueForm.trim(), c.player.trim())}
        renderActions={(c) => (
          <IconButton
            size="sm"
            label={S.list.duplicate(characterLabel(c))}
            icon={<Copy />}
            onClick={() => {
              if (!duplicateCharacter(c.id))
                toast({ title: S.list.limit(CHARACTER_LIMIT), tone: 'warning' });
            }}
          />
        )}
      />
    </Section>
  );
}

function Editor({ data, character }: { data: TableData; character: Character }) {
  const tab = useView((v) => v.data.tab);
  return (
    <Tabs<EditorTab>
      aria-label={S.tabs.aria}
      value={tab}
      onValueChange={(t) => useView.getState().patch({ tab: t })}
      items={[
        { value: 'info', label: S.tabs.info, content: <InfoTab character={character} /> },
        { value: 'powers', label: S.tabs.powers, content: <PowersTab character={character} /> },
        {
          value: 'connections',
          label: S.tabs.connections,
          content: (
            <ConnectionsTab character={character} characters={data.characters} rules={data.rules} />
          ),
        },
        { value: 'log', label: S.tabs.log, content: <LogTab character={character} /> },
      ]}
    />
  );
}

const printRef: { run: () => void } = { run: () => {} };

/** 在 ToolShell 的 Provider 裡面：列印快捷鍵要顯示的通知 */
function Bridge({ character }: { character: Character }) {
  const toast = useToast();
  useEffect(() => {
    printRef.run = () => void runPrint(character, toast);
  });
  return null;
}

/** 頁首的復原、重做、專案選單（在 Provider 裡面，可以用通知與確認） */
function HeaderActions({ currentId }: { currentId: string }) {
  const toast = useToast();
  const confirm = useConfirm();
  const savedAt = useSaveStatus(TOOL_ID);
  const { undo, redo, canUndo, canRedo, clear } = useUndoRedo(useTable);

  const loadExample = async () => {
    const ok = await confirm({
      title: S.project.exampleTitle,
      description: S.project.exampleDescription,
      confirmLabel: S.project.exampleConfirm,
    });
    if (!ok) return;
    replaceTable(exampleTable());
    toast({ title: S.project.exampleDone, tone: 'success', duration: 2000 });
  };

  const importFvtt = async () => {
    const files = await pickFiles({ accept: '.json,application/json', multiple: true });
    if (!files.length) return;
    const read: Character[] = [];
    for (const f of files) {
      let c: Character | null = null;
      try {
        c = fromFvttGss(JSON.parse(await f.text()));
      } catch {
        c = null;
      }
      if (c) read.push(c);
      else toast({ title: S.project.fvttFailed(f.name), tone: 'danger' });
    }
    if (!read.length) return;
    const n = appendCharacters(read);
    if (n)
      toast({
        title: S.project.fvttDone(
          read
            .slice(0, n)
            .map((c) => `「${characterLabel(c)}」`)
            .join('、'),
        ),
        tone: 'success',
      });
    if (n < read.length) toast({ title: S.project.fvttLimit(CHARACTER_LIMIT), tone: 'warning' });
  };

  return (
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
      <ProjectMenu<TableProject>
        toolId={TOOL_ID}
        version={DATA_VERSION}
        getData={() => ({ ...useTable.getState().data, currentId })}
        onLoad={(raw, file) => {
          /* 較新版本的工具存的專案檔不開（說明的錯誤照原文顯示；cross-section 的做法） */
          if (file.version > DATA_VERSION) throw new ProjectFileError(S.project.newer);
          const project = readProject(raw);
          if (!project) return false;
          useTable.getState().replace({ characters: project.characters, rules: project.rules });
          selectCharacter(project.currentId ?? project.characters[0].id);
          useView.getState().patch({ pending: {} });
          clear();
          return true;
        }}
        onReset={() => {
          resetToolStore(useTable, { clearHistory: false });
          selectCharacter(useTable.getState().data.characters[0].id);
          useView.getState().patch({ pending: {} });
        }}
        savedAt={savedAt}
        fileName={S.project.fileName}
        resetText={{
          label: S.project.resetLabel,
          confirmLabel: S.project.resetLabel,
          title: S.project.resetTitle,
          description: S.project.resetDescription,
        }}
        extraItems={
          <>
            <ProjectMenuItem icon={<BookOpen aria-hidden />} onSelect={() => void loadExample()}>
              {S.project.example}
            </ProjectMenuItem>
            <ProjectMenuItem icon={<FileUp aria-hidden />} onSelect={() => void importFvtt()}>
              {S.project.fvtt}
            </ProjectMenuItem>
          </>
        }
      />
    </>
  );
}

export function App() {
  const data = useTable((s) => s.data);
  const currentId = useView((v) => v.data.currentId);
  const character = currentCharacter(data, currentId);
  const { undo, redo } = useUndoRedo(useTable);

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

  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={<Usage />}
      shortcuts={shortcuts}
      headerActions={<HeaderActions currentId={character.id} />}
      body={
        <>
          <Bridge character={character} />
          <UsageSection persistKey={`${TOOL_ID}:usage`}>
            <Usage />
          </UsageSection>
          <div className="grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-1">
              <CharacterList current={character} characters={data.characters} />
            </div>
            <div className="flex min-w-0 flex-col gap-3 lg:sticky-pane lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <Preview character={character} characters={data.characters} rules={data.rules} />
              <OutputPanel character={character} />
            </div>
            <div className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-2">
              <ResourceBar character={character} rules={data.rules} />
              <Editor key={character.id} data={data} character={character} />
              <TablePanel characters={data.characters} rules={data.rules} />
              <RulesSection rules={data.rules} />
              <p className="m-0 text-xs text-muted" data-testid="about">
                {S.about}
              </p>
            </div>
          </div>
        </>
      }
    />
  );
}
