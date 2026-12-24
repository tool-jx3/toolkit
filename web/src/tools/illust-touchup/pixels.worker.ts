/** 調整、補圖、融色的 Worker（內容在 pixelApi.ts） */
import { exposeApi } from '@/core/worker';
import { createPixelApi } from './pixelApi';

exposeApi(createPixelApi());
