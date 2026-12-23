/** 文字裝飾產生器：分隔線、標題框、小裝飾、散落的星星，排好就複製。規格：docs/refactor/specs/text-deco.md */
import { Plus, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, Field, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { optionsOf, Pills, TextCard, TextHero } from '@/ui/TextShelf';
import {
  Actions,
  type DecoDoc,
  MAX_ART,
  MAX_COUNT,
  PAGE,
  Panel,
  pick,
  pieceOf,
  setRecipe,
  tool,
  useCopy,
} from './model';
import { MOTIFS, type Motif, PHRASES } from './motifs';
import {
  hasText,
  KINDS,
  type Kind,
  LETTERS,
  type Letters,
  LIMITS,
  MAX_TEXT,
  page,
  type Recipe,
  render,
} from './rules';
import { KIND_LABEL, LETTERS_LABEL, MOTIF_LABEL, S } from './strings';

const F = createDocFields(tool);
/** 綁到設定的一個欄位，改了就重排 */
const on = <K extends keyof Recipe>(key: K) => ({
  get: (d: DecoDoc): Recipe[K] => d.recipe[key],
  set: (d: DecoDoc, v: Recipe[K]): void => {
    d.recipe[key] = v;
    d.art = render(d.recipe);
  },
});

function MakeTab() {
  const { recipe, from, art } = tool.use((d) => d);
  const [count, setCount] = useState(PAGE);
  const copy = useCopy();
  const list = useMemo(
    () => page({ ...recipe, seed: from }, count).map(pieceOf),
    [recipe, from, count],
  );
  const wide = recipe.kind !== 'mark';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="要哪一種" persistKey="text-deco:kind">
        <Field label="種類">
          <Pills<Kind>
            label="種類"
            value={recipe.kind}
            options={optionsOf(KINDS, KIND_LABEL)}
            onChange={(kind) => setRecipe({ kind })}
          />
        </Field>
        <Field label="主題">
          <Pills<Motif>
            label="主題"
            value={recipe.motif}
            options={optionsOf(MOTIFS, MOTIF_LABEL)}
            onChange={(motif) => setRecipe({ motif })}
          />
        </Field>
        {hasText(recipe.kind) ? (
          <>
            <F.Text
              label="文字"
              hint={recipe.kind === 'scene' ? '可以不填。' : undefined}
              rows={2}
              maxLength={MAX_TEXT}
              testId="deco-text"
              {...on('text')}
            />
            <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
              <legend className="sr-only">直接填一句</legend>
              {PHRASES.map((text) => (
                <Button key={text} size="sm" variant="ghost" onClick={() => setRecipe({ text })}>
                  {text}
                </Button>
              ))}
            </fieldset>
            <F.Pick<Letters>
              label="英文與數字的字體"
              options={optionsOf(LETTERS, LETTERS_LABEL)}
              testId="deco-letters"
              {...on('letters')}
            />
          </>
        ) : null}
        <F.Switch label="加表情符號" {...on('emoji')} />
        <F.Switch
          label="只用常見的符號"
          hint="在舊手機、舊電腦上比較不會變成方框。"
          {...on('common')}
        />
      </Section>
      <Section
        title="點一個來改"
        fixed
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<RefreshCw />}
            data-testid="deco-reroll"
            onClick={() => {
              setCount(PAGE);
              tool.edit((d) => {
                d.from = (d.from % 1e6) + 97;
              });
            }}
          >
            換一批
          </Button>
        }
      >
        <ul
          className={`m-0 grid list-none gap-1.5 p-0 ${wide ? '' : 'grid-cols-2'}`}
          data-testid="deco-list"
        >
          {list.map((p) => (
            <TextCard
              key={p.art}
              text={p.art}
              on={p.art === art}
              onPick={() => pick(p)}
              onCopy={() => void copy(p)}
            />
          ))}
        </ul>
        {count < MAX_COUNT && list.length === count ? (
          <Button
            icon={<Plus />}
            data-testid="deco-more"
            onClick={() => setCount(Math.min(MAX_COUNT, count + PAGE))}
          >
            再多一些
          </Button>
        ) : null}
      </Section>
    </div>
  );
}

