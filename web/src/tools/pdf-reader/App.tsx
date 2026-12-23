import { ToolShell } from '@/ui';
import { SettingsPanel, Usage } from './Panels';
import { MainColumn } from './Reader';
import { TOOL_ID } from './store';
import { useReading } from './useReading';

export function App() {
  const reading = useReading();
  return (
    <ToolShell
      toolId={TOOL_ID}
      usage={<Usage />}
      settings={<SettingsPanel reading={reading} />}
      preview={<MainColumn reading={reading} />}
    />
  );
}
