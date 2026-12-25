/** 說話立繪：放幾張圖，就會跟著聲音張嘴、眨眼、動起來；放進 OBS 直播或存成動畫。規格：docs/refactor/specs/talk-sprite.md */
import { Copy, Pipette } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { type AssetImageRef, addImageFile, useAssetBitmaps } from '@/core/assets';
import { createAudioPlayer, type PcmAudio } from '@/core/audio';
import { CHARACTERS as WHO } from '@/core/chibi/cast';
import { formatHex } from '@/core/color';
import { drawPicture } from '@/core/vector';
import {
  Button,
  ExportPanel,
  Field,
  FieldRow,
  Notice,
  NumberInput,
  Section,
  Slider,
  TextInput,
  useToast,
} from '@/ui';
import { AudioDrop } from '@/ui/AudioFile';
import { ThumbButton } from '@/ui/ChibiFields';
import { exportClipMovie } from '@/ui/clipMovie';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { ImageDrop } from '@/ui/ImageDrop';
import { PickList, pickedIndex } from '@/ui/PickList';
import { PictureHandles } from '@/ui/PictureHandles';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { Segmented } from '@/ui/Segmented';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { demoTake, envelope, facePics, type Pic, type Take, talkClip } from './art';
import { pickMeter, readMeters, shaBase64, type TalkMotion, talkRules } from './core';
import { buildHtml, htmlFileName, picUrls, playConfig } from './exporting';
import { guessPic } from './files';
import {
  assets,
  type DrawnMouth,
  hasPicture,
  IDLES,
  imageIds,
  LOUDS,
  MAX_FACES,
  MOUTH_MODES,
  newFace,
  newMouth,
  PICS,
  type PicKey,
  SAMPLES,
  STAGE_SIZE,
  STAGES,
  TALKS,
  type TalkDoc,
  tool,
} from './model';
import { MOUTH_IDS, type MouthId, mouthShapes } from './mouth';
import { mountTalk, paintTalk, type TalkConfig, type TalkMemo, talkCss } from './player';
import { samplePics } from './sample';
import * as L from './strings';

const { S } = L;
const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
/** 改設定後試用會重新掛上，麥克風和表情接著用 */
const memo: TalkMemo = { source: '', face: 0, stream: null, keep: 0 };
const libs = {
  rules: talkRules,
  paint: paintTalk,
  sha: shaBase64,
  meters: readMeters,
  pick: pickMeter,
  memo,
};
const mount = (root: HTMLElement, c: TalkConfig) => mountTalk(root, c, libs);
const MAX_SECONDS = 120;

const options = <V extends string>(list: readonly V[], label: Record<V, string>) =>
  list.map((value) => ({ value, label: label[value] }));
const motionOn = <K extends keyof TalkMotion>(k: K) => ({
  get: (d: TalkDoc) => d.motion[k],
  set: (d: TalkDoc, v: TalkMotion[K]) => {
    d.motion[k] = v;
  },
});
const lookOn = <K extends keyof TalkDoc['look']>(k: K) => ({
  get: (d: TalkDoc) => d.look[k],
  set: (d: TalkDoc, v: TalkDoc['look'][K]) => {
    d.look[k] = v;
  },
});

