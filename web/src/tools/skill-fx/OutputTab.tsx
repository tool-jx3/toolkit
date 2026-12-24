/** 匯出：透明動圖、影片、精靈圖 */
import { useState } from 'react';
import { ColorField, ExportPanel, Field, Notice, Section, Segmented, Toggle } from '@/ui';
import { exportClipMovie } from '@/ui/clipMovie';
import { type PictureClip, PictureMotionExport } from '@/ui/PictureMotion';
import { SpriteSheetExport } from '@/ui/SpriteSheet';
import type { Playback } from '@/ui/usePlayback';
import { soundOf } from './clip';
import { tool } from './model';
import { FPS_CHOICES } from './rules';
import { F } from './shared';

const RATES = [24, 30, 60] as const;
const onto = (clip: PictureClip, color: string): PictureClip => ({
  ...clip,
  render: (ctx, t) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, clip.width, clip.height);
    clip.render!(ctx, t);
  },
});
export function OutputTab({
  clip,
  parts,
  name,
  playback,
}: {
  clip: PictureClip;
  /** 每一層自己的動畫 */
  parts: readonly { name: string; clip: PictureClip }[];
  name: string;
  playback: Playback;
}) {
  const [kind, setKind] = useState<'picture' | 'movie'>('picture');
  const [apart, setApart] = useState(false);
  const [back, setBack] = useState('#0b0e1c');
  const [sound, setSound] = useState(true);
  const audible = tool.use((d) => d.mix.on);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <F.Text label="檔名用的標題" maxLength={60} {...F.on('title')} />
      <Segmented<'picture' | 'movie'>
        aria-label="要存成"
        value={kind}
        onValueChange={setKind}
        fullWidth
        options={[
          { value: 'picture', label: '透明動圖' },
          { value: 'movie', label: '影片（有聲音）' },
        ]}
      />
      {kind === 'picture' ? (
        <>
          {parts.length > 1 && (
            <Field
              label="疊加的圖層"
              hint={
                apart
                  ? '一層一個檔案，一樣大、一樣長，可以在剪輯軟體裡分開調。光會互相加亮，疊回去時用「加亮」模式最接近預覽。'
                  : '全部疊在一起，存成一個檔案。'
              }
            >
              <Segmented<'one' | 'each'>
                value={apart ? 'each' : 'one'}
                onValueChange={(v) => setApart(v === 'each')}
                options={[
                  { value: 'one', label: '合成一份' },
                  { value: 'each', label: '每一層分開' },
                ]}
              />
            </Field>
          )}
          <PictureMotionExport
            parts={parts.length > 1 && apart ? parts : undefined}
            clip={clip}
            name={name}
            playback={playback}
            format="webp"
            webpQuality={0.86}
            colorOptions={[0, 256, 128]}
            sequence
            fps={20}
            fpsOptions={FPS_CHOICES}
            scaleOptions={[0.25, 0.5, 0.75, 1, 1.5, 2]}
            plays={clip.loop ? 0 : 1}
          />
          <SpriteSheetExport
            clip={clip}
            name={name}
            fps={20}
            fpsOptions={FPS_CHOICES}
            persistKey="skill-fx:sprite"
          />
        </>
      ) : (
        <Section title="影片" fixed>
          <Field
            label="把聲音放進影片"
            hint={audible ? undefined : '聲音關掉了，到「聲音」打開。'}
            layout="inline"
          >
            <Toggle checked={sound && audible} disabled={!audible} onCheckedChange={setSound} />
          </Field>
          <Field
            label="MP4 的底色"
            hint="MP4 不能透明。黑色底的影片在剪輯軟體裡用「加亮」就能疊上去。"
          >
            <ColorField value={back} onChange={setBack} />
          </Field>
          {clip.loop && (
            <Notice>影片只存播一次的長度；在 OBS 的媒體來源勾「循環」就會一直播。</Notice>
          )}
          <ExportPanel
            title="存成影片"
            formats={[
              {
                id: 'webm',
                label: 'WebM（透明）',
                description: '給 OBS 和剪輯軟體。',
                animated: true,
              },
              { id: 'mp4', label: 'MP4', description: '有底色，哪裡都能播。', animated: true },
            ]}
            defaultSettings={{ format: 'webm', fps: 30, scale: 1 }}
            fpsOptions={RATES}
            scaleOptions={[0.5, 1, 1.5, 2]}
            baseSize={{ width: clip.width, height: clip.height }}
            resetKey={clip}
            onExport={async (s, ctx) => {
              const pcm = sound && audible ? await soundOf(tool.now()) : null;
              return exportClipMovie(
                s.format === 'mp4' ? onto(clip, back) : clip,
                pcm && { pcm, start: 0 },
                { format: s.format, fps: s.fps, scale: s.scale, name, fallback: name },
                ctx,
              );
            }}
          />
        </Section>
      )}
    </div>
  );
}
