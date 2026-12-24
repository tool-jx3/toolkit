/** 影片交件檢查：放影片，自動切鏡頭、挑出可疑的地方，照檢查表看完，匯出要改的清單與報告。規格：docs/refactor/specs/video-check.md */
import {
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Film,
  Flag,
  Scissors,
  StepBack,
  StepForward,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Button,
  IconButton,
  Notice,
  playbackShortcuts,
  Segmented,
  Select,
  type Shortcut,
  Tabs,
  usePlaybackTime,
  useToast,
  WindowDrop,
} from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { VIEWS, type View } from './checks';
import { frameAt } from './measure';
import { assetIds, assets, currentOf, type Note, tool, type Video, videoOf } from './model';
import {
  ACCEPT,
  AddVideos,
  CheckTab,
  FindTab,
  JobBar,
  NoteTab,
  OutTab,
  useAddFiles,
  VideoTab,
} from './Panels';
import { type Guide, type Look, Player, type PlayerHandle, usePlayer } from './Player';
import { addNote, openSample, restoreSample, splitAt, useSession } from './session';
import { openFindings, openNotes, shotAt } from './status';
import { clockText, S, VIEW_LABEL } from './strings';
import { CompareView, type Go, JointsView, PagesView, ShotsView } from './Views';

const files = docAssets(tool, assets, assetIds);
type Tab = 'video' | 'find' | 'check' | 'note' | 'out';

export function App() {
  const doc = tool.use((d) => d);
  const video = currentOf(doc);
  const id = video?.id ?? '';
  const clip = useSession((s) => s.clips[id]);
  const measures = useSession((s) => s.measures[id]);
  const sound = useSession((s) => s.sounds[id]);
  const error = useSession((s) => s.errors[id]);
  const player = usePlayer(clip);
  const [tab, setTab] = useState<Tab>('video');
  const [view, setView] = useState<View>('play');
  const [look, setLook] = useState<Look>('plain');
  const [guide, setGuide] = useState<Guide>('none');
  const [picked, setPicked] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [report, setReport] = useState({ shots: true, done: false });
  useAssetCleanup(tool, assets, assetIds);
  useEffect(restoreSample, []);

  const note = video?.notes.find((n) => n.id === picked) ?? null;
  const go: Go = {
    seek: (t) => {
      setView('play');
      setDrawing(false);
      player.seek(t);
    },
    note: async (t, item = '', text = '') => {
      player.seek(t);
      const made = await addNote(id, t, { item, text });
      if (!made) {
        setTab('note');
        return;
      }
      setPicked(made);
      setView('play');
      setTab('note');
      setDrawing(false);
    },
  };
  const step = (by: number) => {
    const times = measures?.times ?? clip?.starts;
    if (!times) return player.seek(Math.max(0, player.clock.time + by / 30));
    const i = frameAt(times, player.clock.time);
    player.seek(times[Math.min(times.length - 1, Math.max(0, i + by))]!);
  };
  const jump = (by: number) => {
    if (!video?.shots.length) return;
    const now = shotAt(video, player.clock.time);
    /* 往前：已經在這個鏡頭裡面時先回到它的開頭 */
    const inside = player.clock.time - video.shots[now]!.start > 0.3;
    const i = by < 0 && inside ? now : Math.min(video.shots.length - 1, Math.max(0, now + by));
    player.seek(video.shots[i]!.start);
  };
  const live = !!clip && view === 'play';
  /* 不能播的時候只列在說明裡，不攔按鍵 */
  const shortcuts: Shortcut[] = [
    ...playbackShortcuts({ toggle: player.toggle, rewind: player.rewind }),
    { keys: ',', label: '上一格', group: '播放', handler: () => step(-1) },
    { keys: '.', label: '下一格', group: '播放', handler: () => step(1) },
    { keys: '[', label: '上一個鏡頭', group: '播放', handler: () => jump(-1) },
    { keys: ']', label: '下一個鏡頭', group: '播放', handler: () => jump(1) },
    { keys: 'n', label: '記下這一格', group: '檢查', handler: () => go.note(player.clock.time) },
  ].map((s) => (live ? s : { ...s, handler: undefined }));
  const finds = video ? openFindings(video).length : 0;
  const todo = video ? openNotes(video).length : 0;
  const count = (label: string, n: number) => (n ? `${label} ${n}` : label);

  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={shortcuts}
      {...files}
      settings={
        <Tabs<Tab>
          aria-label="設定分類"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: 'video', label: '影片', content: <VideoTab video={video} /> },
            {
              value: 'find',
              label: count('該看的', finds),
              content: <FindTab video={video} go={go} />,
            },
            {
              value: 'check',
              label: '檢查表',
              content: (
                <CheckTab
                  video={video}
                  onView={(v, found) => {
                    setView(v);
                    if (found) setTab('find');
                  }}
                />
              ),
            },
            {
              value: 'note',
              label: count('要改的', todo),
              content: (
                <NoteTab
                  video={video}
                  picked={picked}
                  pick={(n: Note | null) => {
                    setPicked(n?.id ?? null);
                    setDrawing(false);
                  }}
                  drawing={drawing}
                  setDrawing={(on) => {
                    if (on && note) go.seek(note.time);
                    setDrawing(on);
                  }}
                  go={go}
                />
              ),
            },
            {
              value: 'out',
              label: '匯出',
              content: <OutTab video={video} set={report} setSet={setReport} />,
            },
          ]}
        />
      }
      preview={
        video ? (
          <div className="flex min-w-0 flex-col gap-3">
            <DropAnywhere />
            <JobBar id={id} />
            {error ? <Notice tone="danger">{error}</Notice> : null}
            <Segmented<View>
              aria-label="怎麼看"
              value={view}
              onValueChange={setView}
              options={VIEWS.map((value) => ({ value, label: VIEW_LABEL[value] }))}
            />
            {/* 一直留著，換到別的看法再回來還停在同一個時間 */}
            <div hidden={view !== 'play'} className="min-w-0">
              {clip ? (
                <Player
                  clip={clip}
                  video={video}
                  player={player}
                  measures={measures}
                  sound={sound}
                  look={look}
                  guide={guide}
                  note={note}
                  drawing={drawing}
                  onBox={(box) => {
                    tool.edit((d) => {
                      const n = videoOf(d, id)?.notes.find((q) => q.id === picked);
                      if (n) n.box = box;
                    });
                    setDrawing(false);
                  }}
                >
                  {drawing ? (
                    <Notice>在畫面上拖出一個框，把要改的地方圈起來。</Notice>
                  ) : (
                    <Controls
                      video={video}
                      player={player}
                      step={step}
                      jump={jump}
                      canSplit={!!measures && !!video.info}
                      note={() => go.note(player.clock.time)}
                      times={measures?.times ?? clip.starts}
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <Segmented<Look>
                      aria-label="換個樣子看"
                      value={look}
                      onValueChange={setLook}
                      options={[
                        { value: 'plain', label: '原本的樣子' },
                        { value: 'mirror', label: '左右相反' },
                        { value: 'gray', label: '黑白' },
                      ]}
                    />
                    <Select<Guide>
                      aria-label="參考線"
                      className="w-60"
                      value={guide}
                      onValueChange={setGuide}
                      options={[
                        { value: 'none', label: '沒有參考線' },
                        { value: 'phone', label: '直式短片：避開手機介面（約略）' },
                        { value: 'tv', label: '字幕安全範圍（四邊各 5%）' },
                        { value: 'thirds', label: '三分線' },
                      ]}
                    />
                  </div>
                </Player>
              ) : (
                <div className="flex flex-col gap-3">
                  <Notice tone="warning">{S.gone}</Notice>
                  <AddVideos label={`再放一次「${video.name}」`} />
                </div>
              )}
            </div>
            {view === 'shots' ? <ShotsView key={id} video={video} go={go} /> : null}
            {view === 'joints' ? <JointsView key={id} video={video} go={go} /> : null}
            {view === 'compare' ? <CompareView key={id} video={video} go={go} /> : null}
            {view === 'pages' ? (
              <PagesView key={id} doc={doc} video={video} shots={report.shots} done={report.done} />
            ) : null}
          </div>
        ) : (
          <Welcome />
        )
      }
    />
  );
}

