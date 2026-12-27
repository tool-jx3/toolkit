/** 各個畫面共用的小零件：關鍵字的圖示、飾品與卡包的小按鈕、效果與結果的文字 */
import {
  Bomb,
  Crosshair,
  Diamond,
  Droplets,
  Flame,
  Hammer,
  type LucideIcon,
  Sword,
  TrendingDown,
  Vibrate,
  Wind,
  Zap,
} from 'lucide-react';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { Button, cn } from '@/ui';
import { type Gift, giftById, KEYWORDS, type Pack, SINS } from './data';
import { giftLine, S } from './strings';

/** 右邊打開的說明：哪一種、哪一個 */
export interface Target {
  kind: 'gift' | 'pack' | 'event';
  id: number;
}
const OpenContext = createContext<(t: Target) => void>(() => {});
export const OpenProvider = OpenContext.Provider;
export const useOpen = () => useContext(OpenContext);

const ICONS: LucideIcon[] = [
  Flame,
  Droplets,
  Vibrate,
  Bomb,
  TrendingDown,
  Wind,
  Zap,
  Sword,
  Crosshair,
  Hammer,
  Diamond,
];
export function KeywordIcon({ k, className }: { k: number; className?: string }) {
  const Icon = ICONS[k] ?? Diamond;
  return <Icon aria-hidden className={cn('size-4 shrink-0', className)} />;
}

/** 罪孽的顏色：遊戲裡就是用顏色分的，旁邊一定寫名稱 */
const SIN_COLOR = ['#d0342c', '#e8730c', '#e3b505', '#5fae2e', '#2f9fd0', '#3f5bd6', '#8a4fd0'];
export function SinTag({ s, label }: { s: number; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span
        aria-hidden
        className="size-2.5 shrink-0 rounded-sm"
        style={{ background: SIN_COLOR[s] }}
      />
      {label ?? SINS[s]}
    </span>
  );
}

export function Tag({ children, tone }: { children: ReactNode; tone?: 'good' | 'bad' | 'accent' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs whitespace-nowrap',
        tone === 'good'
          ? 'bg-success-soft font-bold text-success'
          : tone === 'bad'
            ? 'bg-danger-soft font-bold text-danger'
            : tone === 'accent'
              ? 'bg-accent-soft text-accent-hover'
              : 'bg-surface-2 text-muted',
      )}
    >
      {children}
    </span>
  );
}

const LINK =
  'cursor-pointer rounded-sm border-0 bg-transparent p-0 text-left text-inherit underline decoration-border-strong underline-offset-4 outline-none hover:text-accent-hover hover:decoration-accent focus-visible:ring-2 focus-visible:ring-focus';

/** 文字裡的飾品名稱：點了看說明 */
export function GiftLink({ id }: { id: number }) {
  const open = useOpen();
  const gift = giftById.get(id);
  if (!gift) return null;
  return (
    <button type="button" className={LINK} onClick={() => open({ kind: 'gift', id })}>
      {gift.n}
    </button>
  );
}

const CHIP =
  'inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-left text-sm outline-none hover:border-border-strong hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-focus';

export function GiftChip({ id, done, note }: { id: number; done?: boolean; note?: string }) {
  const open = useOpen();
  const gift = giftById.get(id);
  if (!gift) return null;
  return (
    <button
      type="button"
      title={giftLine(gift)}
      onClick={() => open({ kind: 'gift', id })}
      className={cn(CHIP, done ? 'border-success bg-success-soft' : 'border-border bg-surface-2')}
    >
      <KeywordIcon k={gift.k} className="text-muted" />
      <span className="min-w-0">
        {gift.n}
        <span className="ml-1 text-xs text-muted">{note ?? S.tierName(gift.t)}</span>
        {done ? <span className="sr-only">（{S.own}）</span> : null}
      </span>
    </button>
  );
}

export function NameChip({ target, children }: { target: Target; children: ReactNode }) {
  const open = useOpen();
  return (
    <button
      type="button"
      onClick={() => open(target)}
      className={cn(CHIP, 'border-border bg-surface-2')}
    >
      {children}
    </button>
  );
}
export const PackChip = ({ pack }: { pack: Pack }) => (
  <NameChip target={{ kind: 'pack', id: pack.id }}>{pack.n}</NameChip>
);

/** 效果文字：`[狀態]` 變粗、`«這一級變強的部分»` 標顏色 */
export function Effect({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]|«|»)/).filter(Boolean);
  let up = false;
  return (
    <p className="m-0 whitespace-pre-line">
      {parts.map((part, i) => {
        if (part === '«' || part === '»') {
          up = part === '«';
          return null;
        }
        const status = /^\[(.+)\]$/.exec(part)?.[1];
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: 固定的文字，不會換順序
            key={i}
            className={cn(status && 'font-bold', up && 'text-accent-hover')}
          >
            {status ?? part}
          </span>
        );
      })}
    </p>
  );
}

/** 事件的結果：`{g:飾品}` 換成可以點的名稱 */
export function ResultLine({ text }: { text: string }) {
  return (
    <li>
      {text.split(/(\{g:\d+\})/).map((part, i) => {
        const id = /^\{g:(\d+)\}$/.exec(part)?.[1];
        // biome-ignore lint/suspicious/noArrayIndexKey: 固定的文字，不會換順序
        return id ? <GiftLink key={i} id={Number(id)} /> : <span key={i}>{part}</span>;
      })}
    </li>
  );
}

export function GiftTags({ gift }: { gift: Gift }) {
  return (
    <>
      <Tag>
        <KeywordIcon k={gift.k} className="size-3.5" />
        {KEYWORDS[gift.k]}
      </Tag>
      <Tag>{S.tierName(gift.t)}</Tag>
      <Tag>
        <SinTag s={gift.s} />
      </Tag>
    </>
  );
}

/** 很長的清單先看一部分。`resetKey` 變了（換篩選）就從頭 */
export function LongList<T>({
  items,
  step,
  resetKey,
  className,
  children,
}: {
  items: readonly T[];
  step: number;
  resetKey: string;
  className: string;
  children: (item: T) => ReactNode;
}) {
  const [shown, setShown] = useState({ key: resetKey, count: step });
  const count = shown.key === resetKey ? shown.count : step;
  const rest = items.length - count;
  if (!items.length) return <p className="m-0 text-muted">{S.empty}</p>;
  return (
    <>
      <ul className={cn('m-0 list-none p-0', className)}>{items.slice(0, count).map(children)}</ul>
      {rest > 0 ? (
        <Button
          className="self-center"
          onClick={() => setShown({ key: resetKey, count: count + step })}
        >
          {S.more(Math.min(rest, step))}
        </Button>
      ) : null}
    </>
  );
}
