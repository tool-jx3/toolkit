/** 顏文字製作器：找一個、換個樣子、複製。規格：docs/refactor/specs/kaomoji.md */
import { Dices, Plus, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { isCommon } from '@/core/textart';
import { Button, Field, Section, Segmented, Tabs, Toggle } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { optionsOf, Pills, TextCard, TextHero } from '@/ui/TextShelf';
import {
  Actions,
  asFinder,
  type Finder,
  MAX_COUNT,
  PAGE,
  Panel,
  pickFace,
  tool,
  useCopy,
  useFinder,
} from './model';
import { PartsTab } from './PartsTab';
import {
  DECO_GROUPS,
  type DecoGroup,
  GENRES,
  type Genre,
  MOODS,
  type Mood,
  SAME_EYES,
  type SameEyes,
} from './parts';
import {
  CHANGES,
  type Change,
  changesOf,
  compose,
  isDuo,
  type LookPart,
  rollFaces,
  type Side,
} from './rules';
import { CHANGE_LABEL, DECO_GROUP_LABEL, GENRE_LABEL, LOOK_LABEL, MOOD_LABEL, S } from './strings';

function FindTab() {
  const raw = useFinder((s) => s.data);
  const f = useMemo(() => asFinder(raw), [raw]);
  const set = (over: Partial<Finder>) => useFinder.getState().patch({ count: PAGE, ...over });
  const faces = useMemo(() => rollFaces(f, f.count), [f]);
  const copy = useCopy();
  const now = tool.use((d) => compose(d.face));
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="想找什麼樣的" persistKey="kaomoji:find">
        <Field label="種類">
          <Pills<Genre>
            label="種類"
            value={f.genre}
            options={optionsOf(GENRES, GENRE_LABEL)}
            onChange={(genre) => set({ genre })}
          />
        </Field>
        {f.genre === 'bare' ? (
          <Field label="眼睛">
            <Pills<SameEyes | 'any'>
              label="眼睛"
              value={f.eyes}
              options={[
                ...SAME_EYES.filter((e) => !f.common || isCommon(e)).map((value) => ({
                  value,
                  label: value,
                })),
                { value: 'any', label: '每個不一樣' },
              ]}
              onChange={(eyes) => set({ eyes })}
            />
          </Field>
        ) : null}
        <Field label="心情">
          <Pills<Mood | 'all'>
            label="心情"
            value={f.mood}
            options={optionsOf(['all', ...MOODS] as const, MOOD_LABEL)}
            onChange={(mood) => set({ mood })}
          />
        </Field>
        <Field label="只用常見的符號" hint="在舊手機、舊電腦上比較不會變成方框。" layout="inline">
          <Toggle checked={f.common} onCheckedChange={(common) => set({ common })} />
        </Field>
      </Section>
      <Section
        title="點一個來改"
        fixed
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<RefreshCw />}
            data-testid="kao-reroll"
            onClick={() => set({ seed: (f.seed % 1e9) + 1 })}
          >
            換一批
          </Button>
        }
      >
        <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0" data-testid="kao-list">
          {faces.map((x) => {
            const text = compose(x);
            return (
              <TextCard
                key={text}
                text={text}
                on={text === now}
                onPick={() => pickFace(x)}
                onCopy={() => void copy(x)}
              />
            );
          })}
        </ul>
        {f.count < MAX_COUNT && faces.length === f.count ? (
          <Button
            icon={<Plus />}
            data-testid="kao-more"
            onClick={() => set({ count: Math.min(MAX_COUNT, f.count + PAGE) })}
          >
            再多一些
          </Button>
        ) : null}
      </Section>
    </div>
  );
}

