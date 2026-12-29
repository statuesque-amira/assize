// Draws exam papers and marks them. Marking happens here, not in the page, so a closed tab loses nothing.
import { problems, testsFor } from '../content/problems.js';
import { pseudoTasks, pseudoTests, cases } from '../content/design.js';
import { umlCases } from '../content/uml.js';
import { structureCases } from '../content/structure.js';
import { papers } from '../content/exam.js';
import { parse, run } from '../shared/pseudo.js';
import { checkVariables, checkIpo, checkDfd } from '../shared/design.js';
import { checkUseCase, checkClass, checkActivity } from '../shared/uml.js';
import { checkStructure } from '../shared/structure.js';
import { KIND_NAMES } from '../shared/exam.js';
import { inquests } from '../content/inquests.js';
import { inquestById, markInquest, cleanInquest, blankInquest } from './inquest.js';
import { judge } from './judge.js';
import { diagnose } from './diagnose.js';

export const GRACE = 15000; // lets the last keystrokes arrive after the bell
const keyOf = q => (q.type === 'case' ? `${q.id}:${q.kind}` : q.id);

export function drawPaper(paper, state, now = Date.now(), rand = Math.random) {
  const { slots, minutes } = papers[paper];
  // Prefer tasks you have neither practised nor met in an earlier exam.
  const past = (state.exams ?? []).flatMap(e => e.questions.map(keyOf));
  const known = k => (state.solved[k] || state.conceded[k] || state.studio[k] ? 1 : 0) + past.filter(x => x === k).length;
  const freshest = (list, cost) => { const low = Math.min(...list.map(cost)), best = list.filter(x => cost(x) === low); return best[Math.floor(rand() * best.length)]; };
  // Every design question on one paper belongs to the same case study.
  const kindSets = slots.filter(s => s.type === 'case').map(s => s.kinds);
  let sets = cases.map(c => ({ id: c.id, kinds: [] }));
  for (const ks of kindSets) sets = sets.flatMap(s => ks.map(k => ({ id: s.id, kinds: [...s.kinds, k] })));
  const design = freshest(sets, s => s.kinds.reduce((a, k) => a + known(`${s.id}:${k}`), 0));
  const used = [];
  let d = 0;
  const questions = slots.map(({ type, points, minutes: m, levels }) => {
    if (type === 'case') return { type, id: design.id, kind: design.kinds[d++], points, minutes: m };
    const pool = type === 'pseudo' ? pseudoTasks : type !== 'c' ? inquests.filter(p => p.kind === type && levels.includes(p.level)) : problems.filter(p => levels.includes(p.level) && !used.includes(p.topic));
    const p = freshest(pool, x => known(x.id));
    if (type === 'c') used.push(p.topic);
    return { type, id: p.id, points, minutes: m };
  });
  return { id: `${now.toString(36)}-${Math.floor(rand() * 46656).toString(36)}`, paper, started: now, deadline: now + minutes * 60000, questions, answers: {}, spent: {} };
}

// Answers come from the page, so keep only the shape each checker expects.
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
export function clean(q, v) {
  const rows = (keys, n, max) => (Array.isArray(v) ? v.slice(0, n).map(r => Object.fromEntries(keys.map(k => [k, str(r?.[k], max)]))) : []);
  if (inquestById[q.id]) return cleanInquest(inquestById[q.id], v);
  if (q.kind === 'variables') return rows(['name', 'type', 'kind'], 80, 200);
  if (q.kind === 'ipo') return rows(['name', 'input', 'process', 'output'], 10, 4000);
  return str(v, 60000);
}
export function isBlank(q, a) {
  if (a === undefined) return true;
  if (inquestById[q.id]) return blankInquest(inquestById[q.id], a);
  if (Array.isArray(a)) return !a.some(r => r.name.trim());
  const starter = q.type === 'c' ? problems.find(p => p.id === q.id).starter : q.type === 'pseudo' ? pseudoTasks.find(p => p.id === q.id).starter : '';
  return !a.trim() || a.trim() === starter.trim();
}

const byId = (list, id) => list.find(x => x.id === id);
const cut = s => { s = String(s ?? ''); return s.length > 600 ? s.slice(0, 600) + '\n…' : s; };
const title = q => inquestById[q.id]?.title ?? (q.type === 'c' ? byId(problems, q.id).title : q.type === 'pseudo' ? byId(pseudoTasks, q.id).title : `${byId(cases, q.id).title}: ${KIND_NAMES[q.kind]}`);

