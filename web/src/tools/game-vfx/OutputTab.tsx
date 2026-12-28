/** 匯出：透明動圖、精靈圖、影片 */
import { useState } from 'react';
import { ColorField, ExportPanel, Field, Notice, Section, Segmented } from '@/ui';
import { exportClipMovie } from '@/ui/clipMovie';
import { type PictureClip, PictureMotionExport } from '@/ui/PictureMotion';
import { SpriteSheetExport } from '@/ui/SpriteSheet';
import type { Playback } from '@/ui/usePlayback';
import { tool } from './model';
import { FPS_CHOICES } from './rules';
import { F } from './shared';

/** 大型招式的動圖很容易超過 CCFOLIA 的上限 */
const MAX_BYTES = [0, 1_000_000, 3_000_000, 5_000_000, 10_000_000] as const;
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
  ready,
  name,
  playback,
}: {
  clip: PictureClip;
  /** 特效下載好了 */
  ready: boolean;
  name: string;
  playback: Playback;
}) {
  const [kind, setKind] = useState<'picture' | 'movie'>('picture');
  const [back, setBack] = useState('#0b0e1c');
  const clear = tool.use((d) => d.back === 'none');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <F.Text label="檔名用的標題" maxLength={60} {...F.on('title')} />
      <Segmented<'picture' | 'movie'>
        aria-label="要存成"
        value={kind}
        onValueChange={setKind}
        fullWidth
        options={[
          { value: 'picture', label: '動圖' },
          { value: 'movie', label: '影片' },
        ]}
      />
      {!ready ? (
        <Notice>正在準備這種特效，好了就可以匯出。</Notice>
      ) : kind === 'picture' ? (
        <>
          <PictureMotionExport
            clip={clip}
            name={name}
            playback={playback}
            format="webp"
            webpQuality={0.86}
            colorOptions={[0, 256, 128]}
            sequence
            maxBytesOptions={MAX_BYTES}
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
            persistKey="game-vfx:sprite"
          />
        </>
      ) : (
        <Section title="影片" fixed>
          {clear && (
            <Field
              label="MP4 的底色"
              hint="MP4 不能透明。黑色底的影片在剪輯軟體裡用「加亮」就能疊上去。"
            >
              <ColorField value={back} onChange={setBack} />
            </Field>
          )}
          {clip.loop && (
            <Notice>影片只存播一次的長度；在 OBS 的媒體來源勾「循環」就會一直播。</Notice>
          )}
          <ExportPanel
            title="存成影片"
            formats={[
              {
                id: 'webm',
                label: clear ? 'WebM（透明）' : 'WebM',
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
            onExport={(s, ctx) =>
              exportClipMovie(
                s.format === 'mp4' && clear ? onto(clip, back) : clip,
                null,
                { format: s.format, fps: s.fps, scale: s.scale, name, fallback: name },
                ctx,
              )
            }
          />
        </Section>
      )}
    </div>
  );
}