/* ---------- 圖 ---------- */
function People() {
  const who = tool.use((d) => d.who);
  const draws = useMemo(
    () =>
      WHO.map((_, i) => (ctx: CanvasRenderingContext2D) => {
        const pic = samplePics(i, 'calm')[0]!;
        const w = 96;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(pic, 0, 0, pic.width, pic.width, 0, 0, w, w);
      }),
    [],
  );
  return (
    <Section
      title="先用內建的人物試"
      description="放了自己的圖就換成自己的。"
      persistKey="talk-sprite:who"
      defaultOpen={false}
      summary={WHO[who]?.name}
    >
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2 p-0">
        {WHO.map((c, i) => (
          <li key={c.name} className="min-w-0">
            <ThumbButton
              label={c.name}
              draw={draws[i]!}
              width={96}
              height={96}
              pressed={i === who}
              onClick={() =>
                tool.edit((d) => {
                  d.who = i;
                })
              }
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}
function MouthFields({ n, pics }: { n: number; pics: readonly (Pic | null)[] }) {
  const mouth = tool.use((d) => d.faces[n]!.mouth);
  const many = tool.use((d) => d.faces.length > 1);
  const on = <K extends keyof DrawnMouth>(k: K) => ({
    get: (d: TalkDoc): DrawnMouth[K] => (d.faces[n]?.mouth ?? newMouth())[k],
    set: (d: TalkDoc, v: DrawnMouth[K]) => {
      const f = d.faces[n];
      if (f) f.mouth[k] = v;
    },
  });
  const { line, inside } = mouth;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: MouthId) =>
      drawPicture(ctx, {
        width: 96,
        height: 72,
        background: '#fbe9df',
        items: [
          { type: 'group', x: 48, y: 36, scale: 0.72, items: mouthShapes(v, 2, { line, inside }) },
        ],
      }),
    [line, inside],
  );
  /** 嘴巴旁邊的膚色（取左右與下面幾點的中間值） */
  const skin = () => {
    const base = pics[0] ?? pics[2];
    if (!base) return;
    const c = document.createElement('canvas');
    c.width = base.width;
    c.height = base.height;
    const g = c.getContext('2d')!;
    g.drawImage(base, 0, 0);
    const [x, y] = [(base.width * mouth.x) / 100, (base.height * mouth.y) / 100];
    const r = (base.width * mouth.size) / 100;
    const dots = [
      [-0.8, 0],
      [0.8, 0],
      [-0.6, 0.5],
      [0.6, 0.5],
      [0, 0.7],
      [-0.7, -0.3],
      [0.7, -0.3],
    ]
      .map(([a, b]) => g.getImageData(Math.round(x + a! * r), Math.round(y + b! * r), 1, 1).data)
      .filter((p) => p[3]! > 200)
      .sort((a, b) => a[0]! + a[1]! + a[2]! - (b[0]! + b[1]! + b[2]!));
    const p = dots[Math.floor(dots.length / 2)];
    if (p)
      tool.edit((d) => {
        d.faces[n]!.mouth.skin = formatHex({ r: p[0]!, g: p[1]!, b: p[2]!, a: 1 });
      });
  };
  return (
    <Section
      title="畫上嘴巴"
      description="沒有張嘴的圖時，由工具畫張開的嘴。"
      persistKey="talk-sprite:mouth"
      defaultOpen={mouth.on}
      summary={mouth.on ? L.MOUTH_LABEL[mouth.kind] : '沒有用'}
    >
      <F.Switch label="在圖上畫嘴巴" {...on('on')} testId="talk-mouth-on" />
      {mouth.on && (
        <>
          <p className="m-0 text-sm text-muted">右邊切到「圖」，把虛線框拖到嘴巴的位置。</p>
          <ThumbChoice<MouthId>
            aria-label="嘴巴的樣子"
            value={mouth.kind}
            onValueChange={(v) =>
              tool.edit((d) => {
                d.faces[n]!.mouth.kind = v;
              })
            }
            draw={draw}
            thumbWidth={96}
            thumbHeight={72}
            animate={false}
            minItemWidth={84}
            options={options(MOUTH_IDS, L.MOUTH_LABEL)}
          />
          <F.Slide label="嘴巴多寬" unit="%" min={1} max={40} step={0.5} {...on('size')} />
          <F.Slide label="轉幾度" unit="°" min={-45} max={45} {...on('turn')} />
          <FieldRow columns={2}>
            <F.Num label="左右" unit="%" min={0} max={100} step={0.5} {...on('x')} />
            <F.Num label="上下" unit="%" min={0} max={100} step={0.5} {...on('y')} />
          </FieldRow>
          <FieldRow columns={2}>
            <F.Color label="線的顏色" {...on('line')} />
            <F.Color label="嘴巴裡面" {...on('inside')} />
          </FieldRow>
          <F.Slide
            label="用膚色蓋掉原本的嘴"
            hint="0 是不蓋。"
            unit="%"
            min={0}
            max={300}
            {...on('patch')}
          />
          {mouth.patch > 0 && (
            <>
              <F.Color label="膚色" {...on('skin')} />
              <Button icon={<Pipette />} onClick={skin}>
                從嘴巴旁邊取膚色
              </Button>
            </>
          )}
          <F.Switch label="閉嘴的時候也用畫的" hint="原本的圖是張嘴時打開。" {...on('shut')} />
          {many && (
            <Button
              icon={<Copy />}
              onClick={() =>
                tool.edit((d) => {
                  const from = d.faces[n]!.mouth;
                  for (const f of d.faces) f.mouth = { ...from };
                })
              }
            >
              每個表情都用這個嘴巴
            </Button>
          )}
        </>
      )}
    </Section>
  );
}
function Drop({ n, k }: { n: number; k: PicKey }) {
  const value = tool.use((d) => d.faces[n]?.pics[k] ?? null);
  return (
    <Field label={L.PIC_LABEL[k]}>
      <DocImage
        cutout
        assets={assets}
        value={value}
        label={`拖放或貼上「${L.PIC_LABEL[k]}」`}
        onChange={(v) =>
          tool.edit((d) => {
            const f = d.faces[n];
            if (f) f.pics[k] = v;
          })
        }
      />
    </Field>
  );
}
function PictureTab({
  id,
  setId,
  pics,
  uneven,
}: {
  id: string | null;
  setId: (v: string) => void;
  pics: readonly (Pic | null)[];
  uneven: boolean;
}) {
  const toast = useToast();
  const faces = tool.use((d) => d.faces);
  const n = pickedIndex(faces, id);
  const face = faces[n]!;
  /** 照檔名分到每個表情（同名的換掉、沒有的新增） */
  const addMany = async (list: File[]) => {
    const got: { face: string; key: PicKey; ref: AssetImageRef }[] = [];
    for (const file of list)
      try {
        got.push({
          ...guessPic(file.name),
          ref: (await addImageFile(assets, file, { maxSide: 1600 })).ref,
        });
      } catch {
        toast({ title: `讀不了「${file.name}」`, tone: 'danger' });
      }
    if (!got.length) return;
    let over = 0;
    tool.edit((d) => {
      /* 還沒放過自己的圖：範例的表情換掉 */
      const fresh = !d.faces.some(hasPicture);
      if (fresh) d.faces = [];
      for (const g of got) {
        const name = g.face || '平常';
        let f = d.faces.find((x) => x.name === name);
        if (!f) {
          if (d.faces.length >= MAX_FACES) {
            over++;
            continue;
          }
          f = newFace(name);
          d.faces.push(f);
        }
        f.pics[g.key] = g.ref;
      }
      if (!d.faces.some((f) => f.id === d.loudFace)) d.loudFace = '';
    });
    toast({
      title: `放進 ${got.length - over} 張圖`,
      ...(over ? { description: `表情最多 ${MAX_FACES} 個，${over} 張沒有放進來。` } : {}),
      tone: over ? 'warning' : 'success',
    });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="表情" persistKey="talk-sprite:faces">
        <PickList
          aria-label="表情"
          items={faces}
          selectedId={face.id}
          onSelect={setId}
          onItems={(fn) => tool.edit((d) => fn(d.faces))}
          create={() => newFace(`表情 ${faces.length + 1}`, 'calm', { ...face.mouth })}
          name={(f) => f.name || '（沒有名字）'}
          meta={(_, i) => (i < 9 ? `按鍵 ${i + 1}` : '')}
          max={MAX_FACES}
          min={1}
          addLabel="加一個表情"
          removeLabel="刪掉這個表情"
        />
        <F.Text
          label="表情的名字"
          maxLength={12}
          get={(d) => d.faces[n]?.name ?? ''}
          set={(d, v) => {
            if (d.faces[n]) d.faces[n].name = v;
          }}
        />
        {!hasPicture(face) && (
          <F.Pick
            label="內建人物的表情"
            get={(d) => d.faces[n]?.sample ?? 'calm'}
            set={(d, v) => {
              if (d.faces[n]) d.faces[n].sample = v;
            }}
            options={options(SAMPLES, L.SAMPLE_LABEL)}
          />
        )}
      </Section>
      <Section
        title={`「${face.name || '這個表情'}」的圖`}
        description="去背的 PNG，每一張一樣大、角色在同樣的位置。"
        persistKey="talk-sprite:pics"
      >
        <Drop n={n} k="closed" />
        <Drop n={n} k="open" />
        {uneven && (
          <Notice tone="warning">這個表情的圖大小不一樣，換圖時角色會跳。請用一樣大的圖。</Notice>
        )}
      </Section>
      <Section
        title="半開與眨眼的圖（選填）"
        persistKey="talk-sprite:more"
        defaultOpen={false}
        summary={
          (['half', 'shut', 'shutOpen'] as const)
            .filter((k) => face.pics[k])
            .map((k) => L.PIC_LABEL[k])
            .join('、') || '沒有放'
        }
      >
        <Drop n={n} k="half" />
        <Drop n={n} k="shut" />
        <Drop n={n} k="shutOpen" />
      </Section>
      <MouthFields n={n} pics={pics} />
      <Section
        title="一次放好幾張"
        description="檔名寫表情和哪一張，例如「開心_張嘴.png」「開心_閉眼.png」。沒寫哪一張的當成閉嘴。"
        persistKey="talk-sprite:many"
        defaultOpen={false}
      >
        <ImageDrop label="拖放好幾張圖" multiple compact onFiles={addMany} />
      </Section>
      <People />
    </div>
  );
}

/* ---------- 反應 ---------- */
function MotionTab() {
  const talk = tool.use((d) => d.motion.talk);
  const idle = tool.use((d) => d.motion.idle);
  const loudOn = tool.use((d) => d.loudOn);
  const faces = tool.use((d) => d.faces);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="聽聲音" persistKey="talk-sprite:hear">
        <F.Slide
          label="多大聲才算在說話"
          hint="「試用」的音量條上黃色的線。不說話也會張嘴就調高。"
          unit="%"
          min={5}
          max={95}
          {...motionOn('gate')}
        />
        <F.Slide
          label="聲音放大"
          hint="麥克風太小聲時調高。"
          unit="倍"
          min={0.25}
          max={8}
          step={0.25}
          {...motionOn('gain')}
        />
        <F.Slide
          label="停下來多久才閉嘴"
          unit="毫秒"
          min={0}
          max={800}
          step={20}
          {...motionOn('hold')}
        />
        <F.Seg label="嘴巴" {...motionOn('mouth')} options={options(MOUTH_MODES, L.MODE_LABEL)} />
      </Section>
      <Section title="說話的時候" persistKey="talk-sprite:talk">
        <F.Seg
          label="動作"
          columns={3}
          {...motionOn('talk')}
          options={options(TALKS, L.TALK_LABEL)}
        />
        <F.Slide
          label="動多大"
          unit="%"
          min={0}
          max={100}
          {...motionOn('talkAmount')}
          disabled={talk === 'none'}
        />
      </Section>
      <Section title="平常" persistKey="talk-sprite:idle">
        <F.Seg
          label="動作"
          columns={2}
          {...motionOn('idle')}
          options={options(IDLES, L.IDLE_LABEL)}
        />
        <F.Slide
          label="動多大"
          unit="%"
          min={0}
          max={100}
          {...motionOn('idleAmount')}
          disabled={idle === 'none'}
        />
        <F.Slide
          label="每分鐘眨眼"
          hint="要有閉眼的圖。0 是不眨。"
          unit="次"
          min={0}
          max={60}
          {...motionOn('blink')}
        />
      </Section>
      <Section title="大聲的時候" persistKey="talk-sprite:loud">
        <F.Switch label="大聲時有反應" {...F.on('loudOn')} />
        {loudOn && (
          <>
            <F.Slide label="多大聲" unit="%" min={10} max={100} {...motionOn('loudAt')} />
            <F.Seg
              label="動作"
              columns={2}
              {...motionOn('loud')}
              options={options(LOUDS, L.LOUD_LABEL)}
            />
            <F.Pick
              label="換成哪個表情"
              {...F.on('loudFace')}
              options={[
                { value: '', label: '不換' },
                ...faces.map((f) => ({ value: f.id, label: f.name || '（沒有名字）' })),
              ]}
            />
          </>
        )}
      </Section>
    </div>
  );
}

/* ---------- 畫面 ---------- */
function LookTab() {
  const glow = tool.use((d) => d.glowOn);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="畫面" persistKey="talk-sprite:look">
        <F.Text
          label="角色的名字"
          hint="檔名用，不會出現在畫面上。"
          maxLength={40}
          {...F.on('title')}
        />
        <F.Seg
          label="畫面的形狀"
          {...F.on('stage')}
          options={STAGES.map((v) => ({
            value: v,
            label: `${L.STAGE_LABEL[v]} ${STAGE_SIZE[v].join(' × ')}`,
          }))}
          columns={1}
        />
        <F.Slide
          label="角色的大小"
          hint="四周要留一點空間，跳起來才不會被切掉。"
          unit="%"
          min={30}
          max={100}
          {...lookOn('scale')}
        />
        <F.Switch label="左右相反" {...lookOn('mirror')} />
      </Section>
      <Section title="說話的時候變亮" persistKey="talk-sprite:light">
        <F.Slide
          label="沒說話時變暗"
          hint="0 是不變暗。"
          unit="%"
          min={0}
          max={90}
          {...lookOn('dim')}
        />
        <F.Switch label="說話時發光" {...F.on('glowOn')} />
        {glow && (
          <>
            <F.Color label="光的顏色" {...lookOn('glow')} />
            <F.Slide label="光有多大" unit="px" min={4} max={80} {...lookOn('glowSize')} />
          </>
        )}
      </Section>
    </div>
  );
}

