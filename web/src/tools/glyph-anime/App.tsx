/** 會動的字元畫：圖片、影片、內建畫面變成會動的字。規格：docs/refactor/specs/glyph-anime.md */

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { interactiveFileName, mountedHtml } from '@/core/interactive';
import {
  Button,
  Field,
  ImageDrop,
  LoopThumb,
  Notice,
  Section,
  Tabs,
  TemplateGallery,
  TextOutputPanel,
  ThumbChoice,
  useToast,
} from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { PictureMotionExport, PictureMotionStage, useClipPlayback } from '@/ui/PictureMotion';
import { PlayerHtmlButton } from '@/ui/PlayerHtml';
import { useFacesVersion } from '@/ui/usePictureFaces';
import { SCENES as FIELD_SCENES, type SceneId } from './fields';
import { CHARSET_IDS, CHARSETS } from './glyphs';
import { addMedia, loadFootage } from './media';
import {
  applyColors,
  applyPreset,
  assets,
  COLORS,
  type GlyphDoc,
  INKS,
  imageIds,
  initialDoc,
  LOOKS,
  PRESETS,
  RATIOS,
  SOURCES,
  setMedia,
  tool,
} from './model';
import { MOTIONS, type MotionId } from './motion';
import { mountPlay, type PlayConfig, playCss } from './play';
import { type Anime, anime, type Footage } from './stage';
import { INK_LABEL, LOOK_LABEL, MOTION_LABEL, S, SCENE_LABEL, SOURCE_LABEL } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const THUMB = { w: 176, h: 112 };

const minis = new Map<string, Anime>();
function paintMini(ctx: CanvasRenderingContext2D, key: string, make: () => GlyphDoc, u: number) {
  let a = minis.get(key);
  if (!a) {
    const d = make();
    a = anime(
      {
        ...d,
        cols: Math.min(44, Math.round(d.cols * 0.5)),
        cell: 9,
        glow: 0,
        crt: 0,
        clear: false,
      },
      null,
    );
    if (minis.size > 60) minis.clear();
    minis.set(key, a);
  }
  const { clip } = a;
  ctx.fillStyle = make().back;
  ctx.fillRect(0, 0, THUMB.w, THUMB.h);
  const wide = clip.width / clip.height > 2.2;
  const k = Math[wide ? 'min' : 'max'](THUMB.w / clip.width, THUMB.h / clip.height);
  ctx.translate((THUMB.w - clip.width * k) / 2, (THUMB.h - clip.height * k) / 2);
  ctx.scale(k, k);
  clip.render!(ctx, u * clip.duration);
}
const TEMPLATES = PRESETS.map((p) => {
  const make = () => {
    const d = initialDoc();
    applyPreset(d, p);
    return d;
  };
  return {
    id: p.id,
    name: p.name,
    data: p,
    thumbnail: ({ playing }: { playing: boolean }) => (
      <LoopThumb
        width={THUMB.w}
        height={THUMB.h}
        draw={(ctx, u) => paintMini(ctx, `preset-${p.id}`, make, u)}
        playing={playing}
        stillTime={p.patch.motion === 'rain' ? 0.6 : 0.2}
        period={p.patch.seconds ?? 6}
      />
    ),
  };
});

