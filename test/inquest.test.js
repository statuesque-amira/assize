import test from 'node:test';
import assert from 'node:assert/strict';
import { traces, bugs, inquests } from '../content/inquests.js';
import { testsFor } from '../content/problems.js';
import { compile, runOnce, cleanup, judge } from '../lib/judge.js';
import { shown, instrumented, faultLines, repaired, view, tableOf, sameCell, compareTable, changedLines, markInquest, cleanInquest, blankInquest, modelAnswer, reference } from '../lib/inquest.js';

const output = async src => { const b = await compile(src); try { assert.ok(b.ok, b.raw); return (await runOnce(b, {})).stdout; } finally { await cleanup(b.dir); } };

test('gcc agrees with every trace table and answer', { concurrency: 4 }, async t => {
  await Promise.all(traces.map(p => t.test(p.id, async () => {
    const [first, , last] = p.asks, change = p.asks.find(q => q.swap), src = shown(p.code);
    const rows = [...(await output(instrumented(p.code))).matchAll(/\x01(.*)/g)].map(m => m[1]);
    assert.equal(p.rows, rows.join('\n'));
    assert.ok(tableOf(p).every(r => r.length === p.columns.length));
    assert.equal((await output(src)).trim(), first.answer);
    assert.equal(src.split(change.swap[0]).length, 2, 'the changed text must appear once');
    assert.equal((await output(src.replace(change.swap[0], () => change.swap[1]))).trim(), change.answer);
    assert.notEqual(change.answer, first.answer, 'the change should matter');
    assert.equal(new Set(last.options).size, 4);
  })));
});
test('every bug is real, and its repair works', { concurrency: 4 }, async t => {
  await Promise.all(bugs.map(p => t.test(p.id, async () => {
    const lines = shown(p.code).split('\n').length;
    assert.ok(faultLines(p).length && faultLines(p).every(n => n >= 1 && n <= lines));
    assert.equal(new Set(p.why).size, 4);
    const [broken, r] = await Promise.all([judge(shown(p.code), p, testsFor(p), { stopEarly: true }), markInquest(p, modelAnswer(p))]);
    assert.ok(!['AC', 'CE'].includes(broken.verdict), broken.verdict);
    assert.ok(changedLines(shown(p.code), repaired(p)) <= p.edits);
    assert.deepEqual([r.percent, r.notes, r.failed], [100, [], undefined]); // full marks need every test to pass
  })));
});
test('the page is never sent the answers', () => {
  for (const p of inquests) {
    const v = view(p), text = JSON.stringify(v);
    assert.ok(!/\/\/[@!]/.test(text), p.id);
    for (const k of ['rows', 'fix', 'lines', 'oracle', 'tests']) assert.equal(v[k], undefined);
    v.asks?.forEach(a => assert.deepEqual(Object.keys(a), ['q', 'options']));
  }
  // The right option must not always sit in the same place.
  const spots = [...traces.map(p => view(p).asks[2].options.indexOf(p.asks[2].options[0])), ...bugs.map(p => view(p).why.indexOf(p.why[0]))];
  assert.ok(new Set(spots).size >= 3, spots.join());
});
test('trace marking', () => {
  assert.ok(sameCell(' Ya ', 'yes') && sameCell('FALSE', 'no') && sameCell('5.0', '5') && !sameCell('', '0') && !sameCell('no', 'yes'));
  const want = [['1', '1'], ['2', '3'], ['3', '6'], ['4', '10']], at = rows => compareTable(rows, want);
  assert.equal(at(want).percent, 100);
  // Forgetting one row costs that row only.
  assert.deepEqual([at([want[0], want[2], want[3]]).percent, at([want[0], want[2], want[3]]).missing], [75, 1]);
  assert.deepEqual(at([want[0], ['9', '9'], ...want.slice(1)]).extra, [1]);
  assert.deepEqual(at([want[0], ['', ''], ['2', '4'], want[2], want[3]]).wrong, { 2: [1] }, 'empty rows are ignored but keep their numbers');
  assert.deepEqual([at([]).percent, at([]).missing], [0, 4]);
  for (const p of traces) {
    const good = modelAnswer(p), full = markInquest(p, good);
    assert.deepEqual([full.percent, full.verdict, full.notes], [100, 'AC', []], p.id);
    const slip = structuredClone(good); slip.rows[1][p.columns.length - 1] = '999';
    const r = markInquest(p, slip);
    assert.ok(r.percent < 100 && r.percent > 70 && r.verdict === 'WA', `${p.id} ${r.percent}`);
    assert.deepEqual(r.wrong, { 1: [p.columns.length - 1] });
    assert.ok(!r.notes.join().includes(tableOf(p)[1].at(-1) + '.'), 'a note gives the answer away');
  }
});
test('bug marking', async () => {
  const p = bugs.find(b => b.id === 'b-champion'), good = modelAnswer(p);
  const mark = o => markInquest(p, cleanInquest(p, { ...good, ...o }));
  const [lazy, large, broken, still] = await Promise.all([mark({ code: shown(p.code) }), mark({ code: good.code.replace('int n, t[100];', 'int n;\n    int t[100];') }), mark({ code: 'int main( {' }), mark({ code: good.code.replace('t[0]', '5'), line: '1', why: p.why[1] })]);
  assert.deepEqual([lazy, large, broken, still].map(r => r.percent), [50, 75, 50, 0]);
  assert.ok(still.failed.expected && broken.raw);
  assert.equal(changedLines('a\nb\nc', 'a\n  b\nc'), 0);
  assert.equal(changedLines('a\nb\nc', 'a\nx\nb\nc'), 1);
});
test('malformed and blank answers', async () => {
  for (const p of inquests) for (const v of [undefined, null, 3, [], {}, { rows: 'x', asks: 5 }, { rows: [null, [1, 2]], asks: [{}] }, { line: {}, code: 4 }]) {
    const a = cleanInquest(p, v);
    assert.ok(blankInquest(p, a), p.id);
    assert.equal((await markInquest(p, a)).percent, 0);
  }
  for (const p of inquests) { assert.ok(!blankInquest(p, modelAnswer(p))); assert.ok(reference(p).length > 60); }
});

