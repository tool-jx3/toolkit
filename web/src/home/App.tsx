/**
 * 首頁：工具依群組分段列出，可以搜尋；頁尾只放靈感來源（CLAUDE.md 第 5 條）。
 * 工具清單從 registry 產生（entries.ts），上線一個工具就自動多一張卡片。
 * 常用的工具可以釘選，最近用過的自動列出；分類可以收合（手機預設收合），都記在這個瀏覽器裡（shelf.ts）。
 */
import { ChevronRight, ExternalLink, HardDrive, Moon, Pin, Search, Sun } from 'lucide-react';
import {
  createContext,
  Fragment,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { recentTools } from '@/core/recent';
import { cn, LIFT_ON_HOVER, TextInput, useTheme } from '@/ui';
import {
  type EntrySection,
  type HomeEntry,
  homeEntries,
  inspirations,
  matchEntry,
  sections,
} from './entries';
import { useOpenGroups, usePins } from './shelf';
import { S } from './strings';

/** 「最近用過」列幾個 */
const RECENT_SHOWN = 6;

const sectionId = (s: EntrySection) => `group-${s.group ?? 'external'}`;

export interface AppProps {
  /** 每個工具的一句話說明（`@/summaries`） */
  summaries: Readonly<Record<string, string>>;
  /** 搜尋用的同義詞（keywords.ts） */
  keywords?: Readonly<Record<string, string>>;
  /** 卡片的圖示：工具 id → `<svg>` 的內容（`virtual:home-icons`） */
  icons?: Readonly<Record<string, string>>;
}

const Icons = createContext<Readonly<Record<string, string>>>({});

export function App({ summaries, keywords = {}, icons = {} }: AppProps) {
  const entries = useMemo(() => homeEntries(summaries, import.meta.env.DEV), [summaries]);
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query.trim());
  const shown = useMemo(
    () => entries.filter((e) => matchEntry(e, q, keywords[e.id])),
    [entries, q, keywords],
  );
  const groups = useMemo(() => sections(shown), [shown]);
  const credits = useMemo(() => inspirations(entries), [entries]);
  const pins = usePins();
  const open = useOpenGroups();
  const [recent, setRecent] = useState(recentTools);
  /* 用上一頁回到首頁時（瀏覽器保留了這一頁）更新 */
  useEffect(() => {
    const update = () => setRecent(recentTools());
    window.addEventListener('pageshow', update);
    return () => window.removeEventListener('pageshow', update);
  }, []);
  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const pick = (ids: readonly string[]) => ids.flatMap((id) => byId.get(id) ?? []);
  const pinned = pick(pins.ids);
  const lately = pick(recent.filter((id) => !pins.ids.includes(id))).slice(0, RECENT_SHOWN);
  const groupIds = groups.map(sectionId);
  const allOpen = groupIds.every(open.isOpen);
  const total = entries.filter((e) => e.kind !== 'external').length;

  return (
    <Icons value={icons}>
      <div className="flex min-h-dvh flex-col">
        <header className="border-b border-border bg-surface">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
            <div className="min-w-0 flex-1">
              <h1 className="m-0 text-2xl font-bold text-fg">{S.heading}</h1>
              <p className="m-0 text-sm text-muted">{S.tagline(total)}</p>
            </div>
            <a
              href="./saves/"
              title={S.saves}
              className="inline-flex shrink-0 items-center gap-1 rounded-sm text-sm text-muted no-underline hover:text-fg"
            >
              <HardDrive aria-hidden className="size-4" />
              <span className="sr-only sm:not-sr-only">{S.saves}</span>
            </a>
            <ThemeButton />
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
          <p className="m-0 text-sm text-muted">{S.intro}</p>

          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted"
              />
              <TextInput
                type="search"
                aria-label={S.search}
                placeholder={S.searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-8"
              />
            </div>
            <p role="status" className={cn('m-0 text-sm text-muted', !q && 'sr-only')}>
              {q ? (shown.length ? S.found(shown.length) : S.notFound(q)) : ''}
            </p>
            {q ? null : (
              <>
                <Shortcuts title={S.pinned} entries={pinned} />
                <Shortcuts title={S.recent} entries={lately} />
              </>
            )}
            {groups.length > 1 ? (
              /* 手機上分類預設收合，下面的標題列本身就是目錄，不重複列 */
              <nav aria-label={S.groupNav} className="hidden sm:block">
                <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                  {groups.map((s) => (
                    <li key={sectionId(s)}>
                      <a
                        href={`#${sectionId(s)}`}
                        onClick={() => open.set([sectionId(s)], true)}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs text-fg no-underline hover:border-accent"
                      >
                        {s.title}
                        <span className="text-muted">{s.entries.length}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
            {q ? null : (
              <button
                type="button"
                onClick={() => open.set(groupIds, !allOpen)}
                className="cursor-pointer self-end rounded-sm border-0 bg-transparent p-1 text-xs text-muted hover:text-fg"
              >
                {allOpen ? S.closeAll : S.openAll}
              </button>
            )}
          </div>

          {groups.map((s) => (
            <section
              key={sectionId(s)}
              id={sectionId(s)}
              aria-labelledby={`${sectionId(s)}-title`}
              className="flex scroll-mt-4 flex-col gap-3"
            >
              <h2 id={`${sectionId(s)}-title`} className="m-0 text-lg font-semibold text-fg">
                {q ? (
                  <GroupTitle section={s} />
                ) : (
                  <button
                    type="button"
                    aria-expanded={open.isOpen(sectionId(s))}
                    onClick={() => open.set([sectionId(s)], !open.isOpen(sectionId(s)))}
                    className="flex w-full cursor-pointer items-center gap-1 rounded-sm border-0 bg-transparent p-0 py-1 text-left font-[inherit] text-fg hover:text-accent"
                  >
                    <ChevronRight
                      aria-hidden
                      className={cn(
                        'size-4 shrink-0 text-muted transition-transform',
                        open.isOpen(sectionId(s)) && 'rotate-90',
                      )}
                    />
                    <GroupTitle section={s} />
                  </button>
                )}
              </h2>
              {q || open.isOpen(sectionId(s)) ? (
                <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                  {s.entries.map((e) => (
                    <li key={`${e.kind}:${e.id}`} className="relative">
                      <ToolCard entry={e} />
                      <PinButton
                        name={e.name}
                        pinned={pins.ids.includes(e.id)}
                        onToggle={() => pins.toggle(e.id)}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </main>

        <footer className="border-t border-border px-4 py-4 text-xs text-muted">
          <div className="mx-auto max-w-6xl">
            <h2 className="m-0 mb-1 text-xs font-semibold text-fg">{S.inspiration}</h2>
            <p className="m-0 leading-relaxed">
              {credits.map((c, i) => (
                <Fragment key={c.name}>
                  {i ? <span aria-hidden> · </span> : null}
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noopener noreferrer">
                      {c.name}
                    </a>
                  ) : (
                    <span>{c.name}</span>
                  )}
                </Fragment>
              ))}
            </p>
          </div>
        </footer>
      </div>
    </Icons>
  );
}

/** 建置時畫好的圖示（內容是本站自己的，不是使用者的資料） */
function ToolIcon({ id, className }: { id: string; className: string }) {
  const svg = useContext(Icons)[id] ?? '';
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: 建置時從 lucide 產生的固定內容
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

/**
 * 深／淺色切換。不用共用的 ThemeToggle：它的提示框要載入 Radix 的浮動元件與對話框（約 150 kB），首頁沒有別的地方用到。
 */
function ThemeButton() {
  const [theme, setTheme] = useTheme();
  const label = theme === 'dark' ? '切換成淺色' : '切換成深色';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-fg hover:bg-surface-3"
    >
      {theme === 'dark' ? (
        <Sun aria-hidden className="size-4" />
      ) : (
        <Moon aria-hidden className="size-4" />
      )}
    </button>
  );
}

function GroupTitle({ section }: { section: EntrySection }) {
  return (
    <span className="flex items-baseline gap-2">
      {section.title}
      <span className="text-xs font-normal text-muted">{S.count(section.entries.length)}</span>
    </span>
  );
}

/** 一排小連結（釘選、最近用過）；沒有時不佔位置 */
function Shortcuts({ title, entries }: { title: string; entries: readonly HomeEntry[] }) {
  if (!entries.length) return null;
  return (
    <nav aria-label={title} className="flex flex-wrap items-center gap-1.5">
      <span aria-hidden className="mr-1 text-xs text-muted">
        {title}
      </span>
      {entries.map((e) => {
        return (
          <a
            key={e.id}
            href={e.href}
            {...(e.kind === 'external' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-sm text-fg no-underline hover:border-accent"
          >
            <ToolIcon id={e.id} className="size-4 text-accent" />
            {e.name}
          </a>
        );
      })}
    </nav>
  );
}

/** 卡片右上角的釘選（卡片本身是連結，按鈕疊在上面） */
function PinButton({
  name,
  pinned,
  onToggle,
}: {
  name: string;
  pinned: boolean;
  onToggle: () => void;
}) {
  const label = pinned ? S.unpin(name) : S.pin(name);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onToggle}
      className={cn(
        'absolute top-1.5 right-1.5 grid size-8 cursor-pointer place-items-center rounded-md border-0 bg-transparent hover:bg-surface-3 hover:text-fg',
        pinned ? 'text-accent' : 'text-muted',
      )}
    >
      <Pin aria-hidden className={cn('size-4', pinned && 'fill-current')} />
    </button>
  );
}

function ToolCard({ entry }: { entry: HomeEntry }) {
  const external = entry.kind === 'external';
  const badge = entry.kind === 'live' ? null : entry.kind;
  return (
    <a
      href={entry.href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={cn(
        'flex h-full gap-3 rounded-lg border border-border bg-surface p-3 pr-10 text-fg no-underline hover:border-accent hover:bg-surface-2',
        LIFT_ON_HOVER,
      )}
    >
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"
      >
        <ToolIcon id={entry.id} className="size-5" />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <h3 className="m-0 text-base font-semibold">{entry.name}</h3>
          {badge ? (
            <span
              title={S.badgeTitle[badge]}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-1.5 text-[11px] leading-4',
                badge === 'legacy'
                  ? 'border-warning text-warning'
                  : badge === 'next'
                    ? 'border-accent text-accent'
                    : 'border-border-strong text-muted',
              )}
            >
              {S.badge[badge]}
              {external ? <ExternalLink aria-hidden className="size-3" /> : null}
            </span>
          ) : null}
        </span>
        <span className="text-sm text-muted">{entry.summary}</span>
        {external ? <span className="sr-only">{S.newTab}</span> : null}
      </span>
    </a>
  );
}
