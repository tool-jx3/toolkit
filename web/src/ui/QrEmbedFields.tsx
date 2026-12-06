/**
 * 造型 QR 碼的設定欄（2026-12-06：handout-maker、lock-screen；core/qr 的 embed.ts）：
 * 內容、外觀（qr-maker 的外觀預設）、點的形狀、中間的圖示與大小，以及「讀得出來嗎」的檢查結果。
 * 開關、位置與大小是工具自己的欄位（放在這個元件的前後）。受控元件：每次改動以新的值呼叫 onChange；
 * 文字欄從聚焦到離開、滑桿從拖曳到放開由 gesture 包成一步復原。
 *
 * ```tsx
 * <QrEmbedFields value={qr} onChange={(q) => edit((d) => { d.qr = { ...d.qr, ...q }; })}
 *   gesture={gesture} onIconFiles={loadIcon} check={check} />
 * ```
 */
import { ImagePlus, QrCode, Trash2 } from 'lucide-react';
import {
  QR_DOT_TYPES,
  QR_EMBED_LIMITS,
  QR_EMBED_SMALL_CELL,
  QR_LOOKS,
  type QrDotType,
  type QrEmbed,
  type QrEmbedError,
  type QrEmbedVerdict,
  qrLookPreset,
} from '@/core/qr';
import { Button } from './Button';
import { Field } from './Field';
import { FileDrop } from './ImageDrop';
import { Notice } from './Notice';
import { Select } from './Select';
import { Slider } from './Slider';
import { TextArea } from './TextInput';

/** 點的形狀的名稱（同 qr-maker） */
export const QR_DOT_LABELS: Record<QrDotType, string> = {
  square: '方塊',
  dots: '圓點',
  rounded: '圓角',
  'extra-rounded': '大圓角',
  classy: '葉形',
  'classy-rounded': '圓葉形',
};

/** 檢查的結果：還在畫、畫不出來（error）、讀過了（verdict） */
export type QrEmbedCheckState =
  | { state: 'pending' }
  | { state: 'error'; error: QrEmbedError }
  | { state: 'done'; verdict: QrEmbedVerdict };

const T = {
  data: '內容',
  dataHint: '網址或文字（中文以 UTF-8 編碼）。',
  look: '外觀',
  dots: '點的形狀',
  dotsLook: (name: string) => `照外觀（${name}）`,
  icon: '中間的圖示',
  iconDrop: '把圖示拖到這裡',
  iconHint: '例如 Logo 或角色頭像；有圖示時錯誤更正等級自動用 H。',
  iconChoose: '選擇圖示',
  iconChange: '換一張',
  iconLoaded: '圖示：',
  iconRemove: '拿掉圖示',
  iconMissing: '圖示在這個瀏覽器裡找不到了，請重新選擇。',
  iconSize: '圖示大小',
  checkTitle: '讀得出來嗎',
  pending: '檢查中…',
  errors: {
    empty: '請輸入網址或文字。',
    'too-long': '內容太長，放不進 QR 碼；請縮短（或改用短網址）。',
    'too-small': 'QR 碼太小，放不下這麼多格；請放大 QR 碼或縮短內容。',
  } satisfies Record<QrEmbedError, string>,
  ok: (v: number, cell: string) => `讀得出來（第 ${v} 版，一格約 ${cell} px）。`,
  smallCell: (cell: string) => `一格只有約 ${cell} px，手機鏡頭可能掃不到，建議放大或縮短內容。`,
  okCorrected: (n: number, pct: number) =>
    `讀得出來，但有 ${n} 個碼字靠錯誤更正修回來（最多用掉 ${pct}%）；建議把圖示縮小或換回標準的點。`,
  fail: {
    fail: '讀不出來',
    mismatch: '讀到的內容和寫的不同',
    finder: '找不到三個角的定位方框',
  } satisfies Record<NonNullable<QrEmbedVerdict['reason']>, string>,
  failTips: '：可能掃不出來。試試換回「標準」外觀、拿掉中間的圖示，或把 QR 碼放大。',
  note: '照畫出來的每一格顏色讀一次（沒有算疊在上面的其他東西）。',
} as const;

const fmt = (v: number) => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');

export function QrEmbedCheck({ check }: { check: QrEmbedCheckState }) {
  if (check.state === 'pending') return <p className="m-0 text-sm text-muted">{T.pending}</p>;
  if (check.state === 'error')
    return (
      <Notice tone="warning">
        <span data-testid="qr-embed-error">{T.errors[check.error]}</span>
      </Notice>
    );
  const v = check.verdict;
  if (!v.readable)
    return (
      <Notice tone="danger">
        <span data-testid="qr-embed-fail">
          {T.fail[v.reason ?? 'fail']}
          {T.failTips}
        </span>
      </Notice>
    );
  if (v.cell < QR_EMBED_SMALL_CELL)
    return (
      <Notice tone="warning">
        <span data-testid="qr-embed-small">{T.smallCell(fmt(v.cell))}</span>
      </Notice>
    );
  if (v.corrected > 0 && v.worst >= 0.5)
    return (
      <Notice tone="warning">
        <span data-testid="qr-embed-ok">
          {T.okCorrected(v.corrected, Math.round(v.worst * 100))}
        </span>
      </Notice>
    );
  return (
    <Notice tone="success">
      <span data-testid="qr-embed-ok">{T.ok(v.version, fmt(v.cell))}</span>
    </Notice>
  );
}

