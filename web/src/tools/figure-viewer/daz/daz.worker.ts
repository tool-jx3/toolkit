import { exposeApi } from '@/core/worker';
import { makeApi } from './api';

exposeApi(makeApi());
