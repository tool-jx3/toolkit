/** 鏡頭，和整張圖的比例、背景、外圈、發光、影子。 */
import { Chips, Field, Section } from '@/ui';
import { F, keysOf } from './bind';
import { ASPECTS, CAMERAS, type CameraId, cameraOf, type TitleDoc, tool } from './model';
import { ASPECT_LABEL } from './strings';

const cam = (k: keyof TitleDoc['cam']) => ({
  get: (d: TitleDoc) => d.cam[k],
  set: (d: TitleDoc, v: number) => {
    d.cam = { ...d.cam, [k]: v };
  },
});
const whole = <K extends keyof TitleDoc>(k: K) => ({
  get: (d: TitleDoc) => d[k],
  set: (d: TitleDoc, v: TitleDoc[K]) => {
    d[k] = v;
  },
});
const IDS = keysOf(CAMERAS) as CameraId[];

export function CameraTab() {
  const d = tool.use((v) => v);
  const now = IDS.find((id) => JSON.stringify(cameraOf(id)) === JSON.stringify(d.cam)) ?? '';
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="鏡頭" fixed description="也可以直接在預覽上拖曳。">
        <Field label="現成的角度">
          <Chips
            aria-label="現成的角度"
            items={IDS.map((value) => ({ value, label: CAMERAS[value].name }))}
            value={now}
            onPick={(id) =>
              tool.edit((v) => {
                v.cam = cameraOf(id as CameraId);
              })
            }
          />
        </Field>
        <F.Slide
          label="仰角"
          hint="正的是從下面往上看，字才顯得高大。"
          min={-80}
          max={80}
          unit="°"
          {...cam('pitch')}
        />
        <F.Slide label="左右" min={-180} max={180} unit="°" {...cam('yaw')} />
        <F.Slide label="歪斜" min={-90} max={90} unit="°" {...cam('roll')} />
        <F.Slide
          label="上寬下窄"
          hint="把上面推遠或拉近，不改變看的角度。"
          min={-25}
          max={25}
          unit="°"
          {...cam('tilt')}
        />
        <F.Slide
          label="遠近感"
          hint="越大，厚度往中間收得越明顯；1 幾乎是平的。"
          min={1}
          max={100}
          unit="°"
          {...cam('fov')}
        />
      </Section>
      <Section title="整個標題外面" fixed>
        <F.Slide
          label="外圈多粗"
          hint="包住全部的字，0 是沒有。"
          min={0}
          max={30}
          {...whole('ring')}
        />
        {d.ring > 0 && <F.Color label="外圈的顏色" {...whole('ringColor')} />}
        <F.Slide label="發光" min={0} max={100} unit="%" {...whole('glow')} />
        {d.glow > 0 && <F.Color label="發光的顏色" {...whole('glowColor')} />}
        <F.Slide label="影子" min={0} max={100} unit="%" {...whole('shadow')} />
      </Section>
      <Section title="畫面" fixed>
        <F.Seg
          label="比例"
          columns={3}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
          {...whole('aspect')}
        />
        <F.Slide label="四周留白" min={0} max={40} unit="%" {...whole('pad')} />
        <F.Switch label="背景塗滿顏色" hint="關掉就是透明。" {...whole('back')} />
        {d.back && <F.Color label="背景的顏色" {...whole('backColor')} />}
      </Section>
    </div>
  );
}
