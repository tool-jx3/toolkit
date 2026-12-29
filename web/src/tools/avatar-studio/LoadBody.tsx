/** 載入動漫人體：模型檔使用者自己下載（作者不允許別的網站附上），只存在這個瀏覽器裡。 */
import { Copy, ExternalLink, Trash2 } from 'lucide-react';
import { copyText } from '@/core/files';
import {
  Button,
  buttonClass,
  Field,
  FileDrop,
  Notice,
  ProgressBar,
  Section,
  Segmented,
  useConfirm,
  useToast,
} from '@/ui';
import { createDocFields } from '@/ui/docFields';
import { dropFile, takeFile, useModel } from './anime/file';
import { plainSizes, SIZE_LIMITS, type SizeKey } from './anime/sizes';
import { ANIME_BODY } from './anime/terms';
import { tool } from './model';
import { RealState } from './RealBody';
import { useReal } from './real/store';
import { SIZE_LABEL } from './strings';
import { setSex, VroidState } from './VroidBody';
import { useVroid } from './vroid/store';

const F = createDocFields(tool);
const K = (k: string) => `avatar-studio:${k}`;
/** 現在畫面上是不是載入的人體 */
export type BodyKind = 'plain' | 'anime' | 'real' | 'vroid';
export function useBodyKind(): BodyKind {
  const want = tool.use((d): BodyKind => (d.now.loaded.on ? d.now.loaded.kind : 'plain'));
  const anime = useModel((s) => s.state === 'ready');
  const real = useReal((s) => s.state === 'ready');
  const sex = tool.use((d) => d.now.loaded.vroid.sex);
  const vroid = useVroid((s) => s[sex] === 'ready');
  return { plain: false, anime, real, vroid }[want] ? want : 'plain';
}
export const useLoadedBody = (): boolean => useBodyKind() === 'anime';

export function CreditBox() {
  const toast = useToast();
  return (
    <Field label="公開作品時要附上的出處">
      <div className="flex min-w-0 flex-col gap-2">
        <pre className="m-0 rounded-md border border-border bg-surface-2 p-2 text-xs break-all whitespace-pre-wrap text-fg">
          {ANIME_BODY.credit}
        </pre>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Copy />}
            onClick={async () => {
              const ok = await copyText(ANIME_BODY.credit).catch(() => false);
              toast({
                title: ok ? '複製好了' : '複製不了，請自己選取文字',
                tone: ok ? 'success' : 'warning',
              });
            }}
          >
            複製出處
          </Button>
          <a
            className={buttonClass('secondary', 'sm')}
            href={ANIME_BODY.terms}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink aria-hidden className="size-4" />
            看利用條件（日文）
          </a>
        </div>
      </div>
    </Field>
  );
}

function Steps() {
  const { state, note } = useModel();
  return (
    <>
      <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-sm text-fg">
        <li>
          到作者的下載頁，把「{ANIME_BODY.file}」存下來（約 56 MB，建議用 Wi-Fi）。
          <a
            className={`${buttonClass('secondary', 'sm')} mt-1.5`}
            href={ANIME_BODY.download}
            target="_blank"
            rel="noreferrer"
            data-testid="avatar-model-page"
          >
            <ExternalLink aria-hidden className="size-4" />
            {ANIME_BODY.name} 的下載頁
          </a>
        </li>
        <li>在下面選剛才的檔案。只要做一次，下次開頁會自己打開。</li>
      </ol>
      {state === 'busy' ? (
        <ProgressBar label="正在讀模型檔" value={null} />
      ) : (
        <FileDrop
          accept=".bin"
          filterByAccept={false}
          paste="off"
          compact
          label="把模型檔拖到這裡"
          buttonLabel="選擇模型檔"
          onFiles={async ([f]) => {
            if (f && (await takeFile(f)))
              tool.edit((d) => {
                d.now.loaded.on = true;
                d.now.loaded.kind = 'anime';
              });
          }}
        />
      )}
      {state === 'failed' ? <Notice tone="warning">{note}</Notice> : null}
      <p className="m-0 text-xs text-muted">
        檔案只存在這個瀏覽器裡，不會上傳，也不會放進專案檔。作者不允許別的網站直接附上它，所以要自己下載。
      </p>
    </>
  );
}

