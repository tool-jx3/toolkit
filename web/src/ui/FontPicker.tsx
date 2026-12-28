/**
 * 字型選擇：Google Fonts／電腦字型／上傳字型三合一，含字重。能用上傳字型的地方另有「本站字型」分頁
 * （core/fonts/site.ts；選了之後的值和上傳字型一樣是 source: 'upload'）。
 *
 * - 欄位本身是一個按鈕（以該字型顯示名稱）＋字重選單；按鈕開啟選擇對話框。
 * - Google 字型清單的預覽只下載用到的幾個字（Google Fonts 的 text= 子集），不會一次載入整套字型。
 * - 選定後會呼叫 ensureFont 載入正式字型；工具畫 canvas 前仍應自己 await ensureFont。
 */
import { HardDrive, ListFilter, Package, Search, Trash2, Type, Upload } from 'lucide-react';
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import { formatBytes } from '@/core/files';
import {
  CATEGORY_LABELS,
  CSS_WEIGHT_CHOICES,
  canQueryLocalFonts,
  ensureFont,
  FONT_FILE_ACCEPT,
  type FontScript,
  type FontValue,
  findGoogleFont,
  findSiteFont,
  findSystemFont,
  fontFamilyCss,
  GOOGLE_FONTS,
  isLocalFontAvailable,
  type LocalFontPreset,
  listUploadedFonts,
  loadPreviewFont,
  nearestWeight,
  queryLocalFamilies,
  registerUploadedFonts,
  removeUploadedFont,
  resolveFontWeight,
  SCRIPT_LABELS,
  SITE_FONTS,
  type SiteFontId,
  SYSTEM_FONTS,
  type UploadedFont,
  uploadFont,
} from '@/core/fonts';
import { type RecentFont, rememberFont, useRecentFonts } from '@/core/mine/shelf';
import { Button, IconButton } from './Button';
import { cn } from './cn';
import { Dialog, DialogClose } from './Dialog';
import { useFieldControl } from './Field';
import { FileDrop } from './ImageDrop';
import { LOCAL_FONT_SAMPLE, LocalFontDialog } from './LocalFontDialog';
import { Segmented } from './Segmented';
import { Select } from './Select';
import { Tabs } from './Tabs';
import { TextInput } from './TextInput';

export const WEIGHT_LABELS: Record<number, string> = {
  100: '100 極細',
  200: '200 特細',
  300: '300 細',
  400: '400 標準',
  500: '500 中等',
  600: '600 半粗',
  700: '700 粗',
  800: '800 特粗',
  900: '900 極粗',
};

const ALL_WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

export interface FontPickerProps {
  value: FontValue;
  onChange: (value: FontValue) => void;
  /** 清單預覽用的文字 */
  previewText?: string;
  /**
   * 「從清單選」（電腦字型清單對話框）的預設樣張；預設 LOCAL_FONT_SAMPLE（一律含「永」字與英數，
   * 不沿用 previewText）。
   */
  localSampleText?: string;
  /** 只列出這些文字的字型（預設全部） */
  scripts?: readonly FontScript[];
  /** 允許電腦字型（預設 true） */
  allowLocal?: boolean;
  /** 允許上傳字型（預設 true） */
  allowUpload?: boolean;
  /** 顯示字重選單（預設 true） */
  showWeight?: boolean;
  /**
   * canvas（預設）：畫 canvas 用，三種來源都可以，字重選單列出字型實有的字重。
   * css：產生 OBS 自訂 CSS 用。沒有「上傳字型」（OBS 的 CSS 拿不到使用者的檔案）；字重選單固定 400～900 六級，
   * 字型沒有該字重時輸出最接近的（會在下方註明）；電腦字型分頁列出常見的內建字型、手動輸入名稱，
   * 並可「從清單選」（LocalFontDialog）。
   */
  mode?: 'canvas' | 'css';
  /** 自訂字重選單的選項（css 模式預設 400～900） */
  weights?: readonly number[];
  /** css 模式選了電腦字型時，下方的提醒（預設提醒在跑 OBS 的電腦安裝；false 不顯示） */
  localFontNote?: ReactNode | false;
  /**
   * 加一個「沿用頁面字型」的選項（不指定字型，沿用頁面原本的字型；例如 Discord Streamkit 的名字）。
   * 選了之後值是 `{ source: 'local', family: '', weight }`；family 空白時欄位顯示這個名稱。
   * `true` 用預設文字，也可以給 `{ label, description }`；`badge` 是欄位右邊的小標（預設「頁面」）。
   */
  inherit?: boolean | { label?: string; description?: string; badge?: string };
  /**
   * 工具自己的電腦字型組（foreground-frame 移植時新增，不給時行為不變）：canvas 模式的「電腦字型」分頁改成
   * 列出這些字型組＋手動輸入＋「從清單選」（LocalFontDialog）；值是 `{ source: 'local', family }`，
   * 欄位顯示字型組的名稱、以 `stack` 預覽。css 模式給了就取代內建的常見字型清單。
   */
  localPresets?: readonly LocalFontPreset[];
  /** 有 localPresets 時，電腦字型分頁手動輸入下方的說明 */
  localTabNote?: ReactNode;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
}

