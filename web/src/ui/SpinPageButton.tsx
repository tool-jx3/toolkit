/**
 * 「可以轉的網頁」（2026-12-25）：立體工具匯出區的一顆按鈕，存成拖著就會轉的 HTML（`core/spin/page`）。
 *
 * ```tsx
 * <SpinPageButton from="mini-room" title={d.title} around={(make) => spinAround(needStage(), tool.now(), make)} />
 * ```
 * `around` 負責借用畫面、還原鏡頭：準備好以後呼叫 `make({ size, page, draw })`，`draw` 畫轉了幾度的樣子。
 */
import { useEffect, useRef } from 'react';
import { type InteractiveHtml, interactiveFileName } from '@/core/interactive';
import type { Around } from '@/core/spin/page';
import { getTool } from '@/registry';
import { PlayerHtmlButton } from './PlayerHtml';
import { Section } from './Section';

export type MakeSpin = (o: Around) => Promise<InteractiveHtml>;

export function SpinPageButton({
  from,
  title,
  around,
  disabled,
}: {
  /** 工具的 id */
  from: string;
  title: string;
  around: (make: MakeSpin) => Promise<InteractiveHtml>;
  disabled?: boolean;
}) {
  const name = getTool(from)?.name ?? '立體圖';
  const latest = useRef({ around, name, title });
  useEffect(() => {
    latest.current = { around, name, title };
  });
  /* 打開時拍一次就好：對話框開著時內容不會改 */
  const build = useRef(async () => {
    const { aroundHtml } = await import('@/core/spin/page');
    const now = latest.current;
    return now.around((o) => aroundHtml(now.name, now.title, o));
  }).current;
  return (
    <Section
      title="可以轉的網頁"
      fixed
      description="繞一圈拍下來，存成一個檔：拖著就會轉，不用裝軟體，手機也能看。"
    >
      <PlayerHtmlButton
        build={build}
        fileName={interactiveFileName(name, title)}
        label="可以轉的網頁"
        note="一圈 36 張圖都在檔案裡。放到 OBS 的瀏覽器來源時只剩圖，會自己一直轉。"
        disabled={disabled}
        testId="spin-page"
      />
    </Section>
  );
}
