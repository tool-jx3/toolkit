/** 拼貼場景組：場景、團務卡、立繪卡、SD 卡與判定 cut-in 一次做一整套。規格：docs/refactor/specs/collage-set.md */
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { useArts } from '@/core/artlib/sources';
import { useAssetBitmaps } from '@/core/assets';
import { Button, Notice, Segmented, Tabs } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { ArrangeLayer, ElementList, QuickBar } from './Arrange';
import { boardClip, type ViewId } from './draw/board';
import { findEl } from './elements';
import { Inspector } from './Inspector';
import { artIds, BOARDS, type BoardId, imageIds, type SetDoc } from './model';
import { OutputTab } from './OutputTab';
import { assets } from './PicPicker';
import { BOARD_LABEL, S } from './strings';
import { CastTab, StyleTab, VerdictTab, WordsTab } from './tabs';
import { tool } from './themes';
import { ViewPick } from './ViewPick';

const { getFiles, beforeLoad } = docAssets(tool, assets, imageIds);
type Tab = 'style' | 'words' | 'cast' | 'els' | 'verdict' | 'out';

/** 畫面上會出現的字（下載字型用） */
const lettersOf = (d: SetDoc): string =>
  JSON.stringify([
    d.words,
    d.cast.map((c) => [c.name, c.tag, c.note, c.quote, c.line]),
    d.verdicts.map((v) => [v.title, v.sub]),
    d.boards[d.board].els.map((e) => e.text),
  ]) + Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');

export function App() {
  useAssetCleanup(tool, assets, imageIds);
  const [tab, setTab] = useState<Tab>('style');
  const [view, setView] = useState<ViewId>('all');
  const [play, setPlay] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const live = tool.use((d) => d);
  const d = useDeferredValue(live);
  const selected = findEl(live, picked) ? picked : null;
  const select = useCallback((id: string | null) => {
    setPicked(id);
    if (id) setTab('els');
  }, []);
  const shownView: ViewId = live.bare && view === 'base' ? 'all' : view;

  const arts = useArts(useMemo(() => artIds(d, [d.board]), [d]));
  const ids = useMemo(() => imageIds(d).filter((x): x is string => !!x), [d]);
  const { bitmaps, missing } = useAssetBitmaps(assets, ids);
  const f = d.fonts;
  const letters = usePictureFonts(
    [
      [f.display.family, f.display.weight],
      [f.body.family, f.body.weight],
      [f.body.family, f.display.weight],
      [f.body.family, f.small.weight],
      [f.small.family, f.small.weight],
    ],
    useMemo(() => lettersOf(d), [d]),
  );
  const editing = !play && tab !== 'out';
  const stamp = `${arts.tick}-${letters}`;
  const clip = useMemo(
    () =>
      boardClip(d, bitmaps, {
        board: d.board,
        view: shownView,
        stamp,
        still: editing,
        ...(editing && selected ? { focus: selected } : {}),
      }),
    [d, bitmaps, shownView, stamp, editing, selected],
  );
  const playback = useClipPlayback(clip, d.board === 'cutin' ? 1 : 0);
  const board = live.board;
  return (
    <DocToolShell
      pictureFonts={false}
      tool={tool}
      usage={S.usage}
      getFiles={getFiles}
      beforeLoad={beforeLoad}
      onReset={() => setPicked(null)}
      settings={
        <Tabs<Tab>
          aria-label="設定分類"
          value={tab}
          onValueChange={(t) => {
            setTab(t);
            if (t === 'verdict' && board !== 'cutin')
              tool.edit((q) => {
                q.board = 'cutin';
              });
          }}
          items={[
            {
              value: 'style',
              label: '風格',
              content: <StyleTab onChanged={() => setPicked(null)} />,
            },
            { value: 'words', label: '字與圖', content: <WordsTab /> },
            { value: 'cast', label: '角色', content: <CastTab /> },
            {
              value: 'els',
              label: '元素',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <ElementList selected={selected} onSelect={select} view={shownView} />
                  {selected ? (
                    <Inspector id={selected} />
                  ) : (
                    <p className="m-0 text-sm text-muted">
                      點清單或畫面上的東西，這裡就會出現它的設定。
                    </p>
                  )}
                </div>
              ),
            },
            { value: 'verdict', label: '判定', content: <VerdictTab /> },
            {
              value: 'out',
              label: '匯出',
              content: (
                <OutputTab clip={clip} playback={playback} view={shownView} onView={setView} />
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<BoardId>
            aria-label="版面"
            className="flex-wrap"
            value={board}
            onValueChange={(b) => {
              setPicked(null);
              tool.edit((q) => {
                q.board = b;
              });
            }}
            options={BOARDS.map((b) => ({ value: b, label: BOARD_LABEL[b] }))}
          />
          <PictureMotionStage
            clip={clip}
            playback={playback}
            transport={!editing}
            label={`${BOARD_LABEL[board]}的預覽`}
            testId="collage-canvas"
          >
            {editing ? (
              <ArrangeLayer view={shownView} selected={selected} onSelect={select} />
            ) : null}
          </PictureMotionStage>
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            {tab === 'out' ? null : (
              <Segmented<'edit' | 'play'>
                size="sm"
                aria-label="編輯或播放"
                value={play ? 'play' : 'edit'}
                onValueChange={(v) => setPlay(v === 'play')}
                options={[
                  { value: 'edit', label: '編輯' },
                  { value: 'play', label: '播放' },
                ]}
              />
            )}
            <ViewPick label="看哪一層" view={shownView} onView={setView} />
            {arts.pending ? (
              <span className="text-sm text-muted">還有 {arts.pending} 張圖在準備…</span>
            ) : null}
          </div>
          {editing ? <QuickBar selected={selected} onSelect={select} /> : null}
          {arts.failed ? (
            <Notice
              tone="warning"
              action={
                <Button size="sm" onClick={() => location.reload()}>
                  重新整理
                </Button>
              }
            >
              有內建的圖沒有下載成功，請檢查網路。
            </Notice>
          ) : null}
          {missing.length ? (
            <Notice tone="warning">有 {missing.length} 張上傳的圖讀不到了，請重新上傳。</Notice>
          ) : null}
        </div>
      }
    />
  );
}
