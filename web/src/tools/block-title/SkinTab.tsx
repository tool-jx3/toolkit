/** 材質：花紋、顏色、光澤、側面、描邊。 */
import { Dices } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Button, Chips, Field, Section } from '@/ui';
import { DocImage } from '@/ui/DocImage';
import { PickList, pickedIndex } from '@/ui/PickList';
import { ThumbChoice } from '@/ui/ThumbChoice';
import { change, F, num, of, on, pickedNow, usePicked } from './bind';
import { FINISH, FINISH_IDS } from './finish';
import { LayerList } from './LayerList';
import {
  assets,
  type FinishDoc,
  finishFrom,
  type LayerDoc,
  MAX_FINISH,
  newId,
  newSeed,
  SIDE_MODES,
  setTexture,
  tool,
} from './model';
import { SIDE_LABEL } from './strings';
import { TEXTURE_GROUPS, TEXTURE_IDS, TEXTURES, type TextureId } from './textures';
import { drawSwatch, SWATCH, textureSeed } from './thumbs';

const drawTexture = (ctx: CanvasRenderingContext2D, id: TextureId) =>
  drawSwatch(ctx, textureSeed(id));
const COLORS = ['亮的地方', '主要的顏色', '暗的地方', '點綴'] as const;

export function SkinTab() {
  const l = usePicked();
  const many = tool.use((d) => d.layers.length > 1);
  const own = l?.kind === 'shape' && l.shape !== 'slab' && l.own;
  if (!l) return <LayerList />;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <LayerList />
      {own ? (
        <p className="m-0 text-sm text-muted">
          這個圖案用的是原本的顏色。想換成材質，到「字與圖案」關掉「用圖案原本的顏色」。
        </p>
      ) : (
        <Textures l={l} key={`${l.id}:${TEXTURES[l.tex].group}`} />
      )}
      <Finishes l={l} />
      <Section title="側面" persistKey="block-title:side">
        {!own && (
          <F.Seg
            label="側面的顏色"
            options={SIDE_MODES.map((value) => ({ value, label: SIDE_LABEL[value] }))}
            {...on('side')}
          />
        )}
        {!own && l.side === 'color' && <F.Color label="側面用什麼顏色" {...on('sideColor')} />}
        <F.Slide label="側面多暗" unit="%" {...num('shade')} />
      </Section>
      <Section title="描邊" persistKey="block-title:outline">
        <F.Slide label="描邊多粗" hint="0 是沒有。" unit="%" {...num('outline')} />
        <F.Color label="描邊的顏色" {...on('outlineColor')} />
      </Section>
      {many && !own && (
        <div>
          <Button
            onClick={() =>
              tool.edit((d) => {
                const from = pickedNow(d);
                if (!from) return;
                for (const v of d.layers) if (v !== from) copySkin(from, v);
              })
            }
          >
            每一段都用這個材質
          </Button>
        </div>
      )}
    </div>
  );
}
const SKIN = [
  'tex',
  'colors',
  'pattern',
  'hue',
  'sat',
  'bright',
  'contrast',
  'side',
  'sideColor',
  'shade',
  'outline',
  'outlineColor',
] as const satisfies readonly (keyof LayerDoc)[];
export function copySkin(from: LayerDoc, to: LayerDoc): void {
  const plain = JSON.parse(JSON.stringify(from)) as LayerDoc;
  for (const k of SKIN) Object.assign(to, { [k]: plain[k] });
  to.finish = plain.finish.map((f) => ({ ...f, id: newId('f') }));
}

