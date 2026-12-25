/** 會記成一步復原的顏色與滑桿 */
import { GestureScope } from '@/ui';
import { ColorField, type ColorFieldProps } from '@/ui/ColorField';
import { Slider, type SliderProps } from '@/ui/Slider';
import { tool } from './model';

export const Ink = (p: ColorFieldProps) => (
  <GestureScope gesture={tool.gesture}>
    <ColorField {...p} />
  </GestureScope>
);
export const Live = ({ onChange, ...p }: SliderProps) => (
  <Slider {...p} onChange={tool.gesture.live(onChange)} onCommit={tool.gesture.commit} />
);
