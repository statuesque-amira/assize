import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lexicon } from '../content/lexicon.js';
import { devices } from '../content/devices.js';
import { problems } from '../content/problems.js';
import { pseudoTasks, cases, studioNotes } from '../content/design.js';
import { umlNotes, drill as umlDrill } from '../content/uml.js';
import { structureNotes, structureDrill } from '../content/structure.js';
import { inquests } from '../content/inquests.js';
import { examNotes, bands } from '../content/exam.js';
import { allDiagnosisProse } from '../lib/diagnose.js';

const drill = [...umlDrill, ...structureDrill];
const prose = [structureNotes.prose, examNotes.prose, ...bands.map(b => b.prose), ...[...problems, ...pseudoTasks, ...inquests].flatMap(p => [p.story, p.exegesis.prose]), ...cases.map(c => c.story), ...Object.values(studioNotes).map(n => n.prose), ...Object.values(umlNotes).map(n => n.prose), ...drill.map(d => d.why), ...allDiagnosisProse, readFileSync(new URL('../lib/diagnose.js', import.meta.url), 'utf8')].join('\n');
const WORD = /\[\[([A-Za-z -]+)(?:\|([a-z-]+))?\]\]/g;

test('every marked word is in the lexicon, and every entry is used', () => {
  const used = new Set([...prose.matchAll(WORD)].map(m => (m[2] ?? m[1]).toLowerCase()));
  assert.deepEqual([...used].filter(w => !lexicon[w]), [], 'missing from lexicon');
  assert.deepEqual(Object.keys(lexicon).filter(w => !used.has(w)), [], 'never used');
});
test('lexicon entries are complete and their examples can become cloze questions', () => {
  for (const e of Object.values(lexicon)) {
    assert.ok(e.pos && e.def && e.indo && e.example, e.word);
    assert.equal((e.example.match(/\*[^*]+\*/g) ?? []).length, 1, e.word);
    assert.equal(e.example.match(/\*([^*]+)\*/)[1].toLowerCase(), e.word);
  }
});
test('every device exists and is used', () => {
  const used = new Set([...prose.matchAll(/\{\{(\w+)\|/g)].map(m => m[1]));
  assert.deepEqual([...used].filter(d => !devices[d]), []);
  assert.deepEqual(Object.keys(devices).filter(d => !used.has(d)), []);
});
test('each problem has unique id, three hints, plain words and at least one device', () => {
  const all = [...problems, ...pseudoTasks, ...inquests];
  assert.equal(new Set(all.map(p => p.id)).size, all.length);
  for (const p of all) {
    assert.equal(p.hints.length, 3, p.id);
    assert.ok(p.exegesis.plain.length > 40, p.id);
    assert.match(p.story + p.exegesis.prose, /\{\{\w+\|/, p.id);
    assert.match(p.story + p.exegesis.prose, /\[\[/, p.id);
  }
});
test('drill questions have four distinct options and an explanation', () => {
  for (const d of drill) { assert.equal(new Set(d.options).size, 4, d.question); assert.match(d.why, /\{\{\w+\|/); assert.match(d.why, /\[\[/); assert.ok(d.plain.length > 30); }
});
