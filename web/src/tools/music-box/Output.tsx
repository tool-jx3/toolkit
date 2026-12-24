/** 匯出：聲音、圖與動圖、影片、紙帶、玩家的網頁、分享連結。 */
import { Link, Music } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { downloadBlob, safeFileName } from '@/core/files';
import { exportAnimation } from '@/core/timeline';
import {
  Button,
  ExportPanel,
  Field,
  FieldRow,
  Notice,
  NumberInput,
  Section,
  Segmented,
  useWebpSupport,
} from '@/ui';
import { AudioExport } from '@/ui/AudioExport';
import { exportClipMovie } from '@/ui/clipMovie';
import { PictureExport } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { ShareLinkDialog } from '@/ui/InteractiveHtmlDialog';
import { clipSource } from '@/ui/PictureMotion';
import { PicturePdfButton } from '@/ui/PicturePdf';
import { PlayerHtmlButton } from '@/ui/PlayerHtml';
import {
  buildHtml,
  clipOf,
  htmlFileName,
  loopDoc,
  SHARE_MAX,
  shareOf,
  sizeOf,
  withStage,
} from './exporting';
import { writeMidi } from './midi';
import { type MusicBoxDoc, tool } from './model';
import { renderSound } from './offline';
import { momentAt, paintMoment } from './scene';
import { extrasNow, live, usePlan } from './session';
import { S } from './strings';
import { PAGE, printPages, printPlan, stripPicture } from './strip';

const F = createDocFields(tool);
const strip = <K extends keyof MusicBoxDoc['strip']>(k: K) => ({
  get: (d: MusicBoxDoc) => d.strip[k],
  set: (d: MusicBoxDoc, v: MusicBoxDoc['strip'][K]) => {
    d.strip[k] = v;
  },
});
const print = <K extends keyof MusicBoxDoc['print']>(k: K) => ({
  get: (d: MusicBoxDoc) => d.print[k],
  set: (d: MusicBoxDoc, v: MusicBoxDoc['print'][K]) => {
    d.print[k] = v;
  },
});
const play = <K extends keyof MusicBoxDoc['play']>(k: K) => ({
  get: (d: MusicBoxDoc) => d.play[k],
  set: (d: MusicBoxDoc, v: MusicBoxDoc['play'][K]) => {
    d.play[k] = v;
  },
});
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Pictures({ name, clear }: { name: string; clear: boolean }) {
  const d = tool.use((v) => v);
  const webp = useWebpSupport();
  const bars = Math.ceil(d.beats / d.bar);
  const [from, setFrom] = useState(1);
  const [many, setMany] = useState('2');
  const start = Math.min(from, bars);
  const part = useMemo(() => loopDoc(d, start - 1, Number(many)), [d, start, many]);
  const seconds = (part.beats * 60) / d.bpm;
  return (
    <Section title="圖片與動圖" persistKey="music-box:pictures">
      <FieldRow>
        <Field label="動圖從第幾小節">
          <NumberInput value={start} min={1} max={bars} onChange={setFrom} />
        </Field>
        <Field label="幾小節">
          <Segmented
            value={many}
            onValueChange={setMany}
            fullWidth
            options={['1', '2', '4'].map((v) => ({ value: v, label: v }))}
          />
        </Field>
      </FieldRow>
      <p className="m-0 text-xs text-muted">
        動圖一輪 {seconds.toFixed(1)} 秒，頭尾接得起來；沒有聲音。
      </p>
      <ExportPanel
        title="圖片與動圖"
        formats={[
          { id: 'png', label: 'PNG', description: '畫面上現在這一刻，不會動。', animated: false },
          {
            id: 'webp',
            label: 'WebP',
            description: '會動，檔案小；CCFOLIA 可以用。',
            animated: true,
            disabled: !webp,
            disabledReason: webp ? undefined : '這個瀏覽器不支援輸出 WebP。',
          },
          {
            id: 'gif',
            label: 'GIF',
            description: '會動，哪裡都能貼；最多 256 色。',
            animated: true,
          },
          { id: 'apng', label: 'APNG', description: '會動，最清楚，檔案最大。', animated: true },
        ]}
        defaultSettings={{ format: 'png', fps: 15, scale: 1, plays: 0 }}
        fpsOptions={[10, 15, 20, 30]}
        scaleOptions={[0.5, 0.75, 1, 1.5, 2]}
        baseSize={sizeOf(d.aspect)}
        resetKey={d}
        headerShortcut
        onExport={async (s, { signal, onProgress }) => {
          live.pause();
          if (s.format === 'png') {
            const size = sizeOf(d.aspect);
            const c = document.createElement('canvas');
            c.width = Math.round(size.width * s.scale);
            c.height = Math.round(size.height * s.scale);
            const g = c.getContext('2d');
            if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
            await withStage(d, extrasNow(), async (stage) => {
              const t = live.time();
              const m = momentAt(d, live.plan(), t);
              if (t <= 0.01) m.pose = { ...m.pose, lid: 1 };
              paintMoment(g, stage, d, c.width, c.height, m, { t });
            });
            const blob = await new Promise<Blob>((ok, no) =>
              c.toBlob((b) => (b ? ok(b) : no(new Error('存不成 PNG。'))), 'image/png'),
            );
            return {
              blob,
              fileName: `${safeFileName(name)}.png`,
              width: c.width,
              height: c.height,
            };
          }
          return withStage(part, extrasNow(), async (stage) => {
            const r = await exportAnimation(clipSource(clipOf(part, stage)), {
              format: s.format as 'gif' | 'webp' | 'apng',
              fps: s.fps,
              plays: s.plays,
              scale: s.scale,
              fileName: safeFileName(name),
              signal,
              onProgress,
              ...(s.format === 'webp' ? { webpQuality: 0.86 } : {}),
            });
            return r;
          });
        }}
      />
      {clear && (
        <p className="m-0 text-xs text-muted">背景選了「透明」，圖片與動圖的背景也是透明的。</p>
      )}
    </Section>
  );
}

