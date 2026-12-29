import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { problems } from '../content/problems.js';
import { pseudoTasks, cases } from '../content/design.js';
import { umlCases } from '../content/uml.js';
import { structureCases } from '../content/structure.js';
import { inquestById, modelAnswer } from '../lib/inquest.js';
import { papers, bands } from '../content/exam.js';
import { drawPaper, clean, isBlank, markQuestion, markExam } from '../lib/exam.js';
import { clockText, pacing } from '../shared/exam.js';

const blankState = () => ({ solved: {}, conceded: {}, studio: {}, exams: [] });
const model = q => {
  if (inquestById[q.id]) return modelAnswer(inquestById[q.id]);
  if (q.type !== 'case') return [...problems, ...pseudoTasks].find(p => p.id === q.id).ref;
  const c = cases.find(x => x.id === q.id);
  if (q.kind === 'variables') return c.variables.map(v => ({ name: v.name, type: v.typeHint.split(' or ')[0], kind: v.kind }));
  if (q.kind === 'ipo') return c.ipo.map(f => ({ name: f.name, input: f.model[0], process: f.model[1], output: f.model[2] }));
  return q.kind === 'dfd' ? c.dfd.model : q.kind === 'structure' ? structureCases[q.id].model : umlCases[q.id][q.kind].model;
};