/* ---------- 聲音 ---------- */
interface Sound {
  name: string;
  pcm: PcmAudio;
  seconds: number;
  url: string;
  start: number;
  length: number;
}
const audio = createAudioPlayer();
function SoundTab({
  sound,
  setSound,
}: {
  sound: Sound | null;
  setSound: (v: Sound | null) => void;
}) {
  const [bad, setBad] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Section
      title="用聲音檔做動畫"
      description="放一段台詞，「動畫」和影片就照著它張嘴。聲音檔只留在這個分頁裡，不會存進專案檔。"
      persistKey="talk-sprite:sound"
    >
      <AudioDrop
        sounds={false}
        label="把台詞的聲音檔拖到這裡"
        aria-label="台詞的聲音檔"
        status={
          busy
            ? { tone: 'info', message: '讀取中…' }
            : bad
              ? { tone: 'danger', message: bad }
              : sound
                ? { tone: 'success', message: `${sound.name}（${sound.seconds.toFixed(1)} 秒）` }
                : null
        }
        onFile={async (file) => {
          setBusy(true);
          setBad('');
          try {
            const pcm = await audio.load(file);
            const seconds = audio.duration;
            setSound({
              name: file.name,
              pcm,
              seconds,
              url: URL.createObjectURL(file),
              start: 0,
              length: Math.min(seconds, 15),
            });
          } catch (e) {
            setBad(e instanceof Error ? e.message : '讀不了這個聲音檔。');
          } finally {
            setBusy(false);
          }
        }}
      />
      {sound && (
        <>
          <Field label="從第幾秒開始">
            <Slider
              value={sound.start}
              min={0}
              max={Math.max(0, Math.floor((sound.seconds - 0.5) * 10) / 10)}
              step={0.1}
              unit="秒"
              onChange={(start) =>
                setSound({
                  ...sound,
                  start,
                  length: Math.min(sound.length, sound.seconds - start),
                })
              }
            />
          </Field>
          <Field label="做幾秒">
            <Slider
              value={sound.length}
              min={0.5}
              max={Math.max(
                0.5,
                Math.round(Math.min(MAX_SECONDS, sound.seconds - sound.start) * 10) / 10,
              )}
              step={0.1}
              unit="秒"
              onChange={(length) => setSound({ ...sound, length })}
            />
          </Field>
          <Button onClick={() => setSound(null)}>拿掉聲音檔</Button>
        </>
      )}
    </Section>
  );
}