function DropAnywhere() {
  const add = useAddFiles();
  return (
    <WindowDrop accept={ACCEPT} readNow={false} label="放開就加進來" icon={<Film />} onDrop={add} />
  );
}

function Welcome() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <DropAnywhere />
      <AddVideos
        label="把影片拖到這裡"
        hint="MP4、WebM、MOV，或會動的 GIF、APNG、WebP。只在這個瀏覽器裡看，不會上傳。"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" icon={<CirclePlay />} onClick={openSample}>
          用範例影片試試
        </Button>
        <span className="text-sm text-muted">{S.empty}</span>
      </div>
    </div>
  );
}

function Where({
  video,
  player,
  times,
}: {
  video: Video;
  player: PlayerHandle;
  times: ArrayLike<number> | undefined;
}) {
  const t = usePlaybackTime(player.clock);
  return (
    <span className="text-sm text-muted tabular-nums" data-testid="check-where">
      {clockText(t)}
      {video.shots.length ? `・第 ${shotAt(video, t) + 1} 個鏡頭` : ''}
      {times?.length ? `・第 ${frameAt(times, t) + 1} 格` : ''}
    </span>
  );
}
function Controls({
  video,
  player,
  step,
  jump,
  canSplit,
  note,
  times,
}: {
  video: Video;
  player: PlayerHandle;
  step: (by: number) => void;
  jump: (by: number) => void;
  canSplit: boolean;
  note: () => void;
  times: ArrayLike<number> | undefined;
}) {
  const toast = useToast();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="primary" icon={<Flag />} onClick={note}>
        記下這一格
      </Button>
      <span className="flex">
        <IconButton label="上一個鏡頭" icon={<ChevronLeft />} onClick={() => jump(-1)} />
        <IconButton label="上一格" icon={<StepBack />} onClick={() => step(-1)} />
        <IconButton label="下一格" icon={<StepForward />} onClick={() => step(1)} />
        <IconButton label="下一個鏡頭" icon={<ChevronRight />} onClick={() => jump(1)} />
      </span>
      <Button
        icon={<Scissors />}
        disabled={!canSplit}
        onClick={async () => {
          player.pause();
          if (!(await splitAt(video.id, player.clock.time)))
            toast({ title: '這裡已經是切點了。', tone: 'warning' });
        }}
      >
        從這格切開
      </Button>
      <Where video={video} player={player} times={times} />
    </div>
  );
}
