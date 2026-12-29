import test from 'node:test';
import assert from 'node:assert/strict';
import { structureCases, structureDialect, structureStarter } from '../content/structure.js';
import { parseStructure, checkStructure, drawStructure, headings } from '../shared/structure.js';

const none = { modules: [] }, clean = svg => assert.ok(!/NaN|undefined|Infinity/.test(svg));
const apart = svg => { const b = [...svg.matchAll(/<rect class="n term" x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/g)].map(m => m.slice(1).map(Number)); b.forEach((p, i) => { assert.ok(p[0] >= 0); b.slice(i + 1).forEach(q => assert.ok(p[0] + p[2] <= q[0] || q[0] + q[2] <= p[0] || p[1] + p[3] <= q[1] || q[1] + q[3] <= p[1], 'boxes overlap')); }); return b.length; };
const rules = t => new Set(checkStructure(t, none).faults.map(f => f.rule));

for (const [id, c] of Object.entries(structureCases)) test(id, () => {
  const r = checkStructure(c.model, c);
  assert.deepEqual([r.faults, r.advice, r.missing, r.score], [[], [], [], 100]);
  clean(drawStructure(r.model));
  assert.equal(apart(drawStructure(r.model)), r.model.all.length);
  assert.equal(checkStructure('', c).score, 0);
  const lines = c.model.split('\n');
  lines.forEach((_, i) => { const x = checkStructure(lines.filter((_, j) => j !== i).join('\n'), c); assert.ok(x.score <= 100); clean(drawStructure(x.model)); apart(drawStructure(x.model)); });
  // Turning every arrow round, or every flag into data, must cost marks.
  assert.ok(checkStructure(c.model.replace(/\b(UP|DOWN)\b/g, x => (x === 'UP' ? 'DOWN' : 'UP')), c).score < 80);
  assert.ok(checkStructure(c.model.replace(/LOOP |IF |COMMON /g, ''), c).score < 95);
});
test('the notation example obeys its own rules', () => {
  const r = checkStructure(structureDialect, none);
  assert.deepEqual([r.faults, r.advice], [[], []]);
  clean(drawStructure(r.model));
  assert.equal(drawStructure(parseStructure(structureStarter)), '');
});
test('faults', () => {
  const has = (t, x) => assert.ok(rules(t).has(x), x);
  has('Run A\nRun B', 'Two masters'); has('Run\n  If valid\n    UP x', 'Question as module'); has('Run\n  Fee calculated?\n    UP x', 'Question as module');
  has('Run\n  Activation\n    UP x', 'Noun for a name'); has('Run\n  Save Data And Print It\n    UP x', 'Double duty'); has('Run\n  UP x', 'Couple above the top');
  has('Run\n  Save It', 'Silent module'); has('Run\n  A\n    UP x\n    B\n      UP x\n      C\n        UP x', 'Chain'); has('Run\n  Read It\n    UP x\n  Read It\n    UP x', 'Unmarked repetition');
  has('Run\n  Do\n    UP save data', 'Verb on a couple'); has('Run\n  Do\n    UP is_valid', 'Flag in disguise'); has('Run\n    Do\n      UP x\n  Go\n    UP x', 'Syntax'); has('UP x', 'Syntax'); has('Run\n  LOOP', 'Syntax'); has('Run\n  Do\n    UP', 'Syntax');
  assert.ok(!rules('Run\n  Check Stock\n    UP FLAG is_ok\n  getInput()\n    UP x').has('Question as module'));
});
test('parsing, advice and headings', () => {
  const m = parseStructure('main()\n\tLOOP IF Get Item\n\t\tDOWN a, b\n\t\tUP c\n\t\tUP FLAG d\n\tCalculate Fee\n\t\tDOWN days\n\t\tUP fee');
  assert.deepEqual(m.errors, []);
  assert.deepEqual([m.all[1].loop, m.all[1].cond, m.all[1].couples.length, m.all[1].parent.name], [true, true, 3, 'main()']);
  assert.deepEqual(headings(m), ['main()', 'getItem(a, b, Ref c, Ref d)', 'calculateFee(days) returns fee']);
  assert.ok(checkStructure('Run\n  Do\n    DOWN ghost', none).advice.some(a => /ghost/.test(a.text)));
});