export interface QrEmbedFieldsProps {
  value: QrEmbed;
  onChange: (next: QrEmbed) => void;
  /** 復原的一步（文字欄從聚焦到離開、滑桿從拖曳到放開） */
  gesture?: { begin: () => void; commit: () => void };
  /** 選了圖示的檔案（工具存進自己的資產庫，再把 ref 寫回 value.icon） */
  onIconFiles: (files: File[]) => void;
  /** 圖示在資產庫裡找不到 */
  iconMissing?: boolean;
  check: QrEmbedCheckState;
  disabled?: boolean;
}

export function QrEmbedFields({
  value,
  onChange,
  gesture,
  onIconFiles,
  iconMissing,
  check,
  disabled,
}: QrEmbedFieldsProps) {
  const set = (patch: Partial<QrEmbed>) => onChange({ ...value, ...patch });
  const look = qrLookPreset(value.look);
  const count = Array.from(value.data).length;
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="qr-embed-fields">
      <Field
        label={T.data}
        hint={T.dataHint}
        labelSuffix={
          <span className="text-xs text-muted tabular-nums">
            {count.toLocaleString('en-US')}／{QR_EMBED_LIMITS.data.toLocaleString('en-US')}
          </span>
        }
      >
        <TextArea
          rows={2}
          value={value.data}
          disabled={disabled}
          data-testid="qr-embed-data"
          onFocus={gesture?.begin}
          onBlur={gesture?.commit}
          onChange={(e) =>
            set({ data: Array.from(e.target.value).slice(0, QR_EMBED_LIMITS.data).join('') })
          }
        />
      </Field>
      <Field label={T.look} hint={look.description}>
        <Select<string>
          value={look.id}
          disabled={disabled}
          data-testid="qr-embed-look"
          onValueChange={(v) => set({ look: v })}
          options={QR_LOOKS.map((p) => ({ value: p.id, label: p.name }))}
        />
      </Field>
      <Field label={T.dots}>
        <Select<'look' | QrDotType>
          value={value.dots}
          disabled={disabled}
          data-testid="qr-embed-dots"
          onValueChange={(v) => set({ dots: v })}
          options={[
            {
              value: 'look' as const,
              label: T.dotsLook(QR_DOT_LABELS[look.look.dots.type]),
            },
            ...QR_DOT_TYPES.map((t) => ({ value: t, label: QR_DOT_LABELS[t] })),
          ]}
        />
      </Field>
      <Field label={T.icon} hint={value.icon ? undefined : T.iconHint}>
        <div className="flex min-w-0 flex-col gap-2" data-state={value.icon ? 'loaded' : 'empty'}>
          <FileDrop
            aria-label={T.icon}
            accept="image/*"
            paste="off"
            filterByAccept={false}
            compact
            icon={value.icon ? <QrCode /> : <ImagePlus />}
            label={
              value.icon ? (
                <span className="flex min-w-0">
                  <span className="shrink-0">{T.iconLoaded}</span>
                  <span className="truncate" title={value.icon.name} data-testid="qr-embed-icon">
                    {value.icon.name || '—'}
                  </span>
                </span>
              ) : (
                T.iconDrop
              )
            }
            buttonLabel={value.icon ? T.iconChange : T.iconChoose}
            onFiles={onIconFiles}
          />
          {value.icon ? (
            <div>
              <Button
                size="sm"
                variant="ghost"
                icon={<Trash2 />}
                disabled={disabled}
                onClick={() => set({ icon: null })}
              >
                {T.iconRemove}
              </Button>
            </div>
          ) : null}
          {value.icon && iconMissing ? <Notice tone="warning">{T.iconMissing}</Notice> : null}
        </div>
      </Field>
      <Field label={T.iconSize}>
        <Slider
          value={Math.round(value.iconSize * 100)}
          min={Math.round(QR_EMBED_LIMITS.iconSize.min * 100)}
          max={Math.round(QR_EMBED_LIMITS.iconSize.max * 100)}
          unit="%"
          disabled={disabled || !value.icon}
          onChange={(v) => {
            gesture?.begin();
            set({ iconSize: v / 100 });
          }}
          onCommit={() => gesture?.commit()}
        />
      </Field>
      <section
        aria-label={T.checkTitle}
        data-testid="qr-embed-check"
        data-state={
          check.state !== 'done'
            ? check.state
            : !check.verdict.readable
              ? 'fail'
              : check.verdict.cell < QR_EMBED_SMALL_CELL
                ? 'small'
                : 'ok'
        }
        className="flex min-w-0 flex-col gap-1.5"
      >
        <h3 className="m-0 text-sm font-semibold">{T.checkTitle}</h3>
        <QrEmbedCheck check={check} />
        <p className="m-0 text-xs text-muted">{T.note}</p>
      </section>
    </div>
  );
}
