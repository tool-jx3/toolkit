/** 畫面：怎麼演、鏡頭、尺寸、背景 */
import { RotateCcw } from 'lucide-react';
import { Button, FieldRow, Notice, Section, Segmented } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { stagingOf } from './catalog';
import { seams } from './clip';
import { assets, cameraOf, tool, type VfxDoc, wholeOf } from './model';
import { canHold, canLoop, LIMITS, MAX_SPIN, SIZES } from './rules';
import { F } from './shared';

const DEG = 180 / Math.PI;
const ANGLES: readonly { id: string; label: string; yaw: number; pitch: number }[] = [
  { id: 'front', label: '正面', yaw: 0, pitch: 0 },
  { id: 'side', label: '側面', yaw: Math.PI / 2, pitch: 0 },
  { id: 'back', label: '背面', yaw: Math.PI, pitch: 0 },
  { id: 'top', label: '正上方', yaw: 0, pitch: 1.55 },
  { id: 'low', label: '從下往上', yaw: 0.45, pitch: -0.35 },
];
const size = (d: VfxDoc) => `${d.width}x${d.height}`;
const tenth = (v: number) => Math.round(v * 100) / 100;

function PlaySection() {
  const s = tool.use((d) => stagingOf(d.effect));
  const loop = tool.use((d) => d.loop);
  const whole = tool.use(wholeOf);
  const held = canHold(s, loop);
  return (
    <Section title="怎麼演" persistKey="game-vfx:play">
      <F.Seg<'once' | 'loop'>
        label="播放"
        hint={
          canLoop(s)
            ? loop
              ? '頭尾會自動接好，可以一直播下去。'
              : undefined
            : '這種特效會自己演完，不能循環。'
        }
        get={(d) => (d.loop ? 'loop' : 'once')}
        set={(d, v) => {
          d.loop = v === 'loop';
        }}
        options={[
          { value: 'once', label: '從出現到消失' },
          { value: 'loop', label: '一直循環', disabled: !canLoop(s) },
        ]}
      />
      {held && (
        <F.Slide
          label={loop ? '循環一次多長' : '維持多久'}
          hint={loop && s.act === 'swing' ? '會對齊到揮劍的節奏（1.8 秒的倍數）。' : undefined}
          min={LIMITS.hold[0]}
          max={LIMITS.hold[1]}
          step={0.1}
          unit="秒"
          get={(d) => d.plan.hold}
          set={(d, v) => {
            d.plan.hold = v;
          }}
        />
      )}
      {(s.act === 'beam' || (s.act === 'fly' && !loop)) && (
        <F.Slide
          label={s.act === 'beam' ? '光束多長' : '飛多遠'}
          min={LIMITS.reach[0]}
          max={LIMITS.reach[1]}
          step={0.1}
          get={(d) => d.plan.reach}
          set={(d, v) => {
            d.plan.reach = v;
          }}
        />
      )}
      {s.act === 'fly' && !loop && (
        <F.Switch
          label="鏡頭跟著飛"
          hint="特效留在畫面中間，拿來疊在會移動的東西上。"
          get={(d) => d.plan.follow}
          set={(d, v) => {
            d.plan.follow = v;
          }}
        />
      )}
      {(s.act === 'swing' || s.act === 'screen' || s.sword !== undefined || s.props) && (
        <F.Switch
          label={s.props ? '顯示擋住火焰的球和方塊' : '顯示示範用的劍'}
          get={(d) => d.plan.props}
          set={(d, v) => {
            d.plan.props = v;
          }}
        />
      )}
      <F.Slide
        label="速度"
        min={LIMITS.speed[0]}
        max={LIMITS.speed[1]}
        step={0.05}
        unit="倍"
        get={(d) => d.speed}
        set={(d, v) => {
          d.speed = v;
        }}
      />
      {!loop && (
        <FieldRow columns={2}>
          <F.Num
            label="從第幾秒"
            min={0}
            max={tenth(whole * 0.95)}
            step={0.1}
            unit="秒"
            get={(d) => tenth(whole * d.from)}
            set={(d, v) => {
              d.from = Math.min(0.95, Math.max(0, v / whole));
              d.to = Math.max(d.to, Math.min(1, d.from + 0.05));
            }}
          />
          <F.Num
            label="到第幾秒"
            min={tenth(whole * 0.05)}
            max={tenth(whole)}
            step={0.1}
            unit="秒"
            get={(d) => tenth(whole * d.to)}
            set={(d, v) => {
              d.to = Math.min(1, Math.max(0.05, v / whole));
              d.from = Math.min(d.from, Math.max(0, d.to - 0.05));
            }}
          />
        </FieldRow>
      )}
    </Section>
  );
}

