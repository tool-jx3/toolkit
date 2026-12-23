/** 「後製」分頁：縮圖用唱到一半的那一句（還沒加後製的樣子）；背景透明時墊深色，白字才看得到 */
import { useMemo } from 'react';
import { PolishPanel, type PolishSample, type PolishTool, usePictureDoc } from '@/ui/Polish';
import { type Settings, sizeOf } from './model';
import { builtLines, drawFrame, planOf } from './scene';
import { edit, useSession, useSettings } from './store';
import { gesture } from './widgets';

const tool: PolishTool<Settings> = {
  use: (pick) => useSettings((s) => pick(s.data)),
  edit,
  gesture,
};

export function PolishTab() {
  const s = usePictureDoc(tool);
  const fontTick = useSession((st) => st.fontTick);
  const bg = useSession((st) => st.bg);
  const sample = useMemo<PolishSample>(() => {
    const { width, height } = sizeOf(s.canvas.size);
    const { lines } = builtLines(s);
    const now = (lines[Math.floor(lines.length / 2)]?.t ?? 0) + 1.2;
    return {
      width,
      height,
      draw: (ctx, k) => {
        /* 風格自己重設變換，所以先畫成輸出的大小再縮小 */
        const full = document.createElement('canvas');
        full.width = width;
        full.height = height;
        const c = full.getContext('2d');
        if (!c) return;
        drawFrame(c, now, { ...s, polish: undefined }, planOf(s, fontTick), {
          paint: true,
          image: bg,
        });
        ctx.imageSmoothingQuality = 'high';
        if (s.background.kind === 'transparent') {
          ctx.fillStyle = '#14161c';
          ctx.fillRect(0, 0, width * k, height * k);
        }
        ctx.drawImage(full, 0, 0, width * k, height * k);
      },
    };
  }, [s, fontTick, bg]);
  return <PolishPanel tool={tool} sample={sample} />;
}
