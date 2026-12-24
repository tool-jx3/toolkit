/** 左邊的清單：找頁、加頁、依分類列出來 */
import {
  Boxes,
  CalendarClock,
  ChartNetwork,
  ChevronDown,
  ChevronRight,
  EyeOff,
  File,
  Globe,
  House,
  Landmark,
  type LucideIcon,
  MapPin,
  PawPrint,
  Plus,
  UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, cn, MenuButton, Select, TextInput, useToast } from '@/ui';
import { findTitle, KIND_NAMES, KINDS, type Kind, MAX, titleKey } from './model';
import { missingPages } from './render';
import { addChart, addPage, goTo, tool, useView } from './store';

export const KIND_ICONS: Record<Kind, LucideIcon> = {
  chara: UserRound,
  world: Globe,
  race: PawPrint,
  place: MapPin,
  org: Landmark,
  event: CalendarClock,
  item: Boxes,
  other: File,
};

const itemClass =
  'flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-left text-sm hover:bg-surface-3 focus-visible:focus-ring aria-[current=page]:bg-accent-soft aria-[current=page]:font-bold aria-[current=page]:text-accent [&_svg]:size-4 [&_svg]:shrink-0';

export function SideNav({
  onMany,
  onCcfolia,
  onPicked,
}: {
  onMany: () => void;
  onCcfolia: () => void;
  /** 手機上選好就收起來 */
  onPicked: () => void;
}) {
  const doc = tool.use((d) => d);
  const route = useView((s) => s.data.route);
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind>('chara');
  const [shut, setShut] = useState<readonly string[]>(['missing']);
  const missing = useMemo(() => missingPages(doc), [doc]);
  const q = titleKey(query);
  const hit = (t: string) => !q || titleKey(t).includes(q);
  const found = doc.pages.filter(
    (x) => hit(x.title) || (q && x.tags.some((t) => titleKey(t).includes(q))),
  );
  const charts = doc.charts.filter((c) => hit(c.title));
  const fresh = query.trim() && !findTitle(doc.pages, query);
  const go = (to: string) => {
    goTo(to);
    onPicked();
  };
  const create = (title: string, k: Kind) => {
    if (!addPage(title, k)) toast({ title: `最多 ${MAX.pages} 頁`, tone: 'warning' });
    setQuery('');
    onPicked();
  };
  const current = (to: string) => (route === to ? 'page' : undefined);
  const group = (
    id: string,
    label: string,
    Icon: LucideIcon,
    count: number,
    items: React.ReactNode,
  ) => {
    if (!count) return null;
    const open = !!q || !shut.includes(id);
    return (
      <section key={id} aria-label={label}>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setShut(open ? [...shut, id] : shut.filter((x) => x !== id))}
          className="flex w-full cursor-pointer items-center gap-1.5 rounded-sm px-1 py-1 text-left font-bold text-muted text-xs hover:text-fg focus-visible:focus-ring [&_svg]:size-3.5"
        >
          {open ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
          <Icon aria-hidden />
          {label}
          <span className="font-normal tabular-nums">{count}</span>
        </button>
        {open ? <ul className="mb-1 flex flex-col">{items}</ul> : null}
      </section>
    );
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form
        className="flex flex-col gap-2 border-border border-b p-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!query.trim()) return;
          const same = findTitle(doc.pages, query);
          if (same) {
            go(`p:${same.id}`);
            setQuery('');
          } else create(query, kind);
        }}
      >
        <TextInput
          aria-label="找一頁，或輸入新的名字"
          placeholder="找一頁，或輸入新的名字"
          value={query}
          maxLength={MAX.title}
          onChange={(e) => setQuery(e.target.value)}
          data-testid="find-page"
        />
        {fresh ? (
          <div className="flex items-center gap-1.5">
            <Select
              className="w-24"
              aria-label="新頁面的分類"
              value={kind}
              onValueChange={setKind}
              options={KINDS.map((k) => ({ value: k, label: KIND_NAMES[k] }))}
            />
            <Button
              type="submit"
              variant="primary"
              icon={<Plus />}
              className="min-w-0 flex-1"
              data-testid="create-page"
            >
              <span className="truncate">建立「{query.trim()}」</span>
            </Button>
          </div>
        ) : (
          <MenuButton
            label="加進來"
            icon={<Plus />}
            data-testid="add-menu"
            items={[
              ...KINDS.map((k) => {
                const Icon = KIND_ICONS[k];
                return {
                  label: `${KIND_NAMES[k]}頁`,
                  icon: <Icon />,
                  onSelect: () => {
                    let title = `新的${KIND_NAMES[k]}`;
                    for (let n = 2; findTitle(doc.pages, title); n++)
                      title = `新的${KIND_NAMES[k]} ${n}`;
                    create(title, k);
                  },
                };
              }),
              {
                label: '關係圖',
                icon: <ChartNetwork />,
                onSelect: () => {
                  if (!addChart()) toast({ title: `最多 ${MAX.charts} 張`, tone: 'warning' });
                  onPicked();
                },
              },
              { label: '一次加很多頁…', description: '貼上一串名字', onSelect: onMany },
              {
                label: '從 CCFOLIA 的角色…',
                description: '貼上複製的角色資料',
                onSelect: onCcfolia,
              },
            ]}
          />
        )}
      </form>
      <nav aria-label="頁面" className="min-h-0 flex-1 overflow-y-auto p-2">
        <button
          type="button"
          className={itemClass}
          aria-current={current('')}
          onClick={() => go('')}
        >
          <House aria-hidden className="text-muted" />
          首頁與樣式
        </button>
        {KINDS.map((k) => {
          const list = found.filter((x) => x.kind === k);
          return group(
            k,
            KIND_NAMES[k],
            KIND_ICONS[k],
            list.length,
            list.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  className={itemClass}
                  aria-current={current(`p:${x.id}`)}
                  onClick={() => go(`p:${x.id}`)}
                >
                  <span className="min-w-0 flex-1 truncate">{x.title}</span>
                  {x.secret ? <EyeOff aria-label="不公開" className="text-muted" /> : null}
                </button>
              </li>
            )),
          );
        })}
        {group(
          'charts',
          '關係圖',
          ChartNetwork,
          charts.length,
          charts.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={itemClass}
                aria-current={current(`c:${c.id}`)}
                onClick={() => go(`c:${c.id}`)}
              >
                <span className="min-w-0 flex-1 truncate">{c.title}</span>
                {c.secret ? <EyeOff aria-label="不公開" className="text-muted" /> : null}
              </button>
            </li>
          )),
        )}
        {q
          ? null
          : group(
              'missing',
              '連過但還沒有的頁',
              Plus,
              missing.length,
              missing.map((m) => (
                <li key={m.title}>
                  <button
                    type="button"
                    className={cn(itemClass, 'text-danger')}
                    title={`${m.from.map((x) => x.title).join('、')}提到`}
                    onClick={() => create(m.title, 'other')}
                  >
                    <Plus aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{m.title}</span>
                  </button>
                </li>
              )),
            )}
        {q && !found.length && !charts.length ? (
          <p className="px-2 py-3 text-sm text-muted">沒有符合的頁。按「建立」就有新的一頁。</p>
        ) : null}
      </nav>
    </div>
  );
}
