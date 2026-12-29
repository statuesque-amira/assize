import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { problems, testsFor } from './content/problems.js';
import { pseudoTasks, pseudoTests, cases, studioNotes } from './content/design.js';
import { umlNotes, umlDialect, umlStarters, umlCases, drill } from './content/uml.js';
import { structureNotes, structureDialect, structureStarter, structureCases, structureDrill } from './content/structure.js';
import { lexicon } from './content/lexicon.js';
import { devices } from './content/devices.js';
import { judge, compile, runOnce, cleanup, compilerPath } from './lib/judge.js';
import { diagnose } from './lib/diagnose.js';
import { drawPaper, clean, markExam, GRACE } from './lib/exam.js';
import { inquestById, view, markInquest, cleanInquest, reference } from './lib/inquest.js';
import { inquests } from './content/inquests.js';
import { papers, examNotes, bands } from './content/exam.js';
import { openStore } from './lib/store.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4177;
const store = openStore(process.env.ASSIZE_DATA || path.join(root, 'data', 'progress.json'));
const byId = Object.fromEntries(problems.map(p => [p.id, p]));
const taskById = Object.fromEntries(pseudoTasks.map(p => [p.id, p]));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
const SAFE_KEY = /^[a-z][a-z0-9:-]{0,60}$/;

const problemView = ({ ref, oracle, tests, mutants, ...p }) => ({ ...p, samples: testsFor(byId[p.id]).slice(0, 2) });
const taskView = ({ ref, oracle, tests, mutants, ...p }) => ({ ...p, tests: pseudoTests(taskById[p.id]) });

class BadRequest extends Error {}
async function body(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) { size += c.length; if (size > 300000) throw new BadRequest('That is too long.'); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new BadRequest('Invalid request.'); }
}
const source = b => { if (typeof b.source !== 'string' || !b.source.trim()) throw new BadRequest('There is no code to judge yet.'); return b.source; };
const get = (map, id) => { if (!Object.hasOwn(map, id)) throw new BadRequest('Unknown task.'); return map[id]; };

// A task on the open exam paper cannot be judged or explained in the practice rooms until the exam is over.
const sealed = async id => { if ((await store.get()).exam?.questions.some(q => q.id === id)) throw new BadRequest('This task is on your exam paper. Hand in the exam first.'); };
const sitting = (s, id) => { if (!s.exam || s.exam.id !== id) throw new BadRequest('That exam is no longer in session.'); return s.exam; };
let marking = null;

