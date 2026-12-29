// The local version asks the server on this computer. web/backend.js takes this file's place in the web version.
export async function call(path, data) {
  const r = await fetch('/api/' + path, data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : undefined).catch(() => { throw new Error('Assize is not running. Start it again with start.cmd.'); });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
}
// The page is closing, so the request must outlive it.
export const saveOnExit = (path, data) => { fetch('/api/' + path, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).catch(() => {}); };
