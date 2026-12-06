/**
 * 立繪預覽（規格 F46～F51）：Streamkit 模擬頁（1920 × 1080）套上產生的 CSS，等比縮小顯示。
 * 每個預覽有自己的「在頻道裡」開關與說話狀態（不存檔）；在頻道時點預覽（或 Enter／空白鍵）切換說話中⇄安靜。
 */
import { useEffect, useMemo, useState } from 'react';
import { createStreamkitScene } from '@/ccfolia/mock';
import { cn, Segmented, Toggle } from '@/ui';
import { CssPreviewFrame } from '@/ui/CssPreviewFrame';
import { previewStatus } from './logic';
import { SOURCE_SIZE } from './model';
import { S } from './strings';

/** 測試用：網址加 ?pause=毫秒 時，預覽裡的動畫停在那個時間點 */
const PAUSE_AT = (() => {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('pause');
  return v === null || !Number.isFinite(Number(v)) ? null : Number(v);
})();

/** 頻道裡的另一個人（說不說話都不影響這個立繪） */
const OTHER_USER = { id: '900000000000000009', name: '其他人' };

export interface TachiePreviewProps {
  css: string;
  /** 這個立繪是誰（Discord 使用者 ID） */
  userId: string;
  /** Streamkit 上顯示的名字（只在「套用前」看得到） */
  userName: string;
  /** 開了「不在頻道時隱藏」嗎（狀態標籤用） */
  hideAway: boolean;
  /** 測試用的識別 */
  testId: string;
  className?: string;
}

export function TachiePreview({
  css,
  userId,
  userName,
  hideAway,
  testId,
  className,
}: TachiePreviewProps) {
  const scene = useMemo(() => createStreamkitScene({ users: [] }), []);
  const [inChannel, setInChannel] = useState(true);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    scene.update({
      users: [
        { id: OTHER_USER.id, name: OTHER_USER.name },
        { id: userId, name: userName || userId, inChannel, speaking: inChannel && speaking },
      ],
    });
  }, [scene, userId, userName, inChannel, speaking]);

  const status = previewStatus(inChannel, speaking, hideAway);
  const statusText = S.preview.status[status];
  const toggle = () => {
    if (inChannel) setSpeaking((v) => !v);
  };

  return (
    <div className={cn('flex flex-col gap-2', className)} data-testid={testId}>
      <CssPreviewFrame
        width={SOURCE_SIZE.width}
        height={SOURCE_SIZE.height}
        css={css}
        scene={scene}
        label={S.preview.frameLabel}
        pauseAt={PAUSE_AT}
        toolbarExtra={
          <Toggle
            label={S.preview.inChannel}
            checked={inChannel}
            onCheckedChange={(v) => {
              setInChannel(v);
              if (!v) setSpeaking(false);
            }}
            className="mr-2"
          />
        }
        overlay={
          <button
            type="button"
            aria-pressed={inChannel ? speaking : undefined}
            aria-disabled={inChannel ? undefined : true}
            aria-label={
              inChannel ? S.preview.toggleAria(statusText) : S.preview.toggleAwayAria(statusText)
            }
            title={inChannel ? S.preview.toggleHint : undefined}
            onClick={toggle}
            data-testid={`${testId}-toggle`}
            className={cn(
              'absolute inset-0 block rounded-none border-0 bg-transparent p-0 text-left outline-none',
              'focus-visible:shadow-[inset_0_0_0_3px_var(--focus)]',
              inChannel ? 'cursor-pointer' : 'cursor-not-allowed',
            )}
          >
            <span
              aria-hidden
              data-testid={`${testId}-status`}
              data-status={status}
              className={cn(
                'pointer-events-none absolute top-1.5 left-1.5 rounded-sm px-1.5 py-0.5 text-xs font-medium shadow-1',
                status === 'speaking'
                  ? 'bg-success text-success-contrast'
                  : status === 'quiet'
                    ? 'bg-surface text-fg'
                    : 'bg-warning text-warning-contrast',
              )}
            >
              {statusText}
            </span>
          </button>
        }
      />
    </div>
  );
}

/* ---------- 第 3 步：席位的預覽（2026-12-06） ---------- */

/** 預覽裡每位候選人的狀態（不存檔） */
export type SeatPresence = 'away' | 'quiet' | 'speaking';

