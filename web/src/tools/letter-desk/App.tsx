/** 打字機寫信：打一封信、封進信封、把連結傳給對方。規格：docs/refactor/specs/letter-desk.md */
import { Copy, Dices, Link } from 'lucide-react';
import { useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { clearShareHash } from '@/core/share';
import { useShareHash } from '@/core/share/react';
import { drawPicture, type Shape } from '@/core/vector';
import { Button, Field, Notice, Section, Segmented, ThumbChoice, useToast } from '@/ui';
import { DocImage, docAssets, useAssetCleanup } from '@/ui/DocImage';
import { createDocFields } from '@/ui/docFields';
import { EmblemPicker } from '@/ui/EmblemPicker';
import { ShareLinkDialog } from '@/ui/InteractiveHtmlDialog';
import { PickList } from '@/ui/PickList';
import { PictureToolShell } from '@/ui/PictureToolShell';
import { useFacesVersion } from '@/ui/usePictureFaces';
import { usePictureFonts } from '@/ui/usePictureFonts';
import {
  charsOf,
  ENV_H,
  ENV_W,
  envelopeFlapInside,
  envelopePicture,
  FLAP_H,
  letterPicture,
  ornamentShapes,
  type Side,
  sealedShapes,
} from './art';
import { Desk } from './Desk';
import { SAMPLES, type Sample } from './letters';
import {
  buildHtml,
  fontsOf,
  htmlFileName,
  mailConfig,
  mailCss,
  mountInPage,
  readShared,
  SHARE_MAX,
  shareOf,
  titleOf,
} from './mail';
import {
  assets,
  blankLetter,
  currentOf,
  type DeskDoc,
  FONT_IDS,
  FONTS,
  imageIds,
  LETTERS_MAX,
  type Letter,
  LINER_IDS,
  LINERS,
  letterName,
  nextId,
  normalizeLetter,
  ORNAMENT_IDS,
  ORNAMENTS,
  type OrnamentId,
  SCENE_IDS,
  SCENES,
  type SceneId,
  tool,
} from './model';
import { backdropOf, openClip, paintBackdrop, sheet, typeClip } from './motion';
import { Reader } from './Reader';
import { S } from './strings';

const F = createDocFields(tool);
const files = docAssets(tool, assets, imageIds);
const PLAY_CSS = mailCss(false);
/** 目前這封信的一個欄位 */
const on = <K extends keyof Letter>(key: K) => ({
  get: (d: DeskDoc): Letter[K] => currentOf(d)[key],
  set: (d: DeskDoc, v: Letter[K]) => {
    currentOf(d)[key] = v;
  },
});
const setOne = <K extends keyof Letter>(key: K, v: Letter[K]) =>
  tool.edit((d) => {
    currentOf(d)[key] = v;
  });
const usePhoto = (l: Letter): ImageBitmap | null => {
  const id = l.photo?.id;
  const ids = useMemo(() => (id ? [id] : []), [id]);
  return useAssetBitmaps(assets, ids).bitmaps.get(id ?? '') ?? null;
};
/** 沒有打過字，或還是範本原來的字 */
const untouched = (l: Letter): boolean => {
  const body = `${l.text}\n${l.back}`;
  return !body.trim() || SAMPLES.some((s) => `${s.letter.text}\n${s.letter.back ?? ''}` === body);
};

/* ── 信匣 ── */
const SAMPLE_OPTIONS = SAMPLES.map((s) => ({ value: s.id, label: s.name }));
const sampleArt = new Map<string, HTMLCanvasElement | OffscreenCanvas>();
const sampleLetter = (s: Sample): Letter => normalizeLetter(s.letter, 'sample');
function drawSample(ctx: CanvasRenderingContext2D, id: string, t: number) {
  const s = SAMPLES.find((v) => v.id === id);
  if (!s) return;
  const l = sampleLetter(s);
  const { width: W, height: H } = ctx.canvas;
  let art = sampleArt.get(id);
  if (!art) {
    art = sheet(ENV_W, ENV_H, 0.2, sealedShapes(l));
    sampleArt.set(id, art);
  }
  paintBackdrop(ctx, backdropOf(l, null, 0.2), W, H, 6 + t * 8);
  const w = W * 0.62;
  const h = (w * ENV_H) / ENV_W;
  ctx.fillStyle = '#00000055';
  ctx.fillRect(W * 0.33 + 3, H * 0.4 + 4, w, h);
  ctx.drawImage(art, W * 0.33, H * 0.4, w, h);
}
function BoxTab() {
  const letters = tool.use((d) => d.letters);
  const current = tool.use(currentOf);
  const toast = useToast();
  const [whole, setWhole] = useState<'all' | 'look'>('all');
  const pick = SAMPLES.find((s) => {
    const l = sampleLetter(s);
    if (whole === 'all' && l.text !== current.text) return false;
    return (
      l.scene === current.scene && l.paper === current.paper && l.envelope === current.envelope
    );
  });
  const apply = (id: string) => {
    const s = SAMPLES.find((v) => v.id === id);
    if (!s) return;
    if (whole === 'look') {
      const { scene, ornament, paper, ink, font, size, wear, rough } = s.letter;
      const { envelope, liner, linerColor, seal, sealColor } = s.letter;
      tool.edit((d) => {
        Object.assign(currentOf(d), { scene, ornament, paper, ink, font, size, wear, rough });
        Object.assign(currentOf(d), { envelope, liner, linerColor, seal, sealColor, photo: null });
      });
      return;
    }
    if (untouched(current)) {
      tool.edit((d) => {
        Object.assign(currentOf(d), { ...normalizeLetter(s.letter, d.current), id: d.current });
      });
      return;
    }
    if (letters.length >= LETTERS_MAX) {
      toast({ title: `信匣滿了（${LETTERS_MAX} 封），先刪掉幾封`, tone: 'warning' });
      return;
    }
    tool.edit((d) => {
      const id2 = nextId(d);
      d.letters.push(normalizeLetter({ ...s.letter, id: id2 }, id2));
      d.current = id2;
    });
    toast({ title: '寫好的信留在信匣裡，範本加成新的一封', tone: 'info' });
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={`信匣（${letters.length} 封）`} persistKey="letter-desk:box">
        <PickList
          aria-label="信匣"
          data-testid="letter-box"
          items={letters}
          selectedId={current.id}
          onSelect={(id) => tool.edit((d) => void Object.assign(d, { current: id }))}
          onItems={(fn) => tool.edit((d) => fn(d.letters))}
          create={() => blankLetter(nextId(tool.now()), currentOf(tool.now()))}
          name={letterName}
          meta={(l) => l.date.trim().slice(0, 12)}
          max={LETTERS_MAX}
          min={1}
          addLabel="新的信"
          removeLabel="刪掉這封"
        />
        <Button
          size="sm"
          icon={<Copy />}
          disabled={letters.length >= LETTERS_MAX}
          onClick={() =>
            tool.edit((d) => {
              const id = nextId(d);
              d.letters.push({ ...currentOf(d), id });
              d.current = id;
            })
          }
        >
          複製這封
        </Button>
      </Section>
      <Section title="範本" persistKey="letter-desk:samples">
        <Field label="換上">
          <Segmented<'all' | 'look'>
            value={whole}
            onValueChange={setWhole}
            fullWidth
            options={[
              { value: 'all', label: '整封信' },
              { value: 'look', label: '只換樣子' },
            ]}
          />
        </Field>
        <ThumbChoice
          aria-label="範本"
          options={SAMPLE_OPTIONS}
          value={pick?.id ?? ''}
          onValueChange={apply}
          draw={drawSample}
          thumbWidth={256}
          thumbHeight={160}
          minItemWidth={112}
          frames={120}
          fps={15}
          stillTime={0}
        />
      </Section>
    </div>
  );
}

/* ── 信紙 ── */
const ORNAMENT_OPTIONS = ORNAMENT_IDS.map((value) => ({ value, label: ORNAMENTS[value] }));
function PaperTab() {
  const l = tool.use(currentOf);
  const { paper, ornament } = l;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, id: OrnamentId) => {
      const side = 250;
      const items: Shape[] = [{ type: 'group', x: 14, y: 14, items: ornamentShapes(id) }];
      drawPicture(
        ctx,
        { width: side, height: side, background: paper, items },
        ctx.canvas.width / side,
      );
    },
    [paper],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="字" persistKey="letter-desk:type">
        <F.Pick
          label="字型"
          {...on('font')}
          options={FONT_IDS.map((value) => ({ value, label: FONTS[value][0] }))}
        />
        <F.Slide label="字的大小" {...on('size')} min={26} max={60} unit="px" />
        <F.Color label="墨色" {...on('ink')} />
        <F.Slide
          label="打字機多舊"
          hint="越舊，字越高高低低、深深淺淺。"
          {...on('rough')}
          min={0}
          max={100}
          unit="%"
        />
        <Button size="sm" icon={<Dices />} onClick={() => setOne('seed', (l.seed % 99999) + 1)}>
          重打一次
        </Button>
      </Section>
      <Section title="信紙" persistKey="letter-desk:paper">
        <F.Text
          label="日期、地點"
          placeholder="例：1928 年 11 月 2 日"
          maxLength={40}
          testId="letter-date"
          {...on('date')}
        />
        <F.Color label="紙的顏色" {...on('paper')} />
        <F.Slide label="紙多舊" {...on('wear')} min={0} max={100} unit="%" />
        <Field label="角落的花飾">
          <ThumbChoice
            aria-label="角落的花飾"
            options={ORNAMENT_OPTIONS}
            value={ornament}
            onValueChange={(v) => setOne('ornament', v)}
            draw={draw}
            thumbWidth={150}
            thumbHeight={150}
            minItemWidth={76}
          />
        </Field>
      </Section>
    </div>
  );
}

