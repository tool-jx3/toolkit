/**
 * 復古終端機：玩家打指令、輸入密碼翻檔案的舊電腦，匯出成離線的 HTML。
 * 規格：docs/refactor/specs/terminal-prop.md。
 */
import { Code2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Field,
  type IssueItem,
  IssueList,
  Notice,
  Section,
  Segmented,
  Select,
  Tabs,
} from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { InteractiveHtmlDialog } from '@/ui/InteractiveHtmlDialog';
import { PickList, pickedIndex } from '@/ui/PickList';
import { mountTerminal } from './engine';
import {
  buildConfig,
  buildHtml,
  htmlFileName,
  playCss,
  playLibs,
  screenPicture,
} from './exportHtml';
import {
  type CommandDef,
  cleanFolder,
  type FileDef,
  LIMITS,
  type MailDef,
  newCommand,
  newFile,
  newMail,
  problems,
  type TermDoc,
  THEMES,
  tool,
} from './model';
import { S, THEME_LABEL } from './strings';

const F = createDocFields(tool);
type Kind = 'files' | 'mails' | 'commands';

/** 清單裡某一項的文字欄 */
const bind = <T extends { id: string }>(
  list: (d: TermDoc) => T[],
  id: string,
  key: { [K in keyof T]: T[K] extends string ? K : never }[keyof T],
) => ({
  get: (d: TermDoc) => (list(d).find((x) => x.id === id)?.[key] ?? '') as string,
  set: (d: TermDoc, v: string) => {
    const x = list(d).find((e) => e.id === id);
    if (x) (x[key] as string) = v;
  },
});

/** 內容、密碼、提示：三種項目都有 */
function BodyFields({ kind, id, label }: { kind: Kind; id: string; label: string }) {
  const list = (d: TermDoc) => d[kind] as (FileDef | MailDef | CommandDef)[];
  const locked = tool.use(
    (d) =>
      !!list(d)
        .find((x) => x.id === id)
        ?.password.trim(),
  );
  return (
    <>
      <F.Text
        label={label}
        rows={8}
        maxLength={8000}
        testId="term-body"
        {...bind(list, id, 'body')}
      />
      <F.Text
        label="密碼"
        hint="空白就是不上鎖；大小寫、全形半形不分。"
        maxLength={60}
        testId="term-password"
        {...bind(list, id, 'password')}
      />
      {locked ? (
        <F.Text
          label="提示"
          hint="密碼錯兩次之後才出現。"
          maxLength={200}
          {...bind(list, id, 'hint')}
        />
      ) : null}
    </>
  );
}

const lockMark = (x: { password: string }) => (x.password.trim() ? '上鎖' : '');

