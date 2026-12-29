// Reading code: trace tables and bug hunts, modelled on responsi papers.
// In trace code, a line "//@ format, values" is hidden from the learner. The tests turn it into a printf, so gcc itself proves every row.
// {line} there means the number of the visible line above. In bug code, "//!" marks a faulty line and is hidden too.
const C = String.raw;
const ask = (q, answer, why) => ({ q, answer, why }), pick = (q, options, why) => ({ q, options, why });
const swap = (from, to, answer, why) => ({ q: `Suppose \`${from}\` became \`${to}\`. What would the program print?`, swap: [from, to], answer, why });
const PRINTS = 'What exactly does the program print?';

export const traces = [
{
  id: 't-precedence', kind: 'trace', topic: 'Trace tables', title: 'Order of Precedence', level: 1,
  story: 'At a royal banquet nobody sits before their superior. {{metaphor|Operators are courtiers of the same kind}}, and multiplication outranks addition however loudly addition arrives first. [[Retrace|retrace]] the ceremony.',
  task: 'Trace the value of `h`.', when: 'Write one row for each line that gives `h` a value.', columns: ['Line', 'h'],
  code: C`#include <stdio.h>
int main(void) {
    int p = 10, q = 5, r = 2;
    int h = p + q * r;
//@ "%d|%d", {line}, h
    h = h - q % r * 4;
//@ "%d|%d", {line}, h
    h = h / 3 + r;
//@ "%d|%d", {line}, h
    h = (h + p) * r / 4;
//@ "%d|%d", {line}, h
    printf("%d", h);
    return 0;
}`,
  rows: '4|20\n5|16\n6|7\n7|8', asks: [ask(PRINTS, '8', 'The last value of `h` is printed.'), swap('p + q * r', '(p + q) * r', '10', 'Brackets come first, so `h` starts at 30 instead of 20.'),
    pick('Why is `q % r * 4` equal to 4 here?', ['`%` and `*` have equal rank, so they run from left to right', '`*` always runs before `%`', '`%` always runs last', 'The compiler chooses the order'], '5 % 2 is 1, and 1 * 4 is 4. Equal rank means left to right.')],
  hints: ['Which operators are strongest: `* / %` or `+ -`?', 'Among operators of equal rank, work from left to right. Remember what happens to fractions between ints.', 'Line 4 is 10 + (5 * 2). Line 5 is h - ((5 % 2) * 4). Line 6 drops the fraction of h / 3.'],
  exegesis: { prose: 'Rank decides who is served first, and equals are served from the left. {{antithesis|The eye reads left to right; the compiler reads high to low.}} Integer division then quietly discards its fraction. When in doubt, a pair of brackets removes every [[ambiguity]].', plain: 'Order: brackets, then `* / %` from left to right, then `+ -` from left to right, then `=`. Between ints, `/` drops the fraction.' },
},
{
  id: 't-increments', kind: 'trace', topic: 'Trace tables', title: 'Before or After', level: 1,
  story: 'Two servants obey the same order. One acts and then reports; the other reports and then acts. {{paradox|They do the same work and give different answers.}} Stay [[vigilant]].',
  task: 'Trace the loop.', when: 'Write one row at the end of each pass of the loop, before `i` grows.', columns: ['i', 'x', 'y'],
  code: C`#include <stdio.h>
int main(void) {
    int x = 3, y = 0;
    for (int i = 0; i < 4; i++) {
        y = x++ + y;
        if (y % 2 == 0)
            x--;
//@ "%d|%d|%d", i, x, y
    }
    printf("%d %d", x, y);
    return 0;
}`,
  rows: '0|4|3\n1|5|7\n2|5|12\n3|6|17', asks: [ask(PRINTS, '6 17', 'These are the values left after the fourth pass.'), swap('x++ + y', '++x + y', '3 16', 'With `++x` the sum uses the new value of x. Every y is then even, so x is taken back down each time.'),
    pick('In `y = x++ + y`, which value of `x` is added?', ['The old value, before x grows', 'The new value, after x grows', 'Always 3', 'Zero'], '`x++` hands over the old value and then adds 1 to x.')],
  hints: ['Does `x++` give its value before or after x changes?', 'For each pass do three steps in order: compute y, raise x, then test whether y is even.', 'In the first pass y = 3 + 0 and x becomes 4. 3 is odd, so x stays 4.'],
  exegesis: { prose: 'The position of two small signs is [[pivotal]]. {{personification|`x++` answers first and tidies up later}}, whereas `++x` will not speak until the work is done. On a line of its own the difference vanishes; inside an expression it governs the result.', plain: '`x++` gives the old value, then adds 1. `++x` adds 1 first, then gives the new value.' },
},
{
  id: 't-switch', kind: 'trace', topic: 'Trace tables', title: 'The Open Trapdoor', level: 2,
  story: 'A `switch` is a building with several doors and very few floors. {{simile|Without a `break`, the visitor falls like a coin through a torn pocket}}, landing in rooms never requested.',
  task: 'Trace `total` through every value of `status`.', when: 'Write one row each time the `switch` has finished.', columns: ['status', 'total'],
  code: C`#include <stdio.h>
int main(void) {
    int total = 5;
    for (int status = 1; status <= 4; status++) {
        switch (status) {
            case 1:
                total += 2;
            case 3:
                total *= 2;
                break;
            case 4:
                total -= 10;
            default:
                total += 1;
        }
//@ "%d|%d", status, total
    }
    printf("Total: %d", total);
    return 0;
}`,
  rows: '1|14\n2|15\n3|30\n4|21', asks: [ask(PRINTS, 'Total: 21', 'Status 4 subtracts 10 and then falls into `default`, which adds 1.'), swap('total += 2;', 'total += 2; break;', 'Total: 7', 'Now status 1 stops after adding 2, so the first doubling never happens.'),
    pick('Why does status 1 also run the code of `case 3`?', ['Without `break`, execution continues into the next case', 'Because 1 is smaller than 3', 'Because `total` is now 7, which matches', 'A switch always runs every case'], 'The case label only chooses where to enter. `break` is what makes it leave.')],
  hints: ['After a matching case is found, what stops the execution?', 'Follow the lines downward from the matching case until you meet `break` or the closing brace.', 'Status 1: add 2, then double. Status 2 has no case of its own, so it uses `default`.'],
  exegesis: { prose: 'The label is an entrance, not an enclosure. {{epigram|A case without a break is a sentence without an end.}} The fall can be deliberate, when several cases share one duty, but it is more often an [[insidious]] omission.', plain: 'A `switch` jumps to the matching case and then runs downward until `break` or the end. `default` runs when nothing matches, or when the code falls into it.' },
},
{
  id: 't-detours', kind: 'trace', topic: 'Trace tables', title: 'Detours and Departures', level: 2,
  story: 'This loop does not march; it [[meanders|meander]]. {{antithesis|One word skips a step, the other abandons the journey.}} Learn to tell `continue` from `break` at a glance.',
  task: 'Trace the loop, detours included.', when: 'Write one row each time the line `s += n;` has run. Skipped passes get no row.', columns: ['n', 's'],
  code: C`#include <stdio.h>
int main(void) {
    int n = 0, s = 0;
    while (n < 10) {
        n++;
        if (n % 3 == 0)
            continue;
        if (s > 12)
            break;
        s += n;
//@ "%d|%d", n, s
    }
    printf("%d %d", n, s);
    return 0;
}`,
  rows: '1|1\n2|3\n4|7\n5|12\n7|19', asks: [ask(PRINTS, '8 19', 'n had already grown to 8 when `break` ended the loop.'), swap('s > 12', 's > 5', '5 7', 'The loop now leaves as soon as s is 7, when n has just become 5.'),
    pick('What does `continue` do in this loop?', ['It returns to the condition `n < 10`', 'It leaves the loop', 'It starts again with n = 0', 'It ends the program'], '`continue` skips the rest of this pass. The loop itself goes on.')],
  hints: ['Which numbers are divisible by 3? What happens to them?', 'The test `s > 12` comes before the addition, so it looks at the old sum.', 'n = 1, 2, 4, 5 and 7 are added. At n = 8 the sum is already above 12.'],
  exegesis: { prose: 'Two exits, one [[explicit]] and one partial. {{metaphor|`continue` is a skipped page; `break` is a closed book.}} Watch the order as well, for a test placed before the sum judges yesterday’s total.', plain: '`continue` jumps to the next pass. `break` leaves the loop at once. In a `while` loop, make sure the counter changes before `continue`, or the loop never ends.' },
},
{
  id: 't-letters', kind: 'trace', topic: 'Trace tables', title: 'The Copy and the Key', level: 2,
  story: 'Give a friend a photograph of your house and they can only admire it. Give them the key and they can repaint the kitchen. {{metaphor|A value is the photograph; a pointer is the key.}}',
  task: 'Trace the three calls.', when: 'Write one row each time `mix` is about to return.', columns: ['a', '*b'],
  code: C`#include <stdio.h>
void mix(int a, int *b) {
    a = a + *b;
    *b = a - 1;
//@ "%d|%d", a, *b
}
int main(void) {
    int x = 2, y = 5;
    mix(x, &y);
    mix(y, &x);
    mix(x, &x);
    printf("%d %d", x, y);
    return 0;
}`,
  rows: '7|6\n8|7\n14|13', asks: [ask(PRINTS, '13 6', 'x was changed by the second and third calls, y only by the first.'), swap('mix(x, &x)', 'mix(y, &y)', '7 11', 'The third call now changes y, and x keeps the value from the second call.'),
    pick('In the first call, why does `x` keep its value 2?', ['`a` is only a copy of x', '`x` is a constant', '`mix` returns nothing', 'Because y is larger'], 'x is passed by value. Changing the copy never reaches the original.')],
  hints: ['Which argument is a copy, and which is an address?', 'Write down x and y after every call. Changing `*b` changes the variable whose address was sent.', 'First call: a = 2 + 5 and y becomes 6. The second call receives y = 6 and the address of x.'],
  exegesis: { prose: 'The copy lives and dies inside the function, an [[ephemeral]] guest. The address reaches back into the caller. {{chiasmus|A value may change without the caller; the caller may change through an address.}} Hence the `&` when you call, and the `*` when you arrive.', plain: 'Passing `x` sends a copy. Passing `&x` sends its address, and `*b = …` then changes the original.' },
},
{
  id: 't-nested', kind: 'trace', topic: 'Trace tables', title: 'Wheels Within Wheels', level: 3,
  story: 'One loop turns inside another, {{simile|like the minute hand inside the patience of the hour}}. Each time the outer wheel moves, the inner one begins its [[laborious]] round again.',
  task: 'Trace both loops together.', when: 'Write one row at the end of each pass of the inner loop. In the third column write yes or no.', columns: ['a', 'j', 'j % 3 == 0', 'b'],
  code: C`#include <stdio.h>
int main(void) {
    int a = 12, b = 0;
    do {
        for (int j = 1; j <= a; j += 4) {
            if (j % 3 == 0)
                b = b + j;
            else
                b++;
//@ "%d|%d|%s|%d", a, j, j % 3 == 0 ? "yes" : "no", b
        }
        a = a - 5;
    } while (a > 0);
    printf("b = %d", b);
    return 0;
}`,
  rows: '12|1|no|1\n12|5|no|2\n12|9|yes|11\n7|1|no|12\n7|5|no|13\n2|1|no|14', asks: [ask(PRINTS, 'b = 14', 'It is the b of your last row.'), swap('a = a - 5;', 'a = a - 10;', 'b = 12', 'The outer loop now runs only for a = 12 and a = 2.'),
    pick('How is `do … while` different from `while`?', ['Its body always runs at least once', 'It never ends', 'It can only count down', 'It tests its condition first'], 'The condition stands at the end, so it is asked only after the first pass.')],
  hints: ['How many values does j take when a is 12?', 'j restarts at 1 whenever a changes, but b is never reset.', 'For a = 12, j is 1, 5 and 9. For a = 7, j is 1 and 5. For a = 2, j is only 1.'],
  exegesis: { prose: 'Fix the outer variable, exhaust the inner one, then move on. {{epigram|A trace table is patience written in columns.}} The values that are *not* reset between passes are the ones that betray the careless, so keep a [[meticulous]] record of `b`.', plain: 'The inner loop starts again for every pass of the outer loop. Variables set before the loops keep their value throughout. `do … while` runs at least once.' },
},
{
  id: 't-parade', kind: 'trace', topic: 'Trace tables', title: 'The Restless Parade', level: 3,
  story: 'Five soldiers stand in a disorderly line, and the sergeant walks past them once. {{hyperbole|By the end the tallest has shuffled a thousand miles.}} He compares only neighbours, yet the effect is [[conspicuous]].',
  task: 'Trace the array.', when: 'Write one row at the end of each pass of the first loop.', columns: ['i', 'v[0]', 'v[1]', 'v[2]', 'v[3]', 'v[4]'],
  code: C`#include <stdio.h>
int main(void) {
    int v[5] = {4, 1, 5, 2, 3};
    for (int i = 0; i < 4; i++) {
        if (v[i] > v[i + 1]) {
            int t = v[i];
            v[i] = v[i + 1];
            v[i + 1] = t;
        }
//@ "%d|%d|%d|%d|%d|%d", i, v[0], v[1], v[2], v[3], v[4]
    }
    for (int i = 0; i < 5; i++)
        printf("%d ", v[i]);
    return 0;
}`,
  rows: '0|1|4|5|2|3\n1|1|4|5|2|3\n2|1|4|2|5|3\n3|1|4|2|3|5', asks: [ask(PRINTS, '1 4 2 3 5', 'It is the last row without its first column.'), swap('v[i] > v[i + 1]', 'v[i] < v[i + 1]', '4 5 2 3 1', 'Now the smallest value travels to the end.'),
    pick('What is certain after this single pass?', ['The largest value is in the last place', 'The whole array is sorted', 'The smallest value is in the first place', 'Nothing has moved'], 'The largest value wins every comparison it meets, so it is carried to the end.')],
  hints: ['Which two elements are compared when i is 0?', 'Copy the previous row, then change at most two neighbours.', 'i = 0 swaps 4 and 1. i = 1 compares 4 and 5, which are already in order.'],
  exegesis: { prose: 'This is one pass of bubble sort. {{metaphor|The largest value is a bubble, and the array is water.}} Why does the loop stop at 4 and not at 5? Because `v[i + 1]` must still exist; one step more would be a [[transgression]].', plain: 'One pass moves the largest value to the end. A full bubble sort repeats the pass. The loop runs to n − 1 because it reads `v[i + 1]`.' },
},
{
  id: 't-echoes', kind: 'trace', topic: 'Trace tables', title: 'Echoes in Descending Order', level: 3,
  story: 'The function calls itself, and each call waits for a smaller version of the same question. {{personification|The first to be asked is the last to answer.}}',
  task: 'Trace every call of `f`, starting from `f(4)`.', when: 'Write one row each time `f` reaches `return r;`. The rows are in order of returning, not of calling.', columns: ['n', 'r'],
  code: C`#include <stdio.h>
int f(int n) {
    int r = n;
    if (n >= 2) {
        r = f(n - 1);
        r = r + 2 * f(n - 2);
    }
//@ "%d|%d", n, r
    return r;
}
int main(void) {
    printf("%d", f(4));
    return 0;
}`,
  rows: '1|1\n0|0\n2|1\n1|1\n3|3\n1|1\n0|0\n2|1\n4|5', asks: [ask(PRINTS, '5', 'It is the r of the last call to return, the first one made.'), swap('f(4)', 'f(5)', '11', 'f(5) = f(4) + 2 * f(3).'),
    pick('What stops the calls from continuing for ever?', ['When n is below 2, f does not call itself', 'The computer limits every function to 10 calls', 'r eventually becomes 0', '`main` ends the program'], 'That branch is the base case. Without it the stack overflows.')],
  hints: ['Which call finishes first: `f(4)` or the ones inside it?', 'Draw a tree. `f(4)` needs `f(3)` and then `f(2)`. Finish the left branch completely before the right.', 'The first three rows are for n = 1, n = 0 and n = 2.'],
  exegesis: { prose: 'Recursion speaks in reverse. {{chiasmus|Those who ask first answer last, and those who answer first ask nothing.}} The smallest cases need no help, and from their [[succinct]] replies the larger answers are assembled.', plain: 'A call can return only after every call inside it has returned. The base case (n < 2) returns at once. Notice that f(2) is worked out twice.' },
},
];

