/** 畫面：鏡頭、時間、尺寸、亮度、燈光 */
import { Dices, RotateCcw } from 'lucide-react';
import { LOOK_LIMITS, type Look, PLAIN_RIG, RIG_LIMITS, type Rig } from '@/core/spellfx';
import { Button, Chips, Field, FieldRow, Notice, Section, Toggle } from '@/ui';
import { seams } from './clip';
import { LOOK_AT, type SkillDoc, tool } from './model';
import { MAX_SPIN, SIZES } from './rules';
import { F } from './shared';

const DEG = 180 / Math.PI;
const ANGLES: readonly { id: string; label: string; yaw: number; pitch: number }[] = [
  { id: 'usual', label: '斜斜地看', yaw: LOOK_AT.yaw, pitch: LOOK_AT.pitch },
  { id: 'front', label: '正面', yaw: 0, pitch: 0 },
  { id: 'side', label: '側面', yaw: Math.PI / 2, pitch: 0 },
  { id: 'back', label: '背面', yaw: Math.PI, pitch: 0 },
  { id: 'top', label: '正上方', yaw: 0, pitch: 1.55 },
  { id: 'low', label: '從下往上', yaw: 0.45, pitch: -0.35 },
];
const RIGS: readonly { id: string; label: string; rig: Partial<Rig> }[] = [
  { id: 'studio', label: '一般', rig: {} },
  {
    id: 'edge',
    label: '從背後打光',
    rig: { azimuth: 138, elevation: 24, key: 0.7, fill: 0.35, rim: 2.2 },
  },
  { id: 'under', label: '從下面打光', rig: { azimuth: -40, elevation: -48, key: 1.3, fill: 0.4 } },
  { id: 'pulse', label: '一閃一閃', rig: { key: 0.5, fill: 0.5, point: 2.2, pulse: 1.6 } },
  { id: 'moon', label: '月光', rig: { key: 0.8, fill: 0.6, warmth: -0.85, softness: 0.7 } },
  {
    id: 'amber',
    label: '夕陽',
    rig: { elevation: 18, key: 1.3, fill: 0.6, warmth: 0.85, softness: 0.5 },
  },
];
const LOOK_FIELDS: readonly [Exclude<keyof Look, 'rig'>, string, string?][] = [
  ['exposure', '整體亮度'],
  ['bloom', '光暈'],
  ['contrast', '對比'],
  ['hold', '亮的地方留住顏色', '0 是越亮越白，1 是再亮也看得出顏色。'],
];
const FOG_FIELDS: readonly [Exclude<keyof Look, 'rig'>, string, string?][] = [
  ['light', '煙受光的程度'],
  ['shadow', '煙的影子'],
  ['turbulence', '煙翻動的程度'],
];
const RIG_FIELDS: readonly [keyof Rig, string, string?][] = [
  ['azimuth', '主光的方向', '°'],
  ['elevation', '主光的高低', '°'],
  ['key', '主光'],
  ['fill', '補光'],
  ['rim', '輪廓光'],
  ['point', '旁邊的小燈'],
  ['reach', '小燈照多遠', 'cm'],
  ['pulse', '小燈一秒閃幾次'],
  ['warmth', '煙偏冷或偏暖'],
  ['softness', '煙的影子多柔'],
];