function Movie({ name, clear }: { name: string; clear: boolean }) {
  const d = tool.use((v) => v);
  const plan = usePlan();
  const [rounds, setRounds] = useState('2');
  const loop = d.end === 'loop';
  const seconds = loop ? plan.total * Number(rounds) : plan.total;
  return (
    <Section title="影片（有聲音）" persistKey="music-box:movie">
      <p className="m-0 text-xs text-muted">整首從頭到尾，{time(seconds)}。</p>
      {loop && (
        <Field label="重複幾次">
          <Segmented
            value={rounds}
            onValueChange={setRounds}
            options={['1', '2', '4', '8'].map((v) => ({ value: v, label: `${v} 次` }))}
          />
        </Field>
      )}
      <ExportPanel
        title="影片"
        formats={[
          {
            id: 'mp4',
            label: 'MP4',
            description: clear
              ? '影片沒有透明，會墊深色的底；要透明請選 WebM。'
              : '手機、X、剪輯軟體都能用。',
            animated: true,
          },
          {
            id: 'webm',
            label: 'WebM',
            description: clear ? '背景透明，OBS 可以直接疊。' : '連背景一起存。',
            animated: true,
          },
        ]}
        defaultSettings={{ format: 'mp4', fps: 30, scale: 1 }}
        fpsOptions={[24, 30, 60]}
        scaleOptions={[0.5, 0.75, 1, 1.5]}
        baseSize={sizeOf(d.aspect)}
        resetKey={d}
        onExport={async (s, ctx) => {
          live.pause();
          const n = loop ? Number(rounds) : 1;
          const one = await renderSound(d);
          const pcm = {
            ...one,
            channels: one.channels.map((c) => {
              const all = new Float32Array(c.length * n);
              for (let i = 0; i < n; i++) all.set(c, i * c.length);
              return all;
            }),
          };
          return withStage(d, extrasNow(), (stage) => {
            const clip = clipOf(d, stage);
            const base = clip.render!;
            return exportClipMovie(
              {
                ...clip,
                duration: clip.duration * n,
                render: (g, t) => {
                  if (clear && s.format === 'mp4') {
                    g.fillStyle = '#14151d';
                    g.fillRect(0, 0, clip.width, clip.height);
                  }
                  base(g, loop ? t % clip.duration : t);
                },
              },
              { pcm, start: 0 },
              { format: s.format, fps: s.fps, scale: s.scale, name, fallback: S.name },
              ctx,
            );
          });
        }}
      />
    </Section>
  );
}

