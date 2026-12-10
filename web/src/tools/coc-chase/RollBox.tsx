/**
 * 一個檢定的擲骰盒（規格 F50～F53、D3）：技能值、獎勵骰／懲罰骰、「面板內擲」、「複製指令」（CCFOLIA 的 `CC<=55 閃避`）、
 * 「外部的骰值」＋「填入」。兩種都走同一個判定、寫進日誌；調查員預設強調「填入」，NPC 強調「面板內擲」。
 */
import { ClipboardCopy, Dices } from 'lucide-react';
import { useId, useState } from 'react';
import { SUCCESS_LEVEL_LABELS } from '@/core/coc';
import { Button, NativeNumberInput, useToast } from '@/ui';
import { copyCommand } from './actions';
import type { ChaseData, Difficulty } from './model';
import { type CheckOutcome, ccCommand, runCheck } from './rolls';
import { doStep, useUi } from './store';
import { S } from './strings';

export interface RollBoxProps {
  /** 最近一次結果的建議用的鍵（同一個人、同一個檢定） */
  hintKey: string;
  who: string;
  pc: boolean;
  /** 檢定的名稱（例：閃避） */
  label: string;
  need: Difficulty | null;
  bonus: number;
  defaultTarget: number | null;
  /** 找不到技能值時的說明（例：用 DEX 的一半） */
  note?: string;
  disabled?: boolean;
  /** 在同一步復原裡接著做（例如簡易規則記下結果） */
  apply?: (d: ChaseData, r: CheckOutcome, target: number) => void;
  testId?: string;
}

const bonusText = (b: number) => (b > 0 ? `${b} 顆獎勵骰` : b < 0 ? `${-b} 顆懲罰骰` : '');

export function RollBox({
  hintKey,
  who,
  pc,
  label,
  need,
  bonus,
  defaultTarget,
  note,
  disabled,
  apply,
  testId,
}: RollBoxProps) {
  const toast = useToast();
  const uid = useId();
  const [target, setTarget] = useState(defaultTarget === null ? '' : String(defaultTarget));
  const [ext, setExt] = useState('');
  const [last, setLast] = useState<string | null>(null);
  const t = target.trim() === '' ? null : Math.max(0, Math.round(Number(target)));
  const ok = t !== null && Number.isFinite(t);
  const e = ext.trim() === '' ? null : Math.round(Number(ext));
  const extOk = e !== null && Number.isFinite(e) && e >= 1 && e <= 100;
  const cmd = ccCommand(ok ? (t as number) : 0, bonus, label, need ?? 'regular');

  const run = (value?: number) => {
    if (!ok) {
      toast({ title: S.toast.noTarget, tone: 'warning', replace: true });
      return;
    }
    const tv = t as number;
    const r = doStep((d) => {
      const out = runCheck(d, { who, label, target: tv, bonus, need, value });
      apply?.(d, out, tv);
      return out;
    });
    const pass = need === null ? null : r.pass;
    setLast(S.roll.result(r.value, SUCCESS_LEVEL_LABELS[r.level], pass));
    if (pass !== null) useUi.setState({ hint: { key: hintKey, pass } });
    if (value !== undefined) setExt('');
  };

  return (
    <div
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface-2 p-2"
      data-testid={testId}
    >
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-t`} className="text-xs text-muted">
            {S.roll.target}
          </label>
          <NativeNumberInput
            id={`${uid}-t`}
            size="sm"
            className="w-20"
            min={0}
            max={999}
            value={target}
            onChange={setTarget}
            disabled={disabled}
          />
        </div>
        {bonus ? <span className="pb-1.5 text-xs text-muted">{bonusText(bonus)}</span> : null}
        <Button
          size="sm"
          variant={pc ? 'secondary' : 'primary'}
          icon={<Dices />}
          disabled={disabled || !ok}
          onClick={() => run()}
          data-testid={testId ? `${testId}-roll` : undefined}
        >
          {S.roll.roll}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={<ClipboardCopy />}
          disabled={disabled || !ok}
          title={cmd}
          aria-label={S.roll.copyAria(cmd)}
          onClick={() => void copyCommand(cmd, toast)}
          data-testid={testId ? `${testId}-copy` : undefined}
        >
          {S.roll.copy}
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-e`} className="text-xs text-muted">
            {S.roll.external}
          </label>
          <NativeNumberInput
            id={`${uid}-e`}
            size="sm"
            className="w-20"
            min={1}
            max={100}
            value={ext}
            onChange={setExt}
            placeholder="1–100"
            disabled={disabled}
            aria-describedby={`${uid}-eh`}
          />
        </div>
        <Button
          size="sm"
          variant={pc ? 'primary' : 'secondary'}
          disabled={disabled || !ok || !extOk}
          onClick={() => run(e as number)}
          data-testid={testId ? `${testId}-fill` : undefined}
        >
          {S.roll.fill}
        </Button>
        <span id={`${uid}-eh`} className="pb-1.5 text-xs text-muted">
          {pc ? S.roll.pcHint : S.roll.externalHint}
        </span>
      </div>
      {note ? <p className="m-0 text-xs text-muted">{note}</p> : null}
      {last ? (
        <p
          className="m-0 text-sm font-medium"
          role="status"
          data-testid={testId ? `${testId}-result` : undefined}
        >
          {last}
        </p>
      ) : null}
    </div>
  );
}
