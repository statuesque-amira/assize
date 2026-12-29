import test from 'node:test';
import assert from 'node:assert/strict';
import { problems, testsFor } from '../content/problems.js';
import { judge } from '../lib/judge.js';

test('problems', { concurrency: 5 }, async t => {
  await Promise.all(problems.map(p => t.test(p.id, async () => {
    const tests = testsFor(p);
    const good = await judge(p.ref, p, tests);
    assert.equal(good.verdict, 'AC', JSON.stringify(good.results.find(r => r.verdict !== 'AC') ?? good.breaches ?? good.raw));
    assert.deepEqual(good.messages, [], 'reference has warnings');
    for (const m of p.mutants) {
      const swaps = Array.isArray(m[0]) ? m : [m];
      let src = p.ref;
      for (const [a, b] of swaps) { assert.ok(src.includes(a), `mutant text not found: ${a}`); src = src.replace(a, () => b); }
      const bad = await judge(src, p, tests, { stopEarly: true });
      assert.notEqual(bad.verdict, 'AC', `survived: ${swaps[0][0]} -> ${swaps[0][1]}`);
      assert.notEqual(bad.verdict, 'CE', `mutant does not compile: ${swaps[0][0]}`);
    }
  })));
});

