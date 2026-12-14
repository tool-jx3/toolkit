/**
 * 統計（F10～F14）：跑團天數、劇本數、總遊玩時間、同團玩家。數值改變時從 0 跑到新值（約 0.7 秒、ease-out 三次方）。
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { StatGrid } from '@/ui';
import { computeStats, countUpProgress, formatStat } from './logic';
import { useLog, useSelfNames } from './store';
import { S } from './strings';

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** 數字從 0 跑到 target（target 沒變時不重跑） */
function useCountUp(target: number): number {
  const [value, setValue] = useState(target);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (last.current === target) return;
    last.current = target;
    if (prefersReducedMotion() || typeof requestAnimationFrame === 'undefined') {
      setValue(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const eased = countUpProgress(now - start);
      setValue(target * eased);
      if (eased < 1) raf = requestAnimationFrame(tick);
    };
    setValue(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value;
}

/**
 * 會跑的數字（data-value 是終值；e2e 看它）。單位由 StatGrid 接在後面；總遊玩時間的「h」是數字的一部分（F12）。
 */
function CountUp({
  target,
  suffix = '',
  testId,
}: {
  target: number;
  suffix?: string;
  testId: string;
}) {
  const value = useCountUp(target);
  const decimal = !Number.isInteger(target);
  return (
    <span data-testid={testId} data-value={formatStat(target, decimal) + suffix}>
      {formatStat(value, decimal)}
      {suffix}
    </span>
  );
}

/** 四格摘要（共用的 StatGrid，2026-12-14 介面質感第六批；以前是工具自己寫的有框小卡） */
export function Stats() {
  const rows = useDeferredValue(useLog((s) => s.data.rows));
  const self = useSelfNames();
  const stats = useMemo(() => computeStats(rows, self), [rows, self]);
  return (
    <section aria-label={S.stats.aria}>
      <StatGrid
        className="lg:grid-cols-4"
        items={[
          {
            label: S.stats.days.label,
            value: <CountUp target={stats.days} testId="stat-days" />,
            unit: S.stats.days.unit,
          },
          {
            label: S.stats.scenarios.label,
            value: <CountUp target={stats.scenarios} testId="stat-scenarios" />,
            unit: S.stats.scenarios.unit,
          },
          {
            label: S.stats.hours.label,
            value: <CountUp target={stats.hours} suffix="h" testId="stat-hours" />,
          },
          {
            label: S.stats.coPlayers.label,
            value: <CountUp target={stats.coPlayers} testId="stat-coplayers" />,
            unit: S.stats.coPlayers.unit,
          },
        ]}
      />
    </section>
  );
}