/** 這個值可以選的字重 */
export function availableWeights(value: Pick<FontValue, 'source' | 'family'>): readonly number[] {
  if (value.source === 'google') return findGoogleFont(value.family)?.weights ?? [400];
  if (value.source === 'upload' && findSiteFont(value.family)) return [400];
  return ALL_WEIGHTS;
}

const SOURCE_LABEL: Record<FontValue['source'], string> = {
  google: 'Google',
  local: '電腦',
  upload: '上傳',
};

const INHERIT_LABEL = '沿用頁面字型';
const INHERIT_DESCRIPTION = '不指定字型，沿用頁面原本的字型。';

/** 字型值是不是「沿用頁面字型」（family 空白） */
export const isInheritFont = (value: Pick<FontValue, 'family'>): boolean => !value.family.trim();

function PreviewRow({
  family,
  label,
  text,
  children,
}: {
  family: string;
  label: string;
  text: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [alias, setAlias] = useState<string | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        loadPreviewFont(family, `${label}${text}`).then((a) => {
          if (!cancelled) setAlias(a);
        });
      }
    });
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, [family, label, text]);
  return (
    <span
      ref={ref}
      className="flex min-w-0 flex-col"
      style={alias ? { fontFamily: `"${alias}", var(--font-ui)` } : undefined}
    >
      <span className="truncate text-base text-fg">{label}</span>
      <span className="truncate text-sm text-muted">{text}</span>
      {children}
    </span>
  );
}

function OptionList<T extends string>({
  name,
  label,
  items,
  selected,
  onSelect,
  render,
  empty,
}: {
  name: string;
  label: string;
  items: readonly T[];
  selected: string | null;
  onSelect: (item: T) => void;
  render: (item: T) => ReactNode;
  empty?: ReactNode;
}) {
  if (!items.length)
    return <p className="m-0 py-6 text-center text-sm text-muted">{empty ?? '沒有符合的字型'}</p>;
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex max-h-[45dvh] flex-col gap-1 overflow-y-auto pr-1"
    >
      {items.map((item) => (
        <label
          key={item}
          className={cn(
            'flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 transition-colors hover:bg-surface-2',
            selected === item ? 'border-accent bg-accent-soft' : 'border-transparent',
          )}
        >
          <input
            type="radio"
            name={name}
            value={item}
            checked={selected === item}
            onChange={() => onSelect(item)}
            className="size-4 shrink-0 accent-(--accent)"
          />
          {render(item)}
        </label>
      ))}
    </div>
  );
}

