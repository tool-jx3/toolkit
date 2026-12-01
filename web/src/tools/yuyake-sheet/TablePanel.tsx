/**
 * 這一桌（規格 F50～F55）：夢的分配（替每個角色記下這個場景得到的夢、一次給予）、全員幕間結算、
 * 建立同伴之間的緣分、開始新的場次、規則設定（加強緣分所需的夢、緊密的緣分的加成與算哪些）。
 */
import { Gift, HeartHandshake, Minus, Plus, RotateCcw, Sunrise, Sunset } from 'lucide-react';
import {
  Button,
  Field,
  IconButton,
  NumberInput,
  Section,
  Select,
  Tooltip,
  useConfirm,
  useToast,
} from '@/ui';
import {
  clearPending,
  companions,
  givePending,
  resetRules,
  setCost,
  setPending,
  setTightBonus,
  setTightScope,
  settleAll,
  startNewSession,
} from './actions';
import { Num } from './controls';
import {
  BONUS_MAX,
  type Character,
  COST_MAX,
  characterLabel,
  type Rules,
  settlement,
  TIGHT_SCOPES,
  type TightScope,
} from './model';
import { useView } from './store';
import { S } from './strings';

function DreamShare({ characters }: { characters: readonly Character[] }) {
  const T = S.table;
  const toast = useToast();
  const pending = useView((v) => v.data.pending);
  const list = characters.filter((c) => c.dreamShare);
  const total = list.reduce((sum, c) => sum + (pending[c.id] ?? 0), 0);
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="dream-share">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="m-0 text-sm font-medium">{T.shareTitle}</h3>
      </div>
      <p className="m-0 text-xs text-muted">{T.shareHint}</p>
      {list.length ? (
        <ul aria-label={T.shareTitle} className="m-0 flex list-none flex-col gap-1.5 p-0">
          {list.map((c) => {
            const name = characterLabel(c);
            const n = pending[c.id] ?? 0;
            return (
              <li key={c.id} className="flex min-w-0 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-sm">
                  {name}
                  <span className="ml-1.5 text-xs text-muted">{T.have(c.resources.dreams)}</span>
                </span>
                <IconButton
                  size="sm"
                  variant="secondary"
                  label={T.shareMinus(name)}
                  icon={<Minus />}
                  disabled={n <= 0}
                  onClick={() => setPending(c.id, n - 1)}
                />
                <NumberInput
                  aria-label={T.shareAmount(name)}
                  value={n}
                  onChange={(v) => setPending(c.id, v)}
                  min={0}
                  max={99}
                  size="sm"
                  className="w-14"
                />
                <IconButton
                  size="sm"
                  variant="secondary"
                  label={T.sharePlus(name)}
                  icon={<Plus />}
                  disabled={n >= 99}
                  onClick={() => setPending(c.id, n + 1)}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">{T.shareNone}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          icon={<Gift />}
          disabled={!list.length}
          onClick={() => {
            const [n, sum] = givePending();
            toast(
              n
                ? { title: T.shareDone(n, sum), tone: 'success', duration: 2500 }
                : { title: T.shareNothing, tone: 'info', duration: 2500 },
            );
          }}
        >
          {T.shareGive}
          {total ? `（${total}）` : ''}
        </Button>
        <Button variant="ghost" disabled={!total} onClick={clearPending}>
          {T.shareClear}
        </Button>
      </div>
    </div>
  );
}

function SettleAll({ characters, rules }: { characters: readonly Character[]; rules: Rules }) {
  const T = S.table;
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="m-0 text-sm font-medium">{T.settleAll}</h3>
      <p className="m-0 text-xs text-muted">{T.settleAllHint}</p>
      <ul
        className="m-0 flex list-none flex-col gap-0.5 p-0 text-sm"
        data-testid="settle-all-preview"
      >
        {characters.map((c) => {
          const s = settlement(c, rules);
          return (
            <li key={c.id}>
              {T.settleRow(characterLabel(c), s.wonder + s.bonus, s.feelings + s.bonus)}
            </li>
          );
        })}
      </ul>
      <div>
        <Button
          icon={<Sunset />}
          onClick={() => {
            const n = settleAll();
            toast({ title: T.settleAllDone(n), tone: 'success', duration: 2500 });
          }}
        >
          {T.settleAll}
        </Button>
      </div>
    </div>
  );
}

/** 規則設定（預設收合） */
export function RulesSection({ rules }: { rules: Rules }) {
  const T = S.table;
  return (
    <Section
      title={T.rulesTitle}
      description={T.rulesHint}
      defaultOpen={false}
      persistKey="yuyake-sheet:rules"
    >
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {rules.costs.map((v, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 固定 5 階
          <Field key={i} label={T.cost(i + 1)}>
            <Num value={v} onChange={(x) => setCost(i, x)} min={0} max={COST_MAX} size="sm" />
          </Field>
        ))}
      </div>
      <Field label={T.tightBonus} hint={T.tightBonusHint}>
        <Num
          value={rules.tightBonus}
          onChange={setTightBonus}
          min={0}
          max={BONUS_MAX}
          size="sm"
          className="w-24"
        />
      </Field>
      <Field label={T.tightScope}>
        <Select<TightScope>
          value={rules.tightScope}
          onValueChange={setTightScope}
          options={TIGHT_SCOPES.map((k) => ({
            value: k,
            label: T.tightScopes[k].label,
            description: T.tightScopes[k].description,
          }))}
        />
      </Field>
      <div>
        <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={resetRules}>
          {T.rulesReset}
        </Button>
      </div>
    </Section>
  );
}

export function TablePanel({
  characters,
  rules,
}: {
  characters: readonly Character[];
  rules: Rules;
}) {
  const T = S.table;
  const toast = useToast();
  const confirm = useConfirm();
  return (
    <Section title={T.title} description={T.description} persistKey="yuyake-sheet:table">
      <DreamShare characters={characters} />
      <hr className="m-0 border-border" />
      <SettleAll characters={characters} rules={rules} />
      <hr className="m-0 border-border" />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Tooltip content={T.companionsHint}>
            <Button
              icon={<HeartHandshake />}
              disabled={characters.length < 2}
              onClick={() => {
                const n = companions();
                toast({
                  title: n ? T.companionsDone(n) : T.companionsNone,
                  tone: n ? 'success' : 'info',
                  duration: 2500,
                });
              }}
            >
              {T.companions}
            </Button>
          </Tooltip>
          <Tooltip content={T.newSessionHint}>
            <Button
              icon={<Sunrise />}
              onClick={async () => {
                const ok = await confirm({
                  title: T.newSessionTitle,
                  description: T.newSessionDescription,
                  confirmLabel: T.newSession,
                });
                if (!ok) return;
                startNewSession();
                toast({ title: T.newSessionDone, tone: 'success', duration: 2000 });
              }}
            >
              {T.newSession}
            </Button>
          </Tooltip>
        </div>
        <p className="m-0 text-xs text-muted">{T.newSessionHint}</p>
      </div>
    </Section>
  );
}
