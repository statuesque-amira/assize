// Each problem has a C reference and a separate JavaScript oracle. The tests make the two agree,
// and make sure every "mutant" (a plausible mistake) is caught.
// Markup in prose: [[shown|lemma]] marks a Lexicon word, {{device|text}} marks a literary device.
const C = String.raw;
const T = s => s.trim().split(/\s+/);
const N = s => T(s).map(Number);
const list = (...a) => a;

export const problems = [
{
  id: 'bakers-remainder', title: "The Baker's Remainder", topic: 'Operators', level: 1,
  story: 'Each dawn a [[frugal]] baker packs loaves into crates and carries the [[residual]] few home. {{personification|The leftover loaves sulk on the counter, waiting to be counted.}}',
  task: 'Given the number of loaves and the capacity of one crate, print how many crates are completely filled and how many loaves are left.',
  input: 'Two integers `n` and `k`.', output: 'One line: `Full crates: X, left over: Y`', limits: '0 ≤ n ≤ 1000000, 1 ≤ k ≤ 1000',
  hints: ['How does C divide one integer by another? What happens to the fraction?', 'One operator gives the quotient, a neighbouring one gives what the division leaves behind.', 'Use `n / k` for the crates and `n % k` for the leftovers.'],
  exegesis: { prose: 'Integer division is a [[austere]] accountant: {{metaphor|it keeps the whole coins and sweeps the pennies off the table}}. Those pennies are not lost, merely [[relegated|relegate]] to a second operator. {{antithesis|Division tells you what was completed; modulo tells you what was left undone.}} The two are [[complementary]], and together they can always reconstruct the original number.',
    plain: '`/` between two ints drops the fraction. `%` gives the remainder. Always: n == (n / k) * k + n % k.' },
  ref: C`#include <stdio.h>
int main(void) {
    int n, k;
    scanf("%d %d", &n, &k);
    printf("Full crates: %d, left over: %d\n", n / k, n % k);
    return 0;
}`,
  oracle: s => { const [n, k] = N(s); return `Full crates: ${Math.floor(n / k)}, left over: ${n - k * Math.floor(n / k)}`; },
  tests: list('17 5', '20 5', '0 7', '3 10', '1000000 999', '9 1'), mutants: [['n % k', 'n - k']],
},
{
  id: 'mercurial-thermometer', title: 'The Mercurial Thermometer', topic: 'Operators', level: 1,
  story: 'A traveller finds foreign weather reports [[inscrutable]]. {{simile|Fahrenheit reads to her like a letter in a forgotten alphabet.}} Build the [[succinct]] translator she needs.',
  task: 'Convert a temperature from Celsius to Fahrenheit using F = C × 9 / 5 + 32.', input: 'One real number `c`.', output: 'The result with exactly two decimals, followed by ` F`.', limits: '-500 ≤ c ≤ 5000',
  hints: ['What is `9 / 5` in C when both numbers are integers?', 'Make at least one side of the division a real number.', 'Read a `double` with `%lf`, compute `c * 9 / 5 + 32`, and print it with `%.2f`.'],
  exegesis: { prose: 'Here lurks an [[insidious]] error, for it compiles without complaint. Write `9 / 5` alone and C, {{personification|deaf to your intentions}}, answers 1. {{paradox|The program runs perfectly and is perfectly wrong.}} Let one operand be real and the calculation regains its [[precision]]; order, too, is [[pivotal]], since `c * 9 / 5` begins with a real number and stays real to the end.',
    plain: '`9 / 5` is 1 because both are ints. `c * 9 / 5` works because c is a double, so every step is done in doubles. Use %lf to read a double.' },
  ref: C`#include <stdio.h>
int main(void) {
    double c;
    scanf("%lf", &c);
    printf("%.2f F\n", c * 9 / 5 + 32);
    return 0;
}`,
  oracle: s => (N(s)[0] * 1.8 + 32).toFixed(2) + ' F', tests: list('25', '0', '-40', '36.6', '100', '-273.25'), mutants: [['c * 9 / 5', 'c * (9 / 5)']],
},
{
  id: 'ferry-fare', title: 'The Discerning Ferryman', topic: 'Selection', level: 1,
  story: 'A [[discerning]] ferryman charges by age and by occupation. {{hyperbole|He has argued with ten thousand passengers and lost to none}}, because his rules are [[unequivocal]].',
  task: 'Print the fare. Under 5 years: 0. Age 5 to 17: 8000. Age 60 or more: 10000. Everyone else pays 20000, or 12000 if they are a student.', input: 'An integer `age` and a character: `Y` if the passenger is a student, otherwise `N`.', output: 'One line: `Fare: X`', limits: '0 ≤ age ≤ 120',
  hints: ['List the ages where the price changes: 5, 18 and 60. Test exactly those.', 'If you check the ranges in order, each `else if` already knows the earlier ones failed.', 'Read the character with `" %c"`. The leading space skips the blank before it.'],
  exegesis: { prose: 'A chain of `else if` is {{metaphor|a corridor of doors, where opening one locks all the rest}}. Because each test inherits the failure of its [[predecessor]], you need not repeat yourself; [[redundant]] conditions are where contradictions breed. Be [[meticulous]] at the edges. {{anaphora|Test the number before the boundary, test the boundary, test the number after.}}',
    plain: 'Only the first true branch runs, so order the conditions and avoid repeating them. Most mistakes are at boundaries, so test 4, 5, 17, 18, 59 and 60.' },
  ref: C`#include <stdio.h>
int main(void) {
    int age, fare;
    char student;
    scanf("%d %c", &age, &student);
    if (age < 5) fare = 0;
    else if (age <= 17) fare = 8000;
    else if (age >= 60) fare = 10000;
    else if (student == 'Y') fare = 12000;
    else fare = 20000;
    printf("Fare: %d\n", fare);
    return 0;
}`,
  oracle: s => { const [a, y] = T(s), n = +a; return 'Fare: ' + (n < 5 ? 0 : n < 18 ? 8000 : n > 59 ? 10000 : y === 'Y' ? 12000 : 20000); },
  tests: list('20 Y', '4 N', '5 N', '17 Y', '18 N', '18 Y', '59 N', '60 Y', '0 N'), mutants: [['age <= 17', 'age < 17'], ['age >= 60', 'age > 60']],
},
{
  id: 'candid-triangle', title: 'The Candid Triangle', topic: 'Selection', level: 2,
  story: 'Three sticks claim to form a triangle. {{irony|Naturally, the most confident trio cannot even touch at the corners.}} [[Scrutinise|scrutinise]] the claim before you [[bestow]] a name.',
  task: 'Classify three side lengths. If the sum of any two sides is not greater than the third, print `Impossible`. Otherwise print `Equilateral`, `Isosceles` or `Scalene`.', input: 'Three integers.', output: 'One word.', limits: '0 ≤ each side ≤ 100000',
  hints: ['Which check must come first: validity or the name?', 'Three pairs need checking for validity, not one.', 'After validity: all equal, then any pair equal, then everything else.'],
  exegesis: { prose: 'Validation is the [[prerequisite]] of classification. {{antithesis|To name before you check is haste; to check before you name is craft.}} Three zeros are all equal, yet they enclose nothing, and a [[credulous]] program would [[erroneously]] call them equilateral. {{metaphor|Let the guard stand at the gate, not in the garden.}}',
    plain: 'Check that the triangle is valid first. Otherwise 0 0 0 or 5 5 20 gets a name it should not have. Then check the most specific case (all equal) before the looser one (two equal).' },
  ref: C`#include <stdio.h>
int main(void) {
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    if (a + b <= c || a + c <= b || b + c <= a) printf("Impossible\n");
    else if (a == b && b == c) printf("Equilateral\n");
    else if (a == b || b == c || a == c) printf("Isosceles\n");
    else printf("Scalene\n");
    return 0;
}`,
  oracle: s => { const v = N(s).sort((x, y) => x - y); return v[0] + v[1] <= v[2] ? 'Impossible' : ['', 'Equilateral', 'Isosceles', 'Scalene'][new Set(v).size]; },
  tests: list('3 4 5', '5 5 5', '5 5 8', '8 5 5', '5 8 5', '0 0 0', '1 2 3', '9 2 3', '2 9 3', '5 5 20'), mutants: [['a + b <= c ||', 'a + b < c ||'], [' || a == c', '']],
},
{
  id: 'digits-in-retrograde', title: 'Digits in Retrograde', topic: 'Loops', level: 2,
  story: 'An [[eccentric]] archivist files every number backwards and totals its digits. {{alliteration|Dutifully, daily, digit by digit}}, she dismantles them.',
  task: 'Print the digits of a non-negative integer in reverse order (keep zeros), then the sum of its digits.', input: 'One integer `n`.', output: 'Two lines: `Reversed: R` and `Sum: S`', limits: '0 ≤ n ≤ 2000000000',
  hints: ['`n % 10` gives the last digit. What removes it?', 'Print each digit as you peel it, instead of building a new number. That keeps the zeros.', 'If n is 0, a `while (n > 0)` loop never runs. Would `do … while` help?'],
  exegesis: { prose: 'The loop is {{metaphor|a slow peeling of an onion from its outermost skin}}: `% 10` reads the last digit and `/ 10` [[discards|discard]] it. Yet zero is the [[quintessential]] edge case. {{irony|The smallest input defeats the grandest loop}}, for `while (n > 0)` glances at it and leaves. A `do … while` is less [[presumptuous]]: it acts once, and only then asks whether to continue.',
    plain: 'Take the last digit with n % 10, remove it with n / 10, repeat. Use do-while so that n = 0 still prints one digit.' },
  ref: C`#include <stdio.h>
int main(void) {
    int n, sum = 0;
    scanf("%d", &n);
    printf("Reversed: ");
    do {
        printf("%d", n % 10);
        sum += n % 10;
        n /= 10;
    } while (n > 0);
    printf("\nSum: %d\n", sum);
    return 0;
}`,
  oracle: s => { const d = [...T(s)[0]]; return `Reversed: ${[...d].reverse().join('')}\nSum: ${d.reduce((a, x) => a + +x, 0)}`; },
  tests: list('1204', '0', '100', '7', '2000000000', '1999999999'), mutants: [[['do {', 'while (n > 0) {'], ['} while (n > 0);', '}']], ['sum += n % 10', 'sum += n']],
},
{
  id: 'ziggurat', title: 'The Ziggurat', topic: 'Loops', level: 2,
  story: '{{simile|The temple climbs like a staircase built for giants.}} Its architects demand [[symmetry]], and they are not [[lenient]] about stray stones.',
  task: 'Print a centred pyramid of `n` rows. Row i has 2i − 1 characters. Odd rows use `#`, even rows use `*`.', input: 'One integer `n`.', output: 'n lines. Put spaces before the characters, none are needed after.', limits: '1 ≤ n ≤ 40',
  hints: ['For row i, how many spaces come first? Write out n = 4 by hand.', 'One outer loop for rows, two inner loops: spaces, then characters.', 'Row i has n − i spaces and 2i − 1 characters. Choose the symbol with `i % 2`.'],
  exegesis: { prose: 'Nested loops keep a strict [[hierarchy]]: {{metaphor|the outer loop is the hour hand, the inner loop the minute hand}}. For every single step of the first, the second completes its whole journey. Do not guess the formula; [[deduce]] it from a small table. {{anaphora|Count the spaces, count the stones, count the rows}}, and the pattern becomes [[manifest]].',
    plain: 'Write a small table of row number, spaces and symbols, then read the formulas from it: spaces = n - i, symbols = 2i - 1.' },
  ref: C`#include <stdio.h>
int main(void) {
    int n;
    scanf("%d", &n);
    for (int i = 1; i <= n; i++) {
        for (int s = 0; s < n - i; s++) printf(" ");
        for (int j = 0; j < 2 * i - 1; j++) printf("%c", i % 2 ? '#' : '*');
        printf("\n");
    }
    return 0;
}`,
  oracle: s => Array.from({ length: +s }, (_, i) => ' '.repeat(+s - i - 1) + '#*'[i % 2].repeat(2 * i + 1)).join('\n'),
  tests: list('4', '1', '2', '7', '40'), mutants: [['2 * i - 1', '2 * i'], ["'#' : '*'", "'*' : '#'"]],
},
{
  id: 'perennial-runner-up', title: 'The Perennial Runner-Up', topic: 'Arrays', level: 2,
  story: '{{irony|History remembers the winner and misplaces the name of whoever stood beside them.}} [[Rectify|rectify]] this injustice: find the [[perennial]] second.',
  task: 'Find the second largest distinct value. If every value is the same, print `None`.', input: 'An integer `n`, then `n` integers.', output: 'The value, or `None`.', limits: '1 ≤ n ≤ 1000, values fit in an int and may be negative',
  hints: ['If the list is 9 9 4, the answer is 4, not 9.', 'Starting your maximum at 0 fails when all the numbers are negative.', 'First find the maximum. Then find the largest value that is not equal to it, using a flag to know whether you found one.'],
  exegesis: { prose: 'Starting `max` at zero is a [[tacit]] assumption that no number is negative, and {{personification|unspoken assumptions wait patiently for the worst moment}}. Begin with an element the array truly holds. A separate flag then removes all [[ambiguity]]: {{antithesis|the flag says whether an answer exists; the variable says what it is.}} Never ask one variable to [[convey]] both.',
    plain: 'Start max from the first element, not 0. Use a found flag for the second value, because any int could be a real answer.' },
  ref: C`#include <stdio.h>
int main(void) {
    int n, a[1000];
    scanf("%d", &n);
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    int max = a[0], second = 0, found = 0;
    for (int i = 1; i < n; i++) if (a[i] > max) max = a[i];
    for (int i = 0; i < n; i++) {
        if (a[i] == max) continue;
        if (!found || a[i] > second) { second = a[i]; found = 1; }
    }
    if (found) printf("%d\n", second);
    else printf("None\n");
    return 0;
}`,
  oracle: s => { const u = [...new Set(N(s).slice(1))].sort((a, b) => b - a); return u.length > 1 ? String(u[1]) : 'None'; },
  tests: list('5\n3 9 4 9 7', '3\n5 5 5', '1\n8', '4\n-5 -2 -9 -2', '3\n9 9 4', '2\n0 -1', '6\n1 2 3 4 5 6', '4\n-2147483648 -2147483648 2147483647 2147483647'), mutants: [['max = a[0]', 'max = 0'], ['!found || ', '']],
},
{
  id: 'loom', title: 'The Loom', topic: 'Arrays', level: 2,
  story: 'A weaver turns her cloth so that rows become columns. {{metaphor|The matrix is fabric; the indices are thread.}} The [[transposition]] must be exact.',
  task: 'Print the transpose of an r × c matrix, then the largest row sum of the original matrix.', input: 'Integers `r` and `c`, then r rows of c integers.', output: 'c lines of r numbers separated by one space, then `Largest row sum: X`', limits: '1 ≤ r, c ≤ 50, |value| ≤ 1000',
  hints: ['The output has c rows and r columns. Which loop goes outside?', 'You can print `a[i][j]` with j in the outer loop. No second array is needed.', 'Row sums may all be negative, so begin with the sum of row 0.'],
  exegesis: { prose: 'To transpose is not to move the data but to change the order of the visit. {{chiasmus|Rows become columns, and columns become rows}}, merely because the loops trade places. The cells themselves stay [[immutable]]. {{metaphor|The map is unaltered; only the itinerary has changed.}} A rectangular case, never a square one, will [[expose]] confused indices.',
    plain: 'Swap the two loops and keep a[i][j] the same. Test with r different from c, because a square matrix hides index mistakes.' },
  ref: C`#include <stdio.h>
int main(void) {
    int r, c, a[50][50], best = 0;
    scanf("%d %d", &r, &c);
    for (int i = 0; i < r; i++) {
        int sum = 0;
        for (int j = 0; j < c; j++) { scanf("%d", &a[i][j]); sum += a[i][j]; }
        if (i == 0 || sum > best) best = sum;
    }
    for (int j = 0; j < c; j++) {
        for (int i = 0; i < r; i++) printf("%s%d", i ? " " : "", a[i][j]);
        printf("\n");
    }
    printf("Largest row sum: %d\n", best);
    return 0;
}`,
  oracle: s => { const [r, c, ...v] = N(s); const m = Array.from({ length: r }, (_, i) => v.slice(i * c, i * c + c)); return [...m[0].map((_, j) => m.map(q => q[j]).join(' ')), 'Largest row sum: ' + Math.max(...m.map(q => q.reduce((a, b) => a + b)))].join('\n'); },
  tests: list('2 3\n1 2 3\n4 5 6', '1 1\n-7', '3 1\n-1\n-5\n-3', '1 4\n4 3 2 1', '3 3\n1 0 0\n0 9 0\n0 0 2'), mutants: [['i == 0 || ', ''], ['a[i][j]);\n        printf', 'a[j][i]);\n        printf']],
},
{
  id: 'garrulous-line', title: 'The Garrulous Line', topic: 'Strings', level: 2,
  story: 'A [[garrulous]] guest never speaks one word when nine will do. {{hyperbole|His greeting alone could outlast the winter.}} Record the whole [[utterance]], spaces and all.',
  task: 'Read one full line. Print it with the case of every letter swapped, then print how many words it contains. Words are separated by one or more spaces.', input: 'One line of text.', output: 'The swapped line, then `Words: X`', limits: '1 to 200 characters',
  hints: ['`scanf("%s")` stops at the first space. What reads a whole line?', 'Use `fgets(line, sizeof line, stdin)`, then remove the newline at the end.', 'A word begins where a non-space character follows a space or the start of the line.'],
  exegesis: { prose: '`%s` is an [[impatient]] listener: {{personification|it leaves the conversation at the first pause}}. `fgets` hears the sentence through, yet it [[retains|retain]] the final newline, and you must remove it. As for words, do not count the spaces, which may [[proliferate]] without meaning. {{antithesis|Count not the silences but the moments when silence ends.}}',
    plain: '%s stops at a space; fgets or scanf(" %[^\\n]") reads the full line. Count word starts, not spaces, so double spaces do not break the count.' },
  ref: C`#include <stdio.h>
#include <string.h>
#include <ctype.h>
int main(void) {
    char s[256];
    int words = 0;
    if (!fgets(s, sizeof s, stdin)) return 0;
    s[strcspn(s, "\r\n")] = '\0';
    for (int i = 0; s[i]; i++) {
        if (s[i] != ' ' && (i == 0 || s[i - 1] == ' ')) words++;
        if (isupper((unsigned char)s[i])) s[i] = tolower((unsigned char)s[i]);
        else s[i] = toupper((unsigned char)s[i]);
    }
    printf("%s\nWords: %d\n", s, words);
    return 0;
}`,
  oracle: s => { const l = s.split('\n')[0]; return [...l].map(c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('') + '\nWords: ' + l.split(' ').filter(Boolean).length; },
  tests: list('Hello wide World', 'one', 'two  gaps   here', 'C99 & c17!', 'A b C d E f'), mutants: [["(i == 0 || s[i - 1] == ' ')", "(i == 0 || s[i - 1] == ' ' || s[i + 1] == ' ')"], ['!fgets(s, sizeof s, stdin)', 'scanf("%255s", s) != 1']],
},
{
  id: 'mirror-sentence', title: 'The Mirror Sentence', topic: 'Strings', level: 3,
  story: 'Some sentences are [[reciprocal]]: they read the same from either end. {{simile|Like a corridor of mirrors, each half answers the other.}}',
  task: 'Decide whether a line is a palindrome when you ignore case and everything that is not a letter or digit.', input: 'One line of text containing at least one letter or digit.', output: '`Palindrome` or `Ordinary`', limits: '1 to 300 characters',
  hints: ['Use two positions, one from each end, moving towards each other.', 'Before comparing, skip any character that is not a letter or digit.', '`isalnum` and `tolower` from `ctype.h` do the filtering and the case.'],
  exegesis: { prose: 'Two indices approach from opposite ends, {{simile|like duellists pacing inward}}, and each ignores the [[superfluous]] marks in its path. They need no copy of the string, which makes the method [[parsimonious]] with memory. One mismatch is [[conclusive]]. {{epigram|A thousand agreements merely suggest; a single quarrel proves.}}',
    plain: 'Two pointers: skip characters that do not count, compare in lower case, stop at the first difference. No extra array is needed.' },
  ref: C`#include <stdio.h>
#include <string.h>
#include <ctype.h>
int main(void) {
    char s[400];
    if (!fgets(s, sizeof s, stdin)) return 0;
    int i = 0, j = (int)strlen(s) - 1, ok = 1;
    while (i < j) {
        if (!isalnum((unsigned char)s[i])) i++;
        else if (!isalnum((unsigned char)s[j])) j--;
        else if (tolower((unsigned char)s[i]) != tolower((unsigned char)s[j])) { ok = 0; break; }
        else { i++; j--; }
    }
    printf("%s\n", ok ? "Palindrome" : "Ordinary");
    return 0;
}`,
  oracle: s => { const t = s.toLowerCase().replace(/[^a-z0-9]/g, ''); return t === [...t].reverse().join('') ? 'Palindrome' : 'Ordinary'; },
  tests: list('Never odd or even', 'Hello', 'A man, a plan, a canal: Panama!', 'x', '1a2', '12 21', 'ab', '...a...'), mutants: [['tolower((unsigned char)s[i]) != tolower((unsigned char)s[j])', 's[i] != s[j]']],
},
{
  id: 'emissaries', title: 'The Two Emissaries', topic: 'Functions & pointers', level: 2,
  story: 'A function may return only one value, which is a cruel [[constraint]] for a kingdom that needs two. {{metaphor|Send pointers: ambassadors who carry not the gift but the address of the house.}}',
  task: 'Write a function `void range(int a[], int n, int *min, int *max)` that delivers both answers through pointers. Print them and their difference.', input: 'An integer `n`, then `n` integers.', output: 'One line: `Min: A, Max: B, Range: C`', limits: '1 ≤ n ≤ 1000, |value| ≤ 1000000',
  stipulations: [{ must: 'void\\s+range\\s*\\([^)]*\\*[^)]*\\*[^)]*\\)', text: 'Define `void range(…)` with two pointer parameters.' }],
  hints: ['Inside the function, `min` is an address. What do you write to reach the value there?', 'Set `*min` and `*max` to `a[0]` first, then loop.', 'Call it as `range(a, n, &lo, &hi);`'],
  exegesis: { prose: 'C passes arguments by value, so a function receives {{metaphor|a photograph of your variable}}, and scribbling on the photograph leaves the sitter [[unscathed]]. An address is different: it grants [[access]] to the original. {{chiasmus|The ampersand asks a variable for its address; the asterisk asks an address for its variable.}} The two symbols are [[reciprocal]], and confusion between them is [[ubiquitous]] among beginners.',
    plain: '&x means "address of x". *p means "the value at address p". Pass &lo so the function can change lo itself instead of a copy.' },
  ref: C`#include <stdio.h>
void range(int a[], int n, int *min, int *max) {
    *min = *max = a[0];
    for (int i = 1; i < n; i++) {
        if (a[i] < *min) *min = a[i];
        if (a[i] > *max) *max = a[i];
    }
}
int main(void) {
    int n, a[1000], lo, hi;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    range(a, n, &lo, &hi);
    printf("Min: %d, Max: %d, Range: %d\n", lo, hi, hi - lo);
    return 0;
}`,
  oracle: s => { const v = N(s).slice(1), a = Math.min(...v), b = Math.max(...v); return `Min: ${a}, Max: ${b}, Range: ${b - a}`; },
  tests: list('4\n3 8 -2 5', '1\n7', '3\n-4 -9 -1', '5\n1 2 3 4 5', '5\n5 4 3 2 1'), mutants: [['*min = *max = a[0]', '*min = *max = 0']],
},
{
  id: 'staircase', title: 'The Indecisive Climber', topic: 'Recursion', level: 3,
  story: 'An [[indecisive]] climber takes one step or two, never the same way twice. {{personification|The staircase has seen her hesitate and has learned patience.}}',
  task: 'Count the different ways to climb `n` steps, taking 1 or 2 steps at a time. Solve it with recursion and without any loop.', input: 'One integer `n`.', output: 'One line: `Ways: X`', limits: '0 ≤ n ≤ 30 (there is exactly 1 way to climb 0 steps)',
  stipulations: [{ never: '\\b(for|while|goto)\\b', text: 'Use no loop: no `for`, `while` or `goto`.' }],
  hints: ['Think only about the last move. Which steps could she have been standing on?', 'She came from step n − 1 or from step n − 2.', '`ways(n) = ways(n - 1) + ways(n - 2)`, and `ways(0)` and `ways(1)` are both 1.'],
  exegesis: { prose: '{{epigram|Recursion is the art of trusting yourself with a smaller problem.}} Assume the shorter staircase is already solved, and the answer is a single addition. But that trust needs a foundation. The base case is {{metaphor|the floor beneath the falling}}, and without it the calls [[accumulate]] until the stack [[succumbs|succumb]]. {{paradox|The function advances only by retreating.}}',
    plain: 'Every recursive function needs a base case (stop) and a recursive case that moves towards it. Without the base case the program crashes with a stack overflow.' },
  ref: C`#include <stdio.h>
int ways(int n) {
    if (n <= 1) return 1;
    return ways(n - 1) + ways(n - 2);
}
int main(void) {
    int n;
    scanf("%d", &n);
    printf("Ways: %d\n", ways(n));
    return 0;
}`,
  oracle: s => { let a = 1, b = 1; for (let i = 0; i < +s; i++) [a, b] = [b, a + b]; return 'Ways: ' + a; },
  tests: list('4', '0', '1', '2', '10', '30'), mutants: [['if (n <= 1) return 1;', 'if (n <= 1) return n;']],
},
{
  id: 'patient-orchard', title: 'The Patient Orchard', topic: 'Recursion', level: 3,
  story: 'Each year an orchard grows by a tenth, and each year the owner sells a fixed number of trees. Will it [[flourish]] or [[dwindle]]? {{metaphor|Time is the only gardener here.}}',
  task: 'Each year the orchard first grows by `n / 10` (integer division), then loses `s` trees. Count the years until it has at least `goal` trees. If a year would not make it larger than before, print `Never`. Use recursion and no loop.', input: 'Integers `n`, `s` and `goal`.', output: '`Years: X` or `Never`', limits: '1 ≤ n, goal ≤ 1000000, 0 ≤ s ≤ 100000',
  stipulations: [{ never: '\\b(for|while|goto)\\b', text: 'Use no loop: no `for`, `while` or `goto`.' }],
  hints: ['Which two situations must stop the recursion?', 'Pass the year count along as a second parameter.', 'Check `n >= goal` first. Then compute the next size, and give up if it is not larger than n.'],
  exegesis: { prose: 'This recursion has two exits, {{antithesis|one for triumph and one for futility}}. Omit the second and a [[stagnant]] orchard would recurse for ever. Notice the [[ephemeral]] nature of each call: it holds its own `n` and its own year, then passes a changed pair to its [[successor]]. A frequent slip is to pass `year` instead of `year + 1`; {{irony|the clock stops, and nobody inside the function notices.}}',
    plain: 'Write every stopping case first: goal reached, or no growth. Pass the updated values (next, year + 1) into the recursive call, not the old ones.' },
  ref: C`#include <stdio.h>
int years(int n, int s, int goal, int year) {
    if (n >= goal) return year;
    int next = n + n / 10 - s;
    if (next <= n) return -1;
    return years(next, s, goal, year + 1);
}
int main(void) {
    int n, s, goal;
    scanf("%d %d %d", &n, &s, &goal);
    int y = years(n, s, goal, 0);
    if (y < 0) printf("Never\n");
    else printf("Years: %d\n", y);
    return 0;
}`,
  oracle: s => { let [n, k, g] = N(s), y = 0; while (n < g) { const m = n + Math.floor(n / 10) - k; if (m <= n) return 'Never'; n = m; y++; } return 'Years: ' + y; },
  tests: list('100 5 150', '100 10 150', '500 0 400', '9 0 10', '10 0 1000000', '1000 99 1200', '200 200 300', '50 0 50'), mutants: [['if (next <= n)', 'if (next < 0)'], ['year + 1)', 'year)']],
},
{
  id: 'bisected-library', title: 'The Bisected Library', topic: 'Searching', level: 3,
  story: 'A [[sagacious]] librarian never walks the whole shelf. {{hyperbole|She could find one page in a building of a million books before her tea cooled.}}',
  task: 'Binary search a sorted array. Use `mid = (low + high) / 2` with low starting at 0 and high at n − 1. Report the index and how many times you looked at a middle element.', input: 'An integer `n`, then `n` distinct integers in ascending order, then the key.', output: '`Found at I after P probes` or `Absent after P probes`', limits: '1 ≤ n ≤ 1000',
  hints: ['Count a probe each time you compute mid.', 'When the key is larger, everything up to and including mid is useless.', 'Loop while `low <= high`. Use `low = mid + 1` or `high = mid - 1`.'],
  exegesis: { prose: '{{anaphora|Halve the shelf, halve the doubt, halve the labour.}} Each probe [[eliminates|eliminate]] half of what remains, so a thousand books [[capitulate]] in ten looks. The whole method rests on one [[tenet]]: the data must be sorted. {{metaphor|Without order, binary search is a compass in a room full of magnets.}} Move past mid, never merely onto it, or the loop will circle for ever.',
    plain: 'Binary search only works on sorted data. Use mid + 1 and mid - 1, and low <= high, otherwise you get an infinite loop or miss the last element.' },
  ref: C`#include <stdio.h>
int main(void) {
    int n, a[1000], key;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    scanf("%d", &key);
    int low = 0, high = n - 1, at = -1, probes = 0;
    while (low <= high) {
        int mid = (low + high) / 2;
        probes++;
        if (a[mid] == key) { at = mid; break; }
        if (a[mid] < key) low = mid + 1;
        else high = mid - 1;
    }
    if (at >= 0) printf("Found at %d after %d probes\n", at, probes);
    else printf("Absent after %d probes\n", probes);
    return 0;
}`,
  oracle: s => { const v = N(s), n = v[0], a = v.slice(1, n + 1), k = v[n + 1]; let p = 0; const go = (l, h) => { if (l > h) return -1; p++; const m = (l + h) >> 1; return a[m] === k ? m : a[m] < k ? go(m + 1, h) : go(l, m - 1); }; const r = go(0, n - 1); return r < 0 ? `Absent after ${p} probes` : `Found at ${r} after ${p} probes`; },
  tests: list('7\n2 5 8 12 16 23 38\n23', '5\n1 3 5 7 9\n4', '1\n4\n4', '1\n4\n5', '6\n1 2 3 4 5 6\n6', '6\n1 2 3 4 5 6\n1', '1000\n' + Array.from({ length: 1000 }, (_, i) => i * 3).join(' ') + '\n2997'), mutants: [['low <= high', 'low < high']],
},
{
  id: 'restless-queue', title: 'The Restless Queue', topic: 'Sorting', level: 3,
  story: 'Neighbours in a queue keep swapping places until everyone is [[placated|placate]]. {{simile|Heavy values sink like stones, light ones rise like bubbles.}}',
  task: 'Sort the numbers in ascending order with bubble sort, swapping only neighbours that are out of order. Print the sorted list and the number of swaps.', input: 'An integer `n`, then `n` integers.', output: 'The numbers separated by one space, then `Swaps: X`', limits: '1 ≤ n ≤ 1000',
  hints: ['Compare `a[j]` with `a[j + 1]`. What is the last valid j?', 'Equal neighbours are not out of order, so do not swap them.', 'After each pass the largest value has settled, so the inner loop can stop at `n - 1 - i`.'],
  exegesis: { prose: 'Bubble sort is [[laborious]] but honest. {{chiasmus|The large values sink to the end, and to the end the small values never return.}} The number of swaps is no [[arbitrary]] figure: it equals the number of pairs that began in the wrong order. Mind the final index, for `a[j + 1]` at the edge reads {{metaphor|a chair that belongs to no one}}, and the consequences are [[capricious]].',
    plain: 'Loop j only while j + 1 is still inside the array. Use > and not >=, so equal values are not swapped. Swapping needs a temporary variable.' },
  ref: C`#include <stdio.h>
int main(void) {
    int n, a[1000], swaps = 0;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) scanf("%d", &a[i]);
    for (int i = 0; i < n - 1; i++)
        for (int j = 0; j < n - 1 - i; j++)
            if (a[j] > a[j + 1]) {
                int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
                swaps++;
            }
    for (int i = 0; i < n; i++) printf("%s%d", i ? " " : "", a[i]);
    printf("\nSwaps: %d\n", swaps);
    return 0;
}`,
  oracle: s => { const v = N(s).slice(1); let k = 0; v.forEach((x, i) => v.slice(i + 1).forEach(y => { if (x > y) k++; })); return v.sort((a, b) => a - b).join(' ') + '\nSwaps: ' + k; },
  tests: list('5\n5 1 4 2 8', '1\n3', '4\n4 3 2 1', '4\n1 2 3 4', '5\n2 2 1 1 2', '3\n-1 -5 0'), mutants: [['a[j] > a[j + 1]', 'a[j] >= a[j + 1]'], ['j < n - 1 - i', 'j < n - 2 - i']],
},
{
  id: 'opulent-shelf', title: 'The Opulent Shelf', topic: 'Structs', level: 2,
  story: 'A bookseller wants a tidy [[inventory]] and a glance at his most [[opulent]] volume. {{metaphor|A struct is a suitcase: many different things, one handle.}}',
  task: 'Store the books in an array of structs. Print a table, then the title of the most expensive book (the first one if there is a tie).', input: 'An integer `n`. For each book: a line with the code, a line with the title (it may contain spaces), and a line with the price.', output: 'For each book: code padded to 4 digits with zeros, a space, the title left-aligned in 20 characters, a space, the price right-aligned in 8. Then `Dearest: TITLE`', limits: '1 ≤ n ≤ 100, title up to 20 characters',
  stipulations: [{ must: '\\bstruct\\b', text: 'Define and use a `struct`.' }],
  hints: ['After reading a number, a newline is still waiting. `scanf(" %[^\\n]", …)` skips it because of the leading space.', 'Fill `shelf[i].title` directly, not a loose variable.', 'The formats are `%04d`, `%-20s` and `%8d`. Remember the index of the dearest book, not only its price.'],
  exegesis: { prose: 'Three parallel arrays are {{simile|like three friends holding one map between them}}: let one step aside and all are lost. A struct makes the bond [[explicit]]. Read straight into `shelf[i].title`, for loose variables are a needless [[intermediary]]. Beware also the [[lingering]] newline. {{personification|`scanf` leaves it on the doorstep, and the next read trips over it.}}',
    plain: 'Read directly into shelf[i].field. The space in " %[^\\n]" eats the leftover newline, and [^\\n] reads the title with its spaces.' },
  ref: C`#include <stdio.h>
typedef struct {
    int code;
    char title[21];
    int price;
} Book;
int main(void) {
    int n, best = 0;
    Book shelf[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        scanf("%d", &shelf[i].code);
        scanf(" %20[^\n]", shelf[i].title);
        scanf("%d", &shelf[i].price);
        if (shelf[i].price > shelf[best].price) best = i;
    }
    for (int i = 0; i < n; i++) printf("%04d %-20s %8d\n", shelf[i].code, shelf[i].title, shelf[i].price);
    printf("Dearest: %s\n", shelf[best].title);
    return 0;
}`,
  oracle: s => { const l = s.split('\n'), b = []; for (let i = 0; i < +l[0]; i++) b.push([l[1 + i * 3], l[2 + i * 3], +l[3 + i * 3]]); const top = Math.max(...b.map(x => x[2])); return b.map(x => `${x[0].padStart(4, '0')} ${x[1].padEnd(20)} ${String(x[2]).padStart(8)}`).join('\n') + '\nDearest: ' + b.find(x => x[2] === top)[1]; },
  tests: list('2\n7\nThe Quiet Sea\n85000\n12\nDune\n120000', '1\n1\nA\n0', '3\n10\nFirst Tie\n500\n11\nSecond Tie\n500\n12\nLow\n10', '2\n9999\nTwenty characters ok\n1\n3\nB C D\n2'), mutants: [['.price > shelf', '.price >= shelf'], ['%20[^\\n]', '%20s']],
},
{
  id: 'laureates', title: 'The Laureates', topic: 'Structs', level: 3,
  story: 'The academy ranks its scholars by [[merit]], and settles every tie by the alphabet. {{personification|The alphabet, at least, has never accepted a bribe.}}',
  task: 'Sort students by GPA from high to low. If two GPAs are equal, sort by name from A to Z. Print the ranking.', input: 'An integer `n`, then `n` lines, each with a one-word name and a GPA.', output: 'For each student: `RANK. NAME GPA` with the GPA to two decimals. Ranks are 1, 2, 3 and so on.', limits: '1 ≤ n ≤ 100, names up to 30 letters starting with a capital, 0.00 ≤ GPA ≤ 4.00',
  stipulations: [{ must: '\\bstruct\\b', text: 'Define and use a `struct`.' }],
  hints: ['You can swap two whole structs with one temporary struct.', 'Compare strings with `strcmp`, never with `>` or `==`.', 'Swap when the left GPA is smaller, or the GPAs are equal and `strcmp(left, right) > 0`.'],
  exegesis: { prose: 'A struct can be assigned whole, so the swap is [[seamless]]: name and grade travel together, {{simile|like a letter and its envelope}}. Strings are less [[accommodating]]. {{antithesis|`==` asks whether two names live at the same address; `strcmp` asks whether they are spelled the same.}} The tie-break belongs in the same condition, [[subordinate]] to the grade: it speaks only when the grades are silent.',
    plain: 'Swap whole structs with a temporary. Use strcmp for strings. Condition: a.gpa < b.gpa || (a.gpa == b.gpa && strcmp(a.name, b.name) > 0).' },
  ref: C`#include <stdio.h>
#include <string.h>
struct Student { char name[31]; double gpa; };
int main(void) {
    int n;
    struct Student s[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++) scanf("%30s %lf", s[i].name, &s[i].gpa);
    for (int i = 0; i < n - 1; i++)
        for (int j = 0; j < n - 1 - i; j++)
            if (s[j].gpa < s[j + 1].gpa || (s[j].gpa == s[j + 1].gpa && strcmp(s[j].name, s[j + 1].name) > 0)) {
                struct Student t = s[j]; s[j] = s[j + 1]; s[j + 1] = t;
            }
    for (int i = 0; i < n; i++) printf("%d. %s %.2f\n", i + 1, s[i].name, s[i].gpa);
    return 0;
}`,
  oracle: s => s.split('\n').slice(1).filter(Boolean).map(l => l.split(' ')).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map((x, i) => `${i + 1}. ${x[0]} ${(+x[1]).toFixed(2)}`).join('\n'),
  tests: list('4\nBudi 3.50\nCitra 3.90\nAndi 3.50\nDewi 2.75', '1\nSolo 4.00', '3\nCc 3.00\nBb 3.00\nAa 3.00', '3\nLow 1.10\nMid 2.20\nHigh 3.30'), mutants: [[') > 0))', ') < 0))'], [' || (s[j].gpa == s[j + 1].gpa && strcmp(s[j].name, s[j + 1].name) > 0)', '']],
},
{
  id: 'protean-shapes', title: 'The Protean Shapes', topic: 'Structs', level: 3,
  story: 'One parcel, many guises: a [[protean]] thing that is now a circle, now a rectangle. {{metaphor|A union is a stage with room for a single actor.}} The label tells you who is performing.',
  task: 'Read shapes into a struct holding a `kind` and a `union` of measurements. Print each area, then the total. Use 3.14 for pi.', input: 'An integer `n`, then `n` lines: `C r` for a circle, `R w h` for a rectangle, or `T b h` for a triangle.', output: 'For each shape: `KIND AREA`, then `Total: X`. All with two decimals.', limits: '1 ≤ n ≤ 100, whole-number measurements from 0 to 1000',
  stipulations: [{ must: '\\bunion\\b', text: 'Use a `union` for the measurements.' }],
  hints: ['Read the kind first with `" %c"`. It decides what to read next.', 'A union member is only meaningful if it is the one you stored last.', 'Use a `switch` on the kind, both when reading and when computing.'],
  exegesis: { prose: 'The members of a union [[coexist]] in name only; in memory {{metaphor|they are tenants sharing one bed}}, and the newest evicts the last. The compiler keeps no record of which one is present, so the duty is [[incumbent]] upon you. {{antithesis|A struct remembers everything; a union remembers only the latest.}} Hence the kind field: small, humble and [[indispensable]].',
    plain: 'All union members use the same memory, so only the last one written is valid. Store a tag (kind) next to it and check the tag before reading.' },
  ref: C`#include <stdio.h>
typedef struct {
    char kind;
    union {
        int radius;
        struct { int a, b; } side;
    } m;
} Shape;
double area(Shape s) {
    switch (s.kind) {
        case 'C': return 3.14 * s.m.radius * s.m.radius;
        case 'R': return 1.0 * s.m.side.a * s.m.side.b;
        default: return 0.5 * s.m.side.a * s.m.side.b;
    }
}
int main(void) {
    int n;
    double total = 0;
    Shape s[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        scanf(" %c", &s[i].kind);
        if (s[i].kind == 'C') scanf("%d", &s[i].m.radius);
        else scanf("%d %d", &s[i].m.side.a, &s[i].m.side.b);
    }
    for (int i = 0; i < n; i++) {
        printf("%c %.2f\n", s[i].kind, area(s[i]));
        total += area(s[i]);
    }
    printf("Total: %.2f\n", total);
    return 0;
}`,
  oracle: s => { let t = 0; const r = s.split('\n').slice(1).filter(Boolean).map(l => { const [k, a, b] = l.split(' '); const c = k === 'C' ? 314 * a * a : k === 'R' ? 100 * a * b : 50 * a * b; t += c; return `${k} ${(c / 100).toFixed(2)}`; }); return [...r, `Total: ${(t / 100).toFixed(2)}`].join('\n'); },
  tests: list('3\nC 2\nR 3 4\nT 5 3', '1\nC 0', '1\nT 3 3', '4\nR 10 10\nR 1 1\nC 10\nT 1 1'), mutants: [['0.5 *', '1.0 *'], ['3.14', '3.1416']],
},
{
  id: 'honours-ledger', title: 'The Honours Ledger', topic: 'Files', level: 3,
  story: 'Variables are [[ephemeral]]; files [[endure]]. {{metaphor|Memory is chalk, a file is stone.}} Carve the names of the worthy.',
  task: 'Read `students.txt`. Write every student with a GPA of at least 3.50 to `honours.txt`, in the same order and format. Print how many you wrote. If `students.txt` does not exist, print `Archive not found` and create nothing.', input: 'Nothing on the keyboard. Each line of `students.txt` is `ID NAME GPA`, with one-word names.', output: 'On screen: `Honoured: X` or `Archive not found`. In honours.txt: lines of `ID NAME GPA` with two decimals.', limits: 'up to 1000 lines, names up to 30 letters',
  files: true,
  hints: ['`fopen` returns `NULL` when it fails. Check it before anything else.', 'Loop while `fscanf(…) == 3`. Do not use `feof` as the loop condition.', 'Open honours.txt only after students.txt has opened. Close both files at the end.'],
  exegesis: { prose: 'To use a file without checking `fopen` is {{metaphor|to step onto a bridge in fog}}. `NULL` is not an insult but a [[candid]] warning. For the loop, trust the return value of `fscanf`: {{personification|`feof` speaks only after you have already stumbled}}, which yields a [[spurious]] final record. {{anaphora|Open what you need, check what you opened, close what you checked.}} Neglect the last and your data may [[languish]] in a buffer.',
    plain: 'Check fopen for NULL. Loop with while (fscanf(...) == 3), because feof becomes true only after a failed read and gives you the last line twice. fclose saves the data.' },
  ref: C`#include <stdio.h>
int main(void) {
    int id, count = 0;
    char name[31];
    double gpa;
    FILE *in = fopen("students.txt", "r");
    if (in == NULL) { printf("Archive not found\n"); return 0; }
    FILE *out = fopen("honours.txt", "w");
    if (out == NULL) { fclose(in); return 0; }
    while (fscanf(in, "%d %30s %lf", &id, name, &gpa) == 3) {
        if (gpa >= 3.5) { fprintf(out, "%d %s %.2f\n", id, name, gpa); count++; }
    }
    fclose(in);
    fclose(out);
    printf("Honoured: %d\n", count);
    return 0;
}`,
  oracle: (s, f) => { if (!f?.['students.txt'] && f?.['students.txt'] !== '') return { out: 'Archive not found', files: { 'honours.txt': null } }; const k = f['students.txt'].split('\n').filter(l => l && +l.split(' ')[2] >= 3.5); return { out: 'Honoured: ' + k.length, files: { 'honours.txt': k.join('\n') } }; },
  tests: [{ files: { 'students.txt': '101 Ayu 3.80\n102 Bima 3.49\n103 Cahya 3.50\n' } }, {}, { files: { 'students.txt': '' } }, { files: { 'students.txt': '1 A 4.00\n2 B 3.75\n3 C 3.99' } }, { files: { 'students.txt': '1 A 1.00\n2 B 0.00\n' } }],
  mutants: [['gpa >= 3.5', 'gpa > 3.5'], ['while (fscanf(in, "%d %30s %lf", &id, name, &gpa) == 3) {', 'while (!feof(in)) { fscanf(in, "%d %30s %lf", &id, name, &gpa);']],
},
{
  id: 'expunged-record', title: 'The Expunged Record', topic: 'Files', level: 4,
  story: 'A member asks to be [[expunged|expunge]] from the register. {{paradox|To erase one line, you must rewrite all the others.}}',
  task: 'Remove the member with the given ID from `members.txt`, using a temporary file, `remove` and `rename`. Print `Removed: NAME`, or `No such member` and leave the file as it was. If the file does not exist, print `Archive not found`. No temporary file may remain: name it `temp.txt`.', input: 'One integer: the ID. Each line of `members.txt` is `ID,FULL NAME`, and names may contain spaces.', output: 'One line on screen, and the updated `members.txt`.', limits: 'up to 1000 lines, names up to 50 characters, IDs are unique',
  files: true,
  hints: ['A text file cannot lose a line from its middle. Copy everything you want to keep.', 'Read each record with `fscanf(in, "%d,%50[^\\n]", &id, name) == 2`.', 'Close both files before `remove("members.txt")` and `rename("temp.txt", "members.txt")`. Windows refuses to touch an open file.'],
  exegesis: { prose: 'A text file has no eraser. We [[circumvent]] this by copying every survivor to a temporary file, then letting {{metaphor|the understudy take the name of the star}}. The sequence is [[paramount]]: {{anaphora|first close, then remove, then rename.}} Reverse it and Windows, ever [[obstinate]], refuses. {{antithesis|Deletion, here, is not an act of destruction but of careful preservation.}}',
    plain: 'Copy all lines except the deleted one to temp.txt, close both files, remove the original, rename temp.txt. Closing first matters on Windows. Delete temp.txt if nothing changed.' },
  ref: C`#include <stdio.h>
#include <string.h>
int main(void) {
    int target, id, found = 0;
    char name[51], gone[51] = "";
    scanf("%d", &target);
    FILE *in = fopen("members.txt", "r");
    if (in == NULL) { printf("Archive not found\n"); return 0; }
    FILE *out = fopen("temp.txt", "w");
    if (out == NULL) { fclose(in); return 0; }
    while (fscanf(in, "%d,%50[^\n]", &id, name) == 2) {
        if (id == target) { found = 1; strcpy(gone, name); }
        else fprintf(out, "%d,%s\n", id, name);
    }
    fclose(in);
    fclose(out);
    if (found) {
        remove("members.txt");
        rename("temp.txt", "members.txt");
        printf("Removed: %s\n", gone);
    } else {
        remove("temp.txt");
        printf("No such member\n");
    }
    return 0;
}`,
  oracle: (s, f) => { if (!f) return { out: 'Archive not found', files: { 'temp.txt': null } }; const l = f['members.txt'].split('\n').filter(Boolean), x = l.find(r => +r.split(',')[0] === +s); return { out: x ? 'Removed: ' + x.slice(x.indexOf(',') + 1) : 'No such member', files: { 'members.txt': l.filter(r => r !== x).join('\n'), 'temp.txt': null } }; },
  tests: [{ stdin: '102', files: { 'members.txt': '101,Ayu Lestari\n102,Bima Putra Wijaya\n103,Cahya\n' } }, { stdin: '999', files: { 'members.txt': '101,Ayu Lestari\n102,Bima\n' } }, { stdin: '5' }, { stdin: '1', files: { 'members.txt': '1,Only One\n' } }, { stdin: '3', files: { 'members.txt': '1,A\n2,B\n3,C D E' } }],
  mutants: [['%50[^\\n]', '%50s'], ['remove("temp.txt");\n', '\n'], ['fclose(out);\n    if', 'if']],
},
];

const starter = C`#include <stdio.h>

int main(void) {

    return 0;
}
`;
for (const p of problems) p.starter = starter;

export function testsFor(p) {
  return p.tests.map((t, i) => {
    const test = typeof t === 'string' ? { stdin: t + '\n' } : { ...t, stdin: t.stdin ? t.stdin + '\n' : '' };
    const r = p.oracle(test.stdin.replace(/\n$/, ''), test.files);
    return { ...test, sample: i < 2, out: typeof r === 'string' ? r : r.out, outFiles: typeof r === 'string' ? undefined : r.files };
  });
}
