/** 通靈板：指針一個字一個字拼出訊息的動畫。規格：docs/refactor/specs/spirit-board.md */
import { Shuffle } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { drawPicture } from '@/core/vector';
import { Button, Notice, Section, Segmented, Tabs } from '@/ui';
import { DocToolShell, PictureExport, PictureStage } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import {
  type PictureClip,
  PictureMotionExport,
  PictureMotionStage,
  useClipPlayback,
} from '@/ui/PictureMotion';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { boardPicture, framePicture } from './art';
import { type SpiritDoc, tool } from './model';
import { H, layout, makePlan, W } from './motion';
import { BOARD_LABEL, LETTERS_LABEL, POINTER_LABEL, S } from './strings';

const F = createDocFields(tool);
const opts = <V extends string>(m: Record<V, string>) =>
  (Object.keys(m) as V[]).map((v) => ({ value: v, label: m[v] }));

function MessageTab({ missing }: { missing: string[] }) {
  const words = tool.use((d) => [d.yes, d.no, d.bye].join('\n')).split('\n');
  const letters = tool.use((d) => d.letters);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="訊息" persistKey="spirit-board:message">
        <F.Text
          label="要拼出來的字"
          rows={2}
          maxLength={60}
          testId="spirit-message"
          {...F.on('message')}
        />
        <div className="flex flex-wrap gap-2">
          {words
            .filter((w) => w.trim())
            .map((w) => (
              <Button
                key={w}
                size="sm"
                onClick={() =>
                  tool.edit((d) => {
                    d.message = `${d.message.trimEnd()} [${w.trim()}]`.trim().slice(0, 60);
                  })
                }
              >
                加上「{w.trim()}」
              </Button>
            ))}
        </div>
        {missing.length ? (
          <Notice tone="warning">板子上沒有：{missing.join('、')}，會跳過。</Notice>
        ) : null}
        <F.Switch label="下面顯示拼到哪裡" {...F.on('caption')} />
      </Section>
      <Section title="板子上的字" persistKey="spirit-board:letters">
        <F.Seg label="字母" {...F.on('letters')} options={opts(LETTERS_LABEL)} />
        {letters === 'custom' ? (
          <F.Text
            label="自己排"
            hint="一列一行，最多 4 列、每列 15 個字。"
            rows={4}
            maxLength={120}
            {...F.on('custom')}
          />
        ) : null}
        <F.Switch label="數字" {...F.on('digits')} />
        <div className="grid grid-cols-3 gap-3">
          <F.Text label="左上" maxLength={6} {...F.on('yes')} />
          <F.Text label="右上" maxLength={6} {...F.on('no')} />
          <F.Text label="下面" maxLength={10} {...F.on('bye')} />
        </div>
        <F.Text label="標題" hint="中間上方，可以不寫。" maxLength={20} {...F.on('title')} />
      </Section>
    </div>
  );
}

function LookTab() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="外觀" persistKey="spirit-board:look">
        <F.Seg label="板子" {...F.on('board')} options={opts(BOARD_LABEL)} />
        <F.Seg label="指針" {...F.on('pointer')} options={opts(POINTER_LABEL)} />
      </Section>
      <Section title="動作" persistKey="spirit-board:motion">
        <F.Slide label="移動的快慢" unit="%" min={30} max={300} step={10} {...F.on('speed')} />
        <F.Slide label="停在字上" unit="ms" min={100} max={3000} step={50} {...F.on('hold')} />
        <F.Slide label="發抖" unit="%" min={0} max={100} {...F.on('shake')} />
        <F.Slide
          label="猶豫"
          hint="滑到一半才改去對的字。"
          unit="%"
          min={0}
          max={100}
          {...F.on('doubt')}
        />
        <Button
          icon={<Shuffle />}
          onClick={() =>
            tool.edit((d) => {
              d.seed = (d.seed % 9999) + 1;
            })
          }
        >
          換一種走法
        </Button>
      </Section>
    </div>
  );
}

export function App() {
  const live = tool.use((d) => d);
  const d: SpiritDoc = useDeferredValue(live);
  const [view, setView] = useState<'motion' | 'board'>('motion');
  const marks = useMemo(() => layout(d), [d]);
  const plan = useMemo(() => makePlan(d, marks), [d, marks]);
  const tick = usePictureFonts(
    [['LXGW WenKai TC', 700]],
    d.board === 'paper' ? marks.map((m) => m.text).join('') + d.title : '',
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好（tick）之後要重畫
  const board = useMemo(() => boardPicture(d), [d, tick]);
  const clip = useMemo<PictureClip>(() => {
    /* 板子每一格都一樣，先畫成一張圖 */
    const k = 2;
    const canvas = document.createElement('canvas');
    canvas.width = W * k;
    canvas.height = H * k;
    const ctx = canvas.getContext('2d');
    if (ctx) drawPicture(ctx, board, k);
    return {
      width: W,
      height: H,
      duration: plan.duration,
      loop: true,
      frame: (t) => framePicture(d, plan, marks, t, ctx ? canvas : null),
    };
  }, [d, board, plan, marks]);
  const playback = useClipPlayback(clip);
  const name = S.name;
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      settings={
        <Tabs
          aria-label="設定分類"
          defaultValue="message"
          items={[
            { value: 'message', label: '訊息', content: <MessageTab missing={plan.missing} /> },
            { value: 'look', label: '外觀與動作', content: <LookTab /> },
            {
              value: 'output',
              label: '匯出',
              content:
                view === 'motion' ? (
                  <PictureMotionExport clip={clip} name={name} playback={playback} />
                ) : (
                  <PictureExport current={{ name: `${name}-板子`, picture: board }} />
                ),
            },
          ]}
        />
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <Segmented<'motion' | 'board'>
            aria-label="預覽"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'motion', label: '動畫' },
              { value: 'board', label: '板子的圖' },
            ]}
          />
          {view === 'motion' ? (
            <PictureMotionStage
              clip={clip}
              playback={playback}
              label="通靈板動畫"
              testId="spirit-canvas"
            />
          ) : (
            <PictureStage picture={board} label="板子預覽" testId="spirit-board" />
          )}
        </div>
      }
    />
  );
}