function DetailTab() {
  const { kind } = tool.use((d) => d.recipe);
  const range = (k: keyof typeof LIMITS) => ({ min: LIMITS[k][0], max: LIMITS[k][1] });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="排法" fixed>
        {kind === 'line' || kind === 'banner' ? (
          <F.Slide label="寬度" unit="字" {...range('width')} {...on('width')} />
        ) : null}
        {kind === 'scene' ? (
          <>
            <F.Slide label="行數" unit="行" {...range('rows')} {...on('rows')} />
            <F.Slide label="多密" {...range('density')} {...on('density')} />
          </>
        ) : null}
        {hasText(kind) ? <F.Switch label="字和字分開" {...on('spaced')} /> : null}
        {kind === 'mark' ? (
          <p className="m-0 text-sm text-muted">小裝飾沒有可以調的，直接改下面的字就好。</p>
        ) : null}
      </Section>
      <Section title="改字" fixed>
        <F.Text
          label="整段文字"
          hint="自己改過之後，再動上面或前一頁的設定會重新排過。"
          rows={9}
          maxLength={MAX_ART}
          testId="deco-art"
          {...F.on('art')}
        />
      </Section>
    </div>
  );
}

const CHANGES = ['motif', 'kind', 'seed'] as const;
type Change = (typeof CHANGES)[number];
const CHANGE_LABEL: Record<Change, string> = { motif: '主題', kind: '種類', seed: '排法' };
const SHOWN = 6;
function Changes() {
  const { recipe, art } = tool.use((d) => d);
  const [change, setChange] = useState<Change>('motif');
  const [at, setAt] = useState(0);
  const copy = useCopy();
  const list = useMemo(() => {
    const all: Recipe[] =
      change === 'motif'
        ? MOTIFS.filter((m) => m !== recipe.motif).map((motif) => ({ ...recipe, motif }))
        : change === 'kind'
          ? KINDS.filter((k) => k !== recipe.kind).flatMap((kind) => page({ ...recipe, kind }, 3))
          : page({ ...recipe, seed: recipe.seed + 1 }, 24);
    return all.map(pieceOf).filter((p) => p.art !== art);
  }, [recipe, art, change]);
  const pages = Math.max(1, Math.ceil(list.length / SHOWN));
  const now = at % pages;
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-3">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-base font-bold">換個樣子</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted tabular-nums">{`${now + 1}／${pages}`}</span>
          <Button
            size="sm"
            icon={<RefreshCw />}
            disabled={pages < 2}
            data-testid="deco-change-more"
            onClick={() => setAt(now + 1)}
          >
            換一批
          </Button>
        </div>
      </div>
      <Segmented<Change>
        aria-label="換什麼"
        value={change}
        onValueChange={(v) => {
          setChange(v);
          setAt(0);
        }}
        options={optionsOf(CHANGES, CHANGE_LABEL)}
        fullWidth
      />
      <ul className="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2" data-testid="deco-changes">
        {list.slice(now * SHOWN, now * SHOWN + SHOWN).map((p) => (
          <TextCard
            key={`${p.recipe.kind}-${p.recipe.motif}-${p.recipe.seed}`}
            text={p.art}
            on={false}
            onPick={() => pick(p)}
            onCopy={() => void copy(p)}
          />
        ))}
      </ul>
    </section>
  );
}

function ShelfTab() {
  const art = tool.use((d) => d.art);
  return <Panel current={art} onPick={pick} testId="deco" columns={1} />;
}
export function App() {
  const doc = tool.use((d) => d);
  const piece = useMemo(() => ({ recipe: doc.recipe, art: doc.art }), [doc.recipe, doc.art]);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定"
          items={[
            { value: 'make', label: '做一個', content: <MakeTab /> },
            { value: 'detail', label: '細節', content: <DetailTab /> },
            { value: 'shelf', label: '收藏', content: <ShelfTab /> },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-4">
          <section className="flex min-w-0 flex-col gap-3">
            <TextHero text={doc.art} max={44} testId="deco-hero" />
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Actions item={piece} testId="deco" />
              <span className="text-xs text-muted tabular-nums">{[...doc.art].length} 字</span>
            </div>
          </section>
          <Changes />
        </div>
      }
    />
  );
}