const SHOWN = 6;
function Changes({ side }: { side: Side }) {
  const face = tool.use((d) => d.face);
  const common = useFinder((s) => s.data.common === true);
  const [change, setChange] = useState<Change>('look');
  const [look, setLook] = useState<LookPart>('both');
  const [deco, setDeco] = useState<DecoGroup>('star');
  const [page, setPage] = useState(0);
  const copy = useCopy();
  const list = useMemo(
    () => changesOf(face, change, { side, look, deco, common }),
    [face, change, side, look, deco, common],
  );
  /* 換了臉或條件之後 page 可能超過：繞回來 */
  const pages = Math.max(1, Math.ceil(list.length / SHOWN));
  const at = page % pages;
  const shown = list.slice(at * SHOWN, at * SHOWN + SHOWN);
  const reset =
    <V,>(fn: (v: V) => void) =>
    (v: V) => {
      fn(v);
      setPage(0);
    };
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-3">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-base font-bold">換個樣子</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted tabular-nums" data-testid="kao-change-count">
            {list.length ? `${at + 1}／${pages}` : ''}
          </span>
          <Button
            size="sm"
            icon={<RefreshCw />}
            disabled={pages < 2}
            data-testid="kao-change-more"
            onClick={() => setPage(at + 1)}
          >
            換一批
          </Button>
        </div>
      </div>
      <Segmented<Change>
        aria-label="換什麼"
        value={change}
        onValueChange={reset(setChange)}
        options={optionsOf(CHANGES, CHANGE_LABEL)}
        fullWidth
      />
      {change === 'look' ? (
        <Pills<LookPart>
          label="換哪裡"
          value={look}
          options={optionsOf(['both', 'eyes', 'mouth'] as const, LOOK_LABEL)}
          onChange={reset(setLook)}
        />
      ) : null}
      {change === 'deco' ? (
        <Pills<DecoGroup>
          label="哪一種裝飾"
          value={deco}
          options={optionsOf(DECO_GROUPS, DECO_GROUP_LABEL)}
          onChange={reset(setDeco)}
        />
      ) : null}
      {shown.length ? (
        <ul
          className="m-0 grid list-none grid-cols-2 gap-1.5 p-0 sm:grid-cols-3"
          data-testid="kao-changes"
        >
          {shown.map((x) => (
            <TextCard
              key={compose(x)}
              text={compose(x)}
              on={false}
              onPick={() => {
                pickFace(x);
                setPage(0);
              }}
              onCopy={() => void copy(x)}
            />
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">
          這個顏文字拆不出眼睛和嘴巴，可以加動作與裝飾，或到「部位」的「改字」直接改。
        </p>
      )}
    </section>
  );
}

function Hero({ side, onSide }: { side: Side; onSide: (s: Side) => void }) {
  const face = tool.use((d) => d.face);
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <TextHero text={compose(face)} testId="kao-hero" />
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Actions item={face} testId="kao" />
        <Button
          size="lg"
          icon={<Dices />}
          data-testid="kao-random"
          onClick={() => {
            const f = asFinder(useFinder.getState().data);
            const seed = Math.floor(Math.random() * 1e9);
            const [x] = rollFaces({ ...f, mood: f.mood, seed }, 1);
            if (x) pickFace(x);
          }}
        >
          隨便來一個
        </Button>
        {isDuo(face) ? (
          <Segmented<Side>
            aria-label="改哪一個人"
            value={side}
            onValueChange={onSide}
            options={[
              { value: 'a', label: '改左邊' },
              { value: 'b', label: '改右邊' },
            ]}
          />
        ) : null}
      </div>
    </section>
  );
}

function ShelfTab() {
  const now = tool.use((d) => compose(d.face));
  return <Panel current={now} onPick={pickFace} testId="kao" />;
}

export function App() {
  const [picked, setSide] = useState<Side>('a');
  const duo = tool.use((d) => isDuo(d.face));
  const side = duo ? picked : 'a';
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定"
          items={[
            { value: 'find', label: '找一個', content: <FindTab /> },
            { value: 'parts', label: '部位', content: <PartsTab side={side} /> },
            { value: 'shelf', label: '收藏', content: <ShelfTab /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-4">
          <Hero side={side} onSide={setSide} />
          <Changes side={side} />
        </div>
      }
    />
  );
}