/* ── 背景 ── */
const SCENE_OPTIONS = SCENE_IDS.map((value) => ({ value, label: SCENES[value][0] }));
const blank = blankLetter('scene');
const drawScene = (ctx: CanvasRenderingContext2D, scene: SceneId, t: number) =>
  paintBackdrop(
    ctx,
    backdropOf({ ...blank, scene }, null, 0.2),
    ctx.canvas.width,
    ctx.canvas.height,
    6 + t * 8,
  );
function SceneTab() {
  const scene = tool.use((d) => currentOf(d).scene);
  const photo = tool.use((d) => currentOf(d).photo);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="會動的背景" persistKey="letter-desk:scene">
        <ThumbChoice
          aria-label="會動的背景"
          options={SCENE_OPTIONS}
          value={photo ? ('' as SceneId) : scene}
          onValueChange={(v) =>
            tool.edit((d) => void Object.assign(currentOf(d), { scene: v, photo: null }))
          }
          draw={drawScene}
          thumbWidth={256}
          thumbHeight={160}
          minItemWidth={112}
          frames={120}
          fps={15}
          stillTime={0}
        />
      </Section>
      <Section title="自己的背景圖" persistKey="letter-desk:photo" defaultOpen={!!photo}>
        <DocImage
          assets={assets}
          value={photo}
          onChange={(v) => setOne('photo', v)}
          maxSide={1920}
          library="photo"
        />
        <p className="m-0 text-sm text-muted">
          環境音照上面選的背景。分享連結帶不走自己的圖，請用玩家的 HTML。
        </p>
      </Section>
      <Section title="聲音" persistKey="letter-desk:sound">
        <F.Slide
          label="打字聲"
          get={(d) => d.keys}
          set={(d, v) => {
            d.keys = v;
          }}
          min={0}
          max={100}
          unit="%"
        />
        <F.Slide
          label="環境音"
          get={(d) => d.ambience}
          set={(d, v) => {
            d.ambience = v;
          }}
          min={0}
          max={100}
          unit="%"
        />
      </Section>
    </div>
  );
}