async function markC(p, src) {
  const r = await judge(src, p, testsFor(p));
  const pass = r.results.filter(t => t.verdict === 'AC').length, layout = r.results.filter(t => t.verdict === 'PE').length, n = r.results.length;
  const bad = r.results.find(t => t.verdict !== 'AC');
  const notes = [...(r.breaches ?? []).map(b => `Condition broken: ${b}`), ...diagnose(src, r).slice(0, 3).map(f => `${f.title}${f.line ? ` (line ${f.line})` : ''}: ${f.plain}`)];
  return { percent: n ? Math.round(100 * (pass + layout / 2) / n * (r.breaches?.length ? 0.7 : 1)) : 0, verdict: r.verdict,
    summary: r.verdict === 'CE' ? 'It does not compile, so no test could run.' : `${pass} of ${n} tests passed${layout ? `, ${layout} with the wrong spacing (half marks)` : ''}.`,
    notes, failed: bad && { input: cut(bad.stdin), expected: cut(bad.expected), actual: cut(bad.actual), file: bad.file, verdict: bad.verdict } };
}
function markPseudo(p, src) {
  let prog;
  try { prog = parse(src); } catch (e) { return { percent: 0, verdict: 'CE', summary: 'It cannot be read as pseudocode, so no test could run.', notes: [`${e.line ? `Line ${e.line}: ` : ''}${e.message}`] }; }
  const tests = pseudoTests(p), notes = [];
  let pass = 0, failed;
  for (const t of tests) {
    let actual = '', crash = false;
    try { actual = run(prog, t.stdin); } catch (e) { crash = true; actual = `${e.line ? `Line ${e.line}: ` : ''}${e.message}`; }
    if (!crash && actual === t.out) pass++; else failed ??= { input: cut(t.stdin), expected: cut(t.out), actual: cut(actual), verdict: crash ? 'RE' : 'WA' };
  }
  const obeys = !p.mustHave || new RegExp(p.mustHave.re, 'im').test(src);
  if (!obeys) notes.push(`Condition broken: ${p.mustHave.text}`);
  return { percent: Math.round(100 * pass / tests.length * (obeys ? 1 : 0.7)), verdict: failed ? failed.verdict : obeys ? 'AC' : 'ST', summary: `${pass} of ${tests.length} tests passed.`, notes, failed };
}
const CHECKS = { structure: checkStructure, usecase: checkUseCase, class: checkClass, activity: checkActivity };
function markDesign(q, a) {
  const c = byId(cases, q.id);
  if (q.kind === 'variables') {
    const r = checkVariables(a, c.variables);
    return { percent: r.score, summary: `${r.found} of ${r.total} expected variables found.`, notes: [...r.notes.map(n => n.text), ...r.missing.map(m => `Missing: ${m.clue} (${m.kind})`)] };
  }
  if (q.kind === 'ipo') {
    const r = checkIpo(a, c.ipo);
    return { percent: r.score, summary: `${r.results.filter(x => x.fn).length} of ${r.results.length} expected functions found.`, notes: r.results.flatMap(x => (x.fn ? x.notes.map(n => `${x.fn}. ${n}`) : [`Missing function: ${x.clue}`])) };
  }
  const r = q.kind === 'dfd' ? checkDfd(a, c.dfd) : CHECKS[q.kind](a, (q.kind === 'structure' ? structureCases[q.id] : umlCases[q.id][q.kind]));
  const n = r.faults.length;
  return { percent: r.score, summary: n ? `${n} broken rule${n > 1 ? 's' : ''}.` : 'No rule is broken.', notes: [...r.faults.map(f => `${f.rule}${f.line ? `, line ${f.line}` : ''}: ${f.text}`), ...r.missing.map(m => `Missing: ${m.clue} (${m.kind})`)] };
}

export async function markQuestion(q, a) {
  if (isBlank(q, a)) return { percent: 0, blank: true, summary: 'Left blank.', notes: [] };
  try { return inquestById[q.id] ? await markInquest(inquestById[q.id], a) : q.type === 'c' ? await markC(byId(problems, q.id), a) : q.type === 'pseudo' ? markPseudo(byId(pseudoTasks, q.id), a) : markDesign(q, a); }
  catch (e) { console.error(e); return { percent: 0, fault: true, summary: 'Assize failed to mark this question, so it is left out of your score.', notes: [] }; }
}

export async function markExam(exam, now = Date.now()) {
  const questions = [];
  // One at a time: C tests are timed, so programs should not compete with each other.
  for (const [i, q] of exam.questions.entries()) {
    const r = await markQuestion(q, exam.answers[i]);
    questions.push({ ...q, title: title(q), spent: Math.round(exam.spent[i] ?? 0), answer: exam.answers[i], ...r, earned: Math.round(q.points * r.percent) / 100 });
  }
  const counted = questions.filter(q => !q.fault), of = counted.reduce((a, q) => a + q.points, 0);
  return { id: exam.id, paper: exam.paper, started: exam.started, deadline: exam.deadline, ended: Math.min(now, exam.deadline), expired: now >= exam.deadline,
    score: of ? Math.round(100 * counted.reduce((a, q) => a + q.earned, 0) / of) : null, questions };
}