function ContentTab({
  kind,
  setKind,
  picked,
  pick,
}: {
  kind: Kind;
  setKind: (k: Kind) => void;
  picked: Record<Kind, string>;
  pick: (kind: Kind, id: string) => void;
}) {
  const d = tool.use((x) => x);
  const file = d.files[pickedIndex(d.files, picked.files)];
  const mail = d.mails[pickedIndex(d.mails, picked.mails)];
  const command = d.commands[pickedIndex(d.commands, picked.commands)];
  const files = (x: TermDoc) => x.files;
  const mails = (x: TermDoc) => x.mails;
  const commands = (x: TermDoc) => x.commands;
  const items: IssueItem[] = problems(d).map((message) => ({ level: 'warning', message }));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<Kind>
        aria-label="要改什麼"
        value={kind}
        onValueChange={setKind}
        options={[
          { value: 'files', label: `檔案（${d.files.length}）` },
          { value: 'mails', label: `信件（${d.mails.length}）` },
          { value: 'commands', label: `指令（${d.commands.length}）` },
        ]}
      />
      {items.length ? <IssueList items={items} aria-label="要注意的地方" /> : null}
      {kind === 'files' ? (
        <>
          <Section title="檔案" persistKey="terminal-prop:files">
            <PickList
              aria-label="檔案的順序"
              data-testid="term-files"
              items={d.files}
              selectedId={picked.files}
              onSelect={(id) => pick('files', id)}
              onItems={(fn) => tool.edit((x) => fn(x.files))}
              create={() => newFile({ folder: file?.folder ?? '' })}
              name={(f) => `${cleanFolder(f.folder) ? `${cleanFolder(f.folder)}/` : ''}${f.name}`}
              meta={lockMark}
              max={LIMITS.files}
              addLabel="加檔案"
              removeLabel="刪掉選取的"
              empty="還沒有檔案。"
            />
          </Section>
          {file ? (
            <Section title={`檔案：${file.name || '（沒有名字）'}`} persistKey="terminal-prop:file">
              <F.Text
                label="名字"
                maxLength={60}
                testId="term-name"
                {...bind(files, file.id, 'name')}
              />
              <F.Text
                label="資料夾"
                hint="空白是最上層；用斜線分層。"
                maxLength={120}
                placeholder="例如：人事/2024"
                {...bind(files, file.id, 'folder')}
              />
              <BodyFields key={file.id} kind="files" id={file.id} label="內容" />
            </Section>
          ) : null}
        </>
      ) : null}
      {kind === 'mails' ? (
        <>
          <Section title="信件" persistKey="terminal-prop:mails">
            <PickList
              aria-label="信件的順序"
              data-testid="term-mails"
              items={d.mails}
              selectedId={picked.mails}
              onSelect={(id) => pick('mails', id)}
              onItems={(fn) => tool.edit((x) => fn(x.mails))}
              create={() => newMail()}
              name={(m, i) => `${i + 1}. ${m.subject}`}
              meta={lockMark}
              max={LIMITS.mails}
              addLabel="加信件"
              removeLabel="刪掉選取的"
              empty="還沒有信件；沒有信件就不會出現信件按鈕。"
            />
          </Section>
          {mail ? (
            <Section
              title={`信件：${mail.subject || '（沒有主旨）'}`}
              persistKey="terminal-prop:mail"
            >
              <F.Text label="主旨" maxLength={80} {...bind(mails, mail.id, 'subject')} />
              <F.Text label="寄件人" maxLength={60} {...bind(mails, mail.id, 'from')} />
              <F.Text
                label="日期"
                hint="隨便寫，照樣顯示。"
                maxLength={40}
                {...bind(mails, mail.id, 'date')}
              />
              <BodyFields key={mail.id} kind="mails" id={mail.id} label="內容" />
            </Section>
          ) : null}
        </>
      ) : null}
      {kind === 'commands' ? (
        <>
          <Section title="自訂指令" persistKey="terminal-prop:commands">
            <PickList
              aria-label="指令的順序"
              data-testid="term-commands"
              items={d.commands}
              selectedId={picked.commands}
              onSelect={(id) => pick('commands', id)}
              onItems={(fn) => tool.edit((x) => fn(x.commands))}
              create={() => newCommand({ names: '新指令' })}
              name={(c) => c.names.split('\n')[0] || '（沒有寫法）'}
              meta={(c) => [c.listed ? '' : '不列出', lockMark(c)].filter(Boolean).join('、')}
              max={LIMITS.commands}
              addLabel="加指令"
              removeLabel="刪掉選取的"
              empty="還沒有自訂指令。"
            />
          </Section>
          {command ? (
            <Section title="指令的內容" persistKey="terminal-prop:command">
              <F.Text
                label="玩家要打的字"
                hint="一行一個寫法，打對其中一個就行。"
                rows={2}
                maxLength={300}
                {...bind(commands, command.id, 'names')}
              />
              <F.Switch
                label="列在「說明」裡"
                hint="關掉就要玩家自己從劇情裡找到。"
                get={(x) => x.commands.find((c) => c.id === command.id)?.listed ?? true}
                set={(x, v) => {
                  const c = x.commands.find((e) => e.id === command.id);
                  if (c) c.listed = v;
                }}
              />
              <BodyFields key={command.id} kind="commands" id={command.id} label="印出來的字" />
            </Section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function SystemTab() {
  const locked = tool.use((d) => !!d.password.trim());
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="開機與登入" persistKey="terminal-prop:boot">
        <F.Text label="標題列" maxLength={60} testId="term-title" {...F.on('title')} />
        <F.Text label="使用者名稱" hint="出現在輸入列前面。" maxLength={20} {...F.on('user')} />
        <F.Text label="開機畫面" rows={4} maxLength={2000} {...F.on('boot')} />
        <F.Text
          label="登入密碼"
          hint="空白就不用登入。設了密碼，所有內容都會加密。"
          maxLength={60}
          testId="term-login"
          {...F.on('password')}
        />
        {locked ? (
          <F.Text
            label="登入提示"
            hint="密碼錯兩次之後才出現。"
            maxLength={200}
            {...F.on('passwordHint')}
          />
        ) : null}
        <F.Text label="進去之後的第一段話" rows={3} maxLength={2000} {...F.on('motd')} />
      </Section>
      <Section title="外觀" persistKey="terminal-prop:look">
        <F.Seg
          label="顏色"
          {...F.on('theme')}
          options={THEMES.map((t) => ({ value: t, label: THEME_LABEL[t] }))}
        />
        <F.Switch label="掃描線" {...F.on('scan')} />
        <F.Switch label="輕微閃爍" hint="玩家的電腦設定減少動態時不會閃。" {...F.on('flicker')} />
        <F.Switch label="嗶聲" {...F.on('beep')} />
        <F.Slide
          label="一行一行出現"
          hint="每行隔多久；0 是馬上全部出現。"
          min={LIMITS.speed[0]}
          max={LIMITS.speed[1]}
          step={10}
          unit="毫秒"
          {...F.on('speed')}
        />
      </Section>
    </div>
  );
}

interface Shown {
  key: string;
  label: string;
  title: string;
  echo: string;
  body: string;
}
/** 可以存成圖片的畫面 */
const screens = (d: TermDoc): Shown[] => [
  ...d.files.map((f) => ({
    key: `f-${f.id}`,
    label: `檔案：${f.name}`,
    title: f.name,
    echo: `打開 ${f.name}`,
    body: f.body,
  })),
  ...d.mails.map((m, i) => ({
    key: `m-${m.id}`,
    label: `信件：${m.subject}`,
    title: m.subject,
    echo: `信件 ${i + 1}`,
    body: `${S.player.from}${m.from}\n${m.date ? `${S.player.date}${m.date}\n` : ''}\n${m.body}`,
  })),
];

function OutputTab({ shown, setShown }: { shown: Shown | null; setShown: (k: string) => void }) {
  const d = tool.use((x) => x);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const build = useCallback(() => buildHtml(d), [d]);
  const picture = useMemo(() => (shown ? screenPicture(d, shown) : null), [d, shown]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="給玩家" persistKey="terminal-prop:html">
        <Button
          ref={trigger}
          variant="primary"
          icon={<Code2 />}
          onClick={() => setOpen(true)}
          data-testid="term-html"
        >
          玩家的 HTML
        </Button>
      </Section>
      <Section title="畫面圖片" persistKey="terminal-prop:picture">
        {shown ? (
          <Field label="哪一個畫面" hint="把打開檔案的樣子存成圖片，可以直接貼進聊天室。">
            <Select
              value={shown.key}
              onValueChange={setShown}
              options={screens(d).map((s) => ({ value: s.key, label: s.label }))}
            />
          </Field>
        ) : (
          <Notice tone="info">先加一個檔案或一封信。</Notice>
        )}
      </Section>
      {shown && picture ? (
        <PictureExport current={{ name: `${S.name}-${shown.title}`, picture }} />
      ) : null}
      <InteractiveHtmlDialog
        open={open}
        onOpenChange={setOpen}
        strings={S.html}
        build={build}
        fileName={htmlFileName(d)}
        returnFocus={trigger.current}
        data-testid="term-html-dialog"
      />
    </div>
  );
}

function TryOut() {
  const root = useRef<HTMLDivElement>(null);
  const d = tool.use((x) => x);
  const [round, setRound] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重新開機
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let handle: ReturnType<typeof mountTerminal> | null = null;
    let live = true;
    const t = setTimeout(() => {
      void buildConfig(d, { iterations: 1000 }).then((config) => {
        if (live) handle = mountTerminal(el, config, playLibs);
      });
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
      handle?.destroy();
    };
  }, [d, round]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <style>{playCss('#term-play')}</style>
      <div id="term-play" ref={root} data-testid="term-play" />
      <div>
        <Button onClick={() => setRound((n) => n + 1)}>重新開機</Button>
      </div>
    </div>
  );
}

export function App() {
  const d = tool.use((x) => x);
  const [mode, setMode] = useState<'play' | 'picture'>('play');
  const [kind, setKind] = useState<Kind>('files');
  const [picked, setPicked] = useState<Record<Kind, string>>({
    files: '',
    mails: '',
    commands: '',
  });
  const [key, setKey] = useState('');
  const all = screens(d);
  const shown = all.find((s) => s.key === key) ?? all[0] ?? null;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="content"
          items={[
            {
              value: 'content',
              label: '內容',
              content: (
                <ContentTab
                  kind={kind}
                  setKind={setKind}
                  picked={picked}
                  pick={(k, id) => {
                    setPicked((p) => ({ ...p, [k]: id }));
                    if (k !== 'commands') setKey(`${k === 'files' ? 'f' : 'm'}-${id}`);
                  }}
                />
              ),
            },
            { value: 'system', label: '系統', content: <SystemTab /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <OutputTab
                  shown={shown}
                  setShown={(k) => {
                    setKey(k);
                    setMode('picture');
                  }}
                />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'play' | 'picture'>
            aria-label="預覽"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: 'play', label: '試用' },
              { value: 'picture', label: '畫面圖片', disabled: !shown },
            ]}
          />
          {mode === 'picture' && shown ? (
            <PictureStage
              picture={screenPicture(d, shown)}
              label={`「${shown.title}」的畫面`}
              testId="term-canvas"
            />
          ) : (
            <TryOut />
          )}
        </div>
      }
    />
  );
}
