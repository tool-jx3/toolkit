/** 角色分頁裡的「裝上骨架」（規格 3.10） */
import { Bone, RotateCcw, RotateCw, Search, X } from 'lucide-react';
import { Button, Field, Section, Slider, Toggle } from '@/ui';
import { TALL } from './fit/joints';
import { tool } from './model';
import {
  install,
  removeBones,
  searchAgain,
  setBoth,
  setTall,
  startPlacing,
  stopPlacing,
  turnModel,
} from './placing';
import { useLive } from './session';

export function FitPanel() {
  const who = tool.use((d) => d.who);
  const body = useLive((s) => s.body);
  const placing = useLive((s) => s.placing);
  const busy = useLive((s) => !!s.busy);
  if (who.kind !== 'file' || !body) return null;
  if (placing) {
    const { stand, points, both } = placing;
    return (
      <Section
        title="對準關節"
        fixed
        description="把畫面上的點拖到關節的正中間。先對正面，再按預覽下面的「側面」對前後。"
      >
        <Field label="模型站的方向" hint="要站著、臉朝你。轉了會重新找一次關節。">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<RotateCw />} onClick={() => void turnModel('yaw')}>
              轉向旁邊
            </Button>
            <Button size="sm" icon={<RotateCcw />} onClick={() => void turnModel('tip')}>
              往前翻
            </Button>
          </div>
        </Field>
        <Field label="身高" hint="從腳底到最高的地方，含頭髮和帽子。">
          <Slider
            min={TALL.min}
            max={TALL.max}
            unit="cm"
            value={stand.tall}
            onChange={(v) => void setTall(v)}
          />
        </Field>
        <Field label="左右一起動" hint="站得左右對稱時打開，只要對一邊。" layout="inline">
          <Toggle checked={both} onCheckedChange={setBoth} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<Bone />} disabled={!points} onClick={install}>
            {points ? '裝上骨架' : '正在找關節…'}
          </Button>
          <Button icon={<Search />} disabled={!points} onClick={() => void searchAgain()}>
            重新找關節
          </Button>
          <Button variant="ghost" icon={<X />} onClick={stopPlacing}>
            不裝了
          </Button>
        </div>
      </Section>
    );
  }
  if (who.bones)
    return (
      <Section
        title="裝好的骨架"
        fixed
        description="到「動作」就能走路、跳舞、擺姿勢。哪裡彎得怪怪的，通常是那裡的關節沒對準。"
      >
        <div className="flex flex-wrap gap-2">
          <Button icon={<Bone />} disabled={busy} onClick={() => void startPlacing()}>
            改關節的位置
          </Button>
          <Button variant="ghost" icon={<X />} disabled={busy} onClick={removeBones}>
            拿掉骨架
          </Button>
        </div>
      </Section>
    );
  if (body.human.size) return null;
  return (
    <Section
      title="這個模型沒有骨架"
      fixed
      description="是人的話，可以在這裡裝上：先自動找出關節，你再把點拖準。手張開站著（T 字或 A 字）的效果最好；手貼著裙子的，裙子可能會被手拉到。"
    >
      <Button
        variant="primary"
        icon={<Bone />}
        className="self-start"
        disabled={busy}
        onClick={() => void startPlacing()}
      >
        裝上骨架
      </Button>
    </Section>
  );
}
