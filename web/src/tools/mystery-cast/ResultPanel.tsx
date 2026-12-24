/**
 * 配對結果（規格 F40～F47）：配對方式與種子、卡住時的說明、結果表（鎖定）、滿意度摘要、文字與圖片、希望一覽。
 * 結果不存：從目前的資料算出來（castResult），改了希望、鎖定、種子立刻重算。
 */

import { Copy, Dices, Download, Lock, LockOpen } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { copyImage, downloadBlob, safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import {
  Button,
  Checkbox,
  cn,
  Field,
  IconButton,
  Notice,
  Section,
  Segmented,
  TextInput,
  TextOutputPanel,
  useToast,
} from '@/ui';
import { useFacesVersion } from '@/ui/usePictureFaces';
import { reroll, setLock, setMethod, setSeed } from './actions';
import { type CastIssue, type CastResult, castResult } from './assign';
import { type CastData, LIMITS, type Method } from './model';
import {
  canvasMeasure,
  IMAGE_SCALE,
  type ImageLayout,
  layoutImage,
  loadImageFonts,
  measureContext,
  paintImage,
  renderCanvas,
} from './render';
import { gesture, type OutputView, useCast, useView } from './store';
import { S } from './strings';
import { playerLabel, resultText, roleLabel, type TextStyle } from './text';

export function useCastResult(): { data: CastData; result: CastResult } {
  const data = useCast((s) => s.data);
  const { roles, players, method, seed } = data;
  /* 劇本名、填寫說明改了不必重算 */
  const result = useMemo(
    () => castResult({ roles, players, method, seed }),
    [roles, players, method, seed],
  );
  return { data, result };
}

export function issueText(d: CastData, issue: CastIssue): string {
  const pl = (ids: string[]) => ids.map((id) => playerLabel(d, id));
  const rl = (ids: string[]) => ids.map((id) => roleLabel(d, id));
  switch (issue.kind) {
    case 'players-stuck':
      return S.issues.playersStuck(pl(issue.players), rl(issue.roles));
    case 'roles-stuck':
      return S.issues.rolesStuck(rl(issue.roles), pl(issue.players), issue.everyRole);
    case 'too-many-required':
      return S.issues.tooManyRequired(rl(issue.roles), issue.players);
    case 'lock-ng':
      return S.issues.lockNg(playerLabel(d, issue.playerId), roleLabel(d, issue.roleId));
  }
}

function Issues({ data, result }: { data: CastData; result: CastResult }) {
  const stuck = result.issues.filter((i) => i.kind !== 'lock-ng');
  const locks = result.issues.filter((i) => i.kind === 'lock-ng');
  const anyLock = data.players.some((p) => p.lock);
  const s = result.summary;
  const required = result.unplayed.filter((id) => data.roles.find((r) => r.id === id)?.required);
  return (
    <>
      {!result.ok ? (
        <Notice tone="warning">
          <div className="flex flex-col gap-1" data-testid="cast-issues">
            <strong>
              {S.result.bad}
              {[
                s.ng ? S.result.badNg(s.ng) : '',
                required.length ? S.result.badRequired(required.length) : '',
              ]
                .filter(Boolean)
                .join('、')}
            </strong>
            {stuck.map((i) => (
              <span key={issueText(data, i)} className="[overflow-wrap:anywhere]">
                {issueText(data, i)}
              </span>
            ))}
            {anyLock ? <span className="text-xs">{S.issues.lockedNote}</span> : null}
          </div>
        </Notice>
      ) : null}
      {locks.length ? (
        <Notice tone="info">
          <div className="flex flex-col gap-0.5" data-testid="lock-notes">
            {locks.map((i) => (
              <span key={issueText(data, i)}>{issueText(data, i)}</span>
            ))}
          </div>
        </Notice>
      ) : null}
    </>
  );
}

function WishBadge({ status, rank }: { status: string; rank: number | null }) {
  if (status === 'audience') return <span className="text-muted">—</span>;
  const first = status === 'ranked' && rank === 1;
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap rounded-full px-2 text-xs leading-6',
        first
          ? 'bg-accent font-semibold text-accent-contrast'
          : status === 'ranked'
            ? 'bg-accent-soft text-accent'
            : status === 'ng'
              ? 'bg-danger-soft font-semibold text-danger'
              : 'bg-surface-3 text-muted',
      )}
    >
      {status === 'ranked' && rank !== null
        ? S.text.rank(rank)
        : status === 'ng'
          ? S.result.ng
          : S.result.unranked}
    </span>
  );
}