test('papers are worth 100 points and fit their time', () => {
  for (const p of Object.values(papers)) { assert.equal(p.slots.reduce((a, s) => a + s.points, 0), 100); assert.ok(p.slots.reduce((a, s) => a + s.minutes, 0) < p.minutes); }
  assert.equal(bands.at(-1).min, 0);
});
test('every draw is a legal paper', () => {
  for (const id of Object.keys(papers)) for (let i = 0; i < 400; i++) {
    const e = drawPaper(id, blankState());
    assert.equal(e.deadline - e.started, papers[id].minutes * 60000);
    e.questions.forEach((q, n) => { const s = papers[id].slots[n]; assert.equal(q.type, s.type); if (q.type === 'c') assert.ok(s.levels.includes(problems.find(p => p.id === q.id).level)); if (inquestById[q.id]) assert.ok(inquestById[q.id].kind === s.type && s.levels.includes(inquestById[q.id].level)); if (q.type === 'case') assert.ok(s.kinds.includes(q.kind)); });
    const c = e.questions.filter(q => q.type === 'c').map(q => problems.find(p => p.id === q.id).topic);
    assert.equal(new Set(c).size, c.length, 'C topics repeat');
    assert.equal(new Set(e.questions.filter(q => q.type === 'case').map(q => q.id)).size, papers[id].slots.some(s => s.type === 'case') ? 1 : 0, 'two case studies on one paper');
  }
});
test('unseen tasks come first, and exhausted ones still produce a paper', () => {
  const s = blankState(), easy = problems.filter(p => p.level <= 2);
  easy.slice(1).forEach(p => { s.solved[p.id] = 1; });
  for (let i = 0; i < 40; i++) assert.equal(drawPaper('brief', s).questions[0].id, easy[0].id);
  s.solved[easy[0].id] = 1; s.exams = [{ questions: easy.slice(1).map(p => ({ type: 'c', id: p.id })) }];
  assert.equal(drawPaper('brief', s).questions[0].id, easy[0].id);
});
test('model answers earn full marks, blanks earn nothing', async () => {
  const qs = [...pseudoTasks.map(p => ({ type: 'pseudo', id: p.id })), ...cases.flatMap(c => ['variables', 'ipo', 'structure', 'dfd', 'usecase', 'class', 'activity'].map(kind => ({ type: 'case', id: c.id, kind })))];
  for (const q of qs) {
    const r = await markQuestion(q, clean(q, model(q)));
    assert.equal(r.percent, 100, `${q.id} ${q.kind ?? ''}: ${r.notes.join(' ')}`);
    assert.equal((await markQuestion(q, undefined)).blank, true);
  }
  for (const p of [...problems, ...pseudoTasks]) assert.ok(isBlank({ type: problems.includes(p) ? 'c' : 'pseudo', id: p.id }, p.starter));
});
test('malformed answers are marked, not fatal', async () => {
  const junk = [null, 7, {}, [], [null], [{ name: 5 }], ['x'], '', '\u0000', '::::', '-> : ->', 'IF\nEND IF', 'x'.repeat(70000), [{ name: 'a', process: null }], [{ name: 'registerDonor', input: {}, process: 3 }]];
  for (const j of junk) for (const q of [{ type: 'pseudo', id: pseudoTasks[0].id }, ...['variables', 'ipo', 'structure', 'dfd', 'usecase', 'class', 'activity'].map(kind => ({ type: 'case', id: cases[0].id, kind }))]) {
    const r = await markQuestion(q, clean(q, j));
    assert.ok(!r.fault && r.percent >= 0 && r.percent < 100, `${q.kind} ${JSON.stringify(j)?.slice(0, 40)}`);
  }
});
test('C answers earn partial marks', async () => {
  const q = { type: 'c', id: 'bakers-remainder' }, ref = model(q);
  const [good, half, broken] = await Promise.all([ref, ref.replace('n % k', 'n % k * (n < 100)'), 'int main( {'].map(a => markQuestion(q, a)));
  assert.deepEqual([good.percent, good.verdict], [100, 'AC']);
  assert.ok(half.percent > 50 && half.percent < 100, half.percent); assert.ok(half.failed.expected.includes('left over'));
  assert.deepEqual([broken.percent, broken.verdict], [0, 'CE']);
});
test('a question Assize cannot mark does not count against the score', async t => {
  t.mock.method(console, 'error', () => {});
  const r = await markExam({ id: 'x', paper: 'brief', started: 0, deadline: 1000, answers: { 0: 'PRINT 1', 1: model({ type: 'pseudo', id: pseudoTasks[0].id }) }, spent: {}, questions: [{ type: 'case', id: cases[0].id, kind: 'none', points: 50, minutes: 1 }, { type: 'pseudo', id: pseudoTasks[0].id, points: 50, minutes: 1 }] }, 500).catch(e => e);
  assert.ok(r.questions[0].fault); assert.equal(r.score, 100);
});
test('clock and pacing', () => {
  assert.deepEqual([clockText(6e6), clockText(59999), clockText(61000), clockText(-5)], ['1:40:00', '1:00', '1:01', '0:00']);
  const q = (o = {}) => ({ minutes: 10, spent: 300, percent: 100, ...o }), e = (qs, ended, expired) => pacing({ started: 0, deadline: 24e5, ended, expired, questions: qs }).join(' ');
  assert.match(e([q()], 12e5), /well divided/);
  assert.match(e([q({ percent: 20, spent: 1500 })], 24e5, true), /took 25 minutes.*leave it/);
  assert.match(e([q({ blank: true, percent: 0 })], 12e5), /one question blank with 20 minutes/);
  assert.match(e([q({ blank: true, percent: 0 })], 24e5, true), /Time ran out/);
  assert.match(e([q({ percent: 60 })], 6e5), /30 minutes early/);
});