/* ── 信封 ── */
const LINER_OPTIONS = LINER_IDS.map((value) => ({ value, label: LINERS[value] }));
function EnvelopeTab() {
  const l = tool.use(currentOf);
  const { envelope, linerColor, seal } = l;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, liner: Letter['liner']) => {
      const items = envelopeFlapInside({ ...blank, envelope, linerColor, liner });
      const k = ctx.canvas.width / ENV_W;
      drawPicture(ctx, { width: ENV_W, height: FLAP_H + 10, items }, k);
    },
    [envelope, linerColor],
  );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title="寫給誰" persistKey="letter-desk:who">
        <F.Text label="收信人" maxLength={30} testId="letter-to" {...on('to')} />
        <F.Text
          label="寄信人"
          hint="顯示在還沒拆開的信封下面。"
          maxLength={30}
          testId="letter-from"
          {...on('from')}
        />
      </Section>
      <Section title="信封" persistKey="letter-desk:envelope">
        <F.Color label="信封的顏色" {...on('envelope')} />
        <Field label="內裡的花紋">
          <ThumbChoice
            aria-label="內裡的花紋"
            options={LINER_OPTIONS}
            value={l.liner}
            onValueChange={(v) => setOne('liner', v)}
            draw={draw}
            thumbWidth={200}
            thumbHeight={81}
            minItemWidth={84}
          />
        </Field>
        <F.Color label="內裡的顏色" {...on('linerColor')} />
        <Field label="封蠟的圖案">
          <EmblemPicker value={seal} onChange={(v) => v && setOne('seal', v)} />
        </Field>
        <F.Color label="封蠟的顏色" {...on('sealColor')} />
      </Section>
      <Section title="打開之後" persistKey="letter-desk:open">
        <F.Seg
          label="信的內容"
          {...on('reveal')}
          options={[
            { value: 'type', label: '一個字一個字打' },
            { value: 'all', label: '直接看全部' },
          ]}
        />
        <F.Slide label="打字的速度" {...on('speed')} min={4} max={40} unit=" 字/秒" />
      </Section>
    </div>
  );
}