export const bugs = [
{
  id: 'b-trespasser', kind: 'bug', topic: 'Find the bug', title: 'The Trespasser', level: 2, edits: 1,
  story: 'Four fence posts have only three gaps between them. {{personification|This loop, however, insists on inspecting a fourth}}, and wanders into the neighbour’s garden. To [[trespass]] in memory is rarely punished at once.',
  task: 'The program should read `n` scores and print the difference between each pair of neighbours, always positive.', input: 'An integer `n`, then `n` integers.', output: 'The `n - 1` differences on one line, separated by spaces.', limits: '1 ≤ n ≤ 99',
  code: C`#include <stdio.h>
#include <stdlib.h>
int main(void) {
    int n, score[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        scanf("%d", &score[i]);
    for (int i = 0; i < n; i++) //!
        printf("%d ", abs(score[i + 1] - score[i]));
    printf("\n");
    return 0;
}`,
  fix: [['i < n; i++)\n        printf', 'i < n - 1; i++)\n        printf']],
  why: ['It reads one element past the last score, so it prints an extra, meaningless number', 'It skips the first score', 'It never ends', 'It prints negative differences'],
  hints: ['How many differences do four scores have?', 'Write down the largest `i`. Which element does `score[i + 1]` read then?', 'The last safe value of i is n - 2.'],
  exegesis: { prose: 'The fault lies in a boundary, that [[perennial]] haunt of errors. {{irony|C is far too polite to mention that you have left the array}}; it simply hands you whatever lies there. The value may be rubbish, or another variable altogether.', plain: 'When a loop reads `a[i + 1]`, stop at `i < n - 1`. Reading outside an array gives rubbish. Writing outside it can destroy other variables or crash the program.' },
  tests: ['4\n45 60 75 90', '3\n10 4 9', '1\n7', '5\n1 1 1 1 1', '2\n-5 5'], oracle: s => { const [n, ...a] = s.trim().split(/\s+/).map(Number); return Array.from({ length: n - 1 }, (_, i) => Math.abs(a[i + 1] - a[i])).join(' '); },
},
{
  id: 'b-decree', kind: 'bug', topic: 'Find the bug', title: 'A Decree in Disguise', level: 1, edits: 1,
  story: 'Every visitor to this cinema leaves with a member’s discount, to the manager’s dismay. {{metaphor|An order has slipped in wearing the costume of a question}}: a [[masquerade]] of a single character.',
  task: 'A ticket costs 50000. Members (1) pay 40000, and everybody else (0) pays the full price.', input: 'One integer: 1 for a member, 0 otherwise.', output: 'The price.',
  code: C`#include <stdio.h>
int main(void) {
    int member, price = 50000;
    scanf("%d", &member);
    if (member = 1) //!
        price = 40000;
    printf("%d\n", price);
    return 0;
}`,
  fix: [['member = 1)', 'member == 1)']],
  why: ['The condition is always true, and it also overwrites the variable', 'The condition is always false', 'The program does not compile', 'The price becomes 1'],
  hints: ['Run it in your head with the input 0. What does `member` hold after the `if` line?', 'Compare the sign inside the brackets with the sign on line 3.', 'One sign gives a value, the other compares.'],
  exegesis: { prose: '{{antithesis|One equals sign commands; two equals signs ask.}} The assignment yields 1, C regards any number but zero as true, and the discount becomes [[ubiquitous]].', plain: '`=` stores a value, `==` compares. `if (x = 1)` is always true. `if (x = 0)` is always false. gcc warns about this when you use `-Wall`.' },
  tests: ['1', '0'], oracle: s => (+s === 1 ? '40000' : '50000'),
},
{
  id: 'b-pennies', kind: 'bug', topic: 'Find the bug', title: 'The Vanishing Pennies', level: 1, edits: 1,
  story: 'A teacher’s averages all end in `.00`, a coincidence too tidy to be true. {{alliteration|Precious pennies perish}} somewhere between the sum and the screen. Find the [[culprit]].',
  task: 'The program should print the average of `n` marks with two decimals.', input: 'An integer `n`, then `n` integers.', output: 'The average with two decimals.', limits: '1 ≤ n ≤ 100',
  code: C`#include <stdio.h>
int main(void) {
    int n, mark, sum = 0;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        scanf("%d", &mark);
        sum += mark;
    }
    double average = sum / n; //!
    printf("%.2f\n", average);
    return 0;
}`,
  fix: [['sum / n', '(double)sum / n']],
  why: ['The fraction is lost before the result reaches the double', 'The sum is too large for an int', 'The last mark is never added', 'printf rounds the average to a whole number'],
  hints: ['What is 5 / 2 in C when both are ints?', 'The variable is a double, but what are the two sides of the division?', 'Make one side of the division a double before dividing.'],
  exegesis: { prose: 'The double arrives too late to help. {{metaphor|You cannot pour back what was spilled on the way to the glass.}} The division takes place between two ints, and only its [[truncated|truncate]] result is stored.', plain: 'The type of the result depends on the two numbers divided, not on where it is stored. Write `(double)sum / n`.' },
  tests: ['2\n80 85', '3\n90 90 91', '1\n70', '4\n10 20 30 40'], oracle: s => { const [n, ...a] = s.trim().split(/\s+/).map(Number); return (Math.round(100 * a.reduce((x, y) => x + y, 0) / n) / 100).toFixed(2); },
},
{
  id: 'b-canteen', kind: 'bug', topic: 'Find the bug', title: 'The Overcharged Noodles', level: 2, edits: 1,
  story: 'The canteen sells rice, noodles and steak, yet noodles are billed as steak. {{irony|The customers have noticed; the programmer has not.}} The complaints are no longer [[sporadic]].',
  task: 'Menu 1 costs 15000, menu 2 costs 22000 and menu 3 costs 30000. Any other number costs 0.', input: 'The menu number.', output: 'The price.',
  code: C`#include <stdio.h>
int main(void) {
    int menu, price;
    scanf("%d", &menu);
    switch (menu) {
        case 1:
            price = 15000;
            break;
        case 2:
            price = 22000; //!
        case 3:
            price = 30000;
            break;
        default:
            price = 0;
    }
    printf("%d\n", price);
    return 0;
}`,
  fix: [['price = 22000;', 'price = 22000;\n            break;']], lines: [11],
  why: ['After menu 2 sets its price, execution falls into case 3, which replaces it', 'Menu 2 never matches any case', 'default runs for every menu', 'price has no value when menu is 2'],
  hints: ['Follow menu 2 line by line until something stops it.', 'Compare the end of case 1 with the end of case 2.', 'A `break;` is missing.'],
  exegesis: { prose: 'The correct price is set, and a moment later it is overwritten. {{simile|It is like a letter sealed and then rewritten by the postman.}} A missing `break` is [[tacit]] permission to continue.', plain: 'End every case with `break;` unless you want it to fall into the next one.' },
  tests: ['2', '1', '3', '9'], oracle: s => String({ 1: 15000, 2: 22000, 3: 30000 }[+s] ?? 0),
},
{
  id: 'b-ledger', kind: 'bug', topic: 'Find the bug', title: 'The Ledger That Never Forgets', level: 2, edits: 2,
  story: 'Each stall in the market wants its own total. {{personification|The program, a sentimental accountant, cannot let yesterday go}}, and every figure carries the [[lingering]] weight of the last.',
  task: 'The program should read a table and print the total of each row.', input: 'Two integers `r` and `c`, then `r` rows of `c` integers.', output: 'One total per line.', limits: '1 ≤ r, c ≤ 50',
  code: C`#include <stdio.h>
int main(void) {
    int r, c, x;
    int total = 0; //!
    scanf("%d %d", &r, &c);
    for (int i = 0; i < r; i++) { //!
        for (int j = 0; j < c; j++) {
            scanf("%d", &x);
            total += x;
        }
        printf("%d\n", total);
    }
    return 0;
}`,
  fix: [['i < r; i++) {', 'i < r; i++) {\n        total = 0;']],
  why: ['Each total still contains the rows before it', 'The first row is skipped', 'The last column is never added', 'total starts with a random value'],
  hints: ['The first total is right and the second is too large. By how much?', 'How often does `total` become 0?', 'Set it to 0 at the start of every row.'],
  exegesis: { prose: 'Where a variable is reset matters as much as where it is changed. {{epigram|A clean slate is worth more than a clever sum.}} A total for each row belongs *inside* the loop over rows, and any other place is [[erroneously]] chosen.', plain: 'A total for everything is set to 0 before both loops. A total for each row is set to 0 inside the outer loop.' },
  tests: ['2 3\n1 2 3\n4 5 6', '3 1\n5\n5\n5', '1 2\n7 8', '2 2\n0 0\n-1 1'], oracle: s => { const [r, c, ...a] = s.trim().split(/\s+/).map(Number); return Array.from({ length: r }, (_, i) => a.slice(i * c, i * c + c).reduce((x, y) => x + y, 0)).join('\n'); },
},
{
  id: 'b-password', kind: 'bug', topic: 'Find the bug', title: 'The Contrary Doorman', level: 2, edits: 1,
  story: 'The doorman turns away everyone who knows the password and welcomes everyone who does not. {{paradox|Only the ignorant may enter.}} He is not [[obstinate]], merely misunderstood.',
  task: 'Print `Open` if the word is exactly `sesame`, otherwise print `Closed`.', input: 'One word of at most 30 letters.', output: '`Open` or `Closed`.',
  code: C`#include <stdio.h>
#include <string.h>
int main(void) {
    char word[31];
    scanf("%30s", word);
    if (strcmp(word, "sesame")) //!
        printf("Open\n");
    else
        printf("Closed\n");
    return 0;
}`,
  fix: [['"sesame"))', '"sesame") == 0)']],
  why: ['strcmp gives 0 for equal words, and 0 counts as false', 'strcmp compares only the first letter', 'The word is stored without its last letter', 'strcmp changes the word'],
  hints: ['What number does `strcmp` give when the two words are equal?', 'In an `if`, is that number true or false?', 'Compare the result with 0.'],
  exegesis: { prose: 'It measures difference, not likeness. {{paradox|Here nothing means everything}}: zero says that no difference lies between the two words. Compare the result with 0 and the meaning becomes [[unequivocal]].', plain: '`strcmp(a, b) == 0` means the strings are equal. Never compare strings with `==`, which only compares addresses.' },
  tests: ['sesame', 'open', 'sesam', 'Sesame', 'zebra', 'sesames', 'a'], oracle: s => (s === 'sesame' ? 'Open' : 'Closed'),
},
{
  id: 'b-champion', kind: 'bug', topic: 'Find the bug', title: 'The Phantom Champion', level: 2, edits: 1,
  story: 'In a winter of freezing records, the warmest day is announced as 0 degrees, a day that never happened. {{metaphor|The throne was occupied before the contest began.}} It is a [[presumptuous]] beginning.',
  task: 'The program should print the largest of `n` temperatures.', input: 'An integer `n`, then `n` integers.', output: 'The largest value.', limits: '1 ≤ n ≤ 100, -100 ≤ each value ≤ 100',
  code: C`#include <stdio.h>
int main(void) {
    int n, t[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        scanf("%d", &t[i]);
    int max = 0; //!
    for (int i = 0; i < n; i++)
        if (t[i] > max)
            max = t[i];
    printf("%d\n", max);
    return 0;
}`,
  fix: [['max = 0', 'max = t[0]']],
  why: ['If every value is negative, it prints 0, which is not in the list', 'It ignores the last value', 'It finds the smallest value instead', 'It fails when two values are equal'],
  hints: ['For which kind of list would this program be wrong?', 'Try -5, -3 and -9. Does any of them beat the starting value?', 'Begin with a value that is really in the list.'],
  exegesis: { prose: 'It succeeds in every test you are likely to think of, which is what makes it [[insidious]]. {{antithesis|A good champion comes from the crowd, not from the committee.}} Begin with the first element and no invented number can win.', plain: 'Start `max` and `min` with `a[0]`. Always test with negative numbers too.' },
  tests: ['3\n-5 -3 -9', '4\n10 30 20 5', '1\n-1', '2\n0 -7', '2\n-99 -98', '1\n-100'], oracle: s => String(Math.max(...s.trim().split(/\s+/).map(Number).slice(1))),
},
{
  id: 'b-librarian', kind: 'bug', topic: 'Find the bug', title: 'The Librarian Who Never Leaves', level: 3, edits: 1, timeout: 1000,
  story: 'She halves the shelf, and halves it again, until two books remain; then she examines the same one until the end of time. {{hyperbole|Dust has settled on her shoulders.}} Her method is sound and her last step [[futile|futility]].',
  task: 'Binary search: print the position of `x` in a sorted list, counting from 0, or -1 if it is absent.', input: 'An integer `n`, then `n` different integers in ascending order, then `x`.', output: 'The position, or -1.', limits: '1 ≤ n ≤ 100',
  code: C`#include <stdio.h>
int main(void) {
    int n, a[100], x, answer = -1;
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        scanf("%d", &a[i]);
    scanf("%d", &x);
    int low = 0, high = n - 1;
    while (low <= high && answer == -1) {
        int mid = (low + high) / 2;
        if (a[mid] == x)
            answer = mid;
        else if (a[mid] < x)
            low = mid; //!
        else
            high = mid - 1;
    }
    printf("%d\n", answer);
    return 0;
}`,
  fix: [['low = mid;', 'low = mid + 1;']],
  why: ['When low and high are neighbours, low stops moving and the loop never ends', 'It never looks at the first element', 'It works only when n is even', 'It reads past the end of the array'],
  hints: ['Try low = 3 and high = 4. What is mid?', 'If `a[mid]` is too small, can mid itself still be the answer?', 'Compare how `high` is changed with how `low` is changed.'],
  exegesis: { prose: 'Every pass must shrink the search, or the loop is condemned to repeat itself. The middle has been examined and found wanting, so to keep it is [[redundant]]. {{chiasmus|If the range does not shrink, the loop does not end; if the loop does not end, the range did not shrink.}}', plain: 'After checking `mid`, leave it out: `low = mid + 1` or `high = mid - 1`. Integer division rounds down, so `low = mid` can stay in one place for ever.' },
  tests: ['5\n10 20 30 40 50\n30', '5\n10 20 30 40 50\n50', '4\n1 3 5 7\n4', '1\n8\n8', '2\n1 2\n9', '6\n2 4 6 8 10 12\n2', '6\n2 4 6 8 10 12\n12', '3\n5 6 7\n1'], oracle: s => { const [n, ...a] = s.trim().split(/\s+/).map(Number); return String(a.slice(0, n).indexOf(a[n])); },
},
];
export const inquests = [...traces, ...bugs];