function GoogleTab({
  value,
  onPick,
  previewText,
  scripts,
}: {
  value: FontValue;
  onPick: (family: string) => void;
  previewText: string;
  scripts?: readonly FontScript[];
}) {
  const [q, setQ] = useState('');
  const [script, setScript] = useState<'all' | FontScript>('all');
  const name = useId();
  const pool = useMemo(
    () => GOOGLE_FONTS.filter((f) => !scripts || f.scripts.some((s) => scripts.includes(s))),
    [scripts],
  );
  const scriptOptions = useMemo(() => {
    const present = (['tc', 'jp', 'kr', 'latin'] as const).filter((s) =>
      pool.some((f) => f.scripts.includes(s)),
    );
    return [
      { value: 'all' as const, label: '全部' },
      ...present.map((s) => ({ value: s, label: SCRIPT_LABELS[s] })),
    ];
  }, [pool]);
  const list = pool.filter((f) => {
    if (script !== 'all' && !f.scripts.includes(script)) return false;
    const k = q.trim().toLowerCase();
    return !k || f.family.toLowerCase().includes(k) || f.label.toLowerCase().includes(k);
  });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-40 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted"
          />
          <TextInput
            aria-label="搜尋字型"
            placeholder="搜尋字型名稱"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-8"
          />
        </div>
        {scriptOptions.length > 2 ? (
          <Segmented
            aria-label="文字種類"
            value={script}
            onValueChange={setScript}
            options={scriptOptions}
            size="sm"
          />
        ) : null}
      </div>
      <OptionList
        name={name}
        label="Google 字型"
        items={list.map((f) => f.family)}
        selected={value.source === 'google' ? value.family : null}
        onSelect={onPick}
        render={(family) => {
          const f = findGoogleFont(family)!;
          return (
            <PreviewRow family={family} label={f.label} text={previewText}>
              <span className="mt-0.5 text-xs text-muted" style={{ fontFamily: 'var(--font-ui)' }}>
                {CATEGORY_LABELS[f.category]}・{f.scripts.map((s) => SCRIPT_LABELS[s]).join('、')}・
                {f.weights.length > 1 ? `${f.weights.length} 種字重` : '單一字重'}
              </span>
            </PreviewRow>
          );
        }}
      />
    </div>
  );
}

function LocalTab({
  value,
  onPick,
  previewText,
}: {
  value: FontValue;
  onPick: (family: string) => void;
  previewText: string;
}) {
  const supported = canQueryLocalFonts();
  const [families, setFamilies] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [manual, setManual] = useState(value.source === 'local' ? value.family : '');
  const [check, setCheck] = useState<boolean | null>(null);
  const name = useId();
  const list = (families ?? []).filter(
    (f) => !q.trim() || f.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <div className="flex flex-col gap-3">
      {supported ? (
        families ? (
          <>
            <TextInput
              aria-label="搜尋電腦字型"
              placeholder="搜尋字型名稱"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <OptionList
              name={name}
              label="電腦字型"
              items={list}
              selected={value.source === 'local' ? value.family : null}
              onSelect={onPick}
              render={(family) => (
                <span
                  className="flex min-w-0 flex-col"
                  style={{ fontFamily: fontFamilyCss(family) }}
                >
                  <span className="truncate text-base text-fg">{family}</span>
                  <span className="truncate text-sm text-muted">{previewText}</span>
                </span>
              )}
            />
          </>
        ) : (
          <div className="flex flex-col items-start gap-2">
            <p className="m-0 text-sm text-muted">瀏覽器會詢問是否允許讀取電腦上的字型清單。</p>
            <Button
              icon={<HardDrive />}
              onClick={async () => {
                setError(null);
                try {
                  setFamilies(await queryLocalFamilies());
                } catch (e) {
                  setError(
                    e instanceof Error && e.name !== 'SecurityError'
                      ? e.message
                      : '沒有取得權限，請改用下方的手動輸入。',
                  );
                }
              }}
            >
              列出電腦上的字型
            </Button>
          </div>
        )
      ) : (
        <p className="m-0 text-sm text-muted">
          這個瀏覽器無法列出電腦上的字型（Chrome、Edge 可以），請直接輸入字型名稱。
        </p>
      )}
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <form
        className="flex flex-col gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          const fam = manual.trim();
          if (!fam) return;
          setCheck(isLocalFontAvailable(fam));
          onPick(fam);
        }}
      >
        <label htmlFor={`${name}-manual`} className="text-sm font-medium">
          手動輸入字型名稱
        </label>
        <div className="flex gap-2">
          <TextInput
            id={`${name}-manual`}
            placeholder="例如：微軟正黑體、PingFang TC"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
          />
          <Button type="submit" variant="primary">
            套用
          </Button>
        </div>
        {check !== null ? (
          <p role="status" className={cn('m-0 text-xs', check ? 'text-success' : 'text-warning')}>
            {check ? '找到這個字型。' : '這台電腦似乎沒有這個字型，會改用備用字型顯示。'}
          </p>
        ) : null}
      </form>
    </div>
  );
}