export function ViewTab() {
  const seam = tool.use(seams);
  const known = tool.use((d) => (SIZES as readonly string[]).includes(`${d.width}x${d.height}`));
  const cast = tool.use((d) => d.play === 'cast');
  const moving = tool.use((d) => !!d.camera.to);
  const rigId = tool.use(
    (d) =>
      RIGS.find(
        (r) => JSON.stringify({ ...PLAIN_RIG, ...r.rig }) === JSON.stringify(d.spell.look.rig),
      )?.id,
  );
  const size = (d: SkillDoc) => `${d.width}x${d.height}`;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section
        title="鏡頭"
        persistKey="skill-fx:camera"
        description="在預覽上拖曳就能轉，滾輪或兩指縮放，按住 Shift 拖曳可以移動位置。"
        actions={
          <Button
            size="sm"
            icon={<RotateCcw />}
            onClick={() =>
              tool.edit((d) => {
                d.camera = { ...LOOK_AT };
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
          min={-89}
          max={89}
          unit="°"
          get={(d) => Math.round(d.camera.pitch * DEG)}
          set={(d, v) => {
            d.camera.pitch = v / DEG;
          }}
        />
        <F.Slide
          label="放大"
          min={20}
          max={400}
          unit="%"
          get={(d) => Math.round(d.camera.zoom * 100)}
          set={(d, v) => {
            d.camera.zoom = v / 100;
          }}
        />
        <F.Slide
          label="往右移"
          min={-100}
          max={100}
          unit="%"
          get={(d) => Math.round(d.camera.x * 100)}
          set={(d, v) => {
            d.camera.x = v / 100;
          }}
        />
        <F.Slide
          label="往上移"
          min={-100}
          max={100}
          unit="%"
          get={(d) => Math.round(d.camera.y * 100)}
          set={(d, v) => {
            d.camera.y = v / 100;
          }}
        />
        <F.Switch
          label="沒有遠近感"
          hint="遠的近的一樣大，像等角的遊戲畫面。"
          get={(d) => d.camera.flat}
          set={(d, v) => {
            d.camera.flat = v;
          }}
        />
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
        <Field
          label="慢慢移到另一個角度"
          hint={
            moving
              ? '終點已經記住了。現在轉預覽，改的是起點。'
              : '打開時會把現在的角度記成終點，再把鏡頭轉到想開始的地方。'
          }
          layout="inline"
        >
          <Toggle
            checked={moving}
            onCheckedChange={(on) =>
              tool.edit((d) => {
                const { yaw, pitch, zoom, x, y, flat } = d.camera;
                d.camera.to = on ? { yaw, pitch, zoom, x, y, flat } : null;
              })
            }
          />
        </Field>
        {seam && (
          <Notice tone="warning">
            這份特效會循環，可是鏡頭的頭尾不一樣，接起來會跳一下。繞圈請用整數圈，或關掉「慢慢移到另一個角度」。
          </Notice>
        )}
      </Section>
      <Section title="時間" persistKey="skill-fx:length">
        <F.Slide
          label="速度"
          min={0.25}
          max={3}
          step={0.05}
          unit="倍"
          get={(d) => d.speed}
          set={(d, v) => {
            d.speed = v;
          }}
        />
        {cast ? (
          <p className="m-0 text-sm text-muted">現在播的是試放的那一發，長度在「試放」裡改。</p>
        ) : (
          <>
            <F.Slide
              label="一共幾秒"
              min={0.5}
              max={30}
              step={0.05}
              unit="秒"
              get={(d) => d.spell.duration}
              set={(d, v) => {
                d.spell.duration = v;
              }}
            />
            <F.Switch
              label="一直循環"
              hint="持續型的特效（漩渦、繞圈、落下、飄浮、噴泉）每一層「一次幾秒」可以整除總長時，頭尾接得起來。"
              get={(d) => d.loop}
              set={(d, v) => {
                d.loop = v;
              }}
            />
          </>
        )}
        <Button
          icon={<Dices />}
          onClick={() =>
            tool.edit((d) => {
              d.spell.seed = Math.floor(Math.random() * 999999);
            })
          }
        >
          換一種排法
        </Button>
      </Section>
      <Section title="尺寸" persistKey="skill-fx:size">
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
      </Section>
      <Section title="顏色與亮度" persistKey="skill-fx:light">
        <F.Slide
          label="整份換色（轉色相）"
          min={-180}
          max={180}
          unit="°"
          get={(d) => d.hue}
          set={(d, v) => {
            d.hue = v;
          }}
        />
        {LOOK_FIELDS.map(([key, label, hint]) => (
          <LookSlide key={key} k={key} label={label} hint={hint} />
        ))}
      </Section>
      <Section
        title="煙與石頭的燈光"
        persistKey="skill-fx:rig"
        defaultOpen={false}
        description="只有煙霧、岩石、碎塊會受這裡的光影響，其他的特效自己發光。"
      >
        <Chips
          aria-label="燈光"
          items={RIGS.map(({ id, label }) => ({ value: id, label }))}
          value={rigId ?? null}
          onPick={(id) =>
            tool.edit((d) => {
              d.spell.look.rig = { ...PLAIN_RIG, ...RIGS.find((r) => r.id === id)?.rig };
            })
          }
        />
        {RIG_FIELDS.map(([key, label, unit]) => (
          <F.Slide
            key={key}
            label={label}
            min={RIG_LIMITS[key][0]}
            max={key === 'reach' ? 400 : RIG_LIMITS[key][1]}
            step={RIG_LIMITS[key][2]}
            unit={unit}
            get={(d) => d.spell.look.rig[key]}
            set={(d, v) => {
              d.spell.look.rig[key] = v;
            }}
          />
        ))}
        {FOG_FIELDS.map(([key, label, hint]) => (
          <LookSlide key={key} k={key} label={label} hint={hint} />
        ))}
      </Section>
    </div>
  );
}
function LookSlide({
  k,
  label,
  hint,
}: {
  k: Exclude<keyof Look, 'rig'>;
  label: string;
  hint?: string;
}) {
  return (
    <F.Slide
      label={label}
      hint={hint}
      min={LOOK_LIMITS[k][0]}
      max={LOOK_LIMITS[k][1]}
      step={LOOK_LIMITS[k][2]}
      get={(d) => d.spell.look[k]}
      set={(d, v) => {
        d.spell.look[k] = v;
      }}
    />
  );
}
