/**
 * 「我的角色」按鈕（2026-12-25）：別的工具裡做過的角色，名字、立繪、代表色、能力值直接拿來用。
 *
 *   <CharacterPickButton tool={TOOL_ID} fills="名字與立繪" onPick={(c, file) => …} />
 *
 * 角色從各工具的自動存檔讀（`core/characters`），新的角色類工具在那裡的 `READ` 加一段，別的工具就挑得到。
 */
import { Users } from 'lucide-react';
import type { CharacterPick } from './CharacterPicker';
import { LazyPick } from './LazyPick';

export function CharacterPickButton({ disabled, ...pass }: CharacterPick & { disabled?: boolean }) {
  return (
    <LazyPick
      label="我的角色"
      icon={<Users />}
      disabled={disabled}
      load={() => import('./CharacterPicker').then((m) => m.CharacterPicker)}
      pass={pass}
    />
  );
}
