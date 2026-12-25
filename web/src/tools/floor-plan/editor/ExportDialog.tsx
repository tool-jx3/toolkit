/**
 * 匯出圖片（PNG）：範圍（這一層／所有樓層排成一張／每層各一張）、對象（PL／GM）、隱藏線索、樣式、每格大小、
 * 格線、透明背景；預覽與輸出尺寸；下載或複製到剪貼簿。
 * 2026-10-29（參考 KIIN マップ制作スタジオ）：用途「VTT 用」（每格 50／70／100 px、整數格、格數可以複製、上限），
 * 「在地圖演出產生器開啟」（共用的 core/handoff 交給 map-fx）。
 * 2026-12-13：「送到雙時代地圖謎題」（F344：事件前後兩張一起，或一張共用；房間的名字與位置一起帶過去）。
 * 2026-12-22：「在地圖揭露台開啟」（F345：送的東西和「在地圖演出產生器開啟」相同）。
 */
import { Copy, Film, Hourglass, View } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { copyImage, copyText, downloadBlob, downloadSequentially } from '@/core/files';
import { beginHandoff, failHandoff, handoffHref, sendHandoff } from '@/core/handoff';
import { canvasToBlob } from '@/core/image';
import { getTool, hrefToTool } from '@/registry';
import { Button, Dialog, Field, IconButton, Notice, Segmented, Select, Toggle } from '@/ui';
import { SendMapButton } from '@/ui/SendMap';
import { exportLayout, hasExportContent, renderImage } from '../draw/export';
import { renderStackImage, stackFrameKey, stackImageLayout } from '../draw/stack';
import { getTheme } from '../draw/themes';
import {
  CELL_M,
  DEFAULT_CELL,
  EXPORT_PX,
  type ExportPx,
  THEME_IDS,
  VTT_PX,
  type VttPx,
} from '../model/catalog';
import {
  exportFloors,
  exportHasSecret,
  exportJobs,
  exportOptions,
  exportScope,
  handoffRoomsOf,
  isStackRange,
  isVtt,
  stackExportOptions,
  tokenGridPx,
  unveiledProject,
  vttCell,
  vttCells,
  vttPxOf,
  vttTooLarge,
} from '../model/exportPlan';
import { floorHasClues } from '../model/geometry';
import { MOMENTS, momentOf, usesMoments } from '../model/moment';
import type { Moment, Project, ThemeId } from '../model/types';
import { S } from '../strings';
import { notify } from './actions';
import { type Prefs, setEditor, useEditor, usePrefs, useProject } from './store';
import { TokenGridSelect } from './TokenGridSelect';

const setExp = (patch: Partial<Prefs['exp']>) =>
  usePrefs.getState().update((d) => {
    Object.assign(d.exp, patch);
  });

/** 這一頁選過的匯出樣式（關掉對話框再開還在；重新整理後回到地圖的樣式） */
let sessionTheme: ThemeId | null = null;

/** 地圖演出產生器的網址（還沒上線時在 next/；F267） */
const MAP_FX_HREF = hrefToTool(getTool('map-fx') ?? { id: 'map-fx', status: 'next' });
/** 雙時代地圖謎題的網址（F344；還沒上線時在 next/） */
const ERA_ID = 'era-map-puzzle';
const ERA_HREF = hrefToTool(getTool(ERA_ID) ?? { id: ERA_ID, status: 'next' });
/** 地圖揭露台的網址（F345；還沒上線時在 next/） */
const REVEAL_ID = 'reveal-map';
const REVEAL_HREF = hrefToTool(getTool(REVEAL_ID) ?? { id: REVEAL_ID, status: 'next' });
/** 地圖演出產生器的「1 格幾 px」的範圍（房間遮罩 ZIP；map-fx 規格 F64） */
const FX_GRID_MIN = 8;
const FX_GRID_MAX = 200;