function ResultTable({ data, result }: { data: CastData; result: CastResult }) {
  const random = result.method === 'random';
  const th = 'px-2 py-1.5 text-left text-xs font-medium text-muted';
  const td = 'px-2 py-1.5 align-middle';
  return (
    <div className="min-w-0">
      <table className="w-full border-collapse text-sm" data-testid="cast-table">
        <caption className="sr-only">{S.result.caption}</caption>
        <thead>
          <tr className="border-b border-border">
            {random ? (
              <th scope="col" className={cn(th, 'w-10')}>
                {S.result.colOrder}
              </th>
            ) : null}
            <th scope="col" className={th}>
              {S.result.colPlayer}
            </th>
            <th scope="col" className={th}>
              {S.result.colRole}
            </th>
            <th scope="col" className={th}>
              {S.result.colWish}
            </th>
            <th scope="col" className={cn(th, 'w-10 text-center')}>
              {S.result.colLock}
            </th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row) => {
            const who = playerLabel(data, row.playerId);
            const role = row.roleId ? roleLabel(data, row.roleId) : null;
            return (
              <tr
                key={row.playerId}
                className="border-b border-border last:border-b-0"
                data-cast-row={row.playerId}
                data-status={row.status}
              >
                {random ? (
                  <td className={cn(td, 'text-xs text-muted tabular-nums')}>
                    {row.locked ? S.result.lockedTag : (row.order ?? '')}
                  </td>
                ) : null}
                <td
                  className={cn(td, 'text-fg [overflow-wrap:anywhere]')}
                  data-testid="cast-player"
                >
                  {who}
                </td>
                <td
                  className={cn(
                    td,
                    '[overflow-wrap:anywhere]',
                    role ? 'font-semibold text-fg' : 'text-muted',
                  )}
                  data-testid="cast-role"
                >
                  {role ?? S.result.audience}
                </td>
                <td className={td}>
                  <WishBadge status={row.status} rank={row.rank} />
                </td>
                <td className={cn(td, 'text-center')}>
                  {row.roleId && role ? (
                    <IconButton
                      size="sm"
                      variant="ghost"
                      pressed={row.locked}
                      label={row.locked ? S.result.lockOff(who, role) : S.result.lockOn(who, role)}
                      icon={row.locked ? <Lock /> : <LockOpen />}
                      onClick={() => setLock(row.playerId, row.locked ? null : row.roleId)}
                    />
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {result.unplayed.length ? (
        <p className="m-0 mt-2 text-sm text-fg [overflow-wrap:anywhere]" data-testid="unplayed">
          <span className="text-muted">{S.result.unplayed}：</span>
          {result.unplayed.map((id, i) => {
            const required = data.roles.find((r) => r.id === id)?.required;
            return (
              <span key={id}>
                {i ? '、' : ''}
                {roleLabel(data, id)}
                {required ? (
                  <span className="ml-1 rounded-sm bg-danger-soft px-1 text-xs text-danger">
                    {S.result.requiredTag}
                  </span>
                ) : null}
              </span>
            );
          })}
        </p>
      ) : null}
    </div>
  );
}

function Summary({ result }: { result: CastResult }) {
  const s = result.summary;
  if (!s.playing && !s.audience) return null;
  const chips: { key: string; text: string; strong?: boolean }[] = [];
  if (s.playing)
    chips.push({ key: 'first', text: S.result.first(s.first, s.playing), strong: true });
  if (s.average !== null)
    chips.push({
      key: 'avg',
      text: `${S.result.average(s.average)}${s.unranked ? S.result.averageNote(s.unranked) : ''}`,
      strong: true,
    });
  s.byRank.forEach((n, i) => {
    if (i > 0 && n) chips.push({ key: `r${i}`, text: S.result.byRank(i + 1, n) });
  });
  if (s.unranked) chips.push({ key: 'un', text: S.result.unrankedCount(s.unranked) });
  if (s.ng) chips.push({ key: 'ng', text: S.result.ngCount(s.ng) });
  if (s.audience) chips.push({ key: 'aud', text: S.result.audienceCount(s.audience) });
  if (s.unplayed) chips.push({ key: 'unp', text: S.result.unplayedCount(s.unplayed) });
  return (
    <ul
      aria-label={S.result.summaryAria}
      className="m-0 flex list-none flex-wrap gap-1.5 p-0"
      data-testid="cast-summary"
    >
      {chips.map((c) => (
        <li
          key={c.key}
          className={cn(
            'rounded-md px-2 py-0.5 text-xs',
            c.strong ? 'bg-accent-soft font-semibold text-accent' : 'bg-surface-3 text-fg',
          )}
        >
          {c.text}
        </li>
      ))}
    </ul>
  );
}

function useImageLayout(data: CastData, result: CastResult, showRank: boolean): ImageLayout {
  const [loadedFonts, setFontTick] = useState(0);
  const fontTick = loadedFonts + useFacesVersion();
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載入後（fontTick）要重新量字寬
  const layout = useMemo(
    () => layoutImage(data, result, { showRank }, canvasMeasure(measureContext())),
    [data, result, showRank, fontTick],
  );
  const chars = layout.ops.map((o) => (o.kind === 'text' ? o.text : '')).join('');
  // biome-ignore lint/correctness/useExhaustiveDependencies: 用到的字（chars）變了才載入
  useEffect(() => {
    let alive = true;
    void loadImageFonts(layout).then(() => {
      if (alive) setFontTick((t) => t + 1);
    });
    return () => {
      alive = false;
    };
  }, [chars]);
  return layout;
}

function ImageOutput({
  data,
  result,
  showRank,
}: {
  data: CastData;
  result: CastResult;
  showRank: boolean;
}) {
  const toast = useToast();
  const layout = useImageLayout(data, result, showRank);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    el.width = Math.round(layout.width * IMAGE_SCALE);
    el.height = Math.round(layout.height * IMAGE_SCALE);
    paintImage(ctx, layout, IMAGE_SCALE);
    el.dataset.painted = String(Number(el.dataset.painted ?? '0') + 1);
  }, [layout]);
  const fileName = `${safeFileName(
    data.title.trim() ? `${data.title.trim()}_${S.output.fileWord}` : S.output.fileWord,
    { fallback: S.output.fileWord },
  )}.png`;
  const render = async () => {
    await loadImageFonts(layout);
    const fresh = layoutImage(data, result, { showRank }, canvasMeasure(measureContext()));
    return renderCanvas(fresh);
  };
  const save = async () => {
    try {
      downloadBlob(await canvasToBlob(await render()), fileName);
      toast({ title: S.toast.downloaded, description: fileName, tone: 'success' });
    } catch (e) {
      toast({
        title: S.toast.exportFailed,
        description: e instanceof Error ? e.message : String(e),
        tone: 'danger',
      });
    }
  };
  const copy = async () => {
    const r = await copyImage(render().then((c) => canvasToBlob(c)));
    toast(
      r.ok
        ? { title: S.toast.copiedImage, tone: 'success' }
        : { title: S.toast.copyImageFailed, description: S.toast.copyImageHint, tone: 'warning' },
    );
  };
  return (
    <figure className="m-0 flex flex-col gap-2">
      <canvas
        ref={ref}
        role="img"
        aria-label={S.output.previewAria}
        data-testid="cast-image"
        data-width={layout.width}
        data-height={layout.height}
        className="mx-auto block h-auto w-full rounded-md shadow-1"
        style={{ maxWidth: layout.width }}
      />
      <figcaption className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-xs text-muted tabular-nums">
          {S.output.size(layout.width * IMAGE_SCALE, layout.height * IMAGE_SCALE)}
        </span>
        <Button size="sm" icon={<Copy />} onClick={() => void copy()}>
          {S.output.copyImage}
        </Button>
        <Button size="sm" variant="primary" icon={<Download />} onClick={() => void save()}>
          {S.output.download}
        </Button>
      </figcaption>
    </figure>
  );
}

function Output({ data, result }: { data: CastData; result: CastResult }) {
  const v = useView((s) => s.data);
  const patch = useView((s) => s.patch);
  const text = resultText(data, result, { style: v.textStyle, showRank: v.showRank });
  return (
    <section aria-label={S.output.title} className="flex flex-col gap-3" data-testid="cast-output">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Segmented<OutputView>
          aria-label={S.output.formatAria}
          value={v.output}
          onValueChange={(o) => patch({ output: o })}
          options={[
            { value: 'text', label: S.output.formats.text },
            { value: 'image', label: S.output.formats.image },
          ]}
          size="sm"
        />
        <Checkbox
          checked={v.showRank}
          onCheckedChange={(x) => patch({ showRank: x })}
          label={S.output.showRank}
        />
      </div>
      {v.output === 'text' ? (
        <>
          <Field
            label={S.output.textStyle}
            hint={v.textStyle === 'discord' ? S.output.discordHint : undefined}
          >
            <Segmented<TextStyle>
              value={v.textStyle}
              onValueChange={(x) => patch({ textStyle: x })}
              options={[
                { value: 'plain', label: S.output.textStyles.plain },
                { value: 'discord', label: S.output.textStyles.discord },
              ]}
              size="sm"
            />
          </Field>
          <TextOutputPanel
            text={text}
            title={S.output.formats.text}
            count={(t) => S.output.chars(Array.from(t).length)}
            placeholder={S.output.textEmpty}
            messages={{ empty: S.output.textEmpty }}
          />
        </>
      ) : (
        <ImageOutput data={data} result={result} showRank={v.showRank} />
      )}
    </section>
  );
}

/** 希望一覽：玩家 × 角色的表（數字＝第幾希望、✕＝不想要；配到的格子框起來） */
function Matrix({ data, result }: { data: CastData; result: CastResult }) {
  const assigned = new Map(result.rows.map((r) => [r.playerId, r.roleId]));
  const locked = new Set(result.rows.filter((r) => r.locked).map((r) => r.playerId));
  return (
    <Section title={S.matrix.title} persistKey="mystery-cast:matrix" description={S.matrix.hint}>
      <div className="max-w-full overflow-x-auto" data-testid="pref-matrix">
        <table className="border-collapse text-xs" aria-label={S.matrix.aria}>
          <thead>
            <tr>
              <th className="sticky left-0 bg-surface px-1.5 py-1" />
              {data.roles.map((r) => (
                <th
                  key={r.id}
                  scope="col"
                  className="min-w-[3.5em] max-w-[6rem] px-1.5 py-1 text-center font-medium text-muted [overflow-wrap:anywhere]"
                >
                  {roleLabel(data, r.id)}
                  {r.required ? (
                    <span className="block text-accent">{S.roles.required}</span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.players.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <th
                  scope="row"
                  className="sticky left-0 max-w-[7rem] truncate whitespace-nowrap bg-surface px-1.5 py-1 text-left font-medium text-fg"
                  title={playerLabel(data, p.id)}
                >
                  {playerLabel(data, p.id)}
                  {locked.has(p.id) ? (
                    <Lock aria-hidden className="ml-1 inline size-3 text-muted" />
                  ) : null}
                </th>
                {data.roles.map((r) => {
                  const rank = p.prefs.indexOf(r.id) + 1;
                  const ng = p.ng.includes(r.id);
                  const hit = assigned.get(p.id) === r.id;
                  return (
                    <td
                      key={r.id}
                      className={cn(
                        'h-7 min-w-8 px-1 text-center tabular-nums',
                        hit &&
                          'bg-accent-soft font-bold text-accent outline-2 -outline-offset-2 outline-accent',
                        !hit && ng && 'text-danger',
                        !hit && !ng && 'text-fg',
                      )}
                      data-hit={hit || undefined}
                    >
                      {rank ? (
                        rank
                      ) : ng ? (
                        <>
                          <span aria-hidden>{S.matrix.ngMark}</span>
                          <span className="sr-only">{S.matrix.ngAria}</span>
                        </>
                      ) : (
                        ''
                      )}
                      {hit ? <span className="sr-only">（{S.matrix.assigned}）</span> : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

export function ResultPanel() {
  const { data, result } = useCastResult();
  const toast = useToast();
  const hasRoles = data.roles.length > 0;
  const hasPlayers = data.players.length > 0;
  return (
    <section
      aria-label={S.result.title}
      className="flex min-w-0 flex-col gap-3"
      data-testid="cast-result"
    >
      <h2 className="m-0 text-base font-semibold text-fg">{S.result.title}</h2>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <Field label={S.result.method} hint={S.result.methodHints[data.method]}>
          <Segmented<Method>
            value={data.method}
            onValueChange={setMethod}
            options={[
              { value: 'optimal', label: S.result.methods.optimal },
              { value: 'random', label: S.result.methods.random },
            ]}
            size="sm"
          />
        </Field>
      </div>
      <Field label={S.result.seed} hint={S.result.seedHint}>
        <div className="flex items-center gap-2">
          <TextInput
            value={data.seed}
            maxLength={LIMITS.seed}
            onFocus={gesture.begin}
            onBlur={gesture.commit}
            onChange={(e) => setSeed(e.target.value)}
            className="w-32 font-mono"
          />
          <Button
            size="sm"
            icon={<Dices />}
            aria-label={S.result.rerollAria}
            onClick={() => {
              const seed = reroll();
              toast({ title: S.toast.reroll(seed), tone: 'info', replace: true, duration: 1500 });
            }}
          >
            {S.result.reroll}
          </Button>
        </div>
      </Field>
      {!hasRoles ? (
        <Notice tone="info">{S.result.needRoles}</Notice>
      ) : !hasPlayers ? (
        <Notice tone="info">{S.result.needPlayers}</Notice>
      ) : (
        <>
          <Issues data={data} result={result} />
          <ResultTable data={data} result={result} />
          <Summary result={result} />
          {result.method === 'optimal' ? (
            <p className="m-0 text-xs text-muted" data-testid="alternative">
              {result.alternative ? S.result.alternative : S.result.unique}
            </p>
          ) : result.order.length ? (
            <p className="m-0 text-xs text-muted [overflow-wrap:anywhere]" data-testid="pick-order">
              {S.result.order(result.order.map((id) => playerLabel(data, id)))}
            </p>
          ) : null}
          <Output data={data} result={result} />
          <Matrix data={data} result={result} />
        </>
      )}
    </section>
  );
}
