/** 統計的結果：不存檔 */
import { create } from 'zustand';
import type { Trial } from '@/core/bcdice';

export const useSession = create<{
  trial: (Trial & { system: string; command: string }) | null;
}>(() => ({ trial: null }));
