import test from 'node:test';
import assert from 'node:assert/strict';
import { umlCases, umlDialect, umlStarters } from '../content/uml.js';
import { checkUseCase, checkClass, checkActivity, parseUseCase, parseClass, parseActivity, activityGraph } from '../shared/uml.js';
import { drawUseCase, drawClass, drawActivity } from '../shared/umldraw.js';

const K = { usecase: [checkUseCase, drawUseCase, parseUseCase], class: [checkClass, drawClass, parseClass], activity: [checkActivity, drawActivity, parseActivity] };
const rules = r => new Set(r.faults.map(f => f.rule));
const clean = svg => assert.ok(!/NaN|undefined|Infinity/.test(svg));

for (const [id, c] of Object.entries(umlCases)) for (const kind of Object.keys(K)) test(`${id} ${kind}`, () => {
  const [check, draw] = K[kind], r = check(c[kind].model, c[kind]);
  assert.deepEqual([r.faults, r.missing, r.score], [[], [], 100]);
  clean(draw(r.model));
  assert.equal(check('', c[kind]).score, 0);
  // Removing any one line must never crash, and must never raise the score.
  const lines = c[kind].model.split('\n');
  lines.forEach((_, i) => { const x = check(lines.filter((_, j) => j !== i).join('\n'), c[kind]); assert.ok(x.score <= 100); clean(draw(x.model)); });
});
test('starters and notation examples parse and draw', () => {
  for (const [kind, [, draw, parse]] of Object.entries(K)) { assert.deepEqual(parse(umlDialect[kind]).errors, [], kind); assert.deepEqual(K[kind][0](umlDialect[kind], { actors: [], cases: [], classes: [], relations: [], steps: [], decisions: [], lanes: 2 }).faults, [], `${kind} example breaks its own rules`); clean(draw(parse(umlDialect[kind]))); clean(draw(parse(umlStarters[kind]))); }
});
test('use case faults', () => {
  const S = { actors: [{ name: 'P', match: ['person'] }], cases: [{ name: 'M', match: ['main'] }, { name: 'S', match: ['sub'] }], relations: [{ kind: 'include', a: 'M', b: 'S', why: '' }] };
  const r = checkUseCase('SYSTEM Shop\nACTOR Actor, Person, Database, Shop2\nUSECASE Do Main, Do Sub, Payment, Lost One, Far Away, Farther Off\nActor -- Person\nPerson -- Do Main\nPerson INCLUDES Payment\nDo Main -- Payment\nDo Sub INCLUDES Do Main\nFar Away INCLUDES Farther Off\nPerson IS A Payment\nGhost -- Payment\nhello', S);
  for (const x of ['Nameless actor', 'System as actor', 'Noun for a name', 'Actor to actor', 'Plain line between use cases', 'Misplaced relation', 'Orphan', 'Unreachable', 'Reversed arrow', 'Syntax']) assert.ok(rules(r).has(x), x);
  assert.ok(rules(checkUseCase('ACTOR A\nUSECASE X, Y\nA -- X\nX INCLUDES Y\nY INCLUDES X', S)).has('Circular include'));
});
test('a specialised actor inherits the links of the general one', () => {
  const S = { actors: [{ name: 'Student', match: ['student'] }], cases: [{ name: 'B', match: ['borrow'] }], relations: [{ kind: 'link', a: 'Student', b: 'B', why: '' }] };
  assert.equal(checkUseCase('ACTOR Member, Student\nUSECASE Borrow Book\nMember -- Borrow Book\nStudent IS A Member', S).score, 100);
});
test('class faults, advice and multiplicity', () => {
  const S = umlCases.shopmate.class;
  const r = checkClass('CLASS orders\n  price: float\n  + total: float\n  - thing\nCLASS DataUser\nCLASS Dogs\n  - a: int\nCLASS Cat\n  - dogs_id: int\nCat -- Dogs\nCat * *-- 1 Dogs\nCat EXTENDS Dogs\nDogs EXTENDS Cat\nCat 1 -- 1 Ghost', S);
  for (const x of ['Class name', 'No visibility', 'Exposed attribute', 'No type', 'Store as class', 'Plural name', 'Orphan', 'Empty class', 'No multiplicity', 'Shared part', 'Circular inheritance', 'Syntax']) assert.ok(rules(r).has(x), x);
  assert.ok(r.advice.some(a => /ERD/.test(a.text)));
  const good = S.model, flipped = good.replace('Customer 1 -- 0..* Order', 'Customer 0..* -- 1 Order'), turned = good.replace('Customer 1 -- 0..* Order', 'Order 0..* -- 1 Customer').replace('Order 1 -- 0..1', 'Order "1" -- "0..1"');
  assert.ok(checkClass(flipped, S).missing.some(m => m.kind === 'multiplicity'));
  assert.equal(checkClass(turned, S).score, 100);
  const rel = parseClass('CLASS A\nCLASS B\nA * -- * B\nA 1 *-- * B\nA 1 o-- 0..* B').relations;
  assert.deepEqual(rel.map(x => [x.kind, x.ma, x.mb]), [['assoc', '0..*', '0..*'], ['compose', '1', '0..*'], ['aggregate', '1', '0..*']]);
});
test('activity faults', () => {
  const S = umlCases['klinik-senja'].activity, has = (t, x) => assert.ok(rules(checkActivity(t, S)).has(x), x);
  has('A: go\nEND', 'No start'); has('START\nA: go', 'No end'); has('A: go\nSTART\nEND', 'Late start'); has('START\nA: go\nEND', 'Single lane');
  has('START\nA: Payment\nEND', 'Noun for an action'); has('START\nIF x THEN\nEND IF\nEND', 'Idle decision'); has('START\nFORK\nA: go\nEND FORK\nEND', 'Lonely fork');
  has('START\nA: go\nEND\nA: run', 'Unreachable'); has('START\nIF x THEN\nA: go\nEND\nEND IF\nB: run', 'Loose end'); has('START\nIF x THEN\nA: go', 'Syntax'); has('START\nEND IF\nEND', 'Syntax'); has('START\ngo there\nEND', 'Syntax');
});
test('loops lead back, and wrong lanes earn half', () => {
  const g = activityGraph(parseActivity('START\nREPEAT\nA: ask\nB: UNTIL complete\nWHILE more DO\nA: work\nEND WHILE\nEND'));
  assert.equal(g.edges.filter(e => e.b.row <= e.a.row).length, 2);
  assert.equal(g.loose.length, 0);
  const S = umlCases['klinik-senja'].activity, r = checkActivity(S.model.replace('Patient: Pay the bill', 'Cashier: Pay the bill'), S);
  assert.ok(r.missing.some(m => m.kind === 'lane') && r.score < 100 && r.score > 85);
});
