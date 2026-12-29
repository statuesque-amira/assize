// Turns gcc messages, crashes and wrong answers into explained findings.
import { bareCode } from './judge.js';

const compileRules = [
  [/expected ['‘"]?;/, 'The missing semicolon', 'A sentence without its full stop: {{personification|the compiler holds its breath, waiting for an ending}}. The omission usually [[precedes|precede]] the line that is blamed.', 'Add a `;`. Look at the end of the line before the one reported.'],
  [/expected declaration or statement at end of input/, 'The unclosed brace', '{{metaphor|A door was opened and nobody shut it.}} The compiler reached the last line still [[bereft]] of a closing brace.', 'You have one `{` more than `}`. Check each block, starting from the last function.'],
  [/undeclared/, 'An unknown name', 'You speak of someone never introduced. {{irony|To the compiler, even a familiar face is a stranger until declared.}}', 'Declare the variable before using it, and check the spelling and capital letters. For a library name, check the `#include`.'],
  [/implicit declaration of function/, 'An unannounced function', 'This function arrives [[unheralded]]. Its header, or its own prototype, should have made the introduction.', 'Add the right header (`string.h`, `ctype.h`, `stdlib.h`…), fix the spelling, or define your function above `main`.'],
  [/format .* expects argument/, 'Format and variable disagree', 'The format string promises one type while the variable delivers another. {{simile|It is like reading a clock with a ruler}}: an answer appears, but it is [[specious]].', 'Match them: `%d` int, `%f` float, `%lf` for reading a double, `%c` char, `%s` string. In scanf, numbers need `&`.'],
  [/suggest parentheses around assignment/, 'One equals sign too few', '{{antithesis|One equals sign commands; two equals signs ask.}} Yours has issued a decree where a question was [[requisite]].', 'Use `==` to compare. `=` changes the variable.'],
  [/is used uninitialized|may be used uninitialized/, 'A value from nowhere', 'The variable holds whatever memory left behind: {{metaphor|a rented room still full of the last tenant’s belongings}}. The result is [[capricious]].', 'Give the variable a starting value, for example `int sum = 0;`.'],
  [/control reaches end of non-void/, 'A promise unkept', 'The function vowed to return a value and then fell silent. Such [[reticence]] leaves its caller holding rubbish.', 'Make sure every path through the function reaches a `return`.'],
  [/unused variable|set but not used/, 'An idle variable', 'It was hired and never given work. Harmless, but [[superfluous]].', 'Remove it, or check whether you meant to use it.'],
  [/stray .* in program/, 'A smuggled character', 'Curly quotes, perhaps [[clandestine]] passengers from a document or chat, have slipped into the code.', 'Retype the quotes and dashes on that line yourself.'],
  [/array subscript|out of bounds|stringop-overflow|writing .* bytes? into/, 'Beyond the last element', 'You reach past the end of the array, where {{metaphor|the shelf stops but the hand keeps going}}. Such [[transgressions|transgression]] go unpunished only by luck.', 'An array of size n has positions 0 to n − 1. Leave one extra char in strings for `\\0`.'],
  [/unknown type name|expected .* before/, 'Broken grammar', 'The compiler lost the thread of your sentence here. The true fault may be [[antecedent]]: one line earlier.', 'Check this line and the one above for a missing `;`, `)`, `{` or a misspelled type.'],
];

const crashes = {
  segfault: ['Segmentation fault', 'The program touched memory it did not own, and Windows, {{simile|like a museum guard}}, removed it [[summarily]].', 'Common causes: a missing `&` in scanf, an index outside the array, or using a file pointer that is `NULL`.'],
  stack: ['Stack overflow', '{{metaphor|Each call placed another plate on the pile}}, until the pile [[succumbed|succumb]].', 'Check that the recursion has a base case and that every call moves towards it. A very large local array can also do this.'],
  divzero: ['Division by zero', 'You asked how many nothings fit into something. Mathematics offers no answer, and the processor is equally [[laconic]].', 'Check the divisor before using `/` or `%`.'],
  heap: ['Damaged memory', 'Something was written past the end of an allocated block. The harm was done earlier; {{irony|only the bill arrives now}}. A [[belated]] crash indeed.', 'Check the size given to malloc and every index written into it.'],
  smash: ['Damaged stack', 'A local array [[overflowed|overflow]] its banks and drowned its neighbours.', 'Check loop limits and the size of char arrays. Strings need one extra place for `\\0`.'],
  crash: ['Abnormal end', 'The program ended [[abruptly]], without explaining itself.', 'Print a few values along the way to find the last line that ran.'],
};

// True when a semicolon directly follows the condition of an if, for or while. The brackets are matched one by one,
// because "if (a) f(b);" is innocent. "} while (…);" and a loop that only discards input are intentional.
function severed(code) {
  for (const m of code.matchAll(/(\}\s*)?\b(if|while|for)\s*\(/g)) {
    const from = m.index + m[0].length;
    let i = from, depth = 1;
    for (; i < code.length && depth; i++) depth += code[i] === '(' ? 1 : code[i] === ')' ? -1 : 0;
    if (depth || !/^\s*;/.test(code.slice(i))) continue;
    if (m[2] === 'while' && (m[1] || /\b(f?getc|getchar|f?scanf|fgets)\b/.test(code.slice(from, i)))) continue;
    return true;
  }
  return false;
}

export function diagnose(source, report) {
  const out = [];
  const add = (level, title, prose, plain, line) => { if (!out.some(o => o.title === title && o.line === line)) out.push({ level, title, prose, plain, line }); };
  const errors = (report.messages ?? []).filter(m => m.kind === 'error'), warnings = (report.messages ?? []).filter(m => m.kind === 'warning');
  for (const m of [...errors.slice(0, 3), ...(report.verdict === 'CE' ? [] : warnings.slice(0, 5))]) {
    const r = compileRules.find(([re]) => re.test(m.text));
    if (r) add(m.kind, r[1], r[2], r[3], m.line);
    else add(m.kind, m.kind === 'error' ? 'The compiler objects' : 'The compiler is wary', 'The original message is quoted verbatim below.', '`' + m.text.replace(/`/g, "'") + '`', m.line);
  }
  const code = bareCode(source), bad = (report.results ?? []).find(r => r.verdict !== 'AC');
  const lineOf = re => { const i = source.search(re); return i < 0 ? undefined : source.slice(0, i).split('\n').length; };
  if (bad?.verdict === 'RE') { const c = crashes[bad.crash] ?? crashes.crash; add('error', c[0], c[1], c[2]); }
  if (bad?.verdict === 'TLE') add('error', 'It never finished', 'The program ran on, [[oblivious]] to the clock. {{metaphor|Some loop in there is a snake with its tail in its mouth.}}', 'Check that each loop changes the variable in its condition. It may also be waiting for input that never comes, or be too slow.');
  if (bad?.verdict === 'OLE') add('error', 'A flood of output', '{{hyperbole|The program would gladly print until the oceans dried.}} Its verbosity was [[curtailed|curtail]].', 'A loop that prints never stops. Check its condition.');
  if (bad?.verdict === 'PE') add('warning', 'Right words, wrong spacing', 'The content is [[impeccable]]; the layout is not. {{simile|It is like a fine speech delivered with the pauses in the wrong places.}}', 'Compare spaces and line breaks with the expected output exactly.');
  if (bad?.verdict === 'WA') {
    if (!bad.actual.trim() && bad.expected.trim()) add('error', 'Silence', 'The court awaited testimony and heard nothing. {{personification|An empty screen pleads neither guilty nor innocent.}} The omission is [[glaring]].', 'The program printed nothing. Check that it reaches a printf.');
    else if (/^\s*(input|enter|masukkan|please|type)\b/i.test(bad.actual) || /\b(input|enter|masukkan)\b[^\n]*:/i.test(bad.actual)) add('error', 'The program is too polite', 'Prompts such as “Enter n:” are courteous to people but [[extraneous]] to a judge, who reads every character as part of your answer.', 'Remove prompts. Print only what the task asks for.');
    if (/%\d*s/.test(source) && /\bscanf\b/.test(code) && (bad.stdin ?? '').split('\n').some(l => /[a-z] +[a-z]/i.test(l) && !/^\S+ \S+$/.test(l))) add('warning', 'A name cut short', '`%s` stops at the first space, so a full name arrives [[truncated|truncate]]. {{metaphor|You asked for a sentence and received its first word.}}', 'Use `scanf(" %[^\\n]", text)` to read until the end of the line.', lineOf(/%\d*s/));
  }
  if (/\bgets\s*\(/.test(code)) add('warning', 'gets is dangerous', 'It reads without any limit: {{metaphor|a guest who does not know when to leave}}. C itself [[repudiated|repudiate]] it in 2011.', 'Use `fgets(s, sizeof s, stdin)`.', lineOf(/\bgets\s*\(/));
  if (/while\s*\(\s*!\s*feof/.test(code) && report.verdict !== 'AC') add('warning', 'feof speaks too late', 'It reports the end only after a read has failed, so the last record appears twice: a [[spurious]] echo.', 'Loop on the read itself: `while (fscanf(…) == 3)`.', lineOf(/while\s*\(\s*!\s*feof/));
  if (/\bfopen\s*\(/.test(code) && !/NULL|!\s*\w+/.test(code)) add('warning', 'An unchecked door', 'You open a file and never ask whether it opened. Such optimism is [[imprudent]].', 'After fopen: `if (fp == NULL) { … }`.', lineOf(/\bfopen\s*\(/));
  if (severed(code) && report.verdict !== 'AC') add('warning', 'A semicolon that severs', 'A semicolon straight after `if (…)` or `for (…)` ends the statement there, and the block below stands alone, [[estranged]] from its condition.', 'Remove the `;` after the closing parenthesis, unless you want an empty loop.');
  return out;
}

export const allDiagnosisProse = [...compileRules.map(r => r[2]), ...Object.values(crashes).map(c => c[1])];
