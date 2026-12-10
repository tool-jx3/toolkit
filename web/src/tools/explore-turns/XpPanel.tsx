/**
 * 「5e 的 XP」分頁（規格 F60～F65）：開關、隊伍（名字、等級、經驗值與到下一級的進度）、XP 紀錄、重設 XP、關於規則內容。
 */
import { Info, Minus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { SRD_SOURCES, SRD_TRANSLATION_NOTE } from '@/core/srd5/sources';
import { xpAtLevel, xpForNextLevel } from '@/core/srd5/srd52/advancement';
import { historyGesture } from '@/core/storage';
import {
  Button,
  Dialog,
  DialogClose,
  Field,
  IconButton,
  ProgressBar,
  Section,
  TextInput,
  Toggle,
  useConfirm,
} from '@/ui';
import { defaultPlayer, LIMITS } from './model';
import { edit, step, useExplore } from './store';
import { S } from './strings';
import { setLevel } from './xp';

const g = historyGesture(useExplore);

function AboutDialog({
  open,
  onOpenChange,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  returnFocus: HTMLElement | null;
}) {
  const src = SRD_SOURCES.srd52;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={S.about.title}
      size="lg"
      returnFocus={returnFocus}
      footer={<DialogClose />}
    >
      <div className="flex flex-col gap-3 text-sm" data-testid="about-rules">
        <p className="m-0">{S.about.lead}</p>
        <section className="rounded-md border border-border bg-surface-2 p-3">
          <p className="m-0 font-semibold">
            <a href={src.url} target="_blank" rel="noreferrer" className="text-accent underline">
              {src.name}
            </a>
            （
            <a
              href={src.licenseUrl}
              target="_blank"
              rel="noreferrer"
              className="text-accent underline"
            >
              {src.license}
            </a>
            ）
          </p>
          <p className="m-0 mt-1 text-xs text-muted">{S.about.used}</p>
          <p className="m-0 mt-1 font-mono text-xs leading-relaxed" lang="en">
            {src.attribution}
          </p>
        </section>
        <p className="m-0 text-xs text-muted">{SRD_TRANSLATION_NOTE}</p>
        <p className="m-0 text-xs text-muted">{S.about.notUsed}</p>
        <p className="m-0 text-xs text-muted">{S.xp.cr0}</p>
        <p className="m-0 text-xs text-muted">{S.about.tool}</p>
      </div>
    </Dialog>
  );
}

