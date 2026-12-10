/**
 * 右欄（窄畫面在下面）：日誌（複製成文字）、擲骰（百分骰、屬性代替、NdM）、卡庫、準備檔與隊伍名單、規則速查。
 */
import {
  BookOpen,
  ClipboardCopy,
  Copy,
  Dices,
  FileDown,
  FileUp,
  MoreHorizontal,
  Plus,
  ScrollText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { pickFiles } from '@/core/files';
import { historyGesture } from '@/core/storage';
import {
  Button,
  Field,
  FieldRow,
  MenuButton,
  NativeNumberInput,
  Notice,
  NumberInput,
  Section,
  Segmented,
  Tabs,
  TextInput,
  useChoice,
  useConfirm,
  useToast,
} from '@/ui';
import {
  addProfiles,
  beginBlankChase,
  copyCommand,
  copyLog,
  exportParty,
  exportPrep,
  importChaseFile,
  loadExample,
} from './actions';
import { LIMITS, makeId, type Side } from './model';
import { ccCommand, rollSum, runCheck, standIn } from './rolls';
import { doStep, edit, type SideTab, useChase, useUi } from './store';
import { S } from './strings';

const g = historyGesture(useChase);
const RECENT = 60;

function LogPanel() {
  const lines = useChase((s) => s.data.log);
  const toast = useToast();
  const [all, setAll] = useState(false);
  const list = [...lines].reverse();
  const shown = all ? list : list.slice(0, RECENT);
  return (
    <div className="flex flex-col gap-2" data-testid="log">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-1.5 text-base font-semibold">
          <ScrollText aria-hidden className="size-4 text-accent" />
          {S.log.title}
        </h2>
        <Button
          size="sm"
          icon={<ClipboardCopy />}
          disabled={!lines.length}
          onClick={() => void copyLog(toast)}
        >
          {S.log.copy}
        </Button>
      </div>
      {shown.length ? (
        <ol className="m-0 flex list-none flex-col p-0 text-sm" aria-label={S.log.title}>
          {shown.map((l) => (
            <li
              key={l.id}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 border-b border-border py-1 last:border-b-0"
              data-testid="log-line"
            >
              <span className="whitespace-nowrap text-xs text-muted tabular-nums">
                {S.log.roundLabel(l.round)}
              </span>
              <span className="min-w-0 break-words">{l.text}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="m-0 text-sm text-muted">{S.log.empty}</p>
      )}
      {list.length > RECENT ? (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setAll((v) => !v)}>
          {all ? S.log.showLess : S.log.showAll(list.length)}
        </Button>
      ) : null}
    </div>
  );
}

function DicePanel() {
  const toast = useToast();
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState(50);
  const [bonus, setBonus] = useState('0');
  const [stat, setStat] = useState('');
  const [count, setCount] = useState(1);
  const [sides, setSides] = useState(6);
  const D = S.dice;
  const statN = Math.round(Number(stat));
  const statOk = stat.trim() !== '' && Number.isFinite(statN);
  const cmd = ccCommand(target, Number(bonus), label.trim(), 'regular');
  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 flex items-center gap-1.5 text-base font-semibold">
        <Dices aria-hidden className="size-4 text-accent" />
        {D.title}
      </h2>
      <p className="m-0 text-xs text-muted">{D.hint}</p>
      <fieldset className="m-0 flex min-w-0 flex-col gap-2 rounded-md border border-border p-2">
        <legend className="px-1 text-sm font-medium">{D.d100Title}</legend>
        <Field label={D.label}>
          <TextInput
            value={label}
            maxLength={40}
            placeholder={D.labelPlaceholder}
            onChange={(e) => setLabel(e.target.value)}
          />
        </Field>
        <Field label={D.target}>
          <NumberInput className="w-28" value={target} min={0} max={999} onChange={setTarget} />
        </Field>
        <Field label={S.roll.bonus}>
          <Segmented<string>
            size="sm"
            aria-label={S.roll.bonus}
            value={bonus}
            onValueChange={setBonus}
            options={['-2', '-1', '0', '1', '2'].map((v) => ({
              value: v,
              label: S.roll.bonusOptions[v],
            }))}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Dices />}
            onClick={() =>
              doStep((x) =>
                runCheck(x, {
                  who: 'KP',
                  label: label.trim() || 'D100',
                  target,
                  bonus: Number(bonus),
                  need: null,
                }),
              )
            }
            data-testid="dice-d100"
          >
            {D.roll}
          </Button>
          <Button
            variant="ghost"
            icon={<ClipboardCopy />}
            title={cmd}
            onClick={() => void copyCommand(cmd, toast)}
          >
            {S.roll.copy}
          </Button>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted">{D.standInTitle}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <NativeNumberInput
              size="sm"
              className="w-20"
              aria-label={D.standIn}
              min={0}
              max={999}
              value={stat}
              onChange={setStat}
            />
            {(['full', 'half', 'fifth'] as const).map((k) => (
              <Button
                key={k}
                size="sm"
                variant="ghost"
                disabled={!statOk}
                onClick={() => setTarget(standIn(statN)[k])}
              >
                {D[k]}
              </Button>
            ))}
          </div>
        </div>
      </fieldset>
      <fieldset className="m-0 flex min-w-0 flex-col gap-2 rounded-md border border-border p-2">
        <legend className="px-1 text-sm font-medium">{D.sumTitle}</legend>
        <FieldRow columns={2}>
          <Field label={D.count}>
            <NumberInput value={count} min={1} max={100} onChange={setCount} />
          </Field>
          <Field label={D.sides}>
            <NumberInput value={sides} min={2} max={1000} onChange={setSides} />
          </Field>
        </FieldRow>
        <Button
          className="self-start"
          icon={<Dices />}
          onClick={() => doStep((x) => rollSum(x, count, sides, label.trim()))}
          data-testid="dice-sum"
        >
          {D.rollSum}
        </Button>
      </fieldset>
    </div>
  );
}

function LibraryPanel() {
  const d = useChase((s) => s.data);
  const toast = useToast();
  const confirm = useConfirm();
  const L = S.library;
  const running = d.round > 0;
  const ended = d.mode === 'simple' ? !!d.mvp.outcome : d.over;
  const addCard = (id: string, side: Side) => {
    const c = d.library.find((x) => x.id === id);
    if (c) addProfiles([c], side, toast);
  };
  return (
    <div className="flex flex-col gap-2" data-testid="library">
      <h2 className="m-0 text-base font-semibold">{L.title}</h2>
      <p className="m-0 text-xs text-muted">{L.hint}</p>
      <div className="flex flex-wrap gap-1.5">
        <Button
          size="sm"
          icon={<Plus />}
          onClick={() => useUi.setState({ dialog: { kind: 'card', id: null } })}
        >
          {L.newPerson}
        </Button>
        <Button
          size="sm"
          icon={<Plus />}
          onClick={() => useUi.setState({ dialog: { kind: 'card', id: null, vehicle: true } })}
        >
          {L.newVehicle}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={<ClipboardCopy />}
          onClick={() => useUi.setState({ dialog: { kind: 'ccfolia' } })}
        >
          {L.paste}
        </Button>
      </div>
      {d.library.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {d.library.map((c) => (
            <li
              key={c.id}
              className="flex min-w-0 flex-wrap items-center gap-2 rounded-md border border-border bg-surface-2 p-2"
              data-testid="card"
              data-name={c.name}
            >
              <div className="flex min-w-0 flex-1 flex-col">
                <strong className="truncate text-sm">
                  {c.name}
                  <span className="ml-1.5 text-xs font-normal text-muted">
                    {c.build !== null
                      ? S.member.vehicle
                      : c.pc
                        ? S.member.investigator
                        : S.member.npc}
                  </span>
                </strong>
                <span className="text-xs text-muted">
                  {c.build !== null
                    ? L.vehicleSummary(c.mov, c.build)
                    : L.summary(c.dex, c.mov, c.speed)}
                </span>
              </div>
              {!ended ? (
                running ? (
                  <Button
                    size="sm"
                    onClick={() =>
                      useUi.setState({
                        dialog: { kind: 'member', id: null, join: true, cardId: c.id },
                      })
                    }
                  >
                    {L.join}
                  </Button>
                ) : (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      aria-label={L.addAria(c.name, 'pursuer')}
                      onClick={() => addCard(c.id, 'pursuer')}
                    >
                      {L.addPursuer}
                    </Button>
                    <Button
                      size="sm"
                      aria-label={L.addAria(c.name, 'fleeing')}
                      onClick={() => addCard(c.id, 'fleeing')}
                    >
                      {L.addFleeing}
                    </Button>
                  </div>
                )
              ) : null}
              <MenuButton
                size="sm"
                variant="ghost"
                label={<MoreHorizontal aria-hidden className="size-4" />}
                aria-label={L.menu(c.name)}
                menuLabel={L.menu(c.name)}
                align="end"
                items={[
                  {
                    label: L.edit,
                    onSelect: () => useUi.setState({ dialog: { kind: 'card', id: c.id } }),
                  },
                  {
                    label: L.duplicate,
                    icon: <Copy />,
                    disabled: d.library.length >= LIMITS.library,
                    onSelect: () =>
                      doStep((x) => {
                        const i = x.library.findIndex((y) => y.id === c.id);
                        if (i < 0) return;
                        const name = Array.from(`${c.name}${L.copySuffix}`)
                          .slice(0, LIMITS.name)
                          .join('');
                        x.library.splice(i + 1, 0, {
                          ...structuredClone(x.library[i]),
                          name,
                          id: makeId('c'),
                        });
                      }),
                  },
                  {
                    label: L.remove,
                    icon: <Trash2 />,
                    onSelect: async () => {
                      if (
                        await confirm({
                          title: L.removeTitle(c.name),
                          description: L.removeDesc,
                          confirmLabel: L.remove,
                          danger: true,
                        })
                      )
                        doStep((x) => {
                          x.library = x.library.filter((y) => y.id !== c.id);
                        });
                    },
                  },
                ]}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">{L.empty}</p>
      )}
    </div>
  );
}

function FilesPanel() {
  const title = useChase((s) => s.data.title);
  const toast = useToast();
  const confirm = useConfirm();
  const choose = useChoice();
  const F = S.files;
  const open = async () => {
    const files = await pickFiles({ accept: '.json,application/json', multiple: false });
    const file = files[0];
    if (file) await importChaseFile(file, confirm, choose, toast);
  };
  return (
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-base font-semibold">{F.title}</h2>
      <Field label={F.titleLabel}>
        <TextInput
          value={title}
          maxLength={LIMITS.title}
          placeholder={F.titlePlaceholder}
          onFocus={g.begin}
          onBlur={g.commit}
          onChange={(e) =>
            edit((x) => {
              x.title = e.target.value;
            })
          }
        />
      </Field>
      <div className="flex flex-col gap-1">
        <Button
          className="self-start"
          icon={<FileDown />}
          onClick={() => toast({ title: F.saved(exportPrep()), tone: 'success', replace: true })}
          data-testid="save-prep"
        >
          {F.savePrep}
        </Button>
        <span className="text-xs text-muted">{F.savePrepHint}</span>
      </div>
      <div className="flex flex-col gap-1">
        <Button
          className="self-start"
          icon={<FileDown />}
          onClick={() => toast({ title: F.saved(exportParty()), tone: 'success', replace: true })}
          data-testid="save-party"
        >
          {F.saveParty}
        </Button>
        <span className="text-xs text-muted">{F.savePartyHint}</span>
      </div>
      <div className="flex flex-col gap-1">
        <Button
          className="self-start"
          icon={<FileUp />}
          onClick={() => void open()}
          data-testid="open-file"
        >
          {F.open}
        </Button>
        <span className="text-xs text-muted">{F.openHint}</span>
      </div>
      <div className="flex flex-col gap-1 border-t border-border pt-2">
        <Button
          className="self-start"
          variant="ghost"
          icon={<Sparkles />}
          onClick={async () => {
            if (
              await confirm({
                title: F.exampleConfirm,
                description: F.exampleDesc,
                confirmLabel: F.example,
              })
            )
              loadExample(toast);
          }}
          data-testid="load-example"
        >
          {F.example}
        </Button>
        <span className="text-xs text-muted">{F.exampleHint}</span>
      </div>
      <div className="flex flex-col gap-1">
        <Button
          className="self-start"
          variant="ghost"
          icon={<Trash2 />}
          onClick={async () => {
            if (
              await confirm({
                title: F.newChaseConfirm,
                description: F.newChaseDesc,
                confirmLabel: F.newChase,
                danger: true,
              })
            )
              beginBlankChase(toast);
          }}
          data-testid="new-chase"
        >
          {F.newChase}
        </Button>
        <span className="text-xs text-muted">{F.newChaseHint}</span>
      </div>
    </div>
  );
}

function RulesPanel() {
  const R = S.rules;
  return (
    <div className="flex flex-col gap-2" data-testid="rules">
      <h2 className="m-0 flex items-center gap-1.5 text-base font-semibold">
        <BookOpen aria-hidden className="size-4 text-accent" />
        {R.title}
      </h2>
      <Notice tone="info">{R.note}</Notice>
      {[...R.standard, ...R.simple].map((sec, i) => (
        <Section
          key={sec.title}
          title={sec.title}
          defaultOpen={i === 0}
          persistKey={`coc-chase:rules:${i}`}
        >
          <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm">
            {sec.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Section>
      ))}
      <p className="m-0 text-xs text-muted">{S.usage.note}</p>
    </div>
  );
}

export function SidePanel() {
  const tab = useUi((s) => s.tab);
  return (
    <section className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-3">
      <Tabs<SideTab>
        aria-label={S.title}
        value={tab}
        onValueChange={(t) => useUi.setState({ tab: t })}
        items={[
          { value: 'log', label: S.log.title, content: <LogPanel /> },
          { value: 'dice', label: S.dice.title, content: <DicePanel /> },
          { value: 'library', label: S.library.title, content: <LibraryPanel /> },
          { value: 'files', label: S.tabs.files, content: <FilesPanel /> },
          { value: 'rules', label: S.tabs.rules, content: <RulesPanel /> },
        ]}
      />
    </section>
  );
}
