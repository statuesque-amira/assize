import test from 'node:test';
import assert from 'node:assert/strict';
import { judge } from '../lib/judge.js';
import { diagnose } from '../lib/diagnose.js';
import { problems } from '../content/problems.js';

const wrap = body => `#include <stdio.h>\nint main(void){${body}}`;
const plain = { stipulations: [] };
const T = [{ stdin: '1\n', out: 'ok' }];

test('verdicts and explanations', { concurrency: 3 }, async t => {
  const cases = [
    ['CE', wrap('printf("ok") return 0;'), /semicolon/],
    ['TLE', wrap('volatile int x=1; while(x); return 0;'), /never finished/],
    ['OLE', wrap('for(;;) printf("xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\\n");'), /flood/],
    ['RE', wrap('int * volatile p = 0; *p = 1; return 0;'), /Segmentation/],
    ['RE', wrap('volatile int z=0; printf("%d", 10/z); return 0;'), /Division/],
    ['RE', '#include <stdio.h>\nint f(volatile int n){ volatile int a[100]; a[0]=n; return f(n+1)+a[0]; }\nint main(void){ printf("%d", f(1)); return 0; }', /Stack overflow/],
    ['PE', wrap('printf("o k"); return 0;'), /spacing/],
    ['WA', wrap('return 0;'), /Silence/],
    ['WA', wrap('printf("Enter n: ok"); return 0;'), /polite/],
    ['AC', wrap('printf("ok  \\n\\n"); return 3;'), null],
  ];
  await Promise.all(cases.map(([verdict, src, why]) => t.test(`${verdict} ${why ?? ''}`, async () => {
    const r = await judge(src, plain, T);
    assert.equal(r.verdict, verdict);
    if (why) assert.ok(diagnose(src, r).some(d => why.test(d.title)), JSON.stringify(diagnose(src, r)));
  })));
});

test('stipulations ignore comments and strings', async () => {
  const p = { stipulations: [{ never: '\\bfor\\b', text: 'no for' }] };
  assert.equal((await judge('/* for */' + wrap('printf("ok"); // for\n return 0;'), p, T)).verdict, 'AC');
  assert.equal((await judge(wrap('for(int i=0;i<1;i++) printf("ok"); return 0;'), p, T)).verdict, 'ST');
});

const wrong = { verdict: 'WA', messages: [], results: [{ verdict: 'WA', stdin: '1', actual: 'x', expected: 'y' }] };
test('a severing semicolon is noticed only where there is one', () => {
  const cut = src => diagnose(wrap(src), wrong).some(d => /severs/.test(d.title));
  for (const s of ['if (a == b); { x(); }', 'for (i = 0; i < n; i++); x();', 'while (f(a) > (b)) ;', 'if (a) x(); if (g(b)); y();']) assert.ok(cut(s), s);
  for (const s of ['if (a == b && b == c) printf("(E)\\n"); else if (a) f(b);', 'for (;;) f(a);', 'do { x(); } while (a);', "while ((c = getchar()) != '\\n');", 'if ((a) && (b)) f(g(c));']) assert.ok(!cut(s), s);
});
test('correct programs draw no remark about their code', () => {
  for (const p of problems) assert.deepEqual(diagnose(p.ref, wrong).map(d => d.title), [], p.id);
});