export interface SeatPreviewRow {
  userId: string;
  /** Streamkit 上的名字（只在「套用前」看得到） */
  userName: string;
  /** 「備忘名稱 × 預設集」 */
  label: string;
}

/**
 * 席位的預覽：模擬頁裡放進所有候選人，每位可以切換「不在頻道／安靜／說話中」，看實際輸出的 CSS 會顯示誰。
 * 點預覽畫面切換「正在顯示的那一位」說話中⇄安靜。
 */
export function SeatPreview({
  css,
  rows,
  testId,
}: {
  css: string;
  rows: readonly SeatPreviewRow[];
  testId: string;
}) {
  const scene = useMemo(() => createStreamkitScene({ users: [] }), []);
  const [state, setState] = useState<Record<string, SeatPresence>>({});
  const presence = (id: string): SeatPresence => state[id] ?? 'quiet';

  useEffect(() => {
    scene.update({
      users: [
        { id: OTHER_USER.id, name: OTHER_USER.name },
        ...rows.map((r) => ({
          id: r.userId,
          name: r.userName,
          inChannel: (state[r.userId] ?? 'quiet') !== 'away',
          speaking: state[r.userId] === 'speaking',
        })),
      ],
    });
  }, [scene, rows, state]);

  const shown = rows.find((r) => presence(r.userId) !== 'away') ?? null;
  const speaking = !!shown && presence(shown.userId) === 'speaking';
  const statusText = shown
    ? S.seats.previewShown(shown.label, speaking)
    : rows.length
      ? S.seats.previewNobody
      : S.seats.previewEmpty;
  const set = (id: string, v: SeatPresence) => setState((cur) => ({ ...cur, [id]: v }));

  return (
    <div className="flex flex-col gap-2" data-testid={testId}>
      <CssPreviewFrame
        width={SOURCE_SIZE.width}
        height={SOURCE_SIZE.height}
        css={css}
        scene={scene}
        label={S.preview.frameLabel}
        pauseAt={PAUSE_AT}
        overlay={
          <button
            type="button"
            aria-pressed={shown ? speaking : undefined}
            aria-disabled={shown ? undefined : true}
            aria-label={shown ? S.seats.previewToggleAria(statusText) : statusText}
            title={shown ? S.preview.toggleHint : undefined}
            onClick={() => {
              if (shown) set(shown.userId, speaking ? 'quiet' : 'speaking');
            }}
            data-testid={`${testId}-toggle`}
            className={cn(
              'absolute inset-0 block rounded-none border-0 bg-transparent p-0 text-left outline-none',
              'focus-visible:shadow-[inset_0_0_0_3px_var(--focus)]',
              shown ? 'cursor-pointer' : 'cursor-not-allowed',
            )}
          >
            <span
              aria-hidden
              data-testid={`${testId}-status`}
              data-status={shown ? (speaking ? 'speaking' : 'quiet') : 'nobody'}
              className={cn(
                'pointer-events-none absolute top-1.5 left-1.5 max-w-[calc(100%-0.75rem)] truncate rounded-sm px-1.5 py-0.5 text-xs font-medium shadow-1',
                !shown
                  ? 'bg-warning text-warning-contrast'
                  : speaking
                    ? 'bg-success text-success-contrast'
                    : 'bg-surface text-fg',
              )}
            >
              {statusText}
            </span>
          </button>
        }
      />
      {rows.length ? (
        <ol
          className="m-0 flex list-none flex-col gap-1.5 p-0"
          aria-label={S.seats.previewListLabel}
          data-testid={`${testId}-people`}
        >
          {rows.map((r, i) => (
            <li
              key={r.userId}
              className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1"
            >
              <span className="min-w-0 truncate text-sm text-fg">
                {i + 1}. {r.label}
              </span>
              <Segmented
                size="sm"
                aria-label={S.seats.presenceAria(i + 1, r.label)}
                value={presence(r.userId)}
                onValueChange={(v) => set(r.userId, v)}
                options={[
                  { value: 'away', label: S.seats.presence.away },
                  { value: 'quiet', label: S.seats.presence.quiet },
                  { value: 'speaking', label: S.seats.presence.speaking },
                ]}
              />
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

/** 預覽的說明（F51） */
export function PreviewNotes() {
  return (
    <ul className="m-0 flex list-disc flex-col gap-0.5 pl-5 text-xs text-muted">
      {S.preview.notes.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