const TABS = [
  { value: 'box', label: '信匣', content: <BoxTab /> },
  { value: 'paper', label: '信紙', content: <PaperTab /> },
  { value: 'scene', label: '背景', content: <SceneTab /> },
  { value: 'envelope', label: '信封', content: <EnvelopeTab /> },
];

function ShareButton({ letter: l }: { letter: Letter }) {
  const keys = tool.use((d) => d.keys);
  const level = tool.use((d) => d.ambience);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const link = useMemo(() => (open ? shareOf(l, keys, level) : null), [open, l, keys, level]);
  return (
    <>
      <Button
        ref={trigger}
        icon={<Link />}
        disabled={!l.text.trim()}
        onClick={() => setOpen(true)}
        data-testid="letter-share"
      >
        分享連結
      </Button>
      {l.photo && (
        <p className="m-0 text-sm text-muted">
          連結帶不走自己的背景圖，會改用「{SCENES[l.scene][0]}」。
        </p>
      )}
      <ShareLinkDialog
        open={open}
        onOpenChange={setOpen}
        strings={S.share}
        url={link?.url ?? null}
        tooLong={link?.tooLong ?? false}
        maxLength={SHARE_MAX}
        returnFocus={trigger.current}
        data-testid="letter-share-dialog"
      />
    </>
  );
}