const GROUPS: readonly { title: string; unit: string; step: number; keys: readonly SizeKey[] }[] = [
  {
    title: '身高與三圍',
    unit: '公分',
    step: 0.1,
    keys: ['height', 'bust', 'waist', 'hip', 'thigh', 'calf', 'neck'],
  },
  {
    title: '比例與胖瘦',
    unit: '%',
    step: 1,
    keys: ['shoulder', 'leg', 'arm', 'bodyFat', 'faceFat'],
  },
];
export const FACE_SIZES: readonly SizeKey[] = [
  'faceWidth',
  'jawWidth',
  'chinLength',
  'chinForward',
  'eyeSpacing',
  'eyeHeight',
  'eyeTilt',
  'noseLength',
  'noseForward',
  'mouthWidth',
  'mouthHeight',
];
export function SizeSlides({
  keys,
  unit,
  step,
}: {
  keys: readonly SizeKey[];
  unit: string;
  step: number;
}) {
  return keys.map((k) => {
    const [, min, max] = SIZE_LIMITS[k];
    return (
      <F.Slide
        key={k}
        label={SIZE_LABEL[k]}
        min={min}
        max={max}
        step={step}
        unit={k === 'eyeTilt' ? '°' : unit}
        get={(d) => Math.round(d.now.loaded.sizes[k] * 10) / 10}
        set={(d, v) => {
          d.now.loaded.sizes[k] = v;
        }}
      />
    );
  });
}

/** 身體分頁最上面：用內建的還是載入的。Siroino 素體和 VRoid 素體是同一種資料，只差選哪一個 */
type Choice = BodyKind | 'siroino';
export function BodySource() {
  const want = tool.use(({ now: { loaded: l } }): Choice => {
    if (!l.on) return 'plain';
    return l.kind === 'vroid' && l.vroid.sex === 'siroino' ? 'siroino' : l.kind;
  });
  const on = want === 'anime';
  const { state, note } = useModel();
  const confirm = useConfirm();
  return (
    <Section title="用哪個身體" persistKey={K('body-source')}>
      <Segmented<Choice>
        aria-label="用哪個身體"
        columns={3}
        value={want}
        onValueChange={(v) =>
          tool.edit((d) => {
            const { loaded } = d.now;
            loaded.on = v !== 'plain';
            if (v === 'plain') return;
            loaded.kind = v === 'siroino' ? 'vroid' : v;
            if (v === 'siroino') setSex(loaded.vroid, 'siroino');
            else if (v === 'vroid' && want === 'siroino') setSex(loaded.vroid, 'female');
          })
        }
        options={[
          { value: 'plain', label: '內建' },
          { value: 'vroid', label: 'VRoid 素體' },
          { value: 'siroino', label: 'Siroino 素體' },
          { value: 'anime', label: '動漫人體' },
          { value: 'real', label: '寫實人體' },
        ]}
      />
      {want === 'vroid' || want === 'siroino' ? <VroidState /> : null}
      {want === 'real' ? <RealState /> : null}
      {on && state !== 'ready' ? <Steps /> : null}
      {on && state === 'ready' ? (
        <>
          {note ? <Notice tone="warning">{note}</Notice> : null}
          <CreditBox />
          <Button
            size="sm"
            icon={<Trash2 />}
            onClick={async () => {
              if (
                await confirm({
                  title: '從這個瀏覽器拿掉模型檔？',
                  description: '角色的設定會留著；要再用時，重新選一次檔案就好。',
                  confirmLabel: '拿掉',
                })
              )
                await dropFile();
            }}
          >
            拿掉模型檔
          </Button>
        </>
      ) : null}
    </Section>
  );
}
/** 載入的人體的滑桿（取代內建的體型） */
export function BodySizes() {
  return (
    <>
      {GROUPS.map((g) => (
        <Section key={g.title} title={g.title} persistKey={K(`size-${g.title}`)}>
          <SizeSlides {...g} />
          {g.title === '身高與三圍' ? (
            <Button
              size="sm"
              onClick={() =>
                tool.edit((d) => {
                  d.now.loaded.sizes = plainSizes();
                })
              }
            >
              身體和臉回到原本的大小
            </Button>
          ) : null}
        </Section>
      ))}
    </>
  );
}