export function ExportDialog() {
  const open = useEditor((s) => s.exportOpen);
  const project = useProject((s) => s.data);
  const exp = usePrefs((s) => s.data.exp);
  const [theme, setTheme] = useState<ThemeId>(project.theme);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /* 下載完成之後（PL 用的圖裡有祕密樓層時）顯示「祕密樓層全部公開再存一張」（2026-11-09，F307） */
  const [unveilKey, setUnveilKey] = useState<string | null>(null);
  /* 事件前後（2026-11-12，F333）：匯出哪一個狀態（打開時＝畫布上目前的狀態；只在這個對話框） */
  const [moment, setMoment] = useState<Moment>(momentOf(project));
  const hasMoments = usesMoments(project);

  /* 打開時：樣式＝地圖的樣式（這一頁選過就沿用）、隱藏線索＝畫面上目前的狀態 */
  useEffect(() => {
    if (!open) return;
    setTheme(sessionTheme ?? useProject.getState().data.theme);
    setExp({ clues: usePrefs.getState().data.showClues ? 'show' : 'hide' });
    /* 在立體樓層圖、樓層總覽打開時，範圍跟著換成那一種（2026-11-09，原作同） */
    const view = usePrefs.getState().data.view;
    if ((view === 'stack' || view === 'board') && useProject.getState().data.floors.length > 1)
      setExp({ range: view });
    setUnveilKey(null);
    setMoment(momentOf(useProject.getState().data));
  }, [open]);

  const multi = project.floors.length > 1;
  const range = multi ? exp.range : 'current';
  /* 立體樓層圖、樓層總覽（2026-11-09，F306）：VTT 用、格線、棋子方格不適用 */
  const stackMode = isStackRange(range);
  const e2 = useMemo(
    () => ({
      ...exp,
      range,
      ...(stackMode ? { mode: 'image' as const } : {}),
      ...(hasMoments ? { moment } : {}),
    }),
    [exp, range, stackMode, hasMoments, moment],
  );
  /* 下載之後範圍或對象改了就收起來 */
  const unveilReady = unveilKey === `${range}|${exp.view}`;
  const hasClues = project.floors.some(floorHasClues);
  const floors = useMemo(() => exportFloors(project, range), [project, range]);
  /* 範圍算哪一個狀態（只存一張：只算那個狀態看得到的東西，驗證後修訂 2026-11-12，F333） */
  const scope = useMemo(() => exportScope(project, e2), [project, e2]);
  const empty = !hasExportContent(floors, exp.view === 'pl', exp.clues === 'hide', scope);
  const layout = useMemo(() => {
    if (empty) return null;
    if (stackMode) {
      const L = stackImageLayout(floors, stackExportOptions(project, e2, theme, e2.px));
      return {
        pxWidth: L.pxWidth,
        pxHeight: L.pxHeight,
        scale: L.scale,
        tokenGrid: 0,
        frameKey: stackFrameKey(L),
      };
    }
    return exportLayout(floors, exportOptions(project, e2, theme, e2.px));
  }, [empty, floors, project, theme, e2, stackMode]);
  const vtt = isVtt(exp) && !stackMode;
  const cell = vttCell(project);
  /* VTT 用：每一張都要在上限裡（每層各一張時每張各自算，F266） */
  const vttLayoutsOf = useCallback(
    (e: typeof e2) =>
      exportJobs(project, e)
        .filter((j) =>
          hasExportContent(j.floors, e.view === 'pl', e.clues === 'hide', exportScope(project, e)),
        )
        .map((j) => exportLayout(j.floors, exportOptions(project, e, theme, e.px))),
    [project, theme],
  );
  const vttLayouts = useMemo(
    () => (!vtt || empty ? [] : vttLayoutsOf(e2)),
    [vtt, empty, e2, vttLayoutsOf],
  );
  const tooLarge = vttLayouts.find(vttTooLarge) ?? null;
  /* 事件前後各存一張的範圍（兩種狀態合起來）可能比只存一張大：VTT 用時另外檢查 */
  const pairTooLarge = useMemo(
    () =>
      vtt && !empty && hasMoments
        ? vttLayoutsOf({ ...e2, momentPair: true }).some(vttTooLarge)
        : false,
    [vtt, empty, hasMoments, e2, vttLayoutsOf],
  );
  const cells = vtt && layout && 'width' in layout ? vttCells(layout, cell) : null;
  const vttLine =
    vtt && layout && cells
      ? `${S.exp.vttInfo(cells.x, cells.y, layout.pxWidth, layout.pxHeight, vttPxOf(exp), cell * CELL_M)}${
          range === 'each' && multi ? S.exp.vttEach(project.floors.length) : ''
        }`
      : '';
  const blocked = empty || !!tooLarge;
  /* 揭露用（F284）：GM 專用的東西在 PL 用的圖的範圍外面時，兩張圖的範圍不同，疊圖對不齊 */
  const revealFrameDiffers = useMemo(() => {
    if (exp.view !== 'reveal' || !layout) return false;
    if (!hasExportContent(floors, true, exp.clues === 'hide', scope)) return true;
    /* 立體樓層圖、總覽（驗證後修訂 2026-11-09）：PL 用的圖只算 PL 看得到的範圍，同樣比較 */
    if ('frameKey' in layout) {
      const pl = stackImageLayout(
        floors,
        stackExportOptions(project, { ...e2, view: 'pl' }, theme, e2.px),
      );
      return stackFrameKey(pl) !== layout.frameKey;
    }
    const pl = exportLayout(floors, exportOptions(project, { ...e2, view: 'pl' }, theme, e2.px));
    return (
      pl.width !== layout.width ||
      pl.height !== layout.height ||
      pl.frames[0]?.x !== layout.frames[0]?.x ||
      pl.frames[0]?.y !== layout.frames[0]?.y
    );
  }, [exp.view, exp.clues, layout, floors, project, e2, theme, scope]);

  useEffect(() => {
    if (!open || empty) {
      setPreview(null);
      return;
    }
    const t = setTimeout(() => {
      try {
        const c = stackMode
          ? renderStackImage(floors, stackExportOptions(project, e2, theme, Math.min(e2.px, 16)))
          : renderImage(floors, exportOptions(project, e2, theme, Math.min(e2.px, 16), true));
        setPreview(c.toDataURL('image/png'));
      } catch {
        setPreview(null);
      }
    }, 30);
    return () => clearTimeout(t);
  }, [open, empty, floors, project, theme, e2, stackMode]);

  /** 下載（unveiled：祕密樓層全部公開的那一張，F307） */
  const download = async (unveiled = false) => {
    setBusy(true);
    try {
      const src: Project = unveiled ? unveiledProject(project) : project;
      const jobs = exportJobs(src, e2, unveiled).filter((j) =>
        hasExportContent(j.floors, exp.view === 'pl', exp.clues === 'hide', exportScope(src, e2)),
      );
      const render = (fl: typeof floors) =>
        stackMode
          ? renderStackImage(fl, stackExportOptions(src, e2, theme, exp.px))
          : renderImage(fl, exportOptions(src, e2, theme, exp.px));
      if (jobs.length === 1) {
        const blob = await canvasToBlob(render(jobs[0].floors), 'image/png');
        downloadBlob(blob, jobs[0].name);
      } else
        await downloadSequentially(
          jobs.map((j) => ({
            name: j.name,
            blob: () => canvasToBlob(render(j.floors), 'image/png'),
          })),
          { intervalMs: 300 },
        );
      notify(unveiled ? S.exp.unveiled : S.exp.saved(jobs.length), 'success');
      if (!unveiled && exportHasSecret(project, e2)) setUnveilKey(`${range}|${exp.view}`);
    } catch {
      notify(S.exp.failed, 'danger');
    } finally {
      setBusy(false);
    }
  };

  /**
   * 事件前後各存一張（2026-11-12，F333）：同樣的設定、同樣的範圍（兩種狀態合起來，`momentPair`），
   * 事件前的先、事件後的後
   */
  const downloadPair = async () => {
    setBusy(true);
    try {
      const files = MOMENTS.flatMap((m) => {
        const em = { ...e2, moment: m, momentPair: true };
        return exportJobs(project, em)
          .filter((j) =>
            hasExportContent(
              j.floors,
              exp.view === 'pl',
              exp.clues === 'hide',
              exportScope(project, em),
            ),
          )
          .map((j) => ({
            name: j.name,
            blob: () =>
              canvasToBlob(
                stackMode
                  ? renderStackImage(j.floors, stackExportOptions(project, em, theme, exp.px))
                  : renderImage(j.floors, exportOptions(project, em, theme, exp.px)),
                'image/png',
              ),
          }));
      });
      await downloadSequentially(files, { intervalMs: 300 });
      notify(S.moment.pairSaved(files.length), 'success');
    } catch {
      notify(S.exp.failed, 'danger');
    } finally {
      setBusy(false);
    }
  };

  /**
   * 送到地圖演出產生器（F267）：這一張（每層各一張時是這一層）＋名稱＋「1 格幾 px」＋房間的範圍（F271：換算成這張圖的 px；
   * PL 用的圖不帶 GM 專用的房間）。
   * 新分頁在點擊的當下（任何 await 之前）開，網址帶交接編號；圖畫好、寫進 IndexedDB 之後 map-fx 才讀得到
   * （map-fx 那邊顯示「正在接收」等它；畫不出來或寫不進去時 map-fx 馬上知道，2026-10-29 主控追加）。
   */
  const sendToFx = () => {
    const id = beginHandoff('map-fx');
    const tab = window.open(handoffHref(MAP_FX_HREF, id), '_blank');
    if (tab) tab.opener = null;
    void deliverMap('map-fx', id, !tab);
  };

  /** 在地圖揭露台開啟（2026-12-22，F345）：送的圖、「1 格幾 px」、房間的範圍和 sendToFx 完全一樣 */
  const sendToReveal = () => {
    const id = beginHandoff(REVEAL_ID);
    const tab = window.open(handoffHref(REVEAL_HREF, id), '_blank');
    if (tab) tab.opener = null;
    void deliverMap(REVEAL_ID, id, !tab);
  };

  /** 要送的那一張、「1 格幾 px」（說得準才帶）、房間的範圍 */
  const mapToSend = async () => {
    const jobs = exportJobs(project, e2);
    const job = range === 'each' && multi ? jobs[project.active] : jobs[0];
    if (!job) return null;
    const opts = exportOptions(project, e2, theme, exp.px);
    const L = exportLayout(job.floors, opts);
    const blob = await canvasToBlob(renderImage(job.floors, opts), 'image/png');
    const px = vtt
      ? vttPxOf(exp)
      : Math.round(L.scale * (project.tokenGrid || DEFAULT_CELL) * 100) / 100;
    const rooms = handoffRoomsOf(job.floors, L, opts);
    return {
      name: job.name.replace(/\.png$/i, ''),
      blob,
      gridPx: Number.isInteger(px) && px >= FX_GRID_MIN && px <= FX_GRID_MAX ? px : undefined,
      cell: px,
      meta: rooms.list.length ? { rooms } : {},
    };
  };

  const deliverMap = async (to: 'map-fx' | typeof REVEAL_ID, id: string, blockedTab: boolean) => {
    const T =
      to === REVEAL_ID
        ? {
            failed: S.exp.sendRevealFailed,
            blocked: S.exp.sendRevealBlocked,
            done: S.exp.sendRevealDone,
          }
        : { failed: S.exp.sendFxFailed, blocked: S.exp.sendFxBlocked, done: S.exp.sendFxDone };
    setBusy(true);
    try {
      const map = await mapToSend();
      if (!map) {
        await failHandoff(to, id);
        return;
      }
      const ok = await sendHandoff({
        to,
        from: 'floor-plan',
        name: map.name,
        blob: map.blob,
        meta: { ...map.meta, ...(map.gridPx ? { gridPx: map.gridPx } : {}) },
        id,
      });
      if (!ok) {
        notify(T.failed, 'warning');
        return;
      }
      notify(blockedTab ? T.blocked : T.done, blockedTab ? 'warning' : 'success');
    } catch {
      await failHandoff(to, id);
      notify(S.exp.failed, 'danger');
    } finally {
      setBusy(false);
    }
  };

  /**
   * 送到雙時代地圖謎題（2026-12-13，F344）：有事件前後時兩張一起（事件後＝地圖 A、事件前＝地圖 B；同樣的設定、
   * 兩種狀態合起來的範圍 `momentPair`，兩張疊得齊），沒有時一張（A、B 共用）。房間的範圍照 F271 的寫法
   * （`meta.rooms`；第二張放在 `meta.pair`，見 core/handoff）。新分頁在點擊的當下開（同 sendToFx）。
   * 給地圖演出產生器的交接（sendToFx）不變。
   */
  const sendToEra = () => {
    const id = beginHandoff(ERA_ID);
    const tab = window.open(handoffHref(ERA_HREF, id), '_blank');
    if (tab) tab.opener = null;
    void deliverToEra(id, !tab);
  };

  const deliverToEra = async (id: string, blockedTab: boolean) => {
    setBusy(true);
    try {
      const pick = (e: typeof e2) => {
        const jobs = exportJobs(project, e);
        return range === 'each' && multi ? jobs[project.active] : jobs[0];
      };
      const draw = async (e: typeof e2) => {
        const job = pick(e);
        if (!job) return null;
        const opts = exportOptions(project, e, theme, exp.px);
        const L = exportLayout(job.floors, opts);
        const blob = await canvasToBlob(renderImage(job.floors, opts), 'image/png');
        return {
          name: job.name.replace(/\.png$/i, ''),
          blob,
          rooms: handoffRoomsOf(job.floors, L, opts),
        };
      };
      const [a, b] = hasMoments
        ? [
            await draw({ ...e2, moment: 'after', momentPair: true }),
            await draw({ ...e2, moment: 'before', momentPair: true }),
          ]
        : [await draw(e2), null];
      if (!a || (hasMoments && !b)) {
        await failHandoff(ERA_ID, id);
        return;
      }
      const meta: Record<string, unknown> = {};
      if (a.rooms.list.length) meta.rooms = a.rooms;
      if (b)
        meta.pair = {
          name: b.name,
          blob: b.blob,
          ...(b.rooms.list.length ? { rooms: b.rooms } : {}),
        };
      const ok = await sendHandoff({
        to: ERA_ID,
        from: 'floor-plan',
        name: a.name,
        blob: a.blob,
        meta,
        id,
      });
      if (!ok) {
        notify(S.exp.sendEraFailed, 'warning');
        return;
      }
      notify(
        blockedTab ? S.exp.sendEraBlocked : S.exp.sendEraDone(!!b),
        blockedTab ? 'warning' : 'success',
      );
    } catch {
      await failHandoff(ERA_ID, id);
      notify(S.exp.failed, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const copyVtt = async () => {
    if (!vttLine) return;
    if (await copyText(vttLine)) notify(S.msg.copiedVtt, 'success');
  };

  const copy = async () => {
    let canvas: HTMLCanvasElement;
    try {
      canvas = stackMode
        ? renderStackImage(floors, stackExportOptions(project, e2, theme, exp.px))
        : renderImage(floors, exportOptions(project, e2, theme, exp.px));
    } catch {
      notify(S.exp.failed, 'danger');
      return;
    }
    const r = await copyImage(canvasToBlob(canvas, 'image/png'));
    if (r.ok) notify(S.exp.copied, 'success');
    else notify(S.exp.copyFailed, 'warning');
  };

  const canCopy =
    typeof navigator !== 'undefined' &&
    !!navigator.clipboard?.write &&
    typeof (globalThis as { ClipboardItem?: unknown }).ClipboardItem !== 'undefined' &&
    range !== 'each';
  const shrunk = !vtt && layout ? layout.scale < exp.px - 1e-9 : false;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => setEditor({ exportOpen: o })}
      title={S.exp.title}
      size="xl"
      footer={
        <>
          <Button
            icon={<Film />}
            disabled={blocked || busy || stackMode}
            onClick={sendToFx}
            title={S.exp.sendFxHint}
            data-testid="export-send-fx"
          >
            {S.exp.sendFx}
          </Button>
          <Button
            icon={<View />}
            disabled={blocked || busy || stackMode}
            onClick={sendToReveal}
            title={S.exp.sendRevealHint}
            data-testid="export-send-reveal"
          >
            {S.exp.sendReveal}
          </Button>
          <SendMapButton
            from="floor-plan"
            name={exportJobs(project, e2)[0]?.name.replace(/\.png$/i, '') ?? ''}
            to={['online-table']}
            size="md"
            disabled={blocked || busy || stackMode}
            make={async () => {
              const map = await mapToSend();
              if (!map) throw new Error(S.exp.failed);
              return { blob: map.blob, gridPx: map.cell, meta: map.meta };
            }}
          />
          <Button
            icon={<Hourglass />}
            disabled={blocked || busy || stackMode}
            onClick={sendToEra}
            title={S.exp.sendEraHint(hasMoments)}
            data-testid="export-send-era"
          >
            {S.exp.sendEra}
          </Button>
          {canCopy ? (
            <Button disabled={blocked} onClick={() => void copy()}>
              {S.exp.copy}
            </Button>
          ) : null}
          <Button
            variant="primary"
            loading={busy}
            disabled={blocked}
            onClick={() => void download()}
            data-testid="export-download"
          >
            {S.exp.download}
          </Button>
        </>
      }
    >
      <div
        className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]"
        data-testid="export-dialog"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <Field label={S.exp.mode}>
            <Segmented
              size="sm"
              value={isVtt(exp) ? 'vtt' : 'image'}
              onValueChange={(v) => setExp({ mode: v })}
              options={[
                { value: 'image', label: S.exp.modeImage },
                { value: 'vtt', label: S.exp.modeVtt },
              ]}
            />
          </Field>
          {multi ? (
            <Field label={S.exp.range}>
              <Segmented
                size="sm"
                fullWidth
                value={exp.range}
                onValueChange={(v) => setExp({ range: v })}
                options={[
                  { value: 'current', label: S.exp.current },
                  { value: 'all', label: S.exp.all },
                  { value: 'each', label: S.exp.each },
                  { value: 'stack', label: S.exp.stack },
                  { value: 'board', label: S.exp.board },
                ]}
              />
            </Field>
          ) : null}
          {stackMode ? (
            <div className="flex flex-col gap-1" data-testid="export-stack-note">
              <p className="m-0 text-xs text-muted">
                {range === 'stack' ? S.exp.stackNote : S.exp.boardNote}
              </p>
              {isVtt(exp) ? <Notice tone="warning">{S.exp.stackVtt}</Notice> : null}
            </div>
          ) : null}
          <Field label={S.exp.view}>
            {/* 放不下時換行（同範圍；2026-12-09：原本三個選項在左欄被截斷） */}
            <Segmented
              size="sm"
              fullWidth
              value={exp.view}
              onValueChange={(v) => setExp({ view: v })}
              options={[
                { value: 'pl', label: S.exp.pl },
                { value: 'gm', label: S.exp.gm },
                { value: 'reveal', label: S.exp.reveal },
              ]}
            />
          </Field>
          {exp.view === 'reveal' ? (
            <div className="flex flex-col gap-1" data-testid="export-reveal-note">
              <p className="m-0 text-xs text-muted">{S.exp.revealNote}</p>
              {revealFrameDiffers ? <Notice tone="warning">{S.exp.revealFrame}</Notice> : null}
            </div>
          ) : null}
          {hasMoments ? (
            <div className="flex flex-col gap-1.5" data-testid="export-moment">
              <Field label={S.moment.label}>
                <Segmented
                  size="sm"
                  value={moment}
                  onValueChange={(v) => setMoment(v as Moment)}
                  options={MOMENTS.map((m) => ({ value: m, label: S.moment.names[m] }))}
                />
              </Field>
              <Button
                size="sm"
                className="self-start"
                loading={busy}
                disabled={blocked || pairTooLarge}
                onClick={() => void downloadPair()}
                title={S.moment.exportPairHint}
                data-testid="export-pair"
              >
                {S.moment.exportPair}
              </Button>
              <p className="m-0 text-xs text-muted">{S.moment.exportNote}</p>
            </div>
          ) : null}
          {hasClues ? (
            <Field label={S.exp.clues}>
              <Segmented
                size="sm"
                value={exp.clues}
                onValueChange={(v) => setExp({ clues: v })}
                options={[
                  { value: 'show', label: S.exp.cluesShow },
                  { value: 'hide', label: S.exp.cluesHide },
                ]}
              />
            </Field>
          ) : null}
          <Field label={S.exp.style}>
            <Select
              value={theme}
              onValueChange={(v) => {
                sessionTheme = v;
                setTheme(v);
              }}
              options={THEME_IDS.map((id) => ({ value: id, label: S.themes[id] }))}
            />
          </Field>
          {getTheme(theme).effect ? (
            <Field label={S.exp.noise} hint={S.exp.noiseHint} layout="inline">
              <Toggle checked={exp.noise !== false} onCheckedChange={(v) => setExp({ noise: v })} />
            </Field>
          ) : null}
          {stackMode ? (
            <Field label={S.exp.px} hint={S.exp.pxNote}>
              <Segmented
                size="sm"
                value={String(exp.px)}
                onValueChange={(v) => setExp({ px: Number(v) as ExportPx })}
                options={EXPORT_PX.map((v) => ({ value: String(v), label: `${v}px` }))}
              />
            </Field>
          ) : vtt ? (
            <>
              <Field label={S.exp.vttCell} hint={S.exp.vttCellHint}>
                <TokenGridSelect testId="export-token-grid" offLabel={S.exp.vttCellOff} />
              </Field>
              <Field label={S.exp.vttPx}>
                <Segmented
                  size="sm"
                  value={String(vttPxOf(exp))}
                  onValueChange={(v) => setExp({ vttPx: Number(v) as VttPx })}
                  options={VTT_PX.map((v) => ({ value: String(v), label: `${v}px` }))}
                />
              </Field>
            </>
          ) : (
            <>
              <Field label={S.exp.px} hint={S.exp.pxNote}>
                <Segmented
                  size="sm"
                  value={String(exp.px)}
                  onValueChange={(v) => setExp({ px: Number(v) as ExportPx })}
                  options={EXPORT_PX.map((v) => ({ value: String(v), label: `${v}px` }))}
                />
              </Field>
              <Field label={S.exp.tokenGrid} hint={S.exp.tokenGridHint}>
                <TokenGridSelect testId="export-token-grid" />
              </Field>
            </>
          )}
          {stackMode ? null : (
            <Field label={S.exp.grid} layout="inline">
              <Toggle checked={exp.grid} onCheckedChange={(v) => setExp({ grid: v })} />
            </Field>
          )}
          <Field label={S.exp.transparent} layout="inline">
            <Toggle checked={exp.transparent} onCheckedChange={(v) => setExp({ transparent: v })} />
          </Field>
          {vtt ? (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5">
                <p className="m-0 min-w-0 text-sm tabular-nums" data-testid="export-info">
                  {vttLine}
                </p>
                {vttLine ? (
                  <IconButton
                    size="sm"
                    variant="ghost"
                    icon={<Copy />}
                    label={S.exp.vttCopyLabel}
                    onClick={() => void copyVtt()}
                    data-testid="export-vtt-copy"
                  />
                ) : null}
              </div>
              <p className="m-0 text-xs text-muted">{S.exp.vttNote}</p>
            </div>
          ) : (
            <p className="m-0 text-sm tabular-nums" data-testid="export-info">
              {layout
                ? `${S.exp.info(layout.pxWidth, layout.pxHeight)}${range === 'each' && multi ? ` × ${project.floors.length}` : ''}`
                : ''}
            </p>
          )}
          {tooLarge ? (
            <div data-testid="export-vtt-too-large">
              <Notice tone="danger">
                {S.exp.vttTooLarge(tooLarge.pxWidth, tooLarge.pxHeight, range === 'all' && multi)}
              </Notice>
            </div>
          ) : null}
          {!vtt && layout?.tokenGrid ? (
            <div className="flex flex-col gap-0.5">
              <p className="m-0 text-sm tabular-nums" data-testid="export-token-info">
                {S.exp.tokenGridInfo(
                  String(layout.tokenGrid * CELL_M),
                  tokenGridPx(layout.tokenGrid, layout.scale),
                )}
              </p>
              <p className="m-0 text-xs text-muted">{S.exp.tokenGridNote}</p>
            </div>
          ) : null}
          {shrunk ? <Notice tone="warning">{S.exp.tooLarge}</Notice> : null}
          {unveilReady ? (
            <div
              className="flex flex-col gap-1.5 border-t border-border pt-3"
              data-testid="export-unveil"
            >
              <p className="m-0 text-xs font-semibold text-muted">{S.exp.unveilTitle}</p>
              <p className="m-0 text-xs text-muted">{S.exp.unveilNote}</p>
              <Button
                size="sm"
                className="self-start"
                disabled={busy}
                onClick={() => void download(true)}
                data-testid="export-unveil-download"
              >
                {S.exp.unveil}
              </Button>
            </div>
          ) : null}
        </div>
        <div className="flex min-h-48 min-w-0 items-center justify-center rounded-md border border-border bg-surface-2 p-2">
          {empty ? (
            <p className="m-0 text-sm text-muted">{S.exp.empty}</p>
          ) : preview ? (
            <img
              src={preview}
              alt={S.exp.preview}
              className="checker max-h-[60dvh] max-w-full object-contain"
              data-testid="export-preview"
            />
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
