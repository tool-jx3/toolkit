/**
 * 技能卡產生器的專案檔（規格 3.6）：往返（ZIP＝project.json＋files/）、附上哪些圖（自己上傳的；「我的圖示」看選項；
 * 素材包的圖一律不附上、只留參照）、壞檔。
 */
import { describe, expect, it } from 'vitest';
import {
  ProjectFileError,
  parseProject,
  parseProjectBytes,
  serializeProject,
  serializeProjectZip,
} from '@/core/storage';
import {
  DATA_VERSION,
  initialDoc,
  normalizeDoc,
  type SkillCardDoc,
  TOOL_ID,
} from '@/tools/skill-card/model';
import {
  hasPackRefs,
  ProjectDataError,
  projectImageIds,
  readProjectData,
} from '@/tools/skill-card/project';

const A = '0123456789abcdef01234567';
const B = 'fedcba9876543210fedcba98';
const M = 'aaaaaaaaaaaaaaaaaaaaaaaa';

function docWithImages(): SkillCardDoc {
  const d = initialDoc();
  const c = d.cards[0];
  c.portrait = { id: A, place: { zoom: 1.5, x: 0.1, y: -0.2, turns: 0 } };
  c.icon = 'pack:sinner-icon/test_icon';
  c.skills[0].image = `asset:${B}`;
  c.skills[1].image = `mine:${M}`;
  d.keywords[3].icon = 'pack:status-effect/burn';
  return d;
}

describe('附上哪些圖', () => {
  it('自己上傳的一定附上；「我的圖示」看選項；素材包的不附上', () => {
    const d = docWithImages();
    expect(projectImageIds(d, false).sort()).toEqual([A, B].sort());
    expect(projectImageIds(d, true).sort()).toEqual([A, B, M].sort());
    expect(hasPackRefs(d)).toBe(true);
    expect(hasPackRefs(initialDoc())).toBe(false);
  });
});

describe('往返', () => {
  it('ZIP 專案檔：內容與圖都讀得回來，素材包只留參照', () => {
    const d = docWithImages();
    const files = projectImageIds(d, false).map((id) => ({
      name: `${id}.png`,
      data: new Uint8Array([id.length]),
    }));
    const bytes = serializeProjectZip(TOOL_ID, DATA_VERSION, d, files, new Date(2026, 0, 1));
    const back = parseProjectBytes(bytes, TOOL_ID);
    expect(back.container).toBe('zip');
    expect([...back.files.keys()].sort()).toEqual([`${A}.png`, `${B}.png`].sort());
    const doc = readProjectData(back.data);
    expect(doc).toEqual(d);
    expect(doc.cards[0].icon).toBe('pack:sinner-icon/test_icon');
    expect(doc.cards[0].portrait.place).toEqual({ zoom: 1.5, x: 0.1, y: -0.2, turns: 0 });
  });

  it('沒有圖時是 JSON；整理後不變（同一份資料存兩次逐字相同）', () => {
    const d = initialDoc();
    const text = serializeProject(TOOL_ID, DATA_VERSION, d, new Date(0));
    const doc = readProjectData(parseProject(text, TOOL_ID).data);
    expect(doc).toEqual(d);
    expect(serializeProject(TOOL_ID, DATA_VERSION, doc, new Date(0))).toBe(text);
    expect(normalizeDoc(doc)).toEqual(doc);
  });
});

describe('壞檔', () => {
  it('不是這個工具的、看不懂的 JSON', () => {
    const other = serializeProject('id-ticket', 1, {});
    expect(() => parseProject(other, TOOL_ID)).toThrowError(ProjectFileError);
    expect(() => parseProject('{', TOOL_ID)).toThrowError(ProjectFileError);
  });

  it('內容不是卡片資料', () => {
    for (const data of [null, 3, [], {}, { cards: 'x' }])
      expect(() => readProjectData(data)).toThrowError(ProjectDataError);
  });
});
