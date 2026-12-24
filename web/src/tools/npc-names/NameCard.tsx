/**
 * 一個名字：大字的全名（點一下複製）、讀音、性別、鎖定；考據語料的名字另有說明（原站的排法，字小一級，
 * 在複製的範圍外面，可以自己選取）：涵義一段一行（「姓：…」「名：…」依姓名順序）、備註一行、暱稱與姓的另一形一行。
 * 依人數的名單的名字在語料裡查得到涵義時（F57）：涵義一段一行（不附備註），下面一行小字標出處（純文字，不做連結：
 * 每張卡不多一個 Tab 停點；連到原站與授權的連結在使用方式與說明對話框）。
 */
import { Lock, LockOpen, UserRoundPlus } from 'lucide-react';
import { type CorpusRegion, type CountNameMeanings, INKNOMU_SOURCE } from '@/core/names/corpus';
import { cn, IconButton } from '@/ui';
import {
  corpusDetails,
  genderLabel,
  isCorpusName,
  meaningCreditLabel,
  type NpcName,
  type ReadingShow,
  shownReadings,
} from './logic';
import { S } from './strings';

export interface NameCardProps {
  name: NpcName;
  locked: boolean;
  show: ReadingShow;
  /** 依人數的名單的名字在語料裡查到的涵義（F57；沒有、或「顯示涵義」關著時 null） */
  countMeaning?: CountNameMeanings | null;
  onCopy: (text: string) => void;
  onToggleLock: (text: string) => void;
  /** 拿這個名字去「整個人」 */
  onSketch: (name: NpcName) => void;
}

/** 依人數的名單的涵義的出處（純文字）：「涵義：弄墨 Inknomu《角色姓名產生器》（日本・平成令和時代）」 */
function MeaningCredit({ region, packs }: { region: CorpusRegion; packs: readonly string[] }) {
  return (
    <p data-testid="meaning-credit" className="m-0 break-words text-muted">
      {S.list.meaningCredit}
      {INKNOMU_SOURCE.name}（{meaningCreditLabel(region, packs)}）
    </p>
  );
}

export function NameCard({
  name,
  locked,
  show,
  countMeaning,
  onCopy,
  onToggleLock,
  onSketch,
}: NameCardProps) {
  const readings = shownReadings(name, show);
  const corpus = isCorpusName(name) && show.meaning ? name : null;
  const counted = !isCorpusName(name) && show.meaning ? (countMeaning ?? null) : null;
  const details = corpus
    ? corpusDetails(corpus)
    : counted
      ? counted.meanings.map((text) => ({ text, muted: false }))
      : [];
  return (
    <li
      data-testid="name-card"
      data-locked={locked || undefined}
      className={cn(
        'flex min-w-0 flex-col rounded-lg border bg-surface p-1',
        locked ? 'border-accent bg-accent-soft' : 'border-border',
      )}
    >
      <div className="flex min-w-0 items-start gap-1">
        <button
          type="button"
          onClick={() => onCopy(name.text)}
          aria-label={S.list.copy(name.text)}
          title={S.list.copy(name.text)}
          className="min-w-0 flex-1 cursor-copy rounded-md px-2 py-1.5 text-left hover:bg-surface-3 focus-visible:focus-ring"
        >
          <span
            data-testid="name-text"
            className="block break-words text-[1.625rem] font-medium leading-tight text-fg"
          >
            {name.text}
          </span>
          {readings.map((r) => (
            <span key={r} className="mt-0.5 block break-words text-sm text-muted">
              {r}
            </span>
          ))}
        </button>
        <div className="flex shrink-0 flex-col items-center gap-1 pt-1">
          <span className="inline-flex min-w-6 justify-center rounded-sm border border-border-strong px-1 text-xs font-medium text-muted">
            {genderLabel(name)}
          </span>
          <IconButton
            label={locked ? S.list.unlock(name.text) : S.list.lock(name.text)}
            icon={locked ? <Lock /> : <LockOpen />}
            pressed={locked}
            size="sm"
            variant="ghost"
            onClick={() => onToggleLock(name.text)}
          />
          <IconButton
            label={S.list.sketch(name.text)}
            icon={<UserRoundPlus />}
            size="sm"
            variant="ghost"
            onClick={() => onSketch(name)}
          />
        </div>
      </div>
      {details.length ? (
        <div
          data-testid="name-meaning"
          className="flex flex-col gap-0.5 px-2 pt-0.5 pb-1.5 text-xs leading-relaxed"
        >
          {details.map((d, i) => (
            <p
              // biome-ignore lint/suspicious/noArrayIndexKey: 同一張卡的文字不會重排
              key={i}
              className={cn('m-0 break-words', d.muted ? 'text-muted' : 'text-fg')}
            >
              {d.text}
            </p>
          ))}
          {counted ? <MeaningCredit region={name.region} packs={counted.packs} /> : null}
        </div>
      ) : null}
    </li>
  );
}