function Writer({ broken, onDismiss }: { broken: boolean; onDismiss: () => void }) {
  const l = tool.use(currentOf);
  const keys = tool.use((d) => d.keys);
  const level = tool.use((d) => d.ambience);
  const photo = usePhoto(l);
  const fonts = usePictureFonts(fontsOf(l), charsOf(l));
  useAssetCleanup(tool, assets, imageIds);
  const [side, setSide] = useState<Side>('front');
  const [view, setView] = useState('live');
  /** 剛按過「封起來」的那封信：先演一次封信 */
  const [sealed, setSealed] = useState<Letter | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: fonts 是字型載好了，要重做
  const config = useMemo(
    () =>
      view === 'play'
        ? mailConfig(l, photo, {
            keys,
            level,
            sound: level > 0 ? SCENES[l.scene][1] : '',
            sealing: sealed === l,
          })
        : null,
    [view, l, photo, keys, level, sealed, fonts],
  );
  const build = useCallback(() => buildHtml(l, photo, { keys, level }), [l, photo, keys, level]);
  /* 打字時先畫寫信桌，信紙的圖晚一點再算 */
  const calm = useDeferredValue(l);
  // biome-ignore lint/correctness/useExhaustiveDependencies: fonts 是字型載好了，要重畫
  const views = useMemo(
    () => [
      { value: 'front', label: '信紙', picture: () => letterPicture(calm, 'front') },
      ...(calm.back.trim()
        ? [{ value: 'back', label: '背面', picture: () => letterPicture(calm, 'back') }]
        : []),
      { value: 'envelope', label: '信封', picture: () => envelopePicture(calm) },
    ],
    [calm, fonts],
  );
  const faces = useFacesVersion();
  // biome-ignore lint/correctness/useExhaustiveDependencies: fonts、faces 是字型載好了、換了，要重畫
  const clip = useMemo(() => {
    const back = backdropOf(calm, photo);
    return calm.clip === 'type' ? typeClip(calm, 'front', back) : openClip(calm, back);
  }, [calm, photo, fonts, faces]);
  return (
    <PictureToolShell
      tool={tool}
      id="letter"
      name={S.name}
      title={letterName(l)}
      usage={S.usage}
      files={files}
      tabs={TABS}
      view={view}
      onView={(v) => {
        setSealed(null);
        setView(v);
      }}
      live={{
        label: '寫信',
        content: (
          <div className="flex min-w-0 flex-col gap-2">
            {broken && (
              <Notice
                tone="warning"
                action={
                  <Button size="sm" onClick={onDismiss}>
                    知道了
                  </Button>
                }
              >
                {S.broken}
              </Notice>
            )}
            <Desk
              letter={l}
              photo={photo}
              fonts={fonts}
              side={side}
              onSide={setSide}
              onSeal={() => {
                setSealed(l);
                setView('play');
              }}
            />
          </div>
        ),
      }}
      play={{
        label: '拆信',
        config,
        css: PLAY_CSS,
        mount: mountInPage,
        build,
        fileName: htmlFileName(l),
        note: `${titleOf(l)}：背景、聲音與字型都在檔案裡，不用連網。`,
        disabled: !l.text.trim(),
        extra: <ShareButton letter={l} />,
      }}
      motion={{ label: '動圖', clip, fps: 20, fpsOptions: [12, 15, 20, 25], gap: 1.5 }}
      views={views}
      output={
        <Section title="動圖的內容" persistKey="letter-desk:clip">
          <F.Seg
            label="演什麼"
            {...on('clip')}
            options={[
              { value: 'open', label: '拆信' },
              { value: 'type', label: '打字' },
            ]}
          />
        </Section>
      }
    />
  );
}

export function App() {
  const shared = useShareHash(readShared);
  const [gone, setGone] = useState<unknown>(null);
  const full = tool.use((d) => d.letters.length >= LETTERS_MAX);
  const leave = () => {
    clearShareHash();
    setGone(shared);
  };
  if (typeof shared === 'object' && gone !== shared) {
    const { letter } = shared;
    return (
      <Reader
        mail={shared}
        onWrite={leave}
        onReply={
          full
            ? undefined
            : () => {
                tool.edit((d) => {
                  const only = d.letters.length === 1 && !d.letters[0]!.text.trim();
                  if (only) d.letters = [];
                  const id = nextId(d);
                  d.letters.push({ ...blankLetter(id, letter), to: letter.from, from: letter.to });
                  d.current = id;
                });
                leave();
              }
        }
      />
    );
  }
  return <Writer broken={shared === 'broken' && gone !== shared} onDismiss={leave} />;
}
