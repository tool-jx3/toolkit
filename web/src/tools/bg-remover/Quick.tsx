/**
 * 當場去背（2026-12-25）：別的工具放圖的欄位旁邊那顆「去背」打開的對話框（`ui/CutoutButton` 用到才載入）。
 * 流程和本工具同一條（pixels.worker 的 render），只留最常用的設定；要用筆刷修的連去本工具。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatHex, parseColor } from '@/core/color';
import { createOnnxClient, type OnnxClient } from '@/core/onnx';
import { getTool, hrefToToolId } from '@/registry';
import {
  Button,
  ColorField,
  Dialog,
  Field,
  Notice,
  ProgressBar,
  Segmented,
  Slider,
  Toggle,
} from '@/ui';
import type { LazyDialogProps } from '@/ui/LazyPick';
import { ModelDownloadPanel, useModelCache } from '@/ui/ModelDownload';
import { MODEL_INPUT, MODEL_OUTPUT, MODEL_SIZE } from './animeSeg';
import { modelSpec, RANGE, TOOL_ID } from './model';
import type { KeyInfo } from './pipeline';
import { createPixelClient } from './pixels';

export interface QuickProps {
  /** 要去背的圖 */
  source: () => Promise<Blob | null>;
  name: string;
  /** 去好背的 PNG */
  onDone: (file: File) => void;
}
type How = 'color' | 'ai';
/** 四邊有這麼多是同一個顏色，就先用純色背景 */
const PLAIN = 0.8;
const KEY = 'quick';
const seconds = (n: number) => new Promise((r) => setTimeout(r, n * 1000));

