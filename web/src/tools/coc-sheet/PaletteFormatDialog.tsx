/**
 * 整形聊天面板（2026-12-10，規格 F89～F96）：貼上いあきゃら（或本站 6 版角色卡）的全技能聊天面板 → 預覽分段後的結果 → 複製。
 * 不改角色卡；選項（開關、語言、段落標題）記在瀏覽器（預覽的設定，和預設不同時才寫），貼上的內容、MA／武道、武器只在這次開啟時有效。
 * 這個檔（連同 paletteFormat.ts、paletteStrings.ts）在按下「整形聊天面板…」時才載入（PaletteFormatEntry.tsx 的 import()，D44）。
 */
import { ClipboardCopy, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { create } from 'zustand';
import { jsonRepairNote, serializeCharacterClipboard } from '@/ccfolia';
import { copyText } from '@/core/files';
import {
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  Field,
  IconButton,
  Notice,
  Segmented,
  Select,
  TextArea,
  TextInput,
  TextOutputPanel,
  useToast,
} from '@/ui';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import { nid, type Sheet } from './model';
import { ccfoliaData, SHEET_JSON_FIELDS } from './output';
import {
  arrangePalette,
  DEFAULT_FORMAT_OPTIONS,
  type MartialSetting,
  martialValue,
  PALETTE_SECTIONS,
  type PaletteFormatOptions,
  type PaletteWarning,
  type PaletteWeapon,
  readPalette,
  resolveMartial,
  sanitizeFormatOptions,
  sourceFromText,
} from './paletteFormat';
import { PF as P, PALETTE_TEXT } from './paletteStrings';
import { useView } from './store';
import { S } from './strings';

const NONE = '__none__';

/** 這次開啟時的內容（不存檔） */
interface Session {
  source: 'paste' | 'sheet';
  text: string;
  martial: MartialSetting;
  weapons: PaletteWeapon[];
}
const useSession = create<Session>(() => ({
  source: 'paste',
  text: '',
  martial: { mode: 'auto', value: null },
  weapons: [],
}));

const sameOptions = (a: PaletteFormatOptions, b: PaletteFormatOptions) =>
  JSON.stringify(a) === JSON.stringify(b);

/** 改選項：和預設相同時拿掉欄位（預覽的存檔和沒用過時相同） */
function setOptions(next: PaletteFormatOptions) {
  const clean = sanitizeFormatOptions(next);
  useView.getState().patch({
    paletteFormat: sameOptions(clean, sanitizeFormatOptions(null)) ? undefined : clean,
  });
}

function updateWeapon(id: string, patch: Partial<PaletteWeapon>) {
  useSession.setState((s) => ({
    weapons: s.weapons.map((w) => (w.id === id ? { ...w, ...patch } : w)),
  }));
}

function warningText(w: PaletteWarning): string {
  const W = P.warnings;
  switch (w.kind) {
    case 'noChecks':
      return W.noChecks;
    case 'edition7':
      return W.edition7;
    case 'noBase':
      return W.noBase(w.names.join('、'));
    case 'unresolved':
      return W.unresolved(w.names.join('、'));
    case 'duplicate':
      return W.duplicate(w.names.join('、'));
    case 'dbUnknown':
      return W.dbUnknown;
    case 'martialLow':
      return W.martialLow;
    case 'martialNoTarget':
      return W.martialNoTarget;
    case 'other':
      return W.other(w.count);
    case 'capped':
      return W.capped(w.count);
    case 'toggled':
      return W.toggled(w.count);
  }
}

const TOGGLES = [
  'pinCommon',
  'changedOnly',
  'cap99',
  'read',
  'sanLoss',
  'sanGain',
  'indefinite',
  'hpLoss',
  'hpGain',
  'opposed',
] as const;

function Body({ sheet }: { sheet: Sheet }) {
  const toast = useToast();
  const session = useSession();
  const stored = useView((v) => v.data.paletteFormat);
  const options = useMemo(() => sanitizeFormatOptions(stored), [stored]);
  const six = sheet.edition === 6;
  const source = session.source === 'sheet' && six ? 'sheet' : 'paste';
  /* 很長的聊天面板：打字時貼上欄先更新，整形與結果晚一步（不卡住輸入） */
  const text = useDeferredValue(session.text);

  /* 來源 → 讀 → 整形 */
  const input = useMemo(() => {
    if (source === 'sheet') {
      const d = ccfoliaData(sheet);
      return {
        src: { commands: d.commands ?? '', params: d.params, status: d.status },
        json: null,
      };
    }
    if (!text.trim()) return null;
    const src = sourceFromText(text);
    return src ? { src, json: src.json, repairs: src.repairs } : 'bad';
  }, [source, sheet, text]);
  const parsed = useMemo(() => (input && input !== 'bad' ? readPalette(input.src) : null), [input]);
  const result = useMemo(
    () => (parsed ? arrangePalette(parsed, options, session.martial, session.weapons) : null),
    [parsed, options, session.martial, session.weapons],
  );
  const lang = result?.lang ?? (options.lang === 'auto' ? 'zh' : options.lang);
  const T = PALETTE_TEXT[lang];

  const set = (patch: Partial<PaletteFormatOptions>) => setOptions({ ...options, ...patch });

  /* MA／武道的技能值：空白時顯示聊天面板裡的值 */
  const autoMode = parsed
    ? resolveMartial(parsed, { mode: session.martial.mode, value: null })
    : 'none';
  const autoValue = parsed
    ? martialValue(parsed, autoMode === 'none' ? 'ma' : autoMode, { mode: autoMode, value: null })
    : null;

  const skillOptions = useMemo(() => {
    const list = parsed?.skills ?? [];
    /* 戰鬥技能在前 */
    const sorted = [...list].sort(
      (a, b) => Number(a.category !== 'combat') - Number(b.category !== 'combat'),
    );
    return [
      { value: NONE, label: P.weaponSkillNone },
      ...sorted.map((s) => ({
        value: s.id,
        label: s.value === null ? s.name : `${s.name}（${s.value}）`,
      })),
    ];
  }, [parsed]);

  const copyJson = async () => {
    if (!result) return;
    let text: string | null = null;
    if (source === 'sheet')
      text = serializeCharacterClipboard(
        { ...ccfoliaData(sheet), commands: result.text },
        { fields: SHEET_JSON_FIELDS },
      );
    else if (input && input !== 'bad' && input.json) {
      const j = input.json as { data: Record<string, unknown> };
      text = JSON.stringify({ ...j, data: { ...j.data, commands: result.text } }, null, 2);
    }
    if (text === null) return;
    const ok = await copyText(text);
    toast(
      ok
        ? { title: P.copyJsonDone, description: S.output.copiedHint, tone: 'success' }
        : { title: S.output.copyFailed, description: S.output.copyFailedHint, tone: 'danger' },
    );
  };
  const canCopyJson = !!result && (source === 'sheet' || (input !== 'bad' && !!input?.json));

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      {/* 窄畫面由上而下：來源與貼上 → 結果 → 選項；寬畫面左邊來源與選項、右邊結果 */}
      <div className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-1">
        <Field label={P.source} hint={six ? undefined : P.sourceSheet7}>
          <Segmented<'paste' | 'sheet'>
            size="sm"
            value={source}
            onValueChange={(v) => useSession.setState({ source: v })}
            options={[
              { value: 'paste', label: P.sourcePaste },
              { value: 'sheet', label: P.sourceSheet, disabled: !six },
            ]}
          />
        </Field>
        {source === 'paste' ? (
          <Field
            label={P.paste}
            hint={P.pasteHint}
            error={input === 'bad' ? P.badJson : undefined}
            labelSuffix={
              session.text ? (
                <Button size="sm" variant="ghost" onClick={() => useSession.setState({ text: '' })}>
                  {P.clear}
                </Button>
              ) : null
            }
          >
            <TextArea
              rows={8}
              spellCheck={false}
              value={session.text}
              placeholder={P.pastePlaceholder}
              onChange={(e) => useSession.setState({ text: e.target.value })}
              className="font-mono text-xs"
            />
          </Field>
        ) : null}
        {source === 'paste' && input && input !== 'bad' && 'repairs' in input && input.repairs ? (
          <Notice tone="warning">
            <span data-testid="palette-repaired">{jsonRepairNote(input.repairs)}</span>
          </Notice>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {result?.warnings.length ? (
          <Notice tone="warning">
            <ul className="m-0 flex list-disc flex-col gap-1 pl-4" data-testid="palette-warnings">
              {result.warnings.map((w) => (
                <li key={w.kind}>{warningText(w)}</li>
              ))}
            </ul>
          </Notice>
        ) : null}
        <TextOutputPanel
          text={result?.text ?? ''}
          title={P.output}
          copyLabel={P.copy}
          messages={{
            copied: P.copied,
            failed: S.output.copyFailed,
            failedHint: S.output.copyFailedHint,
          }}
          placeholder={P.outputPlaceholder}
          hint={P.outputHint}
          font="mono"
          /* 很長時輸出欄自己捲（不然窄畫面的選項會在一百多行之後） */
          className="[&_textarea]:max-h-[min(60dvh,36rem)] [&_textarea]:overflow-y-auto!"
        />
        {canCopyJson ? (
          <div>
            <Button icon={<ClipboardCopy />} onClick={() => void copyJson()}>
              {P.copyJson}
            </Button>
          </div>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-2">
        <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
          <legend className="mb-1 p-0 text-sm font-semibold">{P.options}</legend>
          <div className="grid min-w-0 grid-cols-1 gap-x-3 gap-y-1.5 sm:grid-cols-2">
            {TOGGLES.map((k) => (
              <Checkbox
                key={k}
                checked={options[k]}
                onCheckedChange={(on) => set({ [k]: on })}
                label={P[k]}
              />
            ))}
          </div>
          <p className="m-0 text-xs text-muted">{P.optionsHint}</p>
          <Field label={P.lang} hint={P.langHint}>
            <Segmented<'auto' | 'zh' | 'ja'>
              size="sm"
              value={options.lang}
              onValueChange={(v) => set({ lang: v })}
              options={[
                {
                  value: 'auto',
                  label: P.langAuto(parsed?.lang === 'ja' ? P.langJa : P.langZh),
                },
                { value: 'zh', label: P.langZh },
                { value: 'ja', label: P.langJa },
              ]}
            />
          </Field>
        </fieldset>

        <div className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <Field label={P.martial} hint={P.martialHint}>
            <Select<MartialSetting['mode']>
              value={session.martial.mode}
              onValueChange={(mode) =>
                useSession.setState((s) => ({ martial: { ...s.martial, mode } }))
              }
              options={(['auto', 'none', 'ma', 'budoStand', 'budoGrapple'] as const).map((m) => ({
                value: m,
                label: P.martialModes[m],
              }))}
            />
          </Field>
          <Field label={P.martialValue} hint={P.martialValueHint}>
            <OptionalNumberInput
              value={session.martial.value}
              min={0}
              max={999}
              placeholder={autoValue === null ? undefined : String(autoValue)}
              fallback={autoValue}
              onChange={(value) =>
                useSession.setState((s) => ({ martial: { ...s.martial, value } }))
              }
            />
          </Field>
        </div>

        <fieldset
          className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
          data-testid="palette-weapons"
        >
          <legend className="mb-1 p-0 text-sm font-semibold">
            {P.weapons(session.weapons.length)}
          </legend>
          <p className="m-0 text-xs text-muted">{P.weaponsHint}</p>
          {session.weapons.map((w, i) => {
            const wName = w.name.trim() || P.weaponLabel(i + 1);
            const skillId =
              w.skillId && parsed?.skills.some((s) => s.id === w.skillId) ? w.skillId : NONE;
            return (
              <div
                key={w.id}
                className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-2"
                data-testid="palette-weapon"
              >
                <div className="grid min-w-0 grid-cols-1 items-start gap-3 sm:grid-cols-2">
                  <Field label={P.weaponName}>
                    <TextInput
                      aria-label={`${P.weaponName}（${P.weaponLabel(i + 1)}）`}
                      value={w.name}
                      placeholder={P.weaponNamePlaceholder}
                      onChange={(e) => updateWeapon(w.id, { name: e.target.value })}
                    />
                  </Field>
                  <Field label={P.weaponSkill}>
                    <Select
                      aria-label={`${P.weaponSkill}（${wName}）`}
                      value={skillId}
                      onValueChange={(v) => updateWeapon(w.id, { skillId: v === NONE ? null : v })}
                      options={skillOptions}
                    />
                  </Field>
                </div>
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,6rem)_auto] items-end gap-2">
                  <Field label={P.weaponDamage}>
                    <TextInput
                      aria-label={`${P.weaponDamage}（${wName}）`}
                      value={w.damage}
                      placeholder={P.weaponDamagePlaceholder}
                      onChange={(e) => updateWeapon(w.id, { damage: e.target.value })}
                    />
                  </Field>
                  <Field label={P.weaponMalfunction}>
                    <OptionalNumberInput
                      aria-label={`${P.weaponMalfunction}（${wName}）`}
                      value={w.malfunction}
                      min={1}
                      max={100}
                      onChange={(n) => updateWeapon(w.id, { malfunction: n })}
                    />
                  </Field>
                  <IconButton
                    label={P.removeWeapon(wName)}
                    icon={<Trash2 />}
                    onClick={() =>
                      useSession.setState((s) => ({
                        weapons: s.weapons.filter((x) => x.id !== w.id),
                      }))
                    }
                  />
                </div>
                <Checkbox
                  checked={w.db}
                  onCheckedChange={(db) => updateWeapon(w.id, { db })}
                  label={
                    <>
                      {P.weaponDb}
                      <span className="sr-only">（{wName}）</span>
                    </>
                  }
                />
              </div>
            );
          })}
          <div>
            <Button
              size="sm"
              icon={<Plus />}
              onClick={() =>
                useSession.setState((s) => ({
                  weapons: [
                    ...s.weapons,
                    {
                      id: nid('pw'),
                      name: '',
                      skillId: null,
                      damage: '',
                      db: false,
                      malfunction: null,
                    },
                  ],
                }))
              }
            >
              {P.addWeapon}
            </Button>
          </div>
        </fieldset>

        <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
          <legend className="mb-1 p-0 text-sm font-semibold">{P.titles}</legend>
          <p className="m-0 text-xs text-muted">{P.titlesHint}</p>
          <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
            {PALETTE_SECTIONS.map((id) => (
              <Field key={id} label={P.sectionNames[id]}>
                <TextInput
                  value={options.titles[id] ?? T.titles[id]}
                  onChange={(e) => {
                    const titles = { ...options.titles };
                    if (e.target.value === T.titles[id]) delete titles[id];
                    else titles[id] = e.target.value;
                    set({ titles });
                  }}
                />
              </Field>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw />}
              disabled={!Object.keys(options.titles).length}
              onClick={() => set({ titles: {} })}
            >
              {P.resetTitles}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw />}
              disabled={sameOptions(options, sanitizeFormatOptions(null))}
              onClick={() => setOptions(DEFAULT_FORMAT_OPTIONS)}
            >
              {P.resetOptions}
            </Button>
          </div>
        </fieldset>
      </div>
    </div>
  );
}

/** 對話框（受控；入口在輸出區的「整形聊天面板…」，關閉後焦點回到入口） */
export function PaletteFormatDialog({
  sheet,
  open,
  onOpenChange,
  returnFocus,
}: {
  sheet: Sheet;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocus: HTMLElement | null;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title={P.title}
      description={P.lead}
      footer={<DialogClose />}
      returnFocus={returnFocus}
    >
      {open ? <Body sheet={sheet} /> : null}
    </Dialog>
  );
}
