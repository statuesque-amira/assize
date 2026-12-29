// Everything the page can ask for. The local server and the web version share this file.
import { problems, testsFor } from '../content/problems.js';
import { pseudoTasks, pseudoTests, cases, studioNotes } from '../content/design.js';
import { umlNotes, umlDialect, umlStarters, umlCases, drill } from '../content/uml.js';
import { structureNotes, structureDialect, structureStarter, structureCases, structureDrill } from '../content/structure.js';
import { lexicon } from '../content/lexicon.js';
import { devices } from '../content/devices.js';
import { inquests } from '../content/inquests.js';
import { papers, examNotes, bands } from '../content/exam.js';
import { WEB, judge, compile, runOnce, cleanup, compilerPath } from './judge.js';
import { diagnose } from './diagnose.js';
import { drawPaper, clean, markExam, GRACE } from './exam.js';
import { inquestById, view, markInquest, cleanInquest, reference } from './inquest.js';

const byId = Object.fromEntries(problems.map(p => [p.id, p]));
const taskById = Object.fromEntries(pseudoTasks.map(p => [p.id, p]));
const SAFE_KEY = /^[a-z][a-z0-9:-]{0,60}$/;

const problemView = ({ ref, oracle, tests, mutants, ...p }) => ({ ...p, samples: testsFor(byId[p.id]).slice(0, 2) });
const taskView = ({ ref, oracle, tests, mutants, ...p }) => ({ ...p, tests: pseudoTests(taskById[p.id]) });

export class BadRequest extends Error {}
export const blankProgress = () => ({ solved: {}, attempts: {}, conceded: {}, drafts: {}, words: {}, studio: {}, exam: null, exams: [] });
const source = b => { if (typeof b.source !== 'string' || !b.source.trim()) throw new BadRequest('There is no code to judge yet.'); return b.source; };
const get = (map, id) => { if (!Object.hasOwn(map, id)) throw new BadRequest('Unknown task.'); return map[id]; };

export function createApi(store) {
  // A task on the open exam paper cannot be judged or explained in the practice rooms until the exam is over.
  const sealed = async id => { if ((await store.get()).exam?.questions.some(q => q.id === id)) throw new BadRequest('This task is on your exam paper. Hand in the exam first.'); };
  const sitting = (s, id) => { if (!s.exam || s.exam.id !== id) throw new BadRequest('That exam is no longer in session.'); return s.exam; };
  let marking = null;

  return {
    all: async () => ({
      web: WEB, compiler: !!compilerPath, problems: problems.map(problemView), tasks: pseudoTasks.map(taskView), inquests: inquests.map(view), cases, studioNotes, diagrams: {
        notes: { ...umlNotes, structure: structureNotes }, dialect: { ...umlDialect, structure: structureDialect }, starters: { ...umlStarters, structure: structureStarter },
        cases: Object.fromEntries(Object.entries(umlCases).map(([id, c]) => [id, { ...c, structure: structureCases[id] }])), drill: [...structureDrill, ...drill],
      }, exam: { papers, notes: examNotes, bands }, lexicon, devices, progress: await store.get(),
    }),
    judge: async b => {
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
    inquire: async b => { // trace tables and bug hunts
      const p = get(inquestById, b.id);
      await sealed(p.id);
      if (p.kind === 'bug' && !compilerPath && !WEB) throw new BadRequest('Bug hunts need gcc, which was not found.');
      const r = await markInquest(p, cleanInquest(p, b.answer));
      await store.update(s => { s.attempts[p.id] = (s.attempts[p.id] ?? 0) + 1; if (r.verdict === 'AC') s.solved[p.id] ??= new Date().toISOString(); });
      return r;
    },
    run: async b => {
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
    concede: async b => {
      const p = get({ ...byId, ...taskById, ...inquestById }, b.id);
      await sealed(p.id);
      await store.update(s => { if (!s.solved[p.id]) s.conceded[p.id] = new Date().toISOString(); });
      return { ref: p.ref ?? reference(p) };
    },
    solved: async b => { // Pseudocode runs in the browser, which reports the result.
      const p = get(taskById, b.id);
      await store.update(s => { s.attempts[p.id] = (s.attempts[p.id] ?? 0) + 1; if (b.ok) s.solved[p.id] ??= new Date().toISOString(); });
      return b.ok ? { ref: p.ref } : {};
    },
    'exam/start': async b => {
      const paper = get(papers, b.paper);
      if (!compilerPath && paper.slots.some(s => s.type === 'c' || s.type === 'bug')) throw new BadRequest('This paper needs gcc, which was not found.');
      return (await store.update(s => {
        if (s.exam) throw new BadRequest('An exam is already in session. Reload the page to return to it.');
        s.exam = drawPaper(b.paper, s);
      })).exam;
    },
    'exam/save': async b => {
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
    'exam/finish': async b => {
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
    'exam/abandon': async b => { await store.update(s => { sitting(s, b.id); s.exam = null; }); return { ok: true }; },
    save: async b => {
      if (!['drafts', 'words', 'studio'].includes(b.kind) || !SAFE_KEY.test(b.key ?? '')) throw new BadRequest('Cannot save that.');
      await store.update(s => { if (b.value === null) delete s[b.kind][b.key]; else s[b.kind][b.key] = b.value; });
      return { ok: true };
    },
  };
}