function MediaField({ footage }: { footage: Footage | null }) {
  const toast = useToast();
  const media = tool.use((d) => d.media);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <ImageDrop
        label={busy ? '讀取中…' : '拖放或貼上圖片、GIF、影片'}
        hint="PNG、JPG、WebP、GIF、APNG、MP4、WebM。影片取前 12 秒。"
        accept="image/*,video/*"
        compact
        library="item"
        onFiles={async (list) => {
          const file = list[0];
          if (!file || busy) return;
          setBusy(true);
          try {
            const r = await addMedia(file);
            tool.edit((d) => setMedia(d, r.ref, r.moving));
            if (!r.persisted)
              toast({ title: '這個檔案沒存進瀏覽器，重新整理後會不見', tone: 'warning' });
          } catch (e) {
            toast({
              title: `讀不了「${file.name}」`,
              description: e instanceof Error ? e.message : undefined,
              tone: 'danger',
            });
          }
          setBusy(false);
        }}
      />
      {media && (
        <div className="flex items-center gap-2 text-sm">
          <span className="min-w-0 flex-1 truncate">
            {media.name}（{media.width} × {media.height}
            {footage && footage.frames.length > 1 ? `，${footage.frames.length} 格` : ''}）
          </span>
          <Button size="sm" onClick={() => tool.edit((d) => setMedia(d, null, false))}>
            拿掉
          </Button>
        </div>
      )}
    </>
  );
}
function SourceTab({ footage, missing }: { footage: Footage | null; missing: boolean }) {
  const source = tool.use((d) => d.source);
  const emblem = tool.use((d) => d.emblem);
  const scene = tool.use((d) => d.scene);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="範本" persistKey="glyph-anime:preset">
        <TemplateGallery
          templates={TEMPLATES}
          size="sm"
          confirm={false}
          aria-label="範本"
          onApply={(t) => tool.edit((d) => applyPreset(d, t.data))}
        />
      </Section>
      <Section title="畫什麼" persistKey="glyph-anime:source">
        <F.Pick
          label="來源"
          {...F.on('source')}
          options={SOURCES.map((value) => ({ value, label: SOURCE_LABEL[value] }))}
        />
        {source === 'scene' && (
          <Field label="畫面">
            <ThumbChoice
              aria-label="畫面"
              value={scene}
              onValueChange={(v: SceneId) =>
                tool.edit((d) => {
                  d.scene = v;
                })
              }
              options={(Object.keys(SCENE_LABEL) as SceneId[])
                .filter((v) => FIELD_SCENES.includes(v))
                .map((value) => ({ value, label: SCENE_LABEL[value] }))}
              thumbWidth={THUMB.w}
              thumbHeight={THUMB.h}
              minItemWidth={92}
              stillTime={0.2}
              draw={(ctx, v, u) =>
                paintMini(
                  ctx,
                  `scene-${v}`,
                  () => ({ ...initialDoc(), scene: v, cols: 72 }),
                  u ?? 0.2,
                )
              }
            />
          </Field>
        )}
        {source === 'image' && (
          <>
            {missing && <Notice tone="warning">這個檔案已經不在這個瀏覽器裡，請再放一次。</Notice>}
            <Field label="檔案">
              <MediaField footage={footage} />
            </Field>
          </>
        )}
        {source === 'emblem' && (
          <Field label="標誌">
            <EmblemPicker
              value={emblem}
              onChange={(v) =>
                tool.edit((d) => {
                  if (v) d.emblem = v;
                })
              }
            />
          </Field>
        )}
        {source === 'text' && (
          <F.Text label="文字" rows={2} maxLength={60} testId="glyph-text" {...F.on('text')} />
        )}
        {source !== 'image' && (
          <F.Pick
            label="畫面比例"
            {...F.on('ratio')}
            options={RATIOS.map((value) => ({ value, label: value }))}
          />
        )}
      </Section>
    </div>
  );
}
function LookTab() {
  const look = tool.use((d) => d.look);
  const charset = tool.use((d) => d.charset);
  const ink = tool.use((d) => d.ink);
  const image = tool.use((d) => d.source === 'image');
  const clear = tool.use((d) => d.clear);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="字" persistKey="glyph-anime:glyph">
        <F.Seg
          label="畫法"
          {...F.on('look')}
          options={LOOKS.map((value) => ({ value, label: LOOK_LABEL[value] }))}
        />
        {look === 'chars' && (
          <>
            <F.Pick
              label="用什麼字"
              {...F.on('charset')}
              options={[
                ...CHARSET_IDS.map((value) => ({
                  value,
                  label: `${CHARSETS[value].label}　${CHARSETS[value].chars.trim().slice(0, 10)}`,
                })),
                { value: 'custom' as const, label: '自己打' },
              ]}
            />
            {charset === 'custom' && (
              <F.Text
                label="自己的字"
                maxLength={80}
                placeholder="例如：魔女之夜 或 01<>"
                hint="順序沒關係，會照濃淡排；有中文就會用正方形的格子。"
                testId="glyph-chars"
                {...F.on('chars')}
              />
            )}
          </>
        )}
        <F.Slide label="一行幾個字" min={16} max={220} {...F.on('cols')} />
        <F.Slide
          label="字級"
          min={6}
          max={32}
          unit="px"
          hint="只影響匯出的大小。"
          {...F.on('cell')}
        />
        <F.Switch label="粗一點" {...F.on('bold')} />
      </Section>
      <Section title="明暗" persistKey="glyph-anime:light">
        <F.Slide label="亮度" min={-100} max={100} {...F.on('bright')} />
        <F.Slide label="對比" min={20} max={300} unit="%" {...F.on('contrast')} />
        <F.Slide
          label="網點"
          min={0}
          max={100}
          unit="%"
          hint="用疏密表現深淺；點字和方塊開一點比較好看。"
          {...F.on('dither')}
        />
        <F.Switch label="反轉" hint="亮的變暗；白底的圖用。" {...F.on('invert')} />
      </Section>
      <Section title="顏色" persistKey="glyph-anime:color">
        <Field label="現成的配色">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <Button key={c.name} size="sm" onClick={() => tool.edit((d) => applyColors(d, c))}>
                <span
                  className="flex overflow-hidden rounded-sm border border-border"
                  aria-hidden="true"
                >
                  {[c.back, c.color, c.color2].map((v) => (
                    <span key={v} className="block h-3 w-2.5" style={{ background: v }} />
                  ))}
                </span>
                {c.name}
              </Button>
            ))}
          </div>
        </Field>
        <F.Seg
          label="上色"
          {...F.on('ink')}
          options={INKS.filter((v) => image || v !== 'original').map((value) => ({
            value,
            label: INK_LABEL[value],
          }))}
        />
        {!(ink === 'original' && image) && <F.Color label="字的顏色" {...F.on('color')} />}
        {ink === 'gradient' && <F.Color label="另一端的顏色" {...F.on('color2')} />}
        <F.Slide label="暗的地方字也淡" min={0} max={100} unit="%" {...F.on('shade')} />
        <F.Slide label="發光" min={0} max={100} unit="%" {...F.on('glow')} />
        <F.Switch label="背景透明" {...F.on('clear')} />
        {!clear && (
          <>
            <F.Color label="背景的顏色" {...F.on('back')} />
            <F.Slide
              label="舊螢幕"
              min={0}
              max={100}
              unit="%"
              hint="橫線與四周變暗。"
              {...F.on('crt')}
            />
          </>
        )}
      </Section>
    </div>
  );
}
function MotionTab({ film }: { film: boolean }) {
  const motion = tool.use((d) => d.motion);
  const powered = !['none', 'type', 'rain', 'dissolve'].includes(motion);
  return (
    <Section title="怎麼動" persistKey="glyph-anime:motion">
      <F.Pick
        label="動法"
        {...F.on('motion')}
        options={MOTIONS.map((value: MotionId) => ({ value, label: MOTION_LABEL[value] }))}
      />
      {powered && <F.Slide label="強度" min={10} max={200} unit="%" {...F.on('power')} />}
      {film ? (
        <p className="m-0 text-sm text-muted">動圖與影片照原本的長度播。</p>
      ) : (
        <F.Slide label="一輪幾秒" min={1} max={20} step={0.1} unit="秒" {...F.on('seconds')} />
      )}
    </Section>
  );
}
const HTML_FPS = 12;
export function App() {
  useAssetCleanup(tool, assets, imageIds);
  const d = useDeferredValue(tool.use((v) => v));
  const id = d.source === 'image' ? (d.media?.id ?? null) : null;
  const [got, setGot] = useState<{ id: string; footage: Footage | null } | null>(null);
  useEffect(() => {
    if (!id) return;
    let live = true;
    loadFootage(id).then(
      (footage) => live && setGot({ id, footage }),
      () => live && setGot({ id, footage: null }),
    );
    return () => {
      live = false;
    };
  }, [id]);
  const footage = got?.id === id ? (got?.footage ?? null) : null;
  const faces = useFacesVersion();
  // biome-ignore lint/correctness/useExhaustiveDependencies: faces：換了字型要重畫
  const work = useMemo(() => anime(d, footage), [d, footage, faces]);
  const { clip, grid } = work;
  const playback = useClipPlayback(clip);
  const film = !!footage && footage.frames.length > 1;
  const name =
    d.title.trim() ||
    (d.source === 'scene'
      ? SCENE_LABEL[d.scene]
      : d.source === 'text'
        ? d.text.replace(/\s+/g, ' ').slice(0, 12)
        : SOURCE_LABEL[d.source]);
  const [text, setText] = useState('');
  const build = useCallback(async () => {
    const n = Math.max(1, Math.min(180, Math.round(clip.duration * HTML_FPS)));
    const config: PlayConfig = {
      frames: Array.from({ length: n }, (_, i) => work.textAt((i / n) * clip.duration)),
      fps: n / clip.duration,
      cols: grid.cols,
      ratio: grid.ratio,
      color: d.color,
      color2: d.ink === 'gradient' ? d.color2 : d.color,
      back: d.clear ? 'transparent' : d.back,
      glow: d.glow,
      bold: d.bold,
      label: name,
    };
    return mountedHtml({
      name: S.name,
      prefix: 'glyph',
      title: name,
      css: playCss,
      mount: mountPlay,
      config,
      page: `html,body{margin:0}body{min-height:100vh;display:grid;place-content:center;grid-template-columns:min(100vw,1200px);background:${d.clear ? '#17191d' : d.back}}`,
    });
  }, [work, clip, grid, d, name]);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      {...files}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="source"
          items={[
            {
              value: 'source',
              label: '畫面',
              content: (
                <SourceTab footage={footage} missing={!!id && got?.id === id && !got.footage} />
              ),
            },
            { value: 'look', label: '樣子', content: <LookTab /> },
            { value: 'motion', label: '動作', content: <MotionTab film={film} /> },
            {
              value: 'output',
              label: '匯出',
              content: (
                <div className="flex min-w-0 flex-col gap-4">
                  <Section title="純文字與網頁" persistKey="glyph-anime:text">
                    <div className="flex flex-wrap gap-2">
                      <PlayerHtmlButton
                        build={build}
                        fileName={interactiveFileName('字元畫', name)}
                        note="打開就會動的文字，可以放進自己的網站。"
                        testId="glyph-html"
                      />
                      <Button
                        onClick={() => setText(work.textAt(playback.clock.time))}
                        data-testid="glyph-grab"
                      >
                        取現在這一格的文字
                      </Button>
                    </div>
                    {text && (
                      <TextOutputPanel
                        text={text}
                        title="純文字"
                        wrap="off"
                        font="mono"
                        hint="貼到等寬字型的地方才會對齊；Discord 用三個反引號包起來。"
                      />
                    )}
                  </Section>
                  <PictureMotionExport
                    clip={clip}
                    name={`${S.name}-${name}`}
                    playback={playback}
                    format="gif"
                    fps={12}
                    fpsOptions={[8, 10, 12, 15, 20, 24]}
                    sequence
                  />
                  <F.Text label="檔名用的標題" maxLength={40} {...F.on('title')} />
                </div>
              ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <PictureMotionStage
            clip={clip}
            playback={playback}
            label={`${S.name}：${name}`}
            testId="glyph-canvas"
            surface="plain"
            defaultBackground={{ kind: 'dark' }}
          />
          <p className="m-0 text-sm text-muted" data-testid="glyph-facts">
            {grid.cols} × {grid.rows} 個字，{clip.width} × {clip.height} px，一輪{' '}
            {clip.duration.toFixed(1)} 秒
          </p>
        </div>
      }
    />
  );
}