test('an exam through the real server', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'assize-exam-')), file = path.join(dir, 'p.json');
  const port = 20000 + Math.floor(Math.random() * 20000);
  let child;
  const start = () => new Promise((ok, no) => { child = spawn(process.execPath, [new URL('../server.js', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1').replace(/%20/g, ' ')], { env: { ...process.env, PORT: port, ASSIZE_DATA: file } }); child.stdout.once('data', ok); child.stderr.once('data', d => no(new Error(String(d)))); child.once('exit', c => no(new Error('exit ' + c))); });
  const stop = () => new Promise(r => { child.removeAllListeners('exit'); child.once('exit', r); child.kill(); });
  // A new connection each time, so that no request meets a server that has since been restarted.
  const call = (p, data) => new Promise((ok, no) => { const r = http.request({ port, host: '127.0.0.1', path: '/api/' + p, method: data ? 'POST' : 'GET', agent: false, headers: { 'Content-Type': 'application/json' } }, s => { let b = ''; s.on('data', d => { b += d; }); s.on('end', () => ok({ status: s.statusCode, body: JSON.parse(b) })); }); r.on('error', no); r.end(data && JSON.stringify(data)); });
  t.after(async () => { if (child.exitCode === null && !child.killed) await stop(); await fs.rm(dir, { recursive: true, force: true }); });

  await start();
  assert.equal((await call('exam/start', { paper: 'constructor' })).status, 400);
  const e = (await call('exam/start', { paper: 'full' })).body;
  assert.equal(e.questions.length, 5);
  assert.equal((await call('exam/start', { paper: 'brief' })).status, 400, 'two exams at once');
  assert.equal((await call('judge', { id: e.questions[0].id, source: 'int main(void){}' })).status, 400, 'practice judge must be sealed');
  assert.equal((await call('concede', { id: e.questions[1].id })).status, 400, 'model answer must be sealed');
  assert.equal((await call('exam/save', { id: 'other', answers: {} })).status, 400);
  for (const [i, q] of e.questions.entries()) assert.equal((await call('exam/save', { id: e.id, answers: { [i]: model(q), 99: 'x', __proto__: 'x' }, spent: { [i]: 60 } })).status, 200);
  await stop(); await start(); // a crash in the middle of an exam
  const back = (await call('all')).body.progress.exam;
  assert.deepEqual([back.id, back.deadline, Object.keys(back.answers).length], [e.id, e.deadline, 5]);
  const [a, b] = await Promise.all([call('exam/finish', { id: e.id }), call('exam/finish', { id: e.id })]);
  assert.equal(a.body.score, 100, JSON.stringify(a.body.questions.map(q => [q.title, q.percent, q.notes])));
  assert.deepEqual(a.body, b.body);
  let p = (await call('all')).body.progress;
  assert.deepEqual([p.exam, p.exams.length, !!p.solved[e.questions[0].id]], [null, 1, true]);

  // The bell rings while the page is closed: saved answers count, later ones do not.
  const f = (await call('exam/start', { paper: 'brief' })).body;
  await call('exam/save', { id: f.id, answers: { 1: model(f.questions[1]) } });
  await stop();
  const disk = JSON.parse(await fs.readFile(file, 'utf8'));
  disk.exam.started -= 41 * 60000; disk.exam.deadline -= 41 * 60000;
  await fs.writeFile(file, JSON.stringify(disk));
  await start();
  assert.equal((await call('exam/save', { id: f.id, answers: { 0: model(f.questions[0]) } })).status, 400, 'late answer accepted');
  const late = (await call('exam/finish', { id: f.id })).body;
  assert.deepEqual([late.score, late.expired, late.questions[0].blank, late.ended], [50, true, true, late.deadline]);

  const v = (await call('exam/start', { paper: 'responsi' })).body;
  assert.equal((await call('inquire', { id: v.questions[0].id, answer: {} })).status, 400, 'practice marking must be sealed');
  assert.equal((await call('concede', { id: v.questions[3].id })).status, 400);
  await call('exam/save', { id: v.id, answers: Object.fromEntries(v.questions.map((q, i) => [i, model(q)])) });
  const read = (await call('exam/finish', { id: v.id })).body;
  assert.equal(read.score, 100, JSON.stringify(read.questions.map(q => [q.title, q.percent, q.notes])));
  assert.match((await call('concede', { id: v.questions[0].id })).body.ref, /→/);

  const g = (await call('exam/start', { paper: 'brief' })).body;
  assert.equal((await call('exam/abandon', { id: g.id })).status, 200);
  p = (await call('all')).body.progress;
  assert.deepEqual([p.exam, p.exams.length], [null, 3]);
});
