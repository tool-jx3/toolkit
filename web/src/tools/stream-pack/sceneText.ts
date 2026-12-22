/** 場景上會出現的字（載入字型、離線包與 PNG 嵌字型的子集用） */
import { facesOf } from './scene/looks';
import type { SceneSpec } from './scene/spec';
import { LINK_NAMES, SCENE_WORDS } from './scene/words';

const FIXED = `0123456789:/-—…（）日一二三四五六上午下[]> ${Object.values(SCENE_WORDS).join('')}`;

/** 去掉重複、排好順序的字（內容沒變時字串相同） */
export function charsOf(spec: SceneSpec): string {
  const all = [
    FIXED,
    spec.name,
    spec.scenario,
    spec.system,
    spec.title,
    spec.line,
    spec.count.done,
    ...spec.cast.flatMap((c) => [c.role, c.name, c.pc]),
    ...spec.links.flatMap((l) => [LINK_NAMES[l.kind], l.text]),
    ...spec.topics.flatMap((t) => [t.label, t.text]),
    '／　',
  ].join('');
  return [...new Set(Array.from(all))].sort().join('');
}

/** 這個畫面要載進頁面的字型與字（給 `ensureFonts`；量寬度之前要先載好） */
export function fontsToLoad(spec: Pick<SceneSpec, 'look' | 'font'>, chars: string) {
  const set = facesOf(spec);
  return [...set.title, ...set.body, set.digits].map((f) => ({ ...f, text: chars }));
}
