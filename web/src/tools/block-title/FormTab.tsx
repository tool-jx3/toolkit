/** 立體與彎曲：厚度、拉長、拱形、扇形；單獨移動與旋轉一段。鏡頭與整張畫面在 CameraTab。 */
import { RotateCcw } from 'lucide-react';
import { Button, Section } from '@/ui';
import { change, F, num, on, usePicked } from './bind';
import { LayerList } from './LayerList';
import { type LayerDoc, layerFrom, tool } from './model';

const BEND = ['arcTop', 'arcBottom', 'bow', 'fan', 'wrap', 'ribbon', 'jitter'] as const;
const SPOT = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'size'] as const;
const back = (keys: readonly (keyof LayerDoc)[]) => () =>
  change((l) => {
    const b = layerFrom({ kind: l.kind, place: l.place });
    for (const k of keys) Object.assign(l, { [k]: b[k] });
  });

export function FormTab() {
  const l = usePicked();
  const layers = tool.use((d) => d.layers);
  if (!l) return <LayerList />;
  const joined =
    l.kind === 'text' &&
    l.join &&
    layers
      .slice(0, layers.indexOf(l))
      .filter((v) => !v.hidden)
      .at(-1)?.kind === 'text';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <LayerList />
      <Section title="厚度" fixed>
        <F.Slide label="多厚" step={5} unit="%" {...num('depth')} />
      </Section>
      {joined ? (
        <p className="m-0 text-sm text-muted">
          這一段接在上一段的右邊，彎曲、位置和角度跟著那一行的第一段一起動。
        </p>
      ) : (
        <>
          <Section title="彎曲" fixed>
            <F.Slide
              label="兩端往上拉長"
              hint="負的是往內縮。"
              step={5}
              unit="%"
              {...num('arcTop')}
            />
            <F.Slide label="兩端往下拉長" step={5} unit="%" {...num('arcBottom')} />
            <F.Switch
              label="只拉直的筆畫"
              hint="橫的筆畫維持原本的粗細；關掉就整個字一起拉。"
              {...on('keep')}
            />
            <F.Slide label="拱形" hint="負的是中間往下沉。" step={5} unit="%" {...num('bow')} />
            <F.Slide label="扇形" step={5} unit="%" {...num('fan')} />
            <F.Slide
              label="圍成一圈"
              hint="正的是中間靠近鏡頭，負的是兩端靠近鏡頭。"
              step={5}
              unit="%"
              {...num('wrap')}
            />
            <F.Slide
              label="兩端扭轉"
              hint="像緞帶，兩邊往相反的方向倒。"
              step={5}
              unit="%"
              {...num('ribbon')}
            />
            <F.Slide label="高高低低" step={5} unit="%" {...num('jitter')} />
            <div>
              <Button size="sm" icon={<RotateCcw />} onClick={back(BEND)}>
                不要彎
              </Button>
            </div>
          </Section>
          <Section title="位置與角度" fixed description="單位是一個字高的百分之一。">
            <F.Slide label="大小" step={5} unit="%" {...num('size')} />
            <F.Slide label="左右" step={1} {...num('x')} />
            <F.Slide label="上下" step={1} {...num('y')} />
            <F.Slide label="前後" hint="正的是靠近鏡頭。" step={1} {...num('z')} />
            <F.Slide label="前後傾" step={1} unit="°" {...num('rx')} />
            <F.Slide label="左右轉" step={1} unit="°" {...num('ry')} />
            <F.Slide label="歪斜" step={1} unit="°" {...num('rz')} />
            <div>
              <Button size="sm" icon={<RotateCcw />} onClick={back(SPOT)}>
                回到原本的位置
              </Button>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
