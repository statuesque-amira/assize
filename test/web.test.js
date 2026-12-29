import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from '../web/build.js';
import { inquests } from '../content/inquests.js';
import { pseudoTasks, cases } from '../content/design.js';
import { umlCases } from '../content/uml.js';
import { structureCases } from '../content/structure.js';
import { modelAnswer } from '../lib/inquest.js';

let dir, call, saveOnExit, erase;
const shelf = new Map();
before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'assize-web-'));
  await build(dir);
  await fs.writeFile(path.join(dir, 'package.json'), '{"type":"module"}');
  globalThis.localStorage = { getItem: k => shelf.get(k) ?? null, setItem: (k, v) => { shelf.set(k, v); }, removeItem: k => shelf.delete(k) };
  globalThis.document = { getElementById: id => ({ addEventListener: (_, fn) => { if (id === 'erase') erase = fn; } }) };
  globalThis.location = { hash: '', reload() {} };
  ({ call, saveOnExit } = await import(pathToFileURL(path.join(dir, 'backend.js'))));
});
after(() => fs.rm(dir, { recursive: true, force: true }));
const progress = async () => (await call('all')).progress;

test('the built files work under any address and need no server', async () => {
  const files = (await fs.readdir(dir, { recursive: true })).filter(f => /\.(js|html|css)$/.test(f)).map(f => f.replaceAll('\\', '/'));
  assert.ok(files.includes('lib/api.js') && !files.includes('lib/store.js'));
  for (const f of files) {
    const s = await fs.readFile(path.join(dir, f), 'utf8');
    assert.ok(!/from 'node:|\/api\/|Program Files|child_process/.test(s), `${f} needs a server`);
    assert.ok(!/(?:src|href)="\/|url\(\/|from '\//.test(s), `${f} has an address that breaks in a subfolder`);
    for (const [, to] of s.matchAll(/from '(\.[^']+)'/g)) assert.ok(files.includes(path.posix.join(path.posix.dirname(f), to)), `${f} imports a missing ${to}`);
  }
});
test('all traces and bug hunts can be solved', async () => {
  const d = await call('all');
  assert.deepEqual([d.web, d.compiler, d.inquests.length], [true, false, inquests.length]);
  for (const p of inquests) {
    const r = await call('inquire', { id: p.id, answer: modelAnswer(p) });
    assert.deepEqual([r.percent, r.verdict], [100, 'AC'], p.id);
    assert.ok((await call('concede', { id: p.id })).ref.length > 40);
  }
  const bug = inquests.find(p => p.kind === 'bug'), half = await call('inquire', { id: bug.id, answer: { ...modelAnswer(bug), why: bug.why[1] } });
  assert.deepEqual([half.percent, half.verdict], [60, 'WA']);
  const s = await progress();
  assert.equal(Object.keys(s.solved).length, inquests.length);
  assert.deepEqual(s.conceded, {}, 'reading the answer of a solved task is no concession');
});
test('C programs are refused in plain words', async () => {
  for (const path of ['judge', 'run']) await assert.rejects(call(path, { id: 'bakers-remainder', source: 'int main(void){}' }), /web version cannot compile C/);
  for (const paper of ['brief', 'responsi', 'full']) await assert.rejects(call('exam/start', { paper }), /gcc/);
  assert.ok((await call('concede', { id: 'bakers-remainder' })).ref.includes('main'));
});
test('the design exam runs from start to report', async () => {
  const e = await call('exam/start', { paper: 'design' });
  await assert.rejects(call('inquire', { id: e.questions[0].id, answer: {} }), /exam paper/);
  const model = q => {
    const i = inquests.find(p => p.id === q.id); if (i) return modelAnswer(i);
    if (q.type === 'pseudo') return pseudoTasks.find(p => p.id === q.id).ref;
    const c = cases.find(x => x.id === q.id);
    if (q.kind === 'variables') return c.variables.map(v => ({ name: v.name, type: v.typeHint.split(' or ')[0], kind: v.kind }));
    if (q.kind === 'ipo') return c.ipo.map(f => ({ name: f.name, input: f.model[0], process: f.model[1], output: f.model[2] }));
    return q.kind === 'dfd' ? c.dfd.model : q.kind === 'structure' ? structureCases[q.id].model : umlCases[q.id][q.kind].model;
  };
  saveOnExit('exam/save', { id: e.id, answers: { 0: model(e.questions[0]) } });
  assert.ok(JSON.parse(shelf.get('assize-progress')).exam.answers[0], 'the last answer is kept when the tab closes');
  await call('exam/save', { id: e.id, answers: Object.fromEntries(e.questions.map((q, i) => [i, model(q)])) });
  const r = await call('exam/finish', { id: e.id });
  assert.equal(r.score, 100, JSON.stringify(r.questions.map(q => [q.title, q.percent, q.notes])));
  const s = await progress();
  assert.deepEqual([s.exam, s.exams.length], [null, 1]);
});
test('progress survives, spoils safely, and can be erased', async () => {
  saveOnExit('save', { kind: 'drafts', key: 't-nested', value: { rows: [['1']], asks: [] } });
  assert.ok(shelf.get('assize-progress').includes('"rows":[["1"]]'), 'saved before the page is gone');
  const d = await progress(); d.drafts['t-nested'] = 'changed';
  assert.notEqual((await progress()).drafts['t-nested'], 'changed', 'the page must hold its own copy');
  shelf.set('assize-progress', '{broken');
  assert.deepEqual((await progress()).solved, {});
  assert.equal(shelf.get('assize-progress-broken'), '{broken');
  const set = localStorage.setItem;
  localStorage.setItem = () => { throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); };
  await assert.rejects(call('save', { kind: 'words', key: 'ample', value: 1 }), /no room left/);
  localStorage.setItem = set;
  await call('save', { kind: 'words', key: 'ample', value: 1 });
  globalThis.confirm = () => false; erase(); assert.ok(shelf.has('assize-progress'));
  globalThis.confirm = () => true; erase(); assert.ok(!shelf.has('assize-progress'));
});