/** 依名稱找工具給的電腦字型組（不分大小寫） */
export function findLocalPreset(
  presets: readonly LocalFontPreset[] | undefined,
  family: string,
): LocalFontPreset | undefined {
  const k = family.trim().toLowerCase();
  if (!presets || !k) return undefined;
  return presets.find((p) => p.family.toLowerCase() === k || p.label.toLowerCase() === k);
}

/**
 * 電腦字型分頁（css 模式，或 canvas 模式有給 localPresets 時）：常見內建字型（或工具給的字型組）、手動輸入、從清單選。
 * presets 不給時列 SYSTEM_FONTS（css 模式原本的行為）。
 */
function CssLocalTab({
  value,
  onPick,
  previewText,
  sampleText,
  presets,
  note,
}: {
  value: FontValue;
  onPick: (family: string) => void;
  previewText: string;
  /** 「從清單選」對話框的預設樣張 */
  sampleText: string;
  presets?: readonly LocalFontPreset[];
  /** 手動輸入下方的說明（預設 OBS 的安裝提醒） */
  note?: ReactNode;
}) {
  const options: readonly LocalFontPreset[] =
    presets ??
    SYSTEM_FONTS.map((f) => ({
      family: f.family,
      label: f.label,
      note: f.note,
      stack: fontFamilyCss(f.family),
    }));
  const match = (fam: string): LocalFontPreset | undefined => {
    if (presets) return findLocalPreset(presets, fam);
    const sys = findSystemFont(fam);
    return sys ? options.find((o) => o.family === sys.family) : undefined;
  };
  const [manual, setManual] = useState(
    value.source === 'local' && !match(value.family) ? value.family : '',
  );
  const [listOpen, setListOpen] = useState(false);
  const name = useId();
  const selected = value.source === 'local' ? value.family : null;
  const sysSelected = selected ? (match(selected)?.family ?? null) : null;
  return (
    <div className="flex flex-col gap-3">
      <OptionList
        name={name}
        label="常見的電腦字型"
        items={options.map((f) => f.family)}
        selected={sysSelected}
        onSelect={onPick}
        render={(family) => {
          const f = options.find((o) => o.family === family)!;
          return (
            <span
              className="flex min-w-0 flex-col"
              style={{ fontFamily: f.stack ?? fontFamilyCss(f.family) }}
            >
              <span className="truncate text-base text-fg">{f.label}</span>
              <span className="truncate text-sm text-muted">{previewText}</span>
              {f.note ? (
                <span
                  className="mt-0.5 text-xs text-muted"
                  style={{ fontFamily: 'var(--font-ui)' }}
                >
                  {f.note}
                </span>
              ) : null}
            </span>
          );
        }}
      />
      <form
        className="flex flex-col gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          const fam = manual.replace(/\s+/g, ' ').trim();
          if (fam) onPick(fam);
        }}
      >
        <label htmlFor={`${name}-manual`} className="text-sm font-medium">
          手動輸入電腦字型名稱
        </label>
        <div className="flex flex-wrap gap-2">
          <TextInput
            id={`${name}-manual`}
            placeholder="例如：jf open 粉圓 2.1、源樣黑體"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            className="min-w-40 flex-1"
          />
          <Button type="submit" variant="primary">
            套用
          </Button>
          {canQueryLocalFonts() ? (
            <Button icon={<ListFilter />} onClick={() => setListOpen(true)}>
              從清單選
            </Button>
          ) : null}
        </div>
        <p className="m-0 text-xs text-muted">
          {note ?? '只有跑 OBS 的電腦也裝了這套字型才會生效；字型沒有漢字時，漢字會退回一般黑體。'}
        </p>
      </form>
      <LocalFontDialog
        open={listOpen}
        onOpenChange={setListOpen}
        value={selected ?? ''}
        sampleText={sampleText}
        onPick={(fam) => {
          setManual(fam);
          onPick(fam);
        }}
      />
    </div>
  );
}