/* ---------- 匯出 ---------- */
function ObsSetup({
  password,
  setPassword,
}: {
  password: string;
  setPassword: (v: string) => void;
}) {
  const size = tool.use((d) => STAGE_SIZE[d.stage]);
  return (
    <>
      <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
        {S.obsSteps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <p className="m-0 text-sm" data-testid="talk-size">
        瀏覽器來源的寬 {size[0]}、高 {size[1]}。
      </p>
      <Field label="WebSocket 密碼" hint={S.passwordNote}>
        <TextInput
          type="password"
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <F.Text
        label="聽哪一個聲音"
        hint="OBS「音訊混音器」裡的名字。空著就找名字像麥克風的。"
        placeholder="麥克風/輔助音訊"
        maxLength={80}
        get={(d) => d.obs.input}
        set={(d, v) => {
          d.obs.input = v;
        }}
      />
      <Field label="連接埠" hint="沒有改過就是 4455。">
        <PortInput />
      </Field>
      <p className="m-0 text-sm text-muted">{S.faceNote}</p>
    </>
  );
}
function PortInput() {
  const port = tool.use((d) => d.obs.port);
  return (
    <NumberInput
      value={port}
      min={1}
      max={65535}
      onChange={(v) =>
        tool.edit((d) => {
          d.obs.port = v;
        })
      }
    />
  );
}
function MovieExport({
  clip,
  sound,
  name,
}: {
  clip: (back?: string) => ReturnType<typeof talkClip>;
  sound: Sound | null;
  name: string;
}) {
  const back = tool.use((d) => d.back);
  return (
    <ExportPanel
      title="影片"
      formats={[
        {
          id: 'mp4',
          label: 'MP4',
          description: '有底色，去背時用綠色；剪輯軟體都能用。',
          animated: true,
        },
        {
          id: 'webm',
          label: '透明 WebM',
          description: '背景透明，直接疊在別的影片上。',
          animated: true,
        },
      ]}
      defaultSettings={{ format: 'mp4', fps: 30, scale: 1 }}
      fpsOptions={[24, 30, 60]}
      scaleOptions={[1]}
      resetKey={clip}
      extra={
        <>
          <F.Color label="MP4 的底色" {...F.on('back')} />
          <p className="m-0 text-sm text-muted">
            {sound
              ? `照「${sound.name}」做 ${sound.length.toFixed(1)} 秒，影片裡有聲音。`
              : '還沒放聲音檔，會存成 4 秒的示範，沒有聲音。到「聲音」放一段台詞。'}
          </p>
        </>
      }
      onExport={(s, ctx) =>
        exportClipMovie(
          clip(s.format === 'mp4' ? back : undefined),
          sound ? { pcm: sound.pcm, start: sound.start } : null,
          { format: s.format, fps: s.fps, name, fallback: S.name },
          ctx,
        )
      }
    />
  );
}

const keyOf = (p: Pic | null): string => (p ? `${p.width}x${p.height}` : '');
export function App() {
  const d: TalkDoc = useDeferredValue(tool.use((x) => x));
  useAssetCleanup(tool, assets, imageIds);
  const { bitmaps, missing, pending } = useAssetBitmaps(assets, imageIds(d));
  const [id, setId] = useState<string | null>(null);
  const [view, setView] = useState('play');
  const [tab, setTab] = useState('picture');
  const [sound, setSoundState] = useState<Sound | null>(null);
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState<PicKey>('open');
  const setSound = useCallback((next: Sound | null) => {
    setSoundState((old) => {
      if (old && old.url !== next?.url) setTimeout(() => URL.revokeObjectURL(old.url), 3000);
      return next;
    });
  }, []);
  const { who, faces } = d;
  const all = useMemo(() => faces.map((f) => facePics(who, f, bitmaps)), [who, faces, bitmaps]);
  const n = pickedIndex(faces, id);
  const face = faces[n]!;
  const pics = all[n]!;
  const uneven =
    hasPicture(face) &&
    new Set(PICS.flatMap((k) => keyOf(bitmaps.get(face.pics[k]?.id ?? '') ?? null) || [])).size > 1;

  /* 試用的圖換成物件網址（圖沒變時不重做） */
  const [urls, setUrls] = useState<string[][]>([]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只跟著圖和畫面的形狀
  useEffect(() => {
    let alive = true;
    const made: string[] = [];
    const t = setTimeout(() => {
      void picUrls(d, all, (b) => {
        const u = URL.createObjectURL(b);
        made.push(u);
        return u;
      })
        .then((list) => {
          if (alive) setUrls(list);
        })
        .catch(() => undefined);
    }, 120);
    return () => {
      alive = false;
      clearTimeout(t);
      setTimeout(() => {
        for (const u of made) URL.revokeObjectURL(u);
      }, 4000);
    };
  }, [all, d.stage]);
  const soundUrl = sound?.url ?? '';
  const config = useMemo(
    () => playConfig(d, all, urls, { password, sound: soundUrl }),
    [d, all, urls, password, soundUrl],
  );
  const build = useCallback(() => buildHtml(d, all, password), [d, all, password]);

  const start = sound?.start ?? 0;
  const length = sound?.length ?? 0;
  const pcm = sound?.pcm;
  const take: Take = useMemo(
    () => (pcm ? { amps: envelope(pcm, start, length), seconds: length, loop: false } : demoTake()),
    [pcm, start, length],
  );
  const makeClip = useCallback(
    (back?: string) => talkClip(d, all, n, take, back),
    [d, all, n, take],
  );
  const clip = useMemo(() => makeClip(), [makeClip]);

  const slot = PICS.indexOf(shown);
  const pic = pics[slot] ?? pics[0] ?? pics[2] ?? null;
  const box = pic ?? { width: 600, height: 600 };
  const { mouth } = face;
  const drawnHere = mouth.on && hasPicture(face);
  const views = useMemo(
    () => [
      {
        value: 'face',
        label: '圖',
        name: `${face.name || '表情'}_${L.PIC_LABEL[shown]}`,
        picture: () => ({
          width: box.width,
          height: box.height,
          items: pic
            ? [
                {
                  type: 'image' as const,
                  source: pic,
                  x: 0,
                  y: 0,
                  w: pic.width,
                  h: pic.height,
                },
              ]
            : [],
        }),
        overlay: drawnHere ? (
          <PictureHandles
            width={box.width}
            height={box.height}
            label="嘴巴的位置"
            items={[
              {
                id: 'mouth',
                label: '嘴巴',
                x: (box.width * mouth.x) / 100,
                y: (box.height * mouth.y) / 100,
                w: (box.width * mouth.size * 1.3) / 100,
                h: (box.width * mouth.size) / 100,
              },
            ]}
            selectedId="mouth"
            onSelect={() => undefined}
            onMove={(_, x, y) =>
              tool.edit((doc) => {
                const m = doc.faces[n]?.mouth;
                if (!m) return;
                m.x = Math.round((x / box.width) * 1000) / 10;
                m.y = Math.round((y / box.height) * 1000) / 10;
              })
            }
            gesture={tool.gesture}
          />
        ) : undefined,
      },
    ],
    [face.name, shown, box.width, box.height, pic, drawnHere, mouth, n],
  );
  const bundle = {
    label: '每個表情的每一張圖（ZIP）',
    pictures: () =>
      faces.flatMap((f, i) =>
        PICS.flatMap((k, j) => {
          const p = all[i]?.[j];
          return p
            ? [
                {
                  name: `${f.name || `表情 ${i + 1}`}_${L.PIC_LABEL[k]}`,
                  picture: {
                    width: p.width,
                    height: p.height,
                    items: [
                      { type: 'image' as const, source: p, x: 0, y: 0, w: p.width, h: p.height },
                    ],
                  },
                },
              ]
            : [];
        }),
      ),
  };
  return (
    <PictureToolShell
      tool={tool}
      id="talk"
      name={S.name}
      title={d.title}
      usage={S.usage}
      files={files}
      pictureFonts={false}
      view={view}
      onView={setView}
      tab={tab}
      onTab={(v) => {
        setTab(v);
        if (v === 'sound') setView('motion');
      }}
      tabs={[
        {
          value: 'picture',
          label: '圖',
          content: (
            <PictureTab
              id={face.id}
              setId={(v) => {
                setId(v);
                memo.face = Math.max(
                  0,
                  tool.now().faces.findIndex((f) => f.id === v),
                );
              }}
              pics={pics}
              uneven={uneven}
            />
          ),
        },
        { value: 'motion', label: '反應', content: <MotionTab /> },
        { value: 'look', label: '畫面', content: <LookTab /> },
        { value: 'sound', label: '聲音', content: <SoundTab sound={sound} setSound={setSound} /> },
      ]}
      play={{
        label: '試用',
        config,
        css: talkCss,
        mount,
        build,
        fileName: htmlFileName(d),
        note: '放進 OBS 的瀏覽器來源，或用瀏覽器打開、按「麥克風」試。',
        words: { section: '直播用', button: 'OBS 用的 HTML' },
        extra: <ObsSetup password={password} setPassword={setPassword} />,
      }}
      motion={{ label: '動畫', clip, fps: 20, gap: sound ? 0.6 : 0 }}
      views={views}
      bundle={bundle}
      options={
        <p className="m-0 text-sm text-muted">
          這裡存的是停住的圖。要存會動的圖，先在右邊切到「動畫」。
        </p>
      }
      below={
        missing.length
          ? '有圖不在這個瀏覽器裡了，請再放一次。'
          : pending
            ? '讀圖中…'
            : view === 'motion'
              ? sound
                ? '照聲音檔做的動畫。這裡沒有聲音，要聽就到「試用」按「播放聲音檔」。'
                : '示範的說話。到「聲音」放一段台詞，就會照著它動。'
              : undefined
      }
      strip={
        view === 'face' ? (
          <Segmented<PicKey>
            aria-label="看哪一張"
            value={shown}
            onValueChange={setShown}
            options={PICS.map((k, i) => ({
              value: k,
              label: L.PIC_LABEL[k],
              disabled: !pics[i],
            }))}
          />
        ) : undefined
      }
      output={
        <Section title="有聲音的影片" persistKey="talk-sprite:movie" defaultOpen={false}>
          <MovieExport clip={makeClip} sound={sound} name={d.title.trim() || S.name} />
        </Section>
      }
    />
  );
}
