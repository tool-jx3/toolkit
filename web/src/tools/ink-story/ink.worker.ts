import { exposeApi } from '@/core/worker';
import { autoplay, type Compiled, compile, type TestReport } from './runner';

const api = {
  compile(source: string): Compiled {
    const { json, problems } = compile(source);
    return { json, problems };
  },
  autoplay(source: string, runs: number): TestReport | null {
    return autoplay(source, runs);
  },
};
export type InkWorkerApi = typeof api;
exposeApi(api);
