/** 角色一問一答：選題目、寫回答、排成圖。規格：docs/refactor/specs/chara-qa.md */
import { Dices, Link } from 'lucide-react';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { createAssetStore, useAssetBitmaps } from '@/core/assets';
import { clearShareHash } from '@/core/share';
import { useShareHash } from '@/core/share/react';
import { drawPicture } from '@/core/vector';
import { heroineSample } from '@/core/vector/heroineSamples';
import type { Bitmap } from '@/core/vector/kit';
import { Button, Field, Notice, Section, TextArea, TextOutputPanel, useToast } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { ShareLinkDialog } from '@/ui/InteractiveHtmlDialog';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { type Faces, qaPages, W } from './art';
import { LOOKS } from './looks';
import {
  answersText,
  imageIds,
  LOOK_IDS,
  MAX_A,
  MAX_ITEMS,
  MAX_Q,
  newItem,
  PAGES,
  type Person,
  parseQuestions,
  type QaDoc,
  questionsText,
  readShared,
  SHARE_MAX,
  setQuestions,
  shareOf,
  tool,
} from './model';
import { drawQuestions, SET_IDS, SETS } from './sets';
import { PAGE_LABEL, S } from './strings';

const F = createDocFields(tool);
const assets = createAssetStore(tool.id);
const files = docAssets(tool, assets, imageIds);
const on = <K extends keyof Person>(i: 0 | 1, k: K) => ({
  get: (d: QaDoc) => d.people[i][k],
  set: (d: QaDoc, v: Person[K]) => {
    d.people[i][k] = v;
  },
});

