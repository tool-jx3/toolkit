/**
 * 立體人偶姿勢的縮圖（人物姿勢參考、角色提示詞共用）：看得到的那幾張才畫，一次畫一張，畫好的記起來。
 * `stage` 是頁面上那一個 `DollStage`（還沒準備好時給 null，縮圖先留白）。
 */
import { useEffect, useRef, useState } from 'react';
import { type DollDoc, type Figure, initialDoc, type Thing } from '@/core/doll/doc';
import { castEntry, type Entry, thingsOf } from '@/core/doll/library';
import type { DollStage } from '@/core/doll/stage';

const WIDTH = 264;
const HEIGHT = 198;
const done = new Map<string, string>();
interface Job {
  key: string;
  run: (s: DollStage) => string;
  end: (url: string) => void;
}
const line: Job[] = [];
let timer = 0;
let busy = false;
/** 正在拖東西時先停著，畫面才不會頓 */
export const holdThumbs = (on: boolean): void => {
  busy = on;
};
function pump(stage: DollStage): void {
  if (timer) return;
  timer = window.setTimeout(() => {
    timer = 0;
    const start = performance.now();
    while (!busy && line.length && performance.now() - start < 9) {
      const job = line.shift()!;
      const url = done.get(job.key) ?? job.run(stage);
      done.set(job.key, url);
      job.end(url);
    }
    if (line.length) pump(stage);
  }, 16);
}

function shoot(
  stage: DollStage,
  figures: Figure[],
  things: Thing[],
  view: { yaw?: number; pitch?: number; crop?: Entry['crop'] },
): string {
  const doc: DollDoc = { ...initialDoc(), figures, things, lineWidth: 150, shadow: true };
  const look = stage.fit(
    figures,
    { yaw: view.yaw ?? 25, pitch: view.pitch ?? 6, fov: 28 },
    WIDTH / HEIGHT,
    view.crop ?? 'full',
  );
  return stage
    .shoot({ kind: 'doll', doc, figures, look, width: WIDTH, height: HEIGHT })
    .toDataURL('image/jpeg', 0.86);
}

function Thumb({ stage, id, run }: { stage: DollStage | null; id: string; run: Job['run'] }) {
  const box = useRef<HTMLSpanElement>(null);
  const [url, setUrl] = useState(done.get(id) ?? null);
  useEffect(() => {
    const el = box.current;
    if (!stage || !el || url) return;
    let job: Job | null = null;
    const see = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting && !job) {
          job = { key: id, run, end: setUrl };
          line.push(job);
          pump(stage);
        } else if (!e?.isIntersecting && job) {
          const i = line.indexOf(job);
          if (i >= 0) line.splice(i, 1);
          job = null;
        }
      },
      { rootMargin: '160px' },
    );
    see.observe(el);
    return () => {
      see.disconnect();
      const i = job ? line.indexOf(job) : -1;
      if (i >= 0) line.splice(i, 1);
    };
  }, [stage, id, run, url]);
  return (
    <span ref={box} data-testid="pose-thumb" className="block size-full bg-white">
      {url ? <img src={url} alt="" className="block size-full object-cover" /> : null}
    </span>
  );
}
export function EntryThumb({ stage, entry }: { stage: DollStage | null; entry: Entry }) {
  const run = useRef((s: DollStage) => shoot(s, castEntry(entry), thingsOf(entry), entry));
  return <Thumb stage={stage} id={entry.id} run={run.current} />;
}
export function SavedThumb({
  stage,
  id,
  figures,
  things,
}: {
  stage: DollStage | null;
  id: string;
  figures: Figure[];
  things: Thing[];
}) {
  const run = useRef((s: DollStage) => shoot(s, figures, things, {}));
  return <Thumb stage={stage} id={`mine:${id}`} run={run.current} />;
}
