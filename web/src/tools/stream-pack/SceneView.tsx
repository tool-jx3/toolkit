/**
 * 預覽裡的場景畫面：和給 OBS 的畫面頁同一份程式（scene/ 的 buildStage、sceneCss、runStage），放在 Shadow DOM 裡，
 * 介面的樣式與畫面的樣式互不影響。改字時只換有變的層，其他層的動畫照常跑；進場的動畫只在換場景、重新播放時跑。
 */
import { useEffect, useRef } from 'react';
import { ensureFonts } from '@/core/fonts';
import { fitStage } from './scene/fit';
import { buildStage, updateStage } from './scene/markup';
import { runStage, type StageRun } from './scene/run';
import { sceneCss } from './scene/sheet';
import { type SceneImages, type SceneSpec, STAGE_H, STAGE_W } from './scene/spec';
import { charsOf, fontsToLoad } from './sceneText';

export type Hold = 'run' | 'start' | 'mid' | 'end';

export interface SceneViewProps {
  spec: SceneSpec;
  images: SceneImages;
  hold: Hold;
  /** 換了就重新播放（進場動畫、倒數從頭） */
  replayKey: number;
  /** 靜止的小圖（風格的縮圖）：沒有動畫、倒數停在開始 */
  still?: boolean;
  label: string;
}

/** 換了內容多久之後不再跑進場動畫（毫秒；最後一個元素進場完） */
const SETTLE_MS = 1400;

interface Shown {
  style: HTMLStyleElement;
  stage: HTMLElement;
  run: StageRun | null;
  key: string;
  settle: ReturnType<typeof setTimeout> | undefined;
}

export function SceneView({ spec, images, hold, replayKey, still, label }: SceneViewProps) {
  const host = useRef<HTMLSpanElement>(null);
  const shown = useRef<Shown | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const root = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
    const drawn = still ? { ...spec, motion: false } : spec;
    const css = sceneCss(drawn);
    const key = `${spec.scene} ${replayKey}`;
    const s = shown.current;
    if (s && s.key === key) {
      if (s.style.textContent !== css) s.style.textContent = css;
      if (updateStage(s.stage, drawn, images)) s.stage.dataset.settled = '';
    } else {
      s?.run?.stop();
      clearTimeout(s?.settle);
      const style = document.createElement('style');
      style.textContent = css;
      const stage = buildStage(drawn, images);
      root.replaceChildren(style, stage);
      const next: Shown = { style, stage, run: null, key, settle: undefined };
      if (still) stage.dataset.settled = '';
      else {
        next.run = runStage(stage, false, fitStage);
        next.settle = setTimeout(() => {
          stage.dataset.settled = '';
        }, SETTLE_MS);
      }
      shown.current = next;
    }
    const now = shown.current;
    if (now) {
      if (hold === 'run') delete now.stage.dataset.hold;
      else now.stage.dataset.hold = hold;
      if (now.run) now.run.redraw();
      else fitStage(now.stage);
    }
  }, [spec, images, hold, replayKey, still]);

  useEffect(
    () => () => {
      shown.current?.run?.stop();
      clearTimeout(shown.current?.settle);
      shown.current = null;
    },
    [],
  );

  /* 字型載進這一頁（Shadow DOM 用的也是頁面的字型）；載好之後寬度會變，重新量一次 */
  const { look, font } = spec;
  const chars = charsOf(spec);
  useEffect(() => {
    const timer = setTimeout(() => {
      void ensureFonts(fontsToLoad({ look, font }, chars)).then(() => {
        if (shown.current) fitStage(shown.current.stage);
      });
    }, 200);
    return () => clearTimeout(timer);
  }, [look, font, chars]);

  return (
    <span
      ref={host}
      role="img"
      aria-label={label}
      data-scene-view={spec.scene}
      style={{ width: STAGE_W, height: STAGE_H }}
      className="block"
    />
  );
}
