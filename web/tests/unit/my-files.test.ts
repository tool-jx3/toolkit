/** 「我的聲音」「剛才的日誌」「我的動作」「我的 3D 模型」（core/mine/files、shelf）：分類、分組、丟舊的 */
import { describe, expect, it } from 'vitest';
import { filesToDrop, groupFiles, type MyFile } from '@/core/mine/files';
import { FILE_KINDS, fileKindOf } from '@/core/mine/shelf';

const file = (id: string, more: Partial<MyFile> = {}): MyFile => ({
  id,
  kind: 'sound',
  name: `${id}.mp3`,
  type: 'audio/mpeg',
  bytes: 10,
  tool: '',
  made: false,
  kept: false,
  at: 0,
  group: '',
  ...more,
});

it('看名字與類型分類；日誌、圖片、其他看不出來', () => {
  const kind = (name: string, type = '') => fileKindOf({ name, type });
  expect(kind('a.MP3')).toBe('sound');
  expect(kind('錄音.webm', 'audio/webm;codecs=opus')).toBe('sound');
  expect(kind('影片.webm', 'video/webm')).toBeNull();
  expect(kind('走路.bvh')).toBe('motion');
  expect(kind('走路.vrma')).toBe('motion');
  expect(kind('角色.vrm')).toBe('model');
  expect(kind('杯子.glb', 'model/gltf-binary')).toBe('model');
  expect(kind('日誌.html', 'text/html')).toBeNull();
  expect(kind('a.png', 'image/png')).toBeNull();
});

it('一起放進來的日誌算一份，最近用的在前面，裡面照名字排', () => {
  const sets = groupFiles([
    file('a', { at: 1 }),
    file('c', { at: 5, group: 'g', name: '第 10 話.html' }),
    file('b', { at: 5, group: 'g', name: '第 2 話.html' }),
    file('d', { at: 9 }),
  ]);
  expect(sets.map((g) => g.map((f) => f.id))).toEqual([['d'], ['b', 'c'], ['a']]);
});

describe('丟舊的', () => {
  const keep = Object.fromEntries(FILE_KINDS.map((k) => [k, { max: 2, bytes: 100 }])) as Record<
    (typeof FILE_KINDS)[number],
    { max: number; bytes: number }
  >;
  it('每一種各自算，留著的不算也不丟', () => {
    const all = [
      file('1', { at: 1 }),
      file('2', { at: 2, kept: true }),
      file('3', { at: 3 }),
      file('4', { at: 4 }),
      file('m', { at: 0, kind: 'motion' }),
    ];
    expect(filesToDrop(all, keep)).toEqual(['1']);
  });
  it('合計太大也丟', () => {
    const all = [file('1', { at: 1, bytes: 60 }), file('2', { at: 2, bytes: 60 })];
    expect(filesToDrop(all, keep)).toEqual(['1']);
  });
});