// Repairs a student might plausibly try that do not really cure the fault.
const quackery = {
  'b-trespasser': [['i < n; i++)\n        printf', 'i <= n; i++)\n        printf'], ['i < n; i++)\n        printf', 'i < 3; i++)\n        printf'], ['i < n; i++)\n        printf', 'i < n - 2; i++)\n        printf']],
  'b-decree': [['member = 1)', 'member = 0)'], ['member = 1)', 'member != 1)']],
  'b-pennies': [['sum / n', '(double)(sum / n)'], ['sum / n', 'sum / 2.0'], ['%.2f', '%.1f']],
  'b-canteen': [['price = 22000;', 'break; price = 22000;'], ['case 3:', 'break; case 3: break;']],
  'b-ledger': [['int total = 0;', 'int total;'], ['total += x;', 'total = x;']],
  'b-password': [['"sesame"))', '"sesame") == 1)'], ['"sesame"))', '"sesame") >= 0)'], ['"sesame"))', '"sesame") <= 0)'], ['strcmp(word, "sesame")', '!strncmp(word, "sesame", 6)'], ['strcmp(word, "sesame")', 'word == "sesame"']],
  'b-champion': [['max = 0', 'max = -10'], ['max = 0', 'max = -99'], ['max = 0', 'max = 100'], ['t[i] > max', 't[i] < max']],
  'b-librarian': [['low <= high', 'low < high'], ['low = mid;', 'low = mid + 2;'], ['low = mid;', 'break;'], ['high = mid - 1;', 'high = mid;']],
};
test('false cures are refused', { concurrency: 4 }, async t => {
  assert.deepEqual(Object.keys(quackery).sort(), bugs.map(b => b.id).sort());
  await Promise.all(bugs.map(p => t.test(p.id, async () => {
    for (const [a, b] of quackery[p.id]) {
      const src = shown(p.code);
      assert.ok(src.includes(a), a);
      const r = await judge(src.replace(a, () => b), p, testsFor(p), { stopEarly: true });
      assert.ok(!['AC', 'CE'].includes(r.verdict), `${a} -> ${b}: ${r.verdict}`);
    }
  })));
});
