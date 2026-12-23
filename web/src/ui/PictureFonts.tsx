/**
 * 預覽下面的「圖上的字型」（2026-12-24）：列出圖上用到的每一種字型，各自可以換成任何字型。
 * `DocToolShell` 自動放；圖上沒有字時不顯示。
 */
import { RotateCcw } from 'lucide-react';
import { findGoogleFont, findSiteFont } from '@/core/fonts';
import type { Swapped } from '@/core/fonts/swaps';
import type { DocTool } from '@/core/storage';
import { Button } from './Button';
import { Field } from './Field';
import { FontPicker } from './FontPicker';
import { Section } from './Section';
import { useFontSwaps, usePreviewFaces } from './usePictureFaces';

/** 圖上常見的系統字型：用字體的種類稱呼 */
const KIND: Record<string, string> = {
  'Noto Sans TC': '黑體',
  'Noto Serif TC': '明體',
  'Noto Sans Mono CJK TC': '等寬字',
  'sans-serif': '黑體',
  serif: '明體',
  monospace: '等寬字',
};
const nameOf = (key: string): string =>
  KIND[key] ?? findGoogleFont(key)?.label ?? findSiteFont(key)?.label ?? key;

export function PictureFonts<D extends object>({ tool }: { tool: DocTool<D> }) {
  const doc = tool as unknown as DocTool<Swapped>;
  const swaps = doc.use((d) => d.pictureFonts);
  useFontSwaps(swaps);
  const shown = usePreviewFaces();
  const keys = [...new Set([...shown, ...Object.keys(swaps ?? {})])];
  if (!keys.length) return null;
  const count = Object.keys(swaps ?? {}).length;
  return (
    <Section
      title="圖上的字型"
      defaultOpen={false}
      persistKey="picture-fonts"
      summary={count ? `換了 ${count} 種` : '原本的'}
      description="預覽、匯出的圖片和動畫都會換；給玩家的網頁用原本的字型。"
    >
      <div className="grid min-w-0 gap-3 sm:grid-cols-2" data-testid="picture-fonts">
        {keys.map((key) => {
          const font = swaps?.[key];
          const name = nameOf(key);
          return (
            <Field key={key} label={font ? `${name}換成` : name}>
              <FontPicker
                value={
                  font ?? {
                    source: findGoogleFont(key) ? 'google' : 'local',
                    family: key,
                    weight: 400,
                  }
                }
                showWeight={false}
                onChange={(next) =>
                  doc.edit((d) => {
                    if (next.family === key) {
                      if (!d.pictureFonts) return;
                      delete d.pictureFonts[key];
                      if (!Object.keys(d.pictureFonts).length) d.pictureFonts = undefined;
                    } else d.pictureFonts = { ...d.pictureFonts, [key]: next };
                  })
                }
              />
            </Field>
          );
        })}
      </div>
      {count ? (
        <Button
          size="sm"
          variant="ghost"
          icon={<RotateCcw />}
          onClick={() =>
            doc.edit((d) => {
              d.pictureFonts = undefined;
            })
          }
        >
          全部換回原本的
        </Button>
      ) : null}
    </Section>
  );
}
