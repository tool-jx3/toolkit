/**
 * 做手的模型檔（人手、機械手）：
 *
 *   node scripts/hand-motion/models.mjs [handcraft 的資料夾]
 *
 * 沒給資料夾時只做人手。機械手只把原作的 library/neutral.glb 當資料讀。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'fflate';
import { runnerImport } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const load = async (file) =>
  (await runnerImport(path.join(here, file), { configFile: false, logLevel: 'error' })).module;
const { humanHand } = await load('human.ts');
const { robotHand } = await load('models.ts');
const { packMesh } = await load('../../src/tools/hand-motion/mesh.ts');
const out = path.join(here, '../../src/tools/hand-motion/data');
fs.mkdirSync(out, { recursive: true });
const save = (name, m) => {
  const packed = deflateSync(packMesh(m), { level: 9 });
  fs.writeFileSync(path.join(out, `${name}.bin`), packed);
  console.log(name, m.position.length / 3, '點', m.index.length / 3, '面', packed.length, 'bytes');
};
save('human', humanHand(Number(process.env.CELL ?? 1.6)));
if (process.argv[2])
  save('robot', robotHand(fs.readFileSync(path.join(process.argv[2], 'library', 'neutral.glb'))));
