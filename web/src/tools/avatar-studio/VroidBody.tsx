/** VRoid 素體與 Siroino 素體的滑桿：男女、比例、身形。資料是本站自己的檔案（原作都是 CC0），用到了才下載。 */
import { Button, Notice, ProgressBar, Section, Segmented } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { tool } from './model';
import {
  fits,
  plainVroid,
  type Sex,
  VROID_LIMITS,
  type VroidBody,
  type VroidKey,
} from './vroid/sizes';
import { openVroid, useVroid } from './vroid/store';

const F = createDocFields(tool);
const K = (k: string) => `avatar-studio:vroid-${k}`;
const LABEL: Readonly<Record<VroidKey, string>> = {
  height: '身高',
  head: '頭的大小',
  leg: '腿長',
  arm: '手長',
  shoulder: '肩寬',
  girth: '胖瘦',
  bust: '胸部',
  armSize: '手臂粗細',
  chest: '胸部',
  waist: '腰和軀幹',
  hip: '臀部',
  thigh: '腿的粗細',
};
const GROUPS: readonly { title: string; keys: readonly VroidKey[] }[] = [
  { title: '比例', keys: ['height', 'head', 'leg', 'arm'] },
  {
    title: '身形',
    keys: ['shoulder', 'girth', 'bust', 'chest', 'waist', 'hip', 'armSize', 'thigh'],
  },
];

/** 換一個素體：每種有自己的身高，其他照原本調的 */
export function setSex(vroid: VroidBody, to: Sex): void {
  const own = vroid.height === plainVroid(vroid.sex).height;
  vroid.sex = to;
  if (own) vroid.height = plainVroid(to).height;
}
/** 選男女；還沒下載好時說明狀況 */
export function VroidState() {
  const sex = tool.use((d) => d.now.loaded.vroid.sex);
  const state = useVroid((s) => s[sex]);
  const name = sex === 'siroino' ? 'Siroino 素體' : 'VRoid 素體';
  return (
    <>
      {sex === 'siroino' ? null : (
        <Segmented<Sex>
          aria-label="素體"
          fullWidth
          value={sex}
          onValueChange={(v) => tool.edit((d) => setSex(d.now.loaded.vroid, v))}
          options={[
            { value: 'female', label: '女性' },
            { value: 'male', label: '男性' },
          ]}
        />
      )}
      {state === 'busy' ? <ProgressBar label={`正在準備 ${name}`} value={null} /> : null}
      {state === 'failed' ? (
        <Notice tone="warning">
          <span className="flex flex-col items-start gap-2">
            {name}的資料下載不了，請確認網路。
            <Button size="sm" onClick={() => void openVroid(sex)}>
              再試一次
            </Button>
          </span>
        </Notice>
      ) : null}
    </>
  );
}

/** 身體分頁 */
export function VroidBodyPart() {
  const sex = tool.use((d) => d.now.loaded.vroid.sex);
  return GROUPS.map((g) => (
    <Section key={g.title} title={g.title} persistKey={K(g.title)}>
      {g.keys
        .filter((k) => fits(k, sex))
        .map((k) => {
          const [, min, max] = VROID_LIMITS[k];
          return (
            <F.Slide
              key={k}
              label={LABEL[k]}
              min={min}
              max={max}
              unit={k === 'height' ? '公分' : min < 0 ? '' : '%'}
              get={(d) => d.now.loaded.vroid[k]}
              set={(d, v) => {
                d.now.loaded.vroid[k] = v;
              }}
            />
          );
        })}
      {g.title === '身形' ? (
        <Button
          size="sm"
          onClick={() =>
            tool.edit((d) => {
              d.now.loaded.vroid = plainVroid(d.now.loaded.vroid.sex);
            })
          }
        >
          身材回到原本的樣子
        </Button>
      ) : null}
    </Section>
  ));
}
