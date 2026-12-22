/** 加入圖片並說明結果（拖放區、整頁拖放、開頁畫面共用） */
import { useCallback } from 'react';
import { useToast } from '@/ui';
import { addMapFiles } from './actions';
import { MAPS_MAX } from './model';
import { S } from './strings';

export function useAddMaps(): (files: File[]) => Promise<void> {
  const toast = useToast();
  return useCallback(
    async (files) => {
      const r = await addMapFiles(files);
      const notes = [
        r.failed.length ? S.images.failed(r.failed.join('、')) : '',
        r.tooMany ? S.images.tooMany(MAPS_MAX) : '',
        r.notSaved ? S.images.notSaved : '',
      ].filter(Boolean);
      toast({
        title: r.added ? S.images.added(r.added) : (notes.shift() ?? S.images.rejected),
        description: notes.join('') || undefined,
        tone: !r.added ? 'danger' : notes.length ? 'warning' : 'success',
      });
    },
    [toast],
  );
}