/* ---------- 題目 ---------- */
function QuestionsTab({
  shared,
  onDone,
}: {
  shared: ReturnType<typeof readShared>;
  onDone: () => void;
}) {
  const toast = useToast();
  const items = tool.use((d) => d.items);
  const title = tool.use((d) => d.title);
  const [id, setId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const i = pickedIndex(items, id);
  const pasted = parseQuestions(draft);
  const use = (name: string, list: readonly string[], two?: boolean) => {
    tool.edit((d) => {
      setQuestions(d, name, list, two);
    });
    toast({ title: `換成 ${Math.min(list.length, MAX_ITEMS)} 題，按復原可以換回來` });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {shared === 'broken' ? (
        <Notice
          tone="warning"
          action={
            <Button size="sm" onClick={onDone}>
              知道了
            </Button>
          }
        >
          這個連結不完整，讀不到題目。請對方再傳一次。
        </Notice>
      ) : null}
      {typeof shared === 'object' ? (
        <Notice
          tone="info"
          action={
            <span className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="primary"
                data-testid="qa-take"
                onClick={() => {
                  use(shared.title, shared.list, shared.two);
                  onDone();
                }}
              >
                用這些題目
              </Button>
              <Button size="sm" onClick={onDone}>
                不要
              </Button>
            </span>
          }
        >
          {`有人傳了 ${shared.list.length} 題給你${shared.title ? `：「${shared.title}」` : ''}。用了會換掉現在的題目。`}
        </Notice>
      ) : null}
      <Section title="題組" persistKey="chara-qa:sets">
        <div className="grid grid-cols-2 gap-2">
          {SET_IDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={title === SETS[k].label && items[0]?.q === SETS[k].list[0]}
              onClick={() => use(SETS[k].label, SETS[k].list, 'pair' in SETS[k] ? true : undefined)}
              className="flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-md border border-border bg-surface px-3 py-2 text-left hover:border-accent focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent aria-pressed:bg-accent-soft"
            >
              <span className="text-sm font-semibold">{SETS[k].label}</span>
              <span className="text-xs text-muted">{SETS[k].note}</span>
            </button>
          ))}
        </div>
        <Button
          icon={<Dices />}
          data-testid="qa-draw"
          onClick={() => use('隨機 10 題', drawQuestions(10, Math.random))}
        >
          隨機抽 10 題
        </Button>
      </Section>
      <Section title="改題目" persistKey="chara-qa:list">
        <F.Text label="標題" maxLength={40} {...F.on('title')} />
        <div className="max-h-[38dvh] overflow-auto">
          <PickList
            aria-label="題目"
            data-testid="qa-items"
            items={items}
            selectedId={items[i]?.id ?? null}
            onSelect={setId}
            onItems={(fn) =>
              tool.edit((d) => {
                fn(d.items);
              })
            }
            create={() => newItem()}
            name={(x, k) => `${k + 1}. ${x.q || '（還沒寫）'}`}
            max={MAX_ITEMS}
            addLabel="加一題"
            removeLabel="刪掉選取的"
            empty="還沒有題目。選一套，或自己加。"
          />
        </div>
        {items[i] ? (
          <F.Text
            label={`第 ${i + 1} 題`}
            maxLength={MAX_Q}
            testId="qa-question"
            get={(d) => d.items[i]?.q ?? ''}
            set={(d, v) => {
              const x = d.items[i];
              if (x) x.q = v;
            }}
          />
        ) : null}
      </Section>
      <Section title="貼上題目" persistKey="chara-qa:paste" defaultOpen={false}>
        <Field label="一行一題" hint="前面的編號會自動拿掉。">
          <TextArea
            value={draft}
            rows={6}
            onChange={(e) => setDraft(e.target.value)}
            data-testid="qa-paste"
          />
        </Field>
        <Button
          disabled={!pasted.length}
          onClick={() => {
            use(tool.now().title, pasted);
            setDraft('');
          }}
        >
          {pasted.length ? `換成這 ${pasted.length} 題` : '換成這些題目'}
        </Button>
      </Section>
    </div>
  );
}
/* ---------- 回答 ---------- */
function AnswersTab() {
  const items = tool.use((d) => d.items);
  const two = tool.use((d) => d.two);
  const a = tool.use((d) => d.people[0].name);
  const b = tool.use((d) => d.people[1].name);
  const done = items.filter((x) => x.a[0].trim() && (!two || x.a[1].trim())).length;
  return (
    <Section
      title="回答"
      description={`寫好 ${done} / ${items.length} 題。`}
      persistKey="chara-qa:answers"
    >
      {items.map((x, i) => (
        <div
          key={x.id}
          className="flex min-w-0 flex-col gap-2 border-t border-border pt-3 first:border-0 first:pt-0"
        >
          {(two ? ([0, 1] as const) : ([0] as const)).map((who) => (
            <F.Text
              key={who}
              label={
                who === 0
                  ? `${i + 1}. ${x.q || '（還沒寫題目）'}${two ? `（${a || '第 1 位'}）` : ''}`
                  : b || '第 2 位'
              }
              rows={2}
              maxLength={MAX_A}
              testId={`qa-answer-${i}-${who}`}
              get={(d) => d.items[i]?.a[who] ?? ''}
              set={(d, v) => {
                const it = d.items[i];
                if (it) it.a[who] = v;
              }}
            />
          ))}
        </div>
      ))}
      {items.length ? null : <p className="m-0 text-sm text-muted">先到「題目」選一套。</p>}
    </Section>
  );
}
/* ---------- 角色 ---------- */
function PeopleTab() {
  const two = tool.use((d) => d.two);
  const people = tool.use((d) => d.people);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="幾個人答" persistKey="chara-qa:two">
        <F.Switch label="兩個人一起答" {...F.on('two')} />
      </Section>
      {(two ? ([0, 1] as const) : ([0] as const)).map((i) => (
        <Section key={i} title={two ? `第 ${i + 1} 位` : '角色'} persistKey={`chara-qa:who${i}`}>
          <F.Text label="名字" maxLength={30} testId={`qa-name-${i}`} {...on(i, 'name')} />
          <F.Text label="一句介紹" maxLength={60} {...on(i, 'sub')} />
          <F.Color label="代表色" {...on(i, 'color')} />
          <F.Seg
            label="圖"
            {...on(i, 'photo')}
            options={[
              { value: 'sample', label: '範例' },
              { value: 'own', label: '自己的' },
              { value: 'none', label: '不要' },
            ]}
          />
          {people[i].photo === 'own' ? (
            <DocImage
              cutout
              assets={assets}
              value={people[i].image}
              library="drawn"
              onChange={(v) =>
                tool.edit((d) => {
                  d.people[i].image = v;
                })
              }
            />
          ) : null}
        </Section>
      ))}
    </div>
  );
}
function LookTab() {
  const tinted = tool.use((d) => d.tinted);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="樣子" persistKey="chara-qa:look">
        <F.Seg
          label="樣子"
          columns={2}
          {...F.on('look')}
          options={LOOK_IDS.map((v) => ({ value: v, label: LOOKS[v].label }))}
        />
        <F.Switch label="自己選主色" {...F.on('tinted')} />
        {tinted ? <F.Color label="主色" {...F.on('accent')} /> : null}
      </Section>
      <Section title="排版" persistKey="chara-qa:page">
        <F.Seg
          label="一頁多大"
          columns={2}
          hint="固定大小時，放不下的題目會排到下一頁。"
          {...F.on('page')}
          options={PAGES.map((v) => ({ value: v, label: PAGE_LABEL[v] }))}
        />
        <F.Slide label="字的大小" min={70} max={150} step={5} unit="%" {...F.on('size')} />
        <F.Switch label="題號" {...F.on('number')} />
        <F.Text label="最下面的小字" maxLength={60} {...F.on('footer')} />
      </Section>
    </div>
  );
}
function ShareButton({ d }: { d: QaDoc }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const link = useMemo(() => (open ? shareOf(d, location.href) : null), [open, d]);
  return (
    <>
      <Button
        ref={trigger}
        icon={<Link />}
        disabled={!d.items.some((x) => x.q.trim())}
        onClick={() => setOpen(true)}
        data-testid="qa-share"
      >
        把題目傳給別人
      </Button>
      <ShareLinkDialog
        open={open}
        onOpenChange={setOpen}
        strings={S.share}
        url={link?.url ?? null}
        tooLong={link?.tooLong ?? false}
        maxLength={SHARE_MAX}
        returnFocus={trigger.current}
        data-testid="qa-share-dialog"
      />
    </>
  );
}
const samples = new Map<number, Bitmap>();
function sampleOf(i: number): Bitmap {
  let b = samples.get(i);
  if (!b) {
    const p = heroineSample(i ? 1 : 0);
    const c = document.createElement('canvas');
    c.width = p.width;
    c.height = p.height;
    drawPicture(c.getContext('2d')!, p);
    b = { source: c, width: c.width, height: c.height };
    samples.set(i, b);
  }
  return b;
}
export function App() {
  const d: QaDoc = useDeferredValue(tool.use((v) => v));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps } = useAssetBitmaps(assets, imageIds(d));
  const shared = useShareHash(readShared);
  const [gone, setGone] = useState<unknown>(null);
  const [view, setView] = useState('1');
  const faces = useMemo(
    (): Faces => ({
      photos: d.people.map((p, i) => {
        if (p.photo === 'none') return null;
        if (p.photo === 'sample') return sampleOf(i);
        const b = p.image && bitmaps.get(p.image.id);
        return b ? { source: b, width: b.width, height: b.height } : null;
      }),
    }),
    [d.people, bitmaps],
  );
  const pages = useMemo(() => qaPages(d, faces), [d, faces]);
  const blanks = useMemo(() => qaPages(d, faces, true), [d, faces]);
  const views = useMemo(
    () => [
      ...pages.map((p, i) => ({
        value: String(i + 1),
        label: pages.length > 1 ? `第 ${i + 1} 頁` : '回答',
        picture: () => p,
      })),
      ...blanks.map((p, i) => ({
        value: i ? `blank${i + 1}` : 'blank',
        label: blanks.length > 1 ? `空白的題目 ${i + 1}` : '空白的題目',
        picture: () => p,
      })),
    ],
    [pages, blanks],
  );
  /* 正在看空白的題目時，整包存的就是空白的那幾頁 */
  const blank = view.startsWith('blank');
  const all = blank ? blanks : pages;
  const base = `${d.title.trim() || S.name}${d.two ? '' : d.people[0].name.trim() && `-${d.people[0].name.trim()}`}`;
  return (
    <PictureToolShell
      tool={tool}
      id="qa"
      name={S.name}
      title={base}
      usage={S.usage}
      files={files}
      view={views.some((v) => v.value === view) ? view : '1'}
      onView={setView}
      tabs={[
        {
          value: 'questions',
          label: '題目',
          content: (
            <QuestionsTab
              shared={gone === shared ? 'none' : shared}
              onDone={() => {
                clearShareHash();
                setGone(shared);
              }}
            />
          ),
        },
        { value: 'answers', label: '回答', content: <AnswersTab /> },
        { value: 'people', label: '角色', content: <PeopleTab /> },
        { value: 'look', label: '樣子', content: <LookTab /> },
      ]}
      views={views}
      bundle={
        all.length > 1
          ? {
              label: `${blank ? '空白的題目' : '全部'} ${all.length} 頁（ZIP）`,
              pictures: () =>
                all.map((p, i) => ({
                  name: `${base}${blank ? '-空白' : ''}-${i + 1}`,
                  picture: p,
                })),
            }
          : null
      }
      below={`${d.items.length} 題，${pages.length} 頁，寬 ${W} 像素`}
      stage={{ sharp: true, maxViewportHeight: '78dvh' }}
      output={
        <>
          <Section title="請別人回答" persistKey="chara-qa:share">
            <ShareButton d={d} />
          </Section>
          <Section title="文字" persistKey="chara-qa:text">
            <TextOutputPanel title="題目與回答" text={answersText(d)} />
            <TextOutputPanel title="只有題目" text={questionsText(d)} />
          </Section>
        </>
      }
    />
  );
}