function UploadTab({
  value,
  onPick,
  previewText,
}: {
  value: FontValue;
  onPick: (family: string) => void;
  previewText: string;
}) {
  const [fonts, setFonts] = useState<UploadedFont[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const name = useId();
  useEffect(() => {
    registerUploadedFonts()
      .then(setFonts)
      .catch(() => setFonts([]));
  }, []);
  return (
    <div className="flex flex-col gap-3">
      <FileDrop
        accept={FONT_FILE_ACCEPT}
        multiple
        paste="off"
        icon={<Upload />}
        label="把字型檔拖到這裡"
        hint="TTF、OTF、WOFF、WOFF2；只存在這個瀏覽器裡"
        onReject={(files) => setError(`不是字型檔：${files.map((f) => f.name).join('、')}`)}
        onFiles={async (files) => {
          setError(null);
          setBusy(true);
          let last: UploadedFont | null = null;
          for (const f of files) {
            try {
              last = await uploadFont(f);
            } catch (e) {
              setError(e instanceof Error ? e.message : String(e));
            }
          }
          setFonts(await listUploadedFonts());
          setBusy(false);
          if (last) onPick(last.family);
        }}
      />
      {busy ? (
        <p role="status" className="m-0 text-sm text-muted">
          正在讀取字型…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
      {fonts === null ? null : fonts.length ? (
        <div role="radiogroup" aria-label="上傳的字型" className="flex flex-col gap-1">
          {fonts.map((f) => (
            <div
              key={f.id}
              className={cn(
                'flex items-center gap-2 rounded-md border px-3 py-2',
                value.source === 'upload' && value.family === f.family
                  ? 'border-accent bg-accent-soft'
                  : 'border-border',
              )}
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="radio"
                  name={name}
                  checked={value.source === 'upload' && value.family === f.family}
                  onChange={() => onPick(f.family)}
                  className="size-4 shrink-0 accent-(--accent)"
                />
                <span
                  className="flex min-w-0 flex-col"
                  style={{ fontFamily: fontFamilyCss(f.family) }}
                >
                  <span className="truncate text-base">{f.family}</span>
                  <span className="truncate text-sm text-muted">{previewText}</span>
                  <span className="text-xs text-muted" style={{ fontFamily: 'var(--font-ui)' }}>
                    {f.fileName}・{formatBytes(f.size)}
                  </span>
                </span>
              </label>
              <IconButton
                label={`刪除「${f.family}」`}
                icon={<Trash2 />}
                size="sm"
                onClick={async () => {
                  await removeUploadedFont(f.id);
                  setFonts(await listUploadedFonts());
                }}
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="m-0 text-sm text-muted">還沒有上傳任何字型。</p>
      )}
    </div>
  );
}

/** 本站附帶的字型：打開分頁才下載字型檔來預覽（檔案大的只下載樣張用的小檔） */
function SiteTab({
  value,
  onPick,
  previewText,
}: {
  value: FontValue;
  onPick: (family: string) => void;
  previewText: string;
}) {
  const name = useId();
  const fonts = Object.values(SITE_FONTS);
  const [aliases, setAliases] = useState<Partial<Record<SiteFontId, string>>>({});
  useEffect(() => {
    let alive = true;
    void import('@/core/fonts/bundled').then(({ loadBundledPreview }) => {
      for (const f of Object.values(SITE_FONTS))
        void loadBundledPreview(f.id).then((alias) => {
          if (alive) setAliases((a) => ({ ...a, [f.id]: alias }));
        });
    });
    return () => {
      alive = false;
    };
  }, []);
  return (
    <OptionList
      name={name}
      label="本站字型"
      items={fonts.map((f) => f.family)}
      selected={value.source === 'upload' ? value.family : null}
      onSelect={onPick}
      render={(family) => {
        const f = findSiteFont(family)!;
        /* 只有英數的字型：樣張沒有英數時換一句，不然看不出是這套字型 */
        const sample =
          f.sample ??
          (f.latinOnly && !/[A-Za-z0-9]/.test(previewText)
            ? f.bigSample
              ? 'ABC abc 0123'
              : 'ABCDE abcde 0123456789'
            : previewText);
        return (
          <span
            className="flex min-w-0 flex-col"
            style={{ fontFamily: fontFamilyCss(aliases[f.id] ?? family) }}
          >
            <span
              className="truncate text-base text-fg"
              style={f.unreadable ? { fontFamily: 'var(--font-ui)' } : undefined}
            >
              {f.label} {f.family}
            </span>
            <span
              className={f.bigSample ? 'truncate text-3xl text-fg' : 'truncate text-sm text-muted'}
            >
              {sample}
            </span>
            <span className="mt-0.5 text-xs text-muted" style={{ fontFamily: 'var(--font-ui)' }}>
              {f.note}
            </span>
          </span>
        );
      }}
    />
  );
}

/** 字型的顯示名稱 */
const fontLabel = ({ source, family }: RecentFont): string =>
  (source === 'google'
    ? findGoogleFont(family)?.label
    : source === 'upload'
      ? findSiteFont(family)?.label
      : findSystemFont(family)?.label) ?? family;

/** 所有工具共用的「最近用過的字型」（@/core/mine）：這裡不能用的來源、不在清單裡的字型不列 */
function RecentFonts({
  value,
  fonts,
  labelOf,
  onPick,
}: {
  value: FontValue;
  fonts: readonly RecentFont[];
  labelOf: (f: RecentFont) => string;
  onPick: (f: RecentFont) => void;
}) {
  /* 上傳過的字型要先登記，名字才會用那套字型顯示 */
  const uploaded = fonts.some((f) => f.source === 'upload');
  useEffect(() => {
    if (uploaded) void registerUploadedFonts().catch(() => {});
  }, [uploaded]);
  useEffect(() => {
    for (const f of fonts) if (f.source === 'google') void ensureFont(f.family, 400, labelOf(f));
  }, [fonts, labelOf]);
  return (
    <div className="mb-3 flex min-w-0 flex-col gap-1.5">
      <h3 className="m-0 text-xs font-semibold text-muted">最近用過</h3>
      <div className="flex flex-wrap gap-1.5">
        {fonts.map((f) => {
          const on = f.source === value.source && f.family === value.family;
          return (
            <Button
              key={`${f.source}:${f.family}`}
              size="sm"
              pressed={on}
              onClick={() => onPick(f)}
              className="max-w-52"
            >
              <span className="truncate" style={{ fontFamily: fontFamilyCss(f.family) }}>
                {labelOf(f)}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export function FontPicker({
  value,
  onChange,
  previewText = '天地玄黃 宇宙洪荒 TRPG 123',
  localSampleText = LOCAL_FONT_SAMPLE,
  scripts,
  allowLocal = true,
  allowUpload,
  showWeight = true,
  mode = 'canvas',
  weights: weightOptions,
  localFontNote,
  inherit,
  localPresets,
  localTabNote,
  disabled,
  className,
  ...rest
}: FontPickerProps) {
  const field = useFieldControl(rest);
  const [open, setOpen] = useState(false);
  /* 打開對話框時的字型：關掉時換了才記進「最近用過」 */
  const opened = useRef(value.family);
  const valueId = useId();
  const site = value.source === 'upload' ? findSiteFont(value.family) : undefined;
  const homeTab = site ? 'site' : value.source;
  const [tab, setTab] = useState<FontValue['source'] | 'site'>(homeTab);
  const css = mode === 'css';
  const uploadAllowed = allowUpload ?? !css;
  const weights = weightOptions ?? (css ? CSS_WEIGHT_CHOICES : availableWeights(value));
  const inheritOpt = inherit ? (typeof inherit === 'object' ? inherit : {}) : null;
  const inheritLabel = inheritOpt?.label ?? INHERIT_LABEL;
  const inherited = !!inheritOpt && isInheritFont(value);
  const preset = value.source === 'local' ? findLocalPreset(localPresets, value.family) : undefined;
  const display = inherited
    ? inheritLabel
    : value.source === 'google'
      ? (findGoogleFont(value.family)?.label ?? value.family)
      : (site?.label ?? preset?.label ?? findSystemFont(value.family)?.label ?? value.family);
  const sourceLabel = site ? '本站' : SOURCE_LABEL[value.source];
  /* css 模式：實際輸出的字重（字型沒有選的字重時換成最接近的） */
  const resolved = css ? resolveFontWeight(value, value.weight) : value.weight;

  /* 本站字型選了才下載：下載中、下載不了要說，不然會以為選了沒有用 */
  const siteId = site?.id;
  const [siteLoad, setSiteLoad] = useState<{ id?: SiteFontId; state: 'busy' | 'failed' }>();
  useEffect(() => {
    if (!value.family.trim()) return;
    let live = true;
    /* 很快就好的（已經下載過）不閃一下 */
    const timer = siteId && setTimeout(() => setSiteLoad({ id: siteId, state: 'busy' }), 400);
    void ensureFont(value.family, resolved, display).then((ok) => {
      clearTimeout(timer);
      if (live) setSiteLoad(siteId && !ok ? { id: siteId, state: 'failed' } : undefined);
    });
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [value.family, resolved, display, siteId]);
  const siteNote =
    siteId && siteLoad?.id === siteId
      ? siteLoad.state === 'busy'
        ? `正在下載「${display}」，好了會自動換上。`
        : `「${display}」下載不了，先用備用字型。`
      : null;

  const recentAll = useRecentFonts();
  const recent = useMemo(
    () =>
      recentAll.filter((f) => {
        if (f.source === 'google') {
          const g = findGoogleFont(f.family);
          return !!g && (!scripts || g.scripts.some((s) => scripts.includes(s)));
        }
        return f.source === 'local' ? allowLocal : uploadAllowed;
      }),
    [recentAll, scripts, allowLocal, uploadAllowed],
  );

  const pick = (source: FontValue['source']) => (family: string) => {
    if (css) return onChange({ source, family, weight: value.weight });
    const ws = availableWeights({ source, family });
    onChange({ source, family, weight: nearestWeight(ws, value.weight) });
  };

  const tabs = [
    {
      value: 'google' as const,
      label: 'Google 字型',
      icon: <Type />,
      content: (
        <GoogleTab
          value={value}
          onPick={pick('google')}
          previewText={previewText}
          scripts={scripts}
        />
      ),
    },
    ...(uploadAllowed
      ? [
          {
            value: 'site' as const,
            label: '本站字型',
            icon: <Package />,
            content: <SiteTab value={value} onPick={pick('upload')} previewText={previewText} />,
          },
        ]
      : []),
    ...(allowLocal
      ? [
          {
            value: 'local' as const,
            label: '電腦字型',
            icon: <HardDrive />,
            content:
              css || localPresets ? (
                <CssLocalTab
                  value={value}
                  onPick={pick('local')}
                  previewText={previewText}
                  sampleText={localSampleText}
                  presets={localPresets}
                  note={
                    localPresets
                      ? (localTabNote ?? '電腦上沒有這套字型時，會改用備用字型顯示。')
                      : undefined
                  }
                />
              ) : (
                <LocalTab value={value} onPick={pick('local')} previewText={previewText} />
              ),
          },
        ]
      : []),
    ...(uploadAllowed
      ? [
          {
            value: 'upload' as const,
            label: '上傳字型',
            icon: <Upload />,
            content: <UploadTab value={value} onPick={pick('upload')} previewText={previewText} />,
          },
        ]
      : []),
  ];

  const note =
    css && value.source === 'local' && !inherited && localFontNote !== false
      ? (localFontNote ?? '跑 OBS 的電腦也要安裝這套字型。')
      : null;
  const weightNote =
    css && showWeight && !inherited && resolved !== value.weight
      ? `這套字型沒有 ${value.weight}，實際使用 ${resolved}。`
      : null;

  const picker = (
    <div className="flex w-full min-w-0 gap-2">
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) {
            setTab(homeTab);
            opened.current = value.family;
          } else if (value.family.trim() && value.family !== opened.current)
            rememberFont({ source: value.source, family: value.family });
        }}
        title="選擇字型"
        description={inherited ? `目前：${display}` : `目前：${display}（${sourceLabel}）`}
        size="md"
        trigger={
          <button
            type="button"
            id={field.id}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-label={rest['aria-label'] ? `${rest['aria-label']}：${display}` : undefined}
            aria-labelledby={
              rest['aria-label']
                ? undefined
                : field['aria-labelledby']
                  ? `${field['aria-labelledby']} ${valueId}`
                  : undefined
            }
            aria-describedby={field['aria-describedby']}
            className="flex h-8 min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-border-strong bg-input px-2.5 text-left text-sm text-fg hover:bg-surface-3 disabled:opacity-50"
          >
            <span
              id={valueId}
              className="truncate"
              style={
                inherited || site?.unreadable
                  ? undefined
                  : {
                      fontFamily: preset?.stack ?? fontFamilyCss(value.family),
                      fontWeight: value.weight,
                    }
              }
            >
              {display}
            </span>
            <span
              aria-hidden
              className="shrink-0 rounded-sm bg-surface-3 px-1.5 text-xs text-muted"
            >
              {inherited ? (inheritOpt?.badge ?? '頁面') : sourceLabel}
            </span>
          </button>
        }
        footer={<DialogClose variant="primary">完成</DialogClose>}
      >
        {inheritOpt ? (
          <button
            type="button"
            aria-pressed={inherited}
            onClick={() => {
              onChange({ source: 'local', family: '', weight: value.weight });
              setOpen(false);
            }}
            className={cn(
              'mb-3 flex w-full flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left hover:bg-surface-3',
              inherited ? 'border-accent bg-accent-soft' : 'border-border bg-surface-2',
            )}
          >
            <span className="text-sm font-medium text-fg">{inheritLabel}</span>
            <span className="text-xs text-muted">
              {inheritOpt.description ?? INHERIT_DESCRIPTION}
            </span>
          </button>
        ) : null}
        {recent.length ? (
          <RecentFonts
            value={value}
            fonts={recent}
            labelOf={fontLabel}
            onPick={(f) => pick(f.source)(f.family)}
          />
        ) : null}
        <Tabs aria-label="字型來源" items={tabs} value={tab} onValueChange={setTab} />
      </Dialog>
      {showWeight ? (
        <Select
          aria-label="字重"
          value={String(nearestWeight(weights, value.weight))}
          onValueChange={(w) => onChange({ ...value, weight: Number(w) })}
          options={weights.map((w) => ({ value: String(w), label: WEIGHT_LABELS[w] ?? String(w) }))}
          disabled={disabled || weights.length < 2}
          className="w-28 shrink-0"
        />
      ) : null}
    </div>
  );
  /* 一律包一層（註記出現或消失時，對話框不會被重新掛載） */
  return (
    <div className={cn('flex w-full min-w-0 flex-col gap-1', className)}>
      {picker}
      {weightNote ? <p className="m-0 text-xs text-muted">{weightNote}</p> : null}
      {note ? <p className="m-0 text-xs text-warning">{note}</p> : null}
      {siteNote ? (
        <p role="status" className="m-0 text-xs text-muted">
          {siteNote}
        </p>
      ) : null}
    </div>
  );
}
