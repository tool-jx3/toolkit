/** 匯出那一頁：畫面、星系圖卡、設定文字、玩家的網頁。 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fontFamilyCss } from '@/core/fonts';
import type { Picture } from '@/core/vector';
import {
  Button,
  Dialog,
  ExportPanel,
  type ExportSettings,
  Field,
  Section,
  Segmented,
  TextOutputPanel,
  Toggle,
  useWebpSupport,
} from '@/ui';
import { PictureExport } from '@/ui/DocToolShell';
import { createDocFields } from '@/ui/docFields';
import { MountedPlay, PlayerHtmlButton } from '@/ui/PlayerHtml';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { aboutAll, settingText } from './about';
import { cardPicture, portraits } from './card';
import { baseName, exportView, isMoving, viewSize } from './exporting';
import { ASPECTS, MOVES, tool } from './model';
import type { SkyConfig } from './player';
import { buildHtml, htmlFileName, mapUrls, mountHere, playConfig, playCss } from './playHtml';
import { getShip, lease, type OutputKind, patchView, type Ship, useView } from './session';
import { ASPECT_LABEL, MOVE_LABEL, S } from './strings';

const F = createDocFields(tool);
const needShip = (): Ship => {
  const s = getShip();
  if (!s) throw new Error(S.noWebgl);
  return s;
};
const NO_WEBP = '這個瀏覽器不支援輸出 WebP。';

function ViewOutput() {
  const d = tool.use((v) => v);
  const at = useView((s) => s.data.at);
  const webp = useWebpSupport();
  const [set, setSet] = useState<ExportSettings>({
    format: 'png',
    fps: 20,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const moving = isMoving(set.format);
  const formats = useMemo(
    () => [
      { id: 'png', label: 'PNG', description: '最清楚。' },
      { id: 'jpeg', label: 'JPEG', description: '檔案小。' },
      {
        id: 'webp',
        label: '動態 WebP',
        description: '會動，檔案小、顏色完整；CCFOLIA 可以用。',
        animated: true,
        supportsLoop: true,
        disabled: !webp,
        disabledReason: webp ? undefined : NO_WEBP,
      },
      {
        id: 'gif',
        label: 'GIF',
        description: '會動，哪裡都能貼；最多 256 色。',
        animated: true,
        supportsLoop: true,
      },
      {
        id: 'apng',
        label: 'APNG',
        description: '會動，最清楚，檔案最大。',
        animated: true,
        supportsLoop: true,
      },
      { id: 'mp4', label: 'MP4', description: '影片，適合比較長的動畫。', animated: true },
    ],
    [webp],
  );
  return (
    <>
      <Section title="畫面" description="存成現在預覽的角度。" persistKey="planet-system:frame">
        <F.Seg
          label="比例"
          {...F.on('aspect')}
          options={ASPECTS.map((value) => ({ value, label: ASPECT_LABEL[value] }))}
        />
        {moving && (
          <>
            <F.Pick
              label="怎麼動"
              hint={
                d.move === 'visit'
                  ? at === 'all'
                    ? '會飛去第一顆有標記的行星；想去別顆就先在預覽點它。'
                    : '從整個恆星系飛到現在這個角度。'
                  : d.move === 'around' || d.move === 'spin'
                    ? '頭尾接得起來，可以一直重播。'
                    : undefined
              }
              {...F.on('move')}
              options={MOVES.map((value) => ({ value, label: MOVE_LABEL[value] }))}
            />
            <F.Slide label="幾秒" min={2} max={60} step={0.5} unit="秒" {...F.on('seconds')} />
            {d.move === 'time' && (
              <F.Num label="走過幾天" min={1} max={100000} unit="天" {...F.on('days')} />
            )}
          </>
        )}
      </Section>
      <ExportPanel
        formats={formats}
        settings={set}
        onSettingsChange={setSet}
        baseSize={viewSize(d, set.format)}
        fpsOptions={[10, 12, 15, 20, 24, 30]}
        scaleOptions={moving ? [0.5, 0.75, 1, 1.5, 2] : [0.5, 1, 1.5, 2]}
        resetKey={d}
        headerShortcut
        onExport={(s, ctx) => exportView(needShip(), tool.now(), s, ctx)}
      />
    </>
  );
}

/** 星系圖卡：設定變了，停一下再重拍 */
export function useCard(active: boolean): Picture | null {
  const d = tool.use((v) => v);
  const players = useView((s) => s.data.players);
  const [picture, setPicture] = useState<Picture | null>(null);
  const words = useMemo(() => (active ? settingText(d, false) : ''), [active, d]);
  const fonts = usePictureFonts(
    active
      ? [
          [d.font.family, 400],
          [d.font.family, 700],
        ]
      : [],
    words,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好要重畫
  useEffect(() => {
    if (!active) {
      setPicture(null);
      return;
    }
    const t = window.setTimeout(() => {
      const ship = getShip();
      if (!ship) return;
      const { sys } = aboutAll(d, false);
      lease.busy = true;
      try {
        setPicture(
          cardPicture({
            doc: d,
            shots: portraits(ship.engine, sys),
            forPlayers: players,
            family: fontFamilyCss(d.font.family),
          }),
        );
      } finally {
        lease.busy = false;
        ship.redraw();
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, [active, d, players, fonts]);
  return picture;
}
function PlayersOnly() {
  const players = useView((s) => s.data.players);
  const secrets = tool.use((d) => d.bodies.filter((b) => b.secret).length);
  if (!secrets) return null;
  return (
    <Field label="給玩家看的版本" hint="拿掉「只有自己看得到」的天體。" layout="inline">
      <Toggle checked={players} onCheckedChange={(v) => patchView({ players: v })} />
    </Field>
  );
}
function CardOutput({ picture }: { picture: Picture | null }) {
  const d = tool.use((v) => v);
  return (
    <>
      <Section title="星系圖卡" persistKey="planet-system:card">
        <PlayersOnly />
        <F.Color
          label="強調色"
          get={(v) => v.play.accent}
          set={(v, x) => {
            v.play.accent = x;
          }}
        />
      </Section>
      {picture && <PictureExport current={{ name: `${baseName(d)}_圖卡`, picture }} />}
    </>
  );
}
function TextOutput() {
  const d = tool.use((v) => v);
  const players = useView((s) => s.data.players);
  return (
    <>
      <PlayersOnly />
      <TextOutputPanel
        title="設定文字"
        text={settingText(d, players)}
        hint="Markdown 格式，可以貼到筆記或 Discord。"
      />
    </>
  );
}

function TryOut({ onClose }: { onClose: () => void }) {
  const d = tool.use((v) => v);
  const [maps, setMaps] = useState<SkyConfig['maps'] | null>(null);
  useEffect(() => {
    let live = true;
    void mapUrls(tool.now()).then((m) => live && setMaps(m));
    lease.busy = true;
    return () => {
      live = false;
      lease.busy = false;
    };
  }, []);
  const config = useMemo(() => (maps ? playConfig(d, maps) : null), [d, maps]);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title="試玩" size="lg">
      {config && (
        <div className="[--ps-high:min(68vh,640px)]">
          <MountedPlay
            id="planet-play"
            css={playCss}
            mount={mountHere}
            config={config}
            testId="planet-play"
          />
        </div>
      )}
    </Dialog>
  );
}
function PlayOutput() {
  const d = tool.use((v) => v);
  const [trying, setTrying] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const build = useCallback(async () => buildHtml(tool.now()), []);
  const secrets = d.bodies.filter((b) => b.secret).length;
  return (
    <>
      <Section
        title="玩家的網頁"
        description={
          secrets
            ? `一個 HTML 檔，打開就能自己飛。${secrets} 個「只有自己看得到」的天體不在裡面。`
            : '一個 HTML 檔，打開就能自己飛。'
        }
        persistKey="planet-system:play"
      >
        <F.Switch
          label="列出計算的資料"
          hint="一年、重力、氣溫這些數字；關掉就只有你寫的說明。"
          get={(v) => v.play.facts}
          set={(v, x) => {
            v.play.facts = x;
          }}
        />
        <F.Switch
          label="可以站在地面"
          get={(v) => v.play.ground}
          set={(v, x) => {
            v.play.ground = x;
          }}
        />
        <F.Color
          label="按鈕的顏色"
          get={(v) => v.play.accent}
          set={(v, x) => {
            v.play.accent = x;
          }}
        />
      </Section>
      <div className="flex flex-wrap gap-2">
        <Button ref={trigger} onClick={() => setTrying(true)}>
          試玩
        </Button>
        <PlayerHtmlButton
          build={build}
          fileName={htmlFileName(d)}
          note="把檔案傳給玩家，用瀏覽器打開。"
          testId="planet-html"
        />
      </div>
      {trying && (
        <TryOut
          onClose={() => {
            setTrying(false);
            trigger.current?.focus();
          }}
        />
      )}
    </>
  );
}

const KINDS: readonly { value: OutputKind; label: string }[] = [
  { value: 'view', label: '畫面' },
  { value: 'card', label: '星系圖卡' },
  { value: 'text', label: '設定文字' },
  { value: 'play', label: '玩家的網頁' },
];
export function ExportArea({ card }: { card: Picture | null }) {
  const kind = useView((s) => s.data.output);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Segmented<OutputKind>
        aria-label="要匯出什麼"
        columns={2}
        value={kind}
        onValueChange={(output) => patchView({ output })}
        options={KINDS}
      />
      {kind === 'view' ? (
        <ViewOutput />
      ) : kind === 'card' ? (
        <CardOutput picture={card} />
      ) : kind === 'text' ? (
        <TextOutput />
      ) : (
        <PlayOutput />
      )}
    </div>
  );
}