const api = {
  'GET /api/all': async () => ({
    compiler: !!compilerPath, problems: problems.map(problemView), tasks: pseudoTasks.map(taskView), inquests: inquests.map(view), cases, studioNotes, diagrams: {
      notes: { ...umlNotes, structure: structureNotes }, dialect: { ...umlDialect, structure: structureDialect }, starters: { ...umlStarters, structure: structureStarter },
      cases: Object.fromEntries(Object.entries(umlCases).map(([id, c]) => [id, { ...c, structure: structureCases[id] }])), drill: [...structureDrill, ...drill],
    }, exam: { papers, notes: examNotes, bands }, lexicon, devices, progress: await store.get(),
  }),
  'POST /api/judge': async b => {
    const p = get(byId, b.id), src = source(b);
    await sealed(p.id);
    const r = await judge(src, p, testsFor(p));
    r.findings = diagnose(src, r);
    const s = await store.update(s => {
      s.attempts[p.id] = (s.attempts[p.id] ?? 0) + 1;
      if (r.verdict === 'AC') s.solved[p.id] ??= new Date().toISOString();
    });
    if (s.solved[p.id]) r.ref = p.ref;
    return r;
  },
  'POST /api/inquire': async b => { // trace tables and bug hunts
    const p = get(inquestById, b.id);
    await sealed(p.id);
    if (p.kind === 'bug' && !compilerPath) throw new BadRequest('Bug hunts need gcc, which was not found.');
    const r = await markInquest(p, cleanInquest(p, b.answer));
    await store.update(s => { s.attempts[p.id] = (s.attempts[p.id] ?? 0) + 1; if (r.verdict === 'AC') s.solved[p.id] ??= new Date().toISOString(); });
    return r;
  },
  'POST /api/run': async b => {
    const build = await compile(source(b));
    try {
      const report = { verdict: build.ok ? 'AC' : 'CE', messages: build.messages, raw: build.raw, results: [] };
      if (build.ok) {
        const p = b.id ? get(byId, b.id) : null;
        const files = p?.files ? testsFor(p)[0].files : undefined;
        const r = await runOnce(build, { stdin: String(b.stdin ?? ''), files }, 5000);
        Object.assign(report, { stdout: r.stdout.slice(0, 20000), code: r.code, timedOut: r.timedOut });
      }
      report.findings = diagnose(b.source, report);
      return report;
    } finally { await cleanup(build.dir); }
  },
  'POST /api/concede': async b => {
    const p = get({ ...byId, ...taskById, ...inquestById }, b.id);
    await sealed(p.id);
    await store.update(s => { if (!s.solved[p.id]) s.conceded[p.id] = new Date().toISOString(); });
    return { ref: p.ref ?? reference(p) };
  },
  'POST /api/solved': async b => { // Pseudocode runs in the browser, which reports the result.
    const p = get(taskById, b.id);
    await store.update(s => { s.attempts[p.id] = (s.attempts[p.id] ?? 0) + 1; if (b.ok) s.solved[p.id] ??= new Date().toISOString(); });
    return b.ok ? { ref: p.ref } : {};
  },
  'POST /api/exam/start': async b => {
    const paper = get(papers, b.paper);
    if (!compilerPath && paper.slots.some(s => s.type === 'c' || s.type === 'bug')) throw new BadRequest('This paper needs gcc, which was not found.');
    return (await store.update(s => {
      if (s.exam) throw new BadRequest('An exam is already in session. Reload the page to return to it.');
      s.exam = drawPaper(b.paper, s);
    })).exam;
  },
  'POST /api/exam/save': async b => {
    await store.update(s => {
      const e = sitting(s, b.id);
      if (Date.now() > e.deadline + GRACE) throw new BadRequest('Time is up. Later changes do not count.');
      e.questions.forEach((q, i) => {
        if (b.answers && Object.hasOwn(b.answers, i)) e.answers[i] = clean(q, b.answers[i]);
        if (Number.isFinite(b.spent?.[i])) e.spent[i] = Math.max(0, Math.min(b.spent[i], 864e5));
      });
    });
    return { ok: true };
  },
  'POST /api/exam/finish': async b => {
    const find = s => s.exams.find(e => e.id === b.id);
    const s = await store.get(), done = find(s);
    if (done) return done; // handed in twice, perhaps from two tabs
    const exam = structuredClone(sitting(s, b.id)), handed = Date.now();
    marking ??= (async () => {
      const report = await markExam(exam, handed);
      await store.update(s => {
        s.exam = null;
        s.exams = [...s.exams, report].slice(-40);
        for (const q of report.questions) if (q.verdict) { s.attempts[q.id] = (s.attempts[q.id] ?? 0) + 1; if (q.verdict === 'AC') s.solved[q.id] ??= new Date().toISOString(); }
      });
    })().finally(() => { marking = null; });
    await marking;
    return find(await store.get());
  },
  'POST /api/exam/abandon': async b => { await store.update(s => { sitting(s, b.id); s.exam = null; }); return { ok: true }; },
  'POST /api/save': async b => {
    if (!['drafts', 'words', 'studio'].includes(b.kind) || !SAFE_KEY.test(b.key ?? '')) throw new BadRequest('Cannot save that.');
    await store.update(s => { if (b.value === null) delete s[b.kind][b.key]; else s[b.kind][b.key] = b.value; });
    return { ok: true };
  },
};

const server = http.createServer(async (req, res) => {
  const send = (code, type, data) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' }); res.end(data); };
  const json = (code, data) => send(code, 'application/json; charset=utf-8', JSON.stringify(data));
  try {
    // This server compiles and runs code, so only this computer's own Assize page may talk to it.
    const hosts = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
    if (!hosts.includes(req.headers.host)) return json(403, { error: 'Forbidden' });
    if (req.headers.origin && !hosts.some(h => req.headers.origin === `http://${h}`)) return json(403, { error: 'Forbidden' });
    const url = new URL(req.url, 'http://localhost');
    const route = api[`${req.method} ${url.pathname}`];
    if (route) {
      if (req.method === 'POST' && !/^application\/json\b/.test(req.headers['content-type'] ?? '')) return json(415, { error: 'JSON only' });
      return json(200, await route(req.method === 'POST' ? await body(req) : {}));
    }
    if (req.method !== 'GET') return json(404, { error: 'Not found' });
    const rel = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const base = rel.startsWith('/shared/') ? path.join(root, 'shared') : path.join(root, 'public');
    const file = path.join(base, rel.replace(/^\/shared\//, '/'));
    if (!file.startsWith(base + path.sep)) return json(404, { error: 'Not found' });
    return send(200, MIME[path.extname(file)] ?? 'application/octet-stream', await fs.readFile(file));
  } catch (e) {
    if (e instanceof BadRequest || e instanceof URIError) return json(400, { error: e.message });
    if (e.code === 'ENOENT' || e.code === 'EISDIR') return json(404, { error: 'Not found' });
    console.error(e);
    json(500, { error: 'Something failed inside Assize. The details are in its window.' });
  }
});
server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Assize may already be running: http://localhost:${PORT}` : e);
  process.exit(1);
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Assize is in session: http://localhost:${PORT}`);
  if (!compilerPath) console.log('Warning: gcc was not found, so C programs cannot be judged.');
});