function Paper({ name }: { name: string }) {
  const d = tool.use((v) => v);
  const picture = useMemo(() => stripPicture(d), [d]);
  const p = useMemo(() => printPlan(d), [d]);
  return (
    <>
      <Section title="當道具的紙帶" persistKey="music-box:strip" defaultOpen={false}>
        <F.Color label="紙的顏色" {...strip('paper')} />
        <F.Slide label="一條幾小節" min={1} max={32} {...strip('bars')} />
        <F.Switch label="寫曲名" {...strip('heading')} />
        <F.Switch label="寫音名" hint="當謎題時關掉，玩家要自己對。" {...strip('names')} />
        <F.Switch label="畫格線" {...strip('grid')} />
        <PictureExport current={{ name: `${name}-紙帶`, picture }} />
      </Section>
      <Section title="真的拿去打洞的紙帶" persistKey="music-box:print" defaultOpen={false}>
        {d.comb === 'full' ? (
          <Notice tone="info">
            先到「聲音」把音梳換成 30 音或 15 音，才對得上市面上的手搖音樂盒。
          </Notice>
        ) : (
          <>
            <p className="m-0 text-sm text-muted">
              紙帶寬 {p.wide} 公釐、長 {p.long} 公釐，分成 {p.pieces} 段，印 {p.pages} 張 A4 橫的。
              每家的尺寸不一定一樣，先印一張和你的紙帶比對，再打洞。
            </p>
            <F.Slide label="音和音的距離" min={1} max={6} step={0.05} unit="mm" {...print('gap')} />
            <F.Slide
              label="紙邊到第一個音"
              min={2}
              max={20}
              step={0.5}
              unit="mm"
              {...print('edge')}
            />
            <F.Slide label="一拍多長" min={3} max={30} step={0.5} unit="mm" {...print('beat')} />
            <F.Slide label="洞多大" min={1} max={5} step={0.1} unit="mm" {...print('hole')} />
            <F.Switch label="高低相反" hint="有的機器低音在另一邊。" {...print('flip')} />
            {p.missing > 0 && (
              <Notice tone="warning">有 {p.missing} 個音這種音梳沒有，印出來會少這些洞。</Notice>
            )}
            {p.tight > 0 && (
              <Notice tone="warning">
                有 {p.tight} 個地方同一個音連得太近（不到 7
                公釐），真的機器可能來不及彈第二次；把「一拍多長」調大。
              </Notice>
            )}
            <PicturePdfButton
              label="存成 PDF（A4 橫的）"
              name={`${name}-打洞紙帶`}
              size={PAGE}
              testId="strip-pdf"
              build={() => printPages(d).map((picture) => ({ picture }))}
            />
            <p className="m-0 text-xs text-muted">列印時選「實際大小」，不要選「符合頁面」。</p>
          </>
        )}
      </Section>
    </>
  );
}

function Player() {
  const d = tool.use((v) => v);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const link = useMemo(() => (open ? shareOf(d) : null), [open, d]);
  const images = (d.lid === 'own' && d.lidImage) || (d.figure === 'own' && d.figureImage);
  const build = useCallback(() => {
    live.pause();
    return buildHtml(d, extrasNow());
  }, [d]);
  return (
    <Section title="給玩家的網頁" persistKey="music-box:player">
      <F.Seg
        label="怎麼播"
        options={[
          { value: 'crank', label: '玩家自己轉' },
          { value: 'auto', label: '打開就播' },
        ]}
        {...play('mode')}
      />
      <F.Text
        label="打開前的字"
        rows={2}
        maxLength={300}
        placeholder="桌上放著一個上了鎖的音樂盒……"
        {...play('intro')}
      />
      <F.Text
        label="播完之後的字"
        hint={d.end === 'loop' ? '「一直重複」的曲子不會播完，這段字不會出現。' : undefined}
        rows={3}
        maxLength={600}
        {...play('done')}
      />
      <div className="flex flex-wrap gap-2">
        <PlayerHtmlButton
          build={build}
          fileName={htmlFileName(d)}
          note="一個檔案，不用連網，手機也能開。第一次產生要拍 70 幾張圖，慢的電腦要等一下。"
          testId="player-html"
          disabled={!d.notes.length}
        />
        <Button
          ref={trigger}
          icon={<Link />}
          disabled={!d.notes.length}
          onClick={() => setOpen(true)}
          data-testid="share"
        >
          分享連結
        </Button>
      </div>
      {images && (
        <p className="m-0 text-sm text-muted">連結帶不走自己的圖；要有自己的圖請用玩家的 HTML。</p>
      )}
      <ShareLinkDialog
        open={open}
        onOpenChange={setOpen}
        strings={S.share}
        url={link?.url ?? null}
        tooLong={link?.tooLong ?? false}
        maxLength={SHARE_MAX}
        returnFocus={trigger.current}
        data-testid="share-dialog"
      />
    </Section>
  );
}

export function OutputTab() {
  const d = tool.use((v) => v);
  const name = d.title.trim() || S.name;
  const clear = d.back === 'clear';
  if (!d.notes.length)
    return <Notice tone="info">紙帶上還沒有洞。先到「曲子」挑一首，或在下面的紙帶上打洞。</Notice>;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Pictures name={name} clear={clear} />
      <Movie name={name} clear={clear} />
      <Section title="聲音" persistKey="music-box:audio">
        <AudioExport
          current={{ name, build: () => renderSound(d), loop: d.end === 'loop' }}
          testId="audio"
        />
        <Button
          icon={<Music />}
          data-testid="midi"
          onClick={() =>
            downloadBlob(
              new Blob([writeMidi(d) as BlobPart], { type: 'audio/midi' }),
              `${safeFileName(name)}.mid`,
            )
          }
        >
          下載 MIDI
        </Button>
      </Section>
      <Player />
      <Paper name={name} />
    </div>
  );
}
