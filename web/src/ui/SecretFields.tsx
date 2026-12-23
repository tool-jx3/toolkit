/** 選「藏什麼」的欄位：字、紋樣、圖片（2026-12-23，立體視謎圖、疊圖密碼共用；資料是 `@/core/vector/secret` 的 Secret） */
import type { AssetImageRef, AssetStore } from '@/core/assets';
import type { DocTool } from '@/core/storage';
import type { Secret } from '@/core/vector/secret';
import { DocImage } from './DocImage';
import type { createDocFields } from './docFields';
import { EmblemPicker } from './EmblemPicker';
import { Field } from './Field';

export function SecretFields<D extends { secret: Secret; image: AssetImageRef | null }>({
  tool,
  fields: F,
  assets,
  testId,
}: {
  tool: DocTool<D>;
  fields: ReturnType<typeof createDocFields<D>>;
  assets: AssetStore;
  testId?: string;
}) {
  const kind = tool.use((d) => d.secret.kind);
  const mark = tool.use((d) => d.secret.emblem);
  const image = tool.use((d) => d.image);
  return (
    <>
      <F.Seg<Secret['kind']>
        label="藏什麼"
        get={(d) => d.secret.kind}
        set={(d, v) => {
          d.secret.kind = v;
        }}
        options={[
          { value: 'text', label: '字' },
          { value: 'emblem', label: '圖案' },
          { value: 'image', label: '圖片' },
        ]}
      />
      {kind === 'text' ? (
        <F.Text
          label="字"
          hint="越短越容易看出來，最多三行。"
          rows={2}
          maxLength={40}
          testId={testId}
          get={(d) => d.secret.text}
          set={(d, v) => {
            d.secret.text = v;
          }}
        />
      ) : kind === 'emblem' ? (
        <Field label="圖案">
          <EmblemPicker
            value={mark}
            onChange={(v) =>
              tool.edit((d) => {
                if (v) d.secret.emblem = v;
              })
            }
          />
        </Field>
      ) : (
        <Field label="圖片" hint="深色的部分會浮出來，用黑白分明的圖最清楚。">
          <DocImage
            assets={assets}
            value={image}
            maxSide={1200}
            onChange={(v) =>
              tool.edit((d) => {
                d.image = v;
              })
            }
          />
        </Field>
      )}
    </>
  );
}
