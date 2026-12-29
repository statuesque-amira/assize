// Progress lives in one JSON file, written atomically so a crash cannot leave half a file.
import { promises as fs } from 'node:fs';
import path from 'node:path';

const blank = () => ({ solved: {}, attempts: {}, conceded: {}, drafts: {}, words: {}, studio: {}, exam: null, exams: [] });

export function openStore(file) {
  let state, queue = Promise.resolve();
  const load = async () => {
    if (state) return state;
    try { state = { ...blank(), ...JSON.parse(await fs.readFile(file, 'utf8')) }; }
    catch (e) {
      if (e.code !== 'ENOENT') await fs.copyFile(file, `${file}.broken-${Date.now()}`).catch(() => {});
      state = blank();
    }
    return state;
  };
  const save = () => (queue = queue.catch(() => {}).then(async () => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file + '.tmp', JSON.stringify(state, null, 1));
    // OneDrive may hold the file for a moment.
    for (let i = 0; ; i++) {
      try { await fs.rename(file + '.tmp', file); return; }
      catch (e) { if (i >= 8) throw e; await new Promise(r => setTimeout(r, 60 * (i + 1))); }
    }
  }));
  return { get: load, async update(fn) { const s = await load(); fn(s); await save(); return s; } };
}