function Party() {
  const party = useExplore((s) => s.data.party);
  const log = useExplore((s) => s.data.log);
  const confirm = useConfirm();
  const awards = log.filter((e) => e.enc?.xp);
  const total = awards.reduce((a, e) => a + (e.enc?.xp?.total ?? 0), 0);
  const each = awards.reduce((a, e) => a + (e.enc?.xp?.each ?? 0), 0);
  const full = party.length >= LIMITS.party;
  return (
    <>
      <Section
        title={S.xp.party}
        persistKey="explore-turns:party"
        actions={
          <span className="text-xs text-muted">{S.xp.partyCount(party.length, LIMITS.party)}</span>
        }
      >
        <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="party">
          {party.map((p, i) => {
            const next = xpForNextLevel(p.level);
            const from = xpAtLevel(p.level);
            const ratio = next ? (p.xp - from) / (next - from) : 1;
            return (
              <li
                key={p.id}
                className="flex flex-col gap-1.5 rounded-md border border-border bg-surface-2 p-2"
                data-testid="player"
                data-level={p.level}
                data-xp={p.xp}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <TextInput
                    className="min-w-0 flex-1"
                    aria-label={S.xp.name(i + 1)}
                    value={p.name}
                    maxLength={LIMITS.playerName}
                    onFocus={g.begin}
                    onBlur={() => {
                      if (!p.name.trim())
                        edit((d) => {
                          const x = d.party.find((y) => y.id === p.id);
                          if (x) x.name = S.xp.defaultName(i + 1);
                        });
                      g.commit();
                    }}
                    onChange={(e) =>
                      edit((d) => {
                        const x = d.party.find((y) => y.id === p.id);
                        if (x) x.name = e.target.value;
                      })
                    }
                  />
                  <fieldset className="m-0 flex min-w-0 items-center gap-1 border-0 p-0">
                    <legend className="sr-only">{S.xp.level}</legend>
                    <IconButton
                      size="sm"
                      label={S.xp.levelDown(p.name)}
                      icon={<Minus />}
                      disabled={p.level <= 1}
                      onClick={() =>
                        step((d) => {
                          const x = d.party.find((y) => y.id === p.id);
                          if (x) setLevel(x, x.level - 1);
                        })
                      }
                    />
                    <span className="min-w-12 text-center text-sm font-semibold tabular-nums">
                      {S.xp.levelN(p.level)}
                    </span>
                    <IconButton
                      size="sm"
                      label={S.xp.levelUp(p.name)}
                      icon={<Plus />}
                      disabled={p.level >= 20}
                      onClick={() =>
                        step((d) => {
                          const x = d.party.find((y) => y.id === p.id);
                          if (x) setLevel(x, x.level + 1);
                        })
                      }
                    />
                    <IconButton
                      size="sm"
                      label={S.xp.removePlayer(p.name)}
                      icon={<Trash2 />}
                      disabled={party.length <= 1}
                      onClick={() =>
                        step((d) => {
                          if (d.party.length > 1) d.party = d.party.filter((y) => y.id !== p.id);
                        })
                      }
                    />
                  </fieldset>
                </div>
                <ProgressBar value={ratio} label={S.xp.xpLine(p.xp)} />
                <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted">
                  <span className="tabular-nums">{S.xp.xpLine(p.xp)}</span>
                  <span>{next ? S.xp.toNext(next - p.xp, p.level + 1) : S.xp.max}</span>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Plus />}
            disabled={full}
            title={full ? S.xp.full(LIMITS.party) : undefined}
            onClick={() =>
              step((d) => {
                if (d.party.length < LIMITS.party) d.party.push(defaultPlayer(d.party.length));
              })
            }
          >
            {S.xp.add}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw />}
            onClick={async () => {
              if (
                await confirm({ title: S.xp.resetTitle, description: S.xp.resetDesc, danger: true })
              )
                step((d) => {
                  for (const p of d.party) {
                    p.level = 1;
                    p.xp = 0;
                  }
                });
            }}
          >
            {S.xp.reset}
          </Button>
        </div>
      </Section>
      <Section title={S.xp.history} persistKey="explore-turns:xplog">
        <dl className="m-0 grid grid-cols-3 gap-2 text-center text-sm" data-testid="xp-summary">
          <div>
            <dt className="text-xs text-muted">{S.xp.total}</dt>
            <dd className="m-0 font-semibold tabular-nums">{total.toLocaleString('en-US')}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{S.xp.each}</dt>
            <dd className="m-0 font-semibold tabular-nums">{each.toLocaleString('en-US')}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{S.xp.defeated}</dt>
            <dd className="m-0 font-semibold tabular-nums">{S.xp.times(awards.length)}</dd>
          </div>
        </dl>
        {awards.length ? (
          <ol className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
            {[...awards].reverse().map((e) => (
              <li key={e.id} className="flex flex-wrap justify-between gap-x-2">
                <span className="min-w-0 break-words">
                  {S.xp.historyLine(e.turn, e.enc?.name ?? '', e.enc?.count ?? 1)}
                </span>
                <span className="text-muted tabular-nums">{S.log.xp(e.enc?.xp?.each ?? 0)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 text-sm text-muted">{S.xp.historyEmpty}</p>
        )}
      </Section>
    </>
  );
}

export function XpPanel() {
  const on = useExplore((s) => s.data.settings.xp);
  const [about, setAbout] = useState(false);
  const aboutRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex flex-col gap-3">
      <Section title={S.xp.section} persistKey="explore-turns:xp" fixed>
        <Field label={S.xp.toggle} hint={on ? S.xp.toggleHint : S.xp.off} layout="inline">
          <Toggle
            checked={on}
            onCheckedChange={(v) =>
              step((d) => {
                d.settings.xp = v;
              })
            }
          />
        </Field>
        <Button
          ref={aboutRef}
          variant="ghost"
          size="sm"
          className="self-start"
          icon={<Info />}
          onClick={() => setAbout(true)}
        >
          {S.about.button}
        </Button>
      </Section>
      {on ? <Party /> : null}
      <AboutDialog open={about} onOpenChange={setAbout} returnFocus={aboutRef.current} />
    </div>
  );
}