function Textures({ l }: { l: LayerDoc }) {
  const [group, setGroup] = useState<string>(TEXTURES[l.tex].group);
  return (
    <>
      <Section title="材質" fixed>
        <Chips
          aria-label="材質的種類"
          items={[...TEXTURE_GROUPS]}
          value={group}
          onPick={setGroup}
        />
        <ThumbChoice<TextureId>
          aria-label="材質"
          value={l.tex}
          options={TEXTURE_IDS.filter((id) => TEXTURES[id].group === group).map((value) => ({
            value,
            label: TEXTURES[value].name,
          }))}
          onValueChange={(id) => change((v) => setTexture(v, id))}
          draw={drawTexture}
          thumbWidth={SWATCH.width}
          thumbHeight={SWATCH.height}
          minItemWidth={84}
          animate={false}
        />
        {l.tex === 'image' && (
          <Field label="當材質的圖" hint="會縮成像素，接著排滿整排字。能接起來的圖最好。">
            <DocImage
              library="photo"
              assets={assets}
              value={l.pattern}
              maxSide={512}
              onChange={(image) =>
                change((v) => {
                  v.pattern = image;
                })
              }
            />
          </Field>
        )}
        {l.tex !== 'image' && (
          <div>
            <Button
              size="sm"
              icon={<Dices />}
              onClick={() =>
                change((v) => {
                  v.seed = newSeed();
                })
              }
            >
              換一種花紋
            </Button>
          </div>
        )}
      </Section>
      <Section title="顏色" persistKey="block-title:color">
        {l.tex !== 'image' &&
          COLORS.map((name, i) => (
            <F.Color
              key={name}
              label={name}
              {...of(
                (v) => v.colors[i] as string,
                (v, c: string) => {
                  v.colors[i] = c;
                },
              )}
            />
          ))}
        <F.Slide label="色相" hint="整個轉一種顏色。" step={5} unit="°" {...num('hue')} />
        <F.Slide label="鮮豔" step={5} unit="%" {...num('sat')} />
        <F.Slide label="亮度" step={5} unit="%" {...num('bright')} />
        <F.Slide label="對比" step={5} unit="%" {...num('contrast')} />
      </Section>
    </>
  );
}

function Finishes({ l }: { l: LayerDoc }) {
  const [id, setId] = useState('');
  const i = pickedIndex(l.finish, id);
  const f = l.finish[i];
  const at = <K extends keyof FinishDoc>(k: K) =>
    of(
      (v) => (v.finish[i] ?? finishFrom('shine'))[k],
      (v, val: FinishDoc[K]) => {
        const x = v.finish[i];
        if (x) x[k] = val;
      },
    );
  const { tex, colors, outlineColor } = l;
  const [light, base, dark, accent] = colors;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, kind: FinishDoc['kind']) =>
      drawSwatch(ctx, {
        ...textureSeed(tex === 'image' ? 'flat' : tex),
        colors: [light, base, dark, accent],
        outlineColor,
        finish: [finishFrom(kind, { power: 90 })],
      }),
    [tex, light, base, dark, accent, outlineColor],
  );
  return (
    <Section title="光澤與裝飾" fixed description="疊在正面，可以疊好幾種。">
      <PickList<FinishDoc>
        aria-label="光澤與裝飾"
        items={l.finish}
        selectedId={f?.id ?? null}
        onSelect={setId}
        onItems={(fn) => change((v) => fn(v.finish))}
        create={() =>
          finishFrom(FINISH_IDS.find((k) => !l.finish.some((v) => v.kind === k)) ?? 'shine')
        }
        name={(v) => FINISH[v.kind].name}
        max={MAX_FINISH}
        addLabel="加一種"
        removeLabel="拿掉選取的"
        empty="還沒有。加一種反光、積雪或裂痕，看起來會更有份量。"
        data-testid="finish-list"
      />
      {f && (
        <>
          <ThumbChoice
            aria-label="哪一種"
            value={f.kind}
            options={FINISH_IDS.map((value) => ({ value, label: FINISH[value].name }))}
            onValueChange={(kind) =>
              change((v) => {
                const x = v.finish[i];
                if (x) Object.assign(x, finishFrom(kind, { id: x.id }));
              })
            }
            draw={draw}
            thumbWidth={SWATCH.width}
            thumbHeight={SWATCH.height}
            minItemWidth={84}
            animate={false}
          />
          <F.Color label="顏色" {...at('color')} />
          <F.Slide label="多明顯" min={0} max={100} unit="%" {...at('power')} />
          <F.Slide label="多大" min={1} max={10} step={0.5} {...at('size')} />
        </>
      )}
    </Section>
  );
}