export function Quick({
  source,
  name,
  onDone,
  title,
  onClose,
  returnFocus,
}: QuickProps & LazyDialogProps) {
  const spec = useMemo(modelSpec, []);
  const model = useModelCache(spec);
  const pixels = useMemo(createPixelClient, []);
  const onnx = useRef<OnnxClient | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [info, setInfo] = useState<KeyInfo | null>(null);
  const [how, setHow] = useState<How>('color');
  const [color, setColor] = useState('');
  const [tolerance, setTolerance] = useState<number>(RANGE.tolerance.default);
  const [connected, setConnected] = useState(true);
  const [clean, setClean] = useState(true);
  const [mask, setMask] = useState<Blob | null>(null);
  const [out, setOut] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState('正在讀圖…');
  const [error, setError] = useState('');
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在打開時讀一次
  useEffect(() => {
    let on = true;
    void (async () => {
      try {
        const b = await source();
        if (!b) throw new Error('missing');
        const k = await pixels.keyInfo(KEY, b, null);
        if (!on) return;
        setBlob(b);
        setInfo(k);
        setColor(formatHex({ r: k.bg[0], g: k.bg[1], b: k.bg[2], a: 1 }));
        setHow(k.ratio >= PLAIN ? 'color' : 'ai');
      } catch {
        if (on) setError('讀不到這張圖。');
      } finally {
        if (on) setBusy('');
      }
    })();
    return () => {
      on = false;
    };
  }, []);
  useEffect(
    () => () => {
      pixels.dispose();
      onnx.current?.terminate();
    },
    [pixels],
  );
  const url = out?.url;
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

  /* AI：有模型就直接做，一張圖做一次 */
  const ready = model.state.status === 'ready';
  useEffect(() => {
    if (how !== 'ai' || !ready || !blob || mask) return;
    let on = true;
    setBusy('AI 正在找主體…');
    setError('');
    void (async () => {
      try {
        if (!onnx.current) {
          onnx.current = createOnnxClient({ name: 'AI 去背' });
          await onnx.current.open({ model: spec }, { backend: 'auto' });
        }
        const { tensor, box } = await pixels.aiInput(KEY, blob);
        const r = await onnx.current.run({
          [MODEL_INPUT]: { data: tensor, dims: [1, 3, MODEL_SIZE, MODEL_SIZE] },
        });
        const { png } = await pixels.aiMask(r[MODEL_OUTPUT]!.data, box);
        if (on) setMask(new Blob([png as Uint8Array<ArrayBuffer>], { type: 'image/png' }));
      } catch (e) {
        onnx.current?.terminate();
        onnx.current = null;
        if (on) setError(e instanceof Error ? e.message : 'AI 去背沒有成功。');
      } finally {
        if (on) setBusy('');
      }
    })();
    return () => {
      on = false;
    };
  }, [how, ready, blob, mask, pixels, spec]);

  /* 算出結果：滑桿停一下才算 */
  useEffect(() => {
    if (!blob || !info || (how === 'ai' && !mask)) {
      setOut(null);
      return;
    }
    let on = true;
    void (async () => {
      await seconds(0.12);
      if (!on) return;
      const c = parseColor(color);
      try {
        const r = await pixels.render({
          key: KEY,
          blob,
          mode: how,
          keyParams: {
            color: c ? [c.r, c.g, c.b] : info.bg,
            extra: [],
            blend: false,
            tolerance,
            softness: RANGE.softness.default,
            connected,
          },
          aiMask: how === 'ai' ? mask : null,
          islands: clean ? RANGE.islandKeep.default / 100 : null,
          grow: 0,
          feather: 0,
          despill: true,
          strokes: [],
          output: {
            content: 'cutout',
            background: 'transparent',
            bgColor: '#ffffff',
            format: 'png',
            trim: false,
            trimPad: 0,
          },
        });
        const made = new Blob([r.bytes as Uint8Array<ArrayBuffer>], { type: 'image/png' });
        if (on) setOut({ blob: made, url: URL.createObjectURL(made) });
      } catch {
        if (on) setError('去背沒有成功。');
      }
    })();
    return () => {
      on = false;
    };
  }, [blob, info, how, mask, color, tolerance, connected, clean, pixels]);

  return (
    <Dialog
      title={title}
      description="在這台裝置上處理，圖不會傳出去。"
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      returnFocus={returnFocus ?? null}
      footer={
        <>
          <Button onClick={onClose}>取消</Button>
          <Button
            variant="primary"
            disabled={!out}
            onClick={() => {
              if (!out) return;
              onDone(
                new File([out.blob], `${name.replace(/\.[^.]+$/, '') || '圖片'}_去背.png`, {
                  type: 'image/png',
                }),
              );
              onClose();
            }}
          >
            用這張
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-3">
        <div className="checker flex h-64 items-center justify-center overflow-hidden rounded-md border border-border">
          {out ? (
            <img
              src={out.url}
              alt="去背之後的樣子"
              className="max-h-full max-w-full object-contain"
              data-testid="cutout-result"
            />
          ) : busy ? (
            <div className="w-48 rounded-md bg-surface p-3">
              <ProgressBar value={null} label={busy} />
              <p className="m-0 mt-2 text-center text-xs">{busy}</p>
            </div>
          ) : null}
        </div>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {info ? (
          <>
            <Segmented<How>
              aria-label="去背方式"
              value={how}
              onValueChange={setHow}
              options={[
                { value: 'color', label: '純色背景' },
                { value: 'ai', label: 'AI 找主體' },
              ]}
            />
            {how === 'color' ? (
              <>
                <Field label="背景的顏色">
                  <ColorField value={color} onChange={setColor} />
                </Field>
                <Field label="差多少也算背景">
                  <Slider value={tolerance} min={0} max={60} onChange={setTolerance} />
                </Field>
                <Field
                  label="只去掉連到邊緣的"
                  hint="關掉的話，角色身上同樣顏色的地方也會去掉。"
                  layout="inline"
                >
                  <Toggle checked={connected} onCheckedChange={setConnected} />
                </Field>
              </>
            ) : (
              <ModelDownloadPanel spec={spec} {...model} deleteDisabled={!!busy} />
            )}
            <Field label="清掉零星的小塊" layout="inline">
              <Toggle checked={clean} onCheckedChange={setClean} />
            </Field>
            <p className="m-0 text-xs text-muted">
              要用筆刷修邊緣，請到
              <a href={hrefToToolId(TOOL_ID)} target="_blank" rel="noreferrer">
                {getTool(TOOL_ID)?.name}
              </a>
              。
            </p>
          </>
        ) : null}
      </div>
    </Dialog>
  );
}
