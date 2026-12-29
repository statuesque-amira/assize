import test from 'node:test';
import assert from 'node:assert/strict';
import { pseudoTasks, pseudoTests, cases } from '../content/design.js';
import { parse, run, PseudoError } from '../shared/pseudo.js';
import { flowchart, dfdDiagram } from '../shared/flow.js';
import { checkVariables, checkIpo, checkDfd } from '../shared/design.js';

const passes = (src, p) => pseudoTests(p).every(t => { try { return run(parse(src), t.stdin) === t.out; } catch (e) { if (e instanceof PseudoError) return false; throw e; } });

for (const p of pseudoTasks) test(p.id, () => {
  for (const t of pseudoTests(p)) assert.equal(run(parse(p.ref), t.stdin), t.out, t.stdin);
  for (const [a, b] of p.mutants) { assert.ok(p.ref.includes(a), a); assert.ok(!passes(p.ref.replace(a, b), p), `survived ${a}`); }
  assert.ok(!passes(p.starter, p));
  const svg = flowchart(parse(p.ref));
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
});

test('pseudocode language', () => {
  const r = (s, i) => run(parse(s), i);
  assert.equal(r('PRINT 7 DIV 2, " ", 7 MOD 2, " ", 7 / 2, " ", 2 + 3 * 4'), '3 1 3.5 14');
  assert.equal(r('x ← 3\nREPEAT\nPRINT x\nx = x - 1\nUNTIL x = 0'), '3\n2\n1');
  assert.equal(r('FOR i = 3 TO 1 STEP -1\nPRINT i\nNEXT i'), '3\n2\n1');
  assert.equal(r('FUNCTION f(n)\nIF n <= 1 THEN\nRETURN 1\nENDIF\nRETURN n * f(n - 1)\nEND FUNCTION\nPRINT f(5)'), '120');
  assert.equal(r('a[1][2] = 5\nPRINT a[1][2]'), '5');
  assert.equal(r('PRINT "a // b" // note'), 'a // b');
  assert.equal(r('IF NOT 1 = 2 AND 3 > 2 THEN\nPRINT "y"\nEND IF'), 'y');
});
test('pseudocode mistakes are explained with a line number', () => {
  for (const [src, re, line] of [['IF 1 = 1 THEN\nPRINT 1', /never closed/, 1], ['PRINT y', /before it has a value/, 1], ['x = 1\nWHILE x > 0 DO\nx = 1\nEND WHILE', /without end/], ['IF 1 = 1\nPRINT 1\nEND IF', /THEN/, 1], ['PRINT "a', /missing quote/, 1], ['x = 1\nEND WHILE', /closes nothing/, 2], ['dance', /do not recognise/, 1], ['FUNCTION f(n)\nRETURN f(n)\nEND FUNCTION\nPRINT f(1)', /base case/], ['WHILE 1 = 1 DO\nIF 1 = 1 THEN\nEND WHILE', /still open/, 3]])
    assert.throws(() => run(parse(src)), e => e instanceof PseudoError && re.test(e.message) && (!line || e.line === line), src);
});

for (const c of cases) test(`case ${c.id}`, () => {
  const rows = c.variables.map(v => ({ name: v.name, type: v.typeHint.split(' or ')[0], kind: v.kind }));
  const good = checkVariables(rows, c.variables);
  assert.equal(good.score, 100, JSON.stringify([good.notes, good.missing.map(m => m.answer)]));
  assert.deepEqual(good.notes, []);
  // Order must not decide which row satisfies which concept.
  assert.equal(checkVariables([...rows].reverse(), c.variables).score, 100, 'reversed order');
  assert.equal(checkVariables([], c.variables).score, 0);
  const ipo = checkIpo(c.ipo.map(f => ({ name: f.name, input: f.model[0], process: f.model[1], output: f.model[2] })), c.ipo);
  assert.equal(ipo.score, 100, JSON.stringify(ipo.results.filter(r => r.score < 100).map(r => [r.fn, r.notes])));
  const dfd = checkDfd(c.dfd.model, c.dfd);
  assert.deepEqual([dfd.faults, dfd.missing, dfd.score], [[], [], 100]);
  assert.ok(!/NaN|undefined/.test(dfdDiagram(dfd.model)));
});
test('DFD faults are found', () => {
  const src = 'ENTITY A\nENTITY B\nPROCESS 1 Work\nPROCESS 2 Hole\nPROCESS 3 Wonder\nSTORE D1 X\nSTORE D2 Y\nSTORE D3 Attic\nD3 -> 1: old\nENTITY Lonely\nA -> B: gossip\nD1 -> D2: copy\nA -> D1: note\nA -> 1: data\n1 -> A\n1 -> 2: process order\n3 -> A: gift\nA -> Z: lost';
  const rules = new Set(checkDfd(src, { entity: [{ match: ['a'] }], process: [], store: [] }).faults.map(f => f.rule));
  for (const r of ['Entity to entity', 'Store to store', 'Entity to store', 'Unlabelled flow', 'Verb on a flow', 'Black hole', 'Miracle', 'Unfed store', 'Orphan', 'Syntax']) assert.ok(rules.has(r), r);
});
