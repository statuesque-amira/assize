// The web version has no server: the same code runs in the page, and progress stays in this browser.
import { createApi, BadRequest, blankProgress } from './lib/api.js';

const KEY = 'assize-progress';
let memory = null; // used when the browser refuses to store anything, as some private windows do
function read() {
  let text;
  try { text = localStorage.getItem(KEY); } catch { text = memory; }
  try { return { ...blankProgress(), ...JSON.parse(text ?? '{}') }; }
  catch { try { localStorage.setItem(`${KEY}-broken`, text); } catch { /* nothing more can be done */ } return blankProgress(); }
}
function write(s) {
  memory = JSON.stringify(s);
  try { localStorage.setItem(KEY, memory); }
  catch (e) { if (e.name === 'QuotaExceededError') throw new BadRequest('This browser has no room left to save your progress.'); }
}
// Always read again, because another tab may have saved something.
const api = createApi({ get: async () => read(), update: async fn => { const s = read(); fn(s); write(s); return s; } });
const copy = x => JSON.parse(JSON.stringify(x ?? {}));

export async function call(path, data) {
  try { return copy(await api[path](copy(data))); }
  catch (e) {
    if (e instanceof BadRequest) throw e;
    console.error(e);
    throw new Error('Something failed inside Assize. Reload the page and try again.');
  }
}
export const saveOnExit = (path, data) => { call(path, data).catch(() => {}); };

document.getElementById('erase').addEventListener('click', () => {
  if (!confirm('Erase all your progress in this browser? This cannot be undone.')) return;
  memory = null;
  try { localStorage.removeItem(KEY); } catch { /* nothing was stored */ }
  location.hash = '#/';
  location.reload();
});
