/** VRoid 素體的滑桿：男女、比例、身形。資料是本站自己的檔案（VRoid 舊版的 CC0 基本模型），用到了才下載。 */
import { Button, Notice, ProgressBar, Section, Segmented } from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { tool } from './model';
import { plainVroid, type Sex, VROID_LIMITS, type VroidKey } from './vroid/sizes';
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
};
const GROUPS: readonly { title: string; keys: readonly VroidKey[] }[] = [
  { title: '比例', keys: ['height', 'head', 'leg', 'arm'] },
  { title: '身形', keys: ['shoulder', 'girth', 'bust'] },
];

/** 選男女；還沒下載好時說明狀況 */
export function VroidState() {
  const sex = tool.use((d) => d.now.loaded.vroid.sex);
  const state = useVroid((s) => s[sex]);
  return (
    <>
      <Segmented<Sex>
        aria-label="素體"
        fullWidth
        value={sex}
        onValueChange={(v) =>
          tool.edit((d) => {
            /* 每種素體有自己的身高，其他照原本調的 */
            const { vroid } = d.now.loaded;
            const own = vroid.height === plainVroid(vroid.sex).height;
            vroid.sex = v;
            if (own) vroid.height = plainVroid(v).height;
          })
        }
        options={[
          { value: 'female', label: '女性' },
          { value: 'male', label: '男性' },
        ]}
      />
      {state === 'busy' ? <ProgressBar label="正在準備 VRoid 素體" value={null} /> : null}
      {state === 'failed' ? (
        <Notice tone="warning">
          <span className="flex flex-col items-start gap-2">
            VRoid 素體的資料下載不了，請確認網路。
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
        .filter((k) => k !== 'bust' || sex === 'female')
        .map((k) => {
          const [, min, max] = VROID_LIMITS[k];
          return (
            <F.Slide
              key={k}
              label={LABEL[k]}
              min={min}
              max={max}
              unit={k === 'height' ? '公分' : '%'}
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