export function ViewTab() {
  const seam = tool.use(seams);
  const known = tool.use((d) => (SIZES as readonly string[]).includes(size(d)));
  const back = tool.use((d) => d.back);
  const picture = tool.use((d) => d.picture);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PlaySection />
      <Section
        title="鏡頭"
        persistKey="game-vfx:camera"
        description="在預覽上拖曳就能轉，滾輪或兩指縮放，按住 Shift 拖曳可以移動位置。"
        actions={
          <Button
            size="sm"
            icon={<RotateCcw />}
            onClick={() =>
              tool.edit((d) => {
                d.camera = cameraOf(d.effect);
              })
            }
          >
            重設
          </Button>
        }
      >
        <div className="flex flex-wrap gap-2">
          {ANGLES.map((a) => (
            <Button
              key={a.id}
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.camera.yaw = a.yaw;
                  d.camera.pitch = a.pitch;
                })
              }
            >
              {a.label}
            </Button>
          ))}
        </div>
        <F.Slide
          label="轉到哪裡"
          min={-180}
          max={180}
          unit="°"
          get={(d) => Math.round(d.camera.yaw * DEG)}
          set={(d, v) => {
            d.camera.yaw = v / DEG;
          }}
        />
        <F.Slide
          label="從多高看"
          min={-88}
          max={88}
          unit="°"
          get={(d) => Math.round(d.camera.pitch * DEG)}
          set={(d, v) => {
            d.camera.pitch = v / DEG;
          }}
        />
        {(
          [
            ['zoom', '放大', 20, 400],
            ['x', '往右移', -100, 100],
            ['y', '往上移', -100, 100],
          ] as const
        ).map(([key, label, min, max]) => (
          <F.Slide
            key={key}
            label={label}
            min={min}
            max={max}
            unit="%"
            get={(d) => Math.round(d.camera[key] * 100)}
            set={(d, v) => {
              d.camera[key] = v / 100;
            }}
          />
        ))}
        <F.Slide
          label="播一次繞幾圈"
          hint="正的往右繞，負的往左繞。"
          min={-MAX_SPIN}
          max={MAX_SPIN}
          step={0.25}
          unit="圈"
          get={(d) => d.camera.spin}
          set={(d, v) => {
            d.camera.spin = v;
          }}
        />
        {seam && (
          <Notice tone="warning">
            這份特效會循環，可是鏡頭的頭尾不一樣，接起來會跳一下。繞圈請用整數圈。
          </Notice>
        )}
      </Section>
      <Section title="尺寸" persistKey="game-vfx:size">
        <F.Pick<string>
          label="尺寸"
          get={(d) => (known ? size(d) : 'other')}
          set={(d, v) => {
            const [w, h] = v.split('x').map(Number);
            if (w && h) {
              d.width = w;
              d.height = h;
            }
          }}
          options={[
            ...SIZES.map((v) => ({ value: v as string, label: v.replace('x', ' × ') })),
            ...(known ? [] : [{ value: 'other', label: '自訂' }]),
          ]}
        />
        <FieldRow columns={2}>
          <F.Num label="寬" min={64} max={1920} unit="px" {...F.on('width')} />
          <F.Num label="高" min={64} max={1920} unit="px" {...F.on('height')} />
        </FieldRow>
        {back === 'none' && (
          <F.Slide
            label="邊緣淡掉"
            hint="特效碰到畫面的邊時，不會有一條切齊的線。"
            min={0}
            max={30}
            unit="%"
            get={(d) => Math.round(d.fade * 100)}
            set={(d, v) => {
              d.fade = v / 100;
            }}
          />
        )}
      </Section>
      <Section title="背景" persistKey="game-vfx:back">
        <Segmented<VfxDoc['back']>
          aria-label="背景"
          value={back}
          onValueChange={(v) =>
            tool.edit((d) => {
              d.back = v;
            })
          }
          fullWidth
          options={[
            { value: 'none', label: '透明' },
            { value: 'color', label: '一個顏色' },
            { value: 'picture', label: '一張圖' },
          ]}
        />
        {back === 'color' && <F.Color label="背景的顏色" {...F.on('backColor')} />}
        {back === 'picture' && (
          <DocImage
            assets={assets}
            value={picture}
            maxSide={1920}
            library="photo"
            label="拖放或貼上背景圖"
            onChange={(v) =>
              tool.edit((d) => {
                d.picture = v;
              })
            }
          />
        )}
      </Section>
    </div>
  );
}
