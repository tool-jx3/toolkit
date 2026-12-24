/** 用鏡頭錄一段：倒數、錄、停。畫面只留在這台裝置上 */
import { Circle, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cameraError, closeCamera, openCamera } from '@/core/camera';
import { pickRecordingType } from '@/core/video';
import { Button, Dialog, Field, Notice, Segmented } from '@/ui';
import { MAX_SECONDS } from './model';

const WAITS = ['3', '5', '10'] as const;
type Wait = (typeof WAITS)[number];

export function Recorder({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: (blob: Blob) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [wait, setWait] = useState<Wait>('5');
  const [left, setLeft] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!open) return;
    let on = true;
    setReady(false);
    setError('');
    setLeft(0);
    setSeconds(null);
    openCamera(facing)
      .then(async (s) => {
        const el = video.current;
        if (!on || !el) return closeCamera(s);
        stream.current = s;
        el.srcObject = s;
        await el.play();
        if (on) setReady(true);
      })
      .catch((e) => {
        if (on) setError(cameraError(e));
      });
    return () => {
      on = false;
      /* 關掉視窗＝不要這一段 */
      const r = recorder.current;
      recorder.current = null;
      if (r && r.state !== 'inactive') {
        r.onstop = null;
        r.stop();
      }
      closeCamera(stream.current);
      stream.current = null;
    };
  }, [open, facing]);

  const begin = () => {
    const s = stream.current;
    if (!s) return;
    try {
      const type = pickRecordingType();
      const r = new MediaRecorder(s, {
        ...(type ? { mimeType: type } : null),
        videoBitsPerSecond: 8_000_000,
      });
      const parts: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      r.onstop = () => {
        recorder.current = null;
        done.current(new Blob(parts, { type: r.mimeType || type || 'video/webm' }));
      };
      r.start(500);
      recorder.current = r;
      setSeconds(0);
    } catch {
      setError('這個瀏覽器不能錄影。請用手機或電腦的相機錄好，再把影片放進來。');
    }
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: 倒數自己走
  useEffect(() => {
    if (!left) return;
    const t = window.setTimeout(() => {
      if (left === 1) begin();
      setLeft(left - 1);
    }, 1000);
    return () => window.clearTimeout(t);
  }, [left]);
  useEffect(() => {
    if (seconds === null) return;
    const t = window.setTimeout(() => {
      if (seconds + 1 >= MAX_SECONDS) recorder.current?.stop();
      setSeconds(seconds + 1);
    }, 1000);
    return () => window.clearTimeout(t);
  }, [seconds]);

  const recording = seconds !== null;
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      title="用鏡頭錄一段"
      description="把手機或電腦放穩，退後到全身都在畫面裡。畫面只留在這台裝置上，沒有聲音。"
      dismissOnOutside={false}
    >
      <div className="flex min-w-0 flex-col gap-3">
        {error ? (
          <Notice tone="warning">{error}</Notice>
        ) : (
          <div className="relative overflow-hidden rounded-md bg-black">
            <video
              ref={video}
              playsInline
              muted
              aria-label="鏡頭畫面"
              className={`block max-h-[48dvh] w-full object-contain ${facing === 'user' ? '-scale-x-100' : ''}`}
            />
            <p
              aria-live="assertive"
              className="absolute inset-0 m-0 grid place-items-center text-3xl font-bold text-white"
            >
              {ready ? left || '' : <span className="text-sm font-normal">正在打開鏡頭…</span>}
            </p>
            {recording ? (
              <p className="absolute top-2 right-2 m-0 rounded-sm bg-danger px-2 py-0.5 text-sm text-white tabular-nums">
                {seconds} 秒
              </p>
            ) : null}
          </div>
        )}
        <Field label="按了以後等幾秒" hint={`一次最多錄 ${MAX_SECONDS} 秒。`}>
          <Segmented<Wait>
            fullWidth
            value={wait}
            onValueChange={setWait}
            disabled={recording || left > 0}
            options={WAITS.map((value) => ({ value, label: `${value} 秒` }))}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          {recording ? (
            <Button
              variant="primary"
              icon={<Square />}
              disabled={!seconds}
              onClick={() => recorder.current?.stop()}
            >
              錄好了
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={<Circle />}
              disabled={!ready || left > 0 || !!error}
              onClick={() => setLeft(Number(wait))}
            >
              開始錄
            </Button>
          )}
          <Button
            disabled={recording || left > 0}
            onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}
          >
            {facing === 'user' ? '換後面的鏡頭' : '換前面的鏡頭'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
