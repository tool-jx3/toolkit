import { createCameraPad } from '@/ui/CameraPad';
import { CAMERA_LIMITS, tool } from './model';

export const { CameraPad, useOrbit } = createCameraPad(tool, CAMERA_LIMITS);
