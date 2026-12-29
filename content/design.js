// Program Design Methods material: pseudocode tasks and three system case studies.
const N = s => s.trim().split(/\s+/).map(Number);
const list = (...a) => a;

export const pseudoTasks = [
{ id: 'p-eligible', title: 'The Donor at the Gate', topic: 'Selection', level: 1,
  story: 'A library is grateful, but not [[lenient]]. {{personification|Its rules stand at the door with folded arms.}}',
  task: 'READ `age`, `books` and `days` (days since the last visit). PRINT `Accepted` if the age is 15 to 70, books is 1 to 20, and days is at least 7. Otherwise PRINT the first rule that fails, in this order: `Age`, `Books`, `Interval`.',
  hints: ['Test for failure first. Each failure has its own message.', 'An age fails when it is below 15 OR above 70.', 'Chain them: IF … THEN, ELSE IF … THEN, ELSE IF … THEN, ELSE.'],
  exegesis: { prose: 'In a flowchart each rule deserves its own diamond. Cramming three rules into one makes the diagram [[succinct]] but [[inscrutable]]: {{irony|the donor is refused, and even the system cannot say why.}} Separate decisions yield separate messages, and [[explicit]] refusals are kinder.', plain: 'Use one decision per rule so each failure gets its own message. Lecturers look for this in flowcharts too.' },
  ref: `BEGIN
READ age, books, days
IF age < 15 OR age > 70 THEN
  PRINT "Age"
ELSE IF books < 1 OR books > 20 THEN
  PRINT "Books"
ELSE IF days < 7 THEN
  PRINT "Interval"
ELSE
  PRINT "Accepted"
END IF
END`,
  oracle: s => { const [a, b, d] = N(s); return !(a >= 15 && a <= 70) ? 'Age' : !(b > 0 && b <= 20) ? 'Books' : d >= 7 ? 'Accepted' : 'Interval'; },
  tests: list('20 5 10', '14 5 10', '71 30 1', '15 20 7', '70 21 9', '30 0 9', '30 3 6'), mutants: [['age > 70', 'age >= 70'], ['days < 7', 'days <= 7']] },
{ id: 'p-login', title: 'Three Knocks', topic: 'Loops', level: 2,
  story: 'A door that listens for ever is no door at all. {{metaphor|Three knocks, and the lock turns to stone.}}',
  task: 'READ the correct `pin`, then READ guesses. PRINT `Welcome` when a guess is right and stop. After 3 wrong guesses PRINT `Locked`. Do not read a fourth guess.',
  hints: ['Two things can end the loop: success, or running out of attempts.', 'Keep `attempts` and a flag such as `ok`.', 'WHILE attempts < 3 AND NOT ok DO … END WHILE, then decide what to print.'],
  exegesis: { prose: 'The loop serves two masters, success and [[futility]], and its condition must [[acknowledge]] both. {{antithesis|The flag records whether we arrived; the counter records how often we tried.}} After the loop, ask the flag and not the counter: a correct third guess leaves the counter at three as well, a coincidence both small and [[insidious]].', plain: 'Loop while attempts < 3 AND NOT ok. After the loop check ok, because attempts can be 3 even when the last guess was right.' },
  ref: `READ pin
SET attempts = 0
SET ok = FALSE
WHILE attempts < 3 AND NOT ok DO
  READ guess
  SET attempts = attempts + 1
  IF guess = pin THEN
    SET ok = TRUE
  END IF
END WHILE
IF ok THEN
  PRINT "Welcome"
ELSE
  PRINT "Locked"
END IF`,
  oracle: s => { const [p, ...g] = N(s); return g.slice(0, 3).includes(p) ? 'Welcome' : 'Locked'; },
  tests: list('1234 1234', '1234 1 2 3', '1234 1 1234', '1234 1 2 1234', '7 8 9 10 7'), mutants: [['IF ok THEN\n  PRINT', 'IF attempts < 3 THEN\n  PRINT'], ['attempts < 3', 'attempts < 4']] },
{ id: 'p-points', title: 'The Price of Generosity', topic: 'Loops', level: 2,
  story: 'Every book given earns five points. {{epigram|Virtue is its own reward, but the points help.}}',
  task: 'READ `n`, then n numbers of books donated. Each book is worth 5 points. PRINT the total as `Points: X`. Then PRINT the best reward: `Stationery` for 75 points or more, `Book` for 30 or more, otherwise `Nothing`.',
  hints: ['An accumulator starts at 0 and grows inside the loop.', 'FOR i = 1 TO n, with READ and SET inside.', 'Check 75 before 30.'],
  exegesis: { prose: 'An accumulator must begin at zero *before* the loop. Place that line inside, and {{personification|the total forgets its past on every turn}}. The order of tests is equally [[pivotal]]: ask about 30 first and the richer donor is [[relegated|relegate]] to the lesser prize. Name the fixed rules, 5, 30 and 75, as constants, for a bare number is [[inscrutable]] a month later.', plain: 'Set the total to 0 before the loop. Test the largest limit first. In your exam tables, list 5, 30 and 75 as constants.' },
  ref: `READ n
SET total = 0
FOR i = 1 TO n
  READ books
  SET total = total + books * 5
END FOR
PRINT "Points: ", total
IF total >= 75 THEN
  PRINT "Stationery"
ELSE IF total >= 30 THEN
  PRINT "Book"
ELSE
  PRINT "Nothing"
END IF`,
  oracle: s => { const t = 5 * N(s).slice(1).reduce((a, b) => a + b, 0); return `Points: ${t}\n${t > 74 ? 'Stationery' : t > 29 ? 'Book' : 'Nothing'}`; },
  tests: list('3 5 5 5', '1 6', '0', '2 2 3', '1 14'), mutants: [['total >= 75', 'total > 75'], ['total >= 30', 'total > 30']] },
{ id: 'p-validate', title: 'The Suspicious Clerk', topic: 'Strings', level: 3,
  story: 'The clerk reads each address [[meticulously|meticulous]]. {{simile|He treats a missing dot like a missing child.}}',
  task: 'READ `email` (one word). PRINT `Valid` if it has exactly one `@`, at least one character before it, and a `.` somewhere after it that is neither directly after the `@` nor the last character. Otherwise PRINT `Invalid`.',
  hints: ['Positions start at 0, so the last one is LENGTH(email) - 1. Read a character with email[i].', 'Walk through once. Count the @ signs and remember where you saw one.', 'A dot counts only if an @ was already seen, i > at + 1, and i < LENGTH(email) - 1.'],
  exegesis: { prose: 'Input validation is {{metaphor|the immune system of a program}}: tiresome until the day it is absent. One pass suffices if you [[retain]] what matters, namely a count, a position and a flag. Real addresses obey more [[convoluted]] rules, yet for a flowchart this is [[ample]]. {{anaphora|Check that it exists, check that it is shaped rightly, check that it is new.}}', plain: 'Loop over the characters once and remember the @ position. In exam flowcharts, include three checks: not empty, correct format, not already registered.' },
  ref: `READ email
SET n = LENGTH(email)
SET ats = 0
SET at = -1
SET dot = FALSE
FOR i = 0 TO n - 1
  IF email[i] = "@" THEN
    SET ats = ats + 1
    SET at = i
  ELSE IF email[i] = "." AND ats > 0 AND i > at + 1 AND i < n - 1 THEN
    SET dot = TRUE
  END IF
END FOR
IF ats = 1 AND at > 0 AND dot THEN
  PRINT "Valid"
ELSE
  PRINT "Invalid"
END IF`,
  oracle: s => (/^[^@]+@[^@]+\.[^@]+$/.test(s.trim()) ? 'Valid' : 'Invalid'),
  tests: list('ana@mail.com', 'ana.mail.com', '@mail.com', 'a@b@c.com', 'a.b@mail', 'a@.com', 'a@mail.', 'x.y@z.co.id'), mutants: [['ats = 1', 'ats > 0'], ['AND i > at + 1 ', ''], ['at > 0', 'at >= 0']] },
{ id: 'p-stock', title: 'The Anxious Storekeeper', topic: 'Arrays', level: 3,
  story: 'Shelves empty faster than hearts. {{hyperbole|The storekeeper counts his stock a thousand times a night.}}',
  task: 'READ `n`, then n stock levels. READ item numbers (1 to n) until 0. Each one sells a unit: reduce that stock, or PRINT `Sold out: ITEM` if it has none left. At the end PRINT `Remaining: X`, the sum of all stock.',
  hints: ['Store the levels in stock[1] to stock[n].', 'The 0 is a sentinel. READ once before the loop and once at the end of it.', 'WHILE item <> 0 DO … READ item … END WHILE'],
  exegesis: { prose: 'A sentinel is a value that means *stop*, {{simile|like the last page of a book left deliberately blank}}. It demands a [[preliminary]] read before the loop and another at its end. {{antithesis|The first opens the conversation; the second keeps it alive.}} Forget the latter and the same item is sold [[incessantly]].', plain: 'Sentinel pattern: READ, WHILE not sentinel, process, READ again. The second READ is what lets the loop end.' },
  ref: `READ n
FOR i = 1 TO n
  READ stock[i]
END FOR
READ item
WHILE item <> 0 DO
  IF stock[item] > 0 THEN
    SET stock[item] = stock[item] - 1
  ELSE
    PRINT "Sold out: ", item
  END IF
  READ item
END WHILE
SET total = 0
FOR i = 1 TO n
  SET total = total + stock[i]
END FOR
PRINT "Remaining: ", total`,
  oracle: s => { const v = N(s), st = v.slice(1, v[0] + 1), o = []; for (const i of v.slice(v[0] + 1)) { if (!i) break; if (st[i - 1]) st[i - 1]--; else o.push('Sold out: ' + i); } return [...o, 'Remaining: ' + st.reduce((a, b) => a + b, 0)].join('\n'); },
  tests: list('3 2 1 0 1 2 2 3 0', '1 5 0', '2 1 1 1 1 2 2 0', '2 3 3 1 2 1 0'), mutants: [['stock[item] > 0', 'stock[item] >= 0'], ['FOR i = 1 TO n\n  SET total', 'FOR i = 2 TO n\n  SET total']] },
{ id: 'p-delegate', title: 'The Art of Delegation', topic: 'Functions', level: 3,
  story: 'A wise ruler [[delegates|delegate]]. {{chiasmus|The main program should know what is done, not do what is known.}}',
  task: 'Write a FUNCTION `fee(days, member)` that RETURNs a late fee: 2000 per day, at most 50000, and half of that result for a member (`Y`). READ `days` and `member`, then PRINT `Fee: X`.',
  mustHave: { re: '^\\s*FUNCTION\\s+fee\\s*\\(', text: 'Define FUNCTION fee(days, member).' },
  hints: ['A function receives values, works, and RETURNs one result. It should not READ or PRINT.', 'Compute, then apply the maximum, then halve.', 'FUNCTION fee(days, member) … RETURN amount … END FUNCTION'],
  exegesis: { prose: 'An IPO chart is {{metaphor|a contract signed before the work begins}}: here is what I receive, here is what I do, here is what I return. A function that also reads and prints is [[presumptuous]], for it meddles beyond its [[mandate]]. Keep it pure and it becomes [[versatile]], fit for any caller. {{epigram|A good function is like a good secret: it has one keeper and no side effects.}}', plain: 'Parameters are the Input column, the steps are Process, and RETURN is Output. Leave READ and PRINT to the main program. The order matters: cap first, then halve.' },
  ref: `FUNCTION fee(days, member)
  SET amount = days * 2000
  IF amount > 50000 THEN
    SET amount = 50000
  END IF
  IF member = "Y" THEN
    SET amount = amount / 2
  END IF
  RETURN amount
END FUNCTION

BEGIN
READ days, member
PRINT "Fee: ", fee(days, member)
END`,
  oracle: s => { const [d, m] = s.trim().split(' '); return 'Fee: ' + Math.min(+d * 2000, 50000) / (m === 'Y' ? 2 : 1); },
  tests: list('3 N', '3 Y', '100 N', '100 Y', '0 Y', '25 N', '30 Y'), mutants: [['amount = 50000', 'amount = 5000'], ['amount / 2', 'amount']] },
];
for (const p of pseudoTasks) p.starter = p.mustHave ? 'FUNCTION fee(days, member)\n\nEND FUNCTION\n\nBEGIN\n\nEND\n' : 'BEGIN\n\nEND\n';

export const pseudoTests = p => p.tests.map((t, i) => ({ stdin: t, out: p.oracle(t), sample: i < 2 }));

const v = (name, match, types, typeHint, kind, clue, why) => ({ name, match, types, typeHint, kind, clue, why });
const txt = ['text'], int = ['int'], money = ['real', 'int'], date = ['text', 'date'], flag = ['int', 'bool', 'char'];
const id = (name, match, clue) => v(name, match, ['int', 'text'], 'int', 'derived', clue, 'The system generates identifiers; users never type them.');
const text = (name, match, clue, why = 'It is text that the user types.') => v(name, match, txt, 'char[n] or string', 'input', clue, why);
const konst = (name, match, clue, why, types = int) => v(name, match, types, types === int ? 'int' : 'float', 'constant', clue, why);
const m = (miss, ...match) => ({ miss, match });

export const cases = [
{ id: 'ruang-baca', title: 'Ruang Baca', source: 'Based on your mid-exam study guide', level: 2,
  story: 'A community library wants its book donations tamed. {{metaphor|At present its records are a drawer full of loose threads.}}',
  brief: ['Donors register with full name, email, phone number, date of birth, city and password, then log in.', 'They view drop-off locations (name, address, opening hours, collection schedule), then choose a date and time slot.', 'A donor must be 15 to 70 years old, bring at most 20 books per visit, and wait at least 7 days between successful visits. Otherwise the system refuses the booking.', 'Each donation record holds the date, location, number of books and status. Donors can see their history.', 'Each donated book earns 5 points. 30 points buy a light-reading book, 75 points buy a stationery set. Points spent are deducted.', 'Donors who give 25 books in one calendar year may claim one certificate for that year.'],
  variables: [
    id('donor_id', ['^donor id|donatur id|id don(or|atur)$|user id'], 'What identifies one donor from another?'),
    text('full_name', ['full name|^name$|donor name|nama'], 'What does a donor call themself?'), text('email', ['email'], 'Which contact detail must be unique?'),
    text('phone_number', ['phone|telp|hp'], 'How might the library call?', 'A phone number is text: it can start with 0 and you never do sums with it.'),
    v('date_of_birth', ['birth|dob|lahir'], date, 'char[11] or date', 'input', 'Which fact never changes but makes the age change?', 'The donor types a date, and the system works out the age.'),
    text('city', ['city|kota|residence'], 'Where does the donor live?'), text('password', ['password'], 'What proves identity at login?'),
    v('age', ['^age$|donor age|usia|umur'], int, 'int', 'derived', 'What does the system work out from the birth date?', 'Age is calculated from the date of birth, never asked for.'),
    id('dropoff_id', ['(drop ?off|location) id'], 'What identifies a place?'),
    v('dropoff_name', ['(drop ?off|location) name'], txt, 'char[n] or string', 'derived', 'What is a place called?', 'The donor does not type it; the system reads it from storage.'),
    v('schedule_date', ['(schedule|appointment|visit|selected) ?.*date|^date$'], date, 'char[11] or date', 'input', 'Which day does the donor choose?', 'The donor picks it.'),
    v('time_slot', ['slot|(schedule|appointment).*time'], date, 'char[6] or string', 'input', 'Which hour does the donor choose?', 'The donor picks it.'),
    id('appointment_id', ['appointment id|booking id'], 'What identifies one booking?'),
    v('book_count', ['^(book|books|number of books|num books|total books|jumlah buku)( count| donated)?$|^book (qty|quantity|amount)'], int, 'int', 'input', 'How much is brought on one visit?', 'Books are whole, and the donor states the number.'),
    id('donation_id', ['donation id'], 'What identifies one gift?'),
    v('donation_status', ['status'], ['text', 'int', 'char', 'bool'], 'char[n] or int', 'derived', 'How do you know a gift succeeded?', 'The system sets it.'),
    v('days_since_last', ['days since|interval ?days|last (donation|drop)|days passed'], int, 'int', 'derived', 'What must be measured to enforce the waiting period?', 'It is the difference between two dates, so the system calculates it.'),
    v('points', ['^points?$|point(s)? balance|balance'], int, 'int', 'derived', 'What grows with generosity and shrinks with rewards?', 'The system adds and subtracts it.'),
    v('annual_book_count', ['annual.*(count|books|donat)|(count|books).*year|yearly'], int, 'int', 'derived', 'Which total resets every January?', 'The system counts it for each year.'),
    v('already_claimed', ['claim'], flag, 'int (0 or 1) or bool', 'derived', 'How do you prevent a second certificate?', 'It is a yes or no flag that the system keeps.'),
    konst('MIN_AGE', ['min.* age|age min'], 'What is the youngest permitted age?', 'The limit 15 is a fixed rule.'), konst('MAX_AGE', ['max.* age|age max'], 'What is the oldest permitted age?', 'The limit 70 is a fixed rule.'),
    konst('MAX_BOOKS', ['max.* books?|books? max|book limit'], 'What is the limit per visit?', 'The limit 20 is a fixed rule.'), konst('MIN_INTERVAL', ['min.* (interval|days)|interval min|^interval$|waiting'], 'How long must a donor wait?', 'The 7 days are a fixed rule.'),
    konst('POINTS_PER_BOOK', ['points? per book|point.* each'], 'What is one book worth?', 'The value 5 is a fixed rule.')],
  ipo: [
    { name: 'registerDonor', match: ['regist|sign ?up'], clue: 'How does a stranger become a donor?', inputs: [m('the name is missing.', 'name'), m('the email is missing.', 'email'), m('the date of birth is missing. The age rule depends on it.', 'birth|dob'), m('the password is missing.', 'password')], notInputs: [m('donor_id is generated by the system, so it is an output.', 'donor id'), m('age is calculated from the date of birth, so it is not an input.', '\\bage\\b')], process: [m('check whether the email is already registered.', '(check|valid|verif|exist|unique|duplicate|already).*email|email.*(exist|unique|duplicate|already|registered)'), m('save the new donor to storage.', 'save|store|insert|write|add|simpan')], outputs: [m('return donor_id, because the next functions need it.', 'donor id|id')], model: ['full_name, email, phone_number, date_of_birth, city, password', '1. Validate that no field is empty\n2. Check whether email exists in DataDonor\n3. If it exists, ask for another email\n4. Save the record to DataDonor and generate donor_id', 'donor_id'] },
    { name: 'loginDonor', match: ['log ?in|sign ?in|authent'], clue: 'How does a donor prove who they are?', inputs: [m('the email is missing.', 'email'), m('the password is missing.', 'password')], process: [m('look for the email in storage.', '(find|search|check|look|match|read|verif|compare).*email|email'), m('compare the password.', 'password')], outputs: [m('return donor_id so the system knows who logged in.', 'id|session')], model: ['email, password', '1. Find email in DataDonor\n2. If absent, report "Email not found"\n3. Compare password\n4. If different, report "Wrong password"', 'donor_id'] },
    { name: 'scheduleDropoff', match: ['schedul|book.*(slot|drop|appoint)|appointment'], clue: 'Which function guards the three rules?', inputs: [m('donor_id is missing: whose booking is it?', 'donor id|donor'), m('the location is missing.', 'drop ?off|location'), m('the date or time slot is missing.', 'date|slot|time'), m('the number of books is missing.', 'book')], notInputs: [m('appointment_id is generated, so it is an output.', 'appointment id')], process: [m('check the age limits, 15 to 70.', '\\bage\\b'), m('check the limit of 20 books.', '20|max.*book|book.*(limit|max|count)'), m('check the 7-day interval.', '7|interval|days'), m('save the appointment.', 'save|store|insert|create|write')], outputs: [m('return appointment_id or the reason for refusal.', 'appointment|status|message')], model: ['donor_id, dropoff_id, schedule_date, time_slot, book_count', '1. Calculate age and check 15 to 70\n2. Check book_count is 1 to 20\n3. Check days_since_last is at least 7\n4. If a rule fails, refuse and give the reason\n5. Save the appointment to DataDonation', 'appointment_id, appointment_status'] },
    { name: 'calculatePoints', match: ['point|earn'], clue: 'How does generosity become currency?', inputs: [m('the number of donated books is missing.', 'book|donation')], process: [m('multiply the books by 5.', '5|multipl|per book'), m('add the result to the balance and save it.', 'add|update|save|balance')], outputs: [m('return the new balance.', 'point|balance')], model: ['donor_id, book_count', '1. new_points = book_count * 5\n2. Add new_points to points\n3. Save points to DataReward', 'points'] },
    { name: 'redeemReward', match: ['redeem|reward|exchange'], clue: 'How is currency spent?', inputs: [m('the donor is missing.', 'donor'), m('the chosen reward is missing.', 'reward|type|choice')], process: [m('check that there are enough points.', 'enough|check.*point|point.*(>=|at least|suffic|less|compare)|balance'), m('deduct the cost.', 'deduct|subtract|reduce|minus')], outputs: [m('return the new balance or redemption_id.', 'point|balance|redemption|status')], model: ['donor_id, reward_type', '1. Set reward_cost to 30 or 75\n2. Check that points is at least reward_cost\n3. If not enough, refuse\n4. Subtract reward_cost from points and save', 'redemption_id, points'] }],
  dfd: { entity: [{ name: 'Donor', match: ['donor|donatur'], clue: 'Who is the only kind of user?' }],
    process: [{ name: 'Manage Registration and Login', match: ['regist|account|log ?in'], clue: 'Where do accounts come from?' }, { name: 'Manage Drop-off Schedule', match: ['schedul|appointment|drop ?off|booking'], clue: 'What arranges visits?' }, { name: 'Record Donation', match: ['donation|history'], clue: 'What records a completed gift?' }, { name: 'Manage Points and Rewards', match: ['point|reward|redeem'], clue: 'What handles the points?' }, { name: 'Issue Annual Certificate', match: ['certif|annual'], clue: 'What honours a year of giving?' }],
    store: [{ name: 'DataDonor', match: ['donor|donatur|user|account'], clue: 'Where do people live in the data?' }, { name: 'DataDropoff', match: ['drop ?off|location|lokasi|schedule'], clue: 'Where are places kept?' }, { name: 'DataDonation', match: ['donation|donasi|history|appointment'], clue: 'Where is history kept?' }, { name: 'DataReward', match: ['reward|point'], clue: 'Where are points kept?' }],
    model: `ENTITY Donor
PROCESS 1 Manage Registration
PROCESS 2 Manage Drop-off Schedule
PROCESS 3 Record Donation
PROCESS 4 Manage Points and Rewards
PROCESS 5 Issue Annual Certificate
STORE D1 DataDonor
STORE D2 DataDropoff
STORE D3 DataDonation
STORE D4 DataReward

Donor -> 1: registration data
1 -> Donor: donor_id
1 -> D1: donor record
Donor -> 2: chosen place, date and slot
2 -> Donor: appointment status
D1 -> 2: date of birth
D2 -> 2: available locations
2 -> D2: reserved slot
2 -> D3: appointment
Donor -> 3: delivered books
D3 -> 3: appointment
3 -> D3: donation record
3 -> 4: book_count
Donor -> 4: reward choice
4 -> Donor: point balance
4 -> D4: updated points
D4 -> 4: current points
D3 -> 5: annual book count
Donor -> 5: certificate claim
5 -> Donor: certificate
5 -> D4: claim status` } },
{ id: 'shopmate', title: 'ShopMate', source: 'Based on the 2025/2026 mid-exam paper', level: 3,
  story: 'Buyers, sellers and administrators share one marketplace. {{simile|Like neighbours sharing a wall, they need clear boundaries.}}',
  brief: ['Customers sign up with email, full name, home address and phone number, or through Google or Facebook. An admin approves the account.', 'Sellers register with business name, email, bank account, phone number and a business licence, which an admin verifies.', 'Sellers list products with description, price and stock. Customers browse, search and view details.', 'Customers add items to a cart, review it and check out by credit card, PayPal or bank transfer.', 'Customers follow the order status and the estimated delivery. Sellers update shipments. Administrators monitor transactions.', 'For practice, one rule is added here: a password must have at least 8 characters.'],
  variables: [
    id('customer_id', ['(customer|user) id'], 'What identifies a buyer?'), text('full_name', ['full name|customer name|^name$'], 'What is the buyer called?'), text('email', ['email'], 'Where does the confirmation go?'),
    text('home_address', ['address'], 'Where does the parcel go?'), text('phone_number', ['phone'], 'How does the courier call?', 'A phone number is text: it can start with 0 and you never do sums with it.'),
    v('account_status', ['(account|approval|verification|approved).*|is (approved|verified)'], ['text', ...flag], 'char[n] or int', 'derived', 'How do you know the admin agreed?', 'The system sets it after the admin decides.'),
    id('seller_id', ['seller id'], 'What identifies a merchant?'), text('business_name', ['business name|shop name|store name|seller name'], 'What is the shop called?'), text('bank_account', ['bank'], 'Where do earnings go?', 'An account number is text: no arithmetic, and leading zeros matter.'), text('business_license', ['licen[sc]e'], 'What document proves the shop is lawful?', 'The seller uploads a file, so store its path as text.'),
    id('product_id', ['product id|item id'], 'What identifies an article?'), text('product_name', ['product name|item name'], 'What is the article called?'), text('description', ['desc'], 'What persuades the buyer?'),
    v('price', ['price'], money, 'float', 'input', 'What does one article cost?', 'The seller types an amount of money.'), v('stock', ['stock'], int, 'int', 'input', 'How many articles are available?', 'The seller types a whole number.'),
    v('quantity', ['quantity|qty'], int, 'int', 'input', 'How many does the buyer want?', 'The buyer chooses a whole number.'), v('total_price', ['total|subtotal'], money, 'float', 'derived', 'What must be paid in the end?', 'It is price times quantity, added up by the system.'),
    v('payment_method', ['payment|pay method'], ['text', 'int', 'char'], 'char[n] or int', 'input', 'Card, PayPal or transfer: what holds the choice?', 'The buyer picks it.'), id('order_id', ['order id'], 'What identifies a purchase?'),
    v('order_status', ['(order|shipment|shipping|delivery) status'], ['text', 'int', 'char'], 'char[n] or int', 'derived', 'Where is the parcel in its journey?', 'The system records it as the shipment moves.'),
    v('estimated_delivery', ['estimat|delivery (date|time)|eta'], ['text', 'date', 'int'], 'char[11] or date', 'derived', 'When should the parcel arrive?', 'The system estimates it.'),
    konst('MIN_PASSWORD_LENGTH', ['min.*pass|pass.*min'], 'Which fixed rule protects accounts?', 'The minimum of 8 is a fixed rule.')],
  ipo: [
    { name: 'registerCustomer', match: ['regist.*(cust|buyer|user)|cust.*regist|sign ?up'], clue: 'How does a visitor become a buyer?', inputs: [m('the email is missing.', 'email'), m('the full name is missing.', 'name'), m('the address is missing.', 'address'), m('the phone number is missing.', 'phone')], notInputs: [m('customer_id is generated, so it is an output.', 'customer id')], process: [m('validate the fields: not empty, correct format.', 'valid|empty|format'), m('wait for or request admin approval.', 'admin|approv|verif'), m('save the customer.', 'save|store|insert|write')], outputs: [m('return customer_id or the account status.', 'id|status')], model: ['email, full_name, home_address, phone_number', '1. Validate that no field is empty\n2. Validate email and phone formats\n3. Check that email is not registered\n4. Save with status "pending" and send to admin for approval', 'customer_id, account_status'] },
    { name: 'verifySeller', match: ['(verif|approv|regist).*seller|seller.*(verif|regist|approv)'], clue: 'How does a merchant earn trust?', inputs: [m('the licence is missing.', 'licen[sc]e'), m('the business is missing.', 'business|seller')], process: [m('the admin reviews the licence.', 'review|check|admin|verif'), m('update the status.', 'updat|save|grant|set|store')], outputs: [m('return the seller status.', 'status|id|access')], model: ['seller_id, business_name, business_license, bank_account', '1. Admin reviews business_license\n2. If invalid, reject and give a reason\n3. If valid, set account_status to approved and save', 'account_status'] },
    { name: 'searchProduct', match: ['search|browse|find.*product'], clue: 'How is an article found?', inputs: [m('the search keyword is missing.', 'keyword|query|name|search')], process: [m('compare the keyword with the catalogue.', 'compar|match|search|find|filter|read'), m('show a message if nothing matches.', 'not found|no (match|result|product)|empty|if')], outputs: [m('return the list of products.', 'product|list|result')], model: ['keyword', '1. Read products from DataProduct\n2. Compare keyword with each product_name\n3. If nothing matches, report "Not found"', 'product_list'] },
    { name: 'checkout', match: ['check ?out|payment|pay\\b|order.*creat|place.*order'], clue: 'How does a cart become an order?', inputs: [m('the cart or items are missing.', 'cart|item|product'), m('the payment method is missing.', 'payment|method')], notInputs: [m('the total is calculated, so it is not an input.', 'total')], process: [m('check that the stock is sufficient.', 'stock'), m('calculate the total.', 'total|sum|calculat'), m('process the payment.', 'pay')], outputs: [m('return order_id or a receipt.', 'order|receipt|status')], model: ['customer_id, cart_items, payment_method', '1. Check stock for each item\n2. Calculate total_price\n3. Process the payment\n4. If payment fails, cancel\n5. Reduce stock and save the order', 'order_id, order_status'] },
    { name: 'updateShipment', match: ['ship|track|(update|order).*status|deliver'], clue: 'How does news of the parcel travel?', inputs: [m('order_id is missing.', 'order'), m('the new status is missing.', 'status')], process: [m('find the order.', 'find|search|check|read|look'), m('save the new status.', 'updat|save|store|write')], outputs: [m('return the updated status or estimate.', 'status|estimat|deliver')], model: ['order_id, new_status', '1. Find order_id in DataOrder\n2. Check that the seller owns the order\n3. Save new_status and recalculate estimated_delivery', 'order_status, estimated_delivery'] }],
  dfd: { entity: [{ name: 'Customer', match: ['customer|buyer'], clue: 'Who buys?' }, { name: 'Seller', match: ['seller|merchant'], clue: 'Who sells?' }, { name: 'Admin', match: ['admin'], clue: 'Who approves?' }],
    process: [{ name: 'Manage Registration', match: ['regist|account'], clue: 'Where do accounts come from?' }, { name: 'Manage Product Catalogue', match: ['product|catalog'], clue: 'Where are goods listed and found?' }, { name: 'Process Order and Payment', match: ['check ?out|order|payment|cart'], clue: 'Where does money move?' }, { name: 'Track Shipment', match: ['track|ship|deliver'], clue: 'Where is delivery followed?' }],
    store: [{ name: 'DataUser', match: ['user|customer|account|seller'], clue: 'Where are people kept?' }, { name: 'DataProduct', match: ['product|catalog|stock'], clue: 'Where are goods kept?' }, { name: 'DataOrder', match: ['order|transaction'], clue: 'Where are purchases kept?' }],
    model: `ENTITY Customer
ENTITY Seller
ENTITY Admin
PROCESS 1 Manage Registration
PROCESS 2 Manage Product Catalogue
PROCESS 3 Process Order and Payment
PROCESS 4 Track Shipment
STORE D1 DataUser
STORE D2 DataProduct
STORE D3 DataOrder

Customer -> 1: customer details
Seller -> 1: business details and licence
Admin -> 1: approval decision
1 -> Admin: pending accounts
1 -> Customer: account status
1 -> Seller: account status
1 -> D1: user record
D1 -> 1: existing emails
Seller -> 2: product details
Customer -> 2: search keyword
2 -> Customer: product list
2 -> D2: product record
D2 -> 2: product data
Customer -> 3: cart and payment method
D2 -> 3: price and stock
3 -> D3: order record
3 -> D2: reduced stock
3 -> Customer: receipt
Seller -> 4: shipment status
D3 -> 4: order data
4 -> D3: updated status
4 -> Customer: delivery estimate
4 -> Admin: transaction report` } },
{ id: 'klinik-senja', title: 'Klinik Senja', source: 'An original case, unseen in class', level: 3,
  story: 'A clinic opens at dusk, when the queues are longest. {{personification|Its paper appointment book has begun to groan.}}',
  brief: ['Patients register with full name, national ID number, phone number and date of birth.', 'They choose a doctor, a date and a time slot. A doctor sees at most 15 patients a day.', 'A patient may cancel, but not within 2 hours of the appointment.', 'The doctor records a diagnosis and a prescription after each consultation.', 'The cashier takes payment. A consultation costs Rp75000 plus the medicine. Patients aged 60 or more get 20% off the consultation.', 'Patients can view their medical history.'],
  variables: [
    id('patient_id', ['patient id'], 'What identifies a patient inside the system?'), text('full_name', ['full name|patient name|^name$'], 'What is the patient called?'), text('national_id', ['national|nik|ktp|identity'], 'Which official number do they bring?', 'Sixteen digits overflow an int, and you never do sums with them, so it is text.'), text('phone_number', ['phone'], 'How are they reached?', 'A phone number is text: it can start with 0 and you never do sums with it.'),
    v('date_of_birth', ['birth|dob'], date, 'char[11] or date', 'input', 'Which fact decides the discount?', 'The patient types a date, and the system works out the age.'), v('age', ['^age$|patient age'], int, 'int', 'derived', 'What does the birth date become?', 'It is calculated from the date of birth.'),
    id('doctor_id', ['doctor id'], 'What identifies a doctor?'), v('appointment_date', ['(appointment|visit|schedule).*date|^date$'], date, 'char[11] or date', 'input', 'Which day is chosen?', 'The patient picks it.'), v('time_slot', ['slot|(appointment|schedule).*time'], date, 'char[6] or string', 'input', 'Which hour is chosen?', 'The patient picks it.'),
    id('appointment_id', ['appointment id|booking id'], 'What identifies a visit?'), v('daily_patient_count', ['(daily|patient).*count|patients (today|per day)|queue'], int, 'int', 'derived', 'What must be counted to respect the doctor’s limit?', 'The system counts the bookings.'), v('hours_until_appointment', ['hours|time (left|until|before)'], ['int', 'real'], 'int or float', 'derived', 'What must be measured before allowing a cancellation?', 'It is the difference between two times.'),
    text('diagnosis', ['diagnos'], 'What does the doctor conclude?', 'The doctor types it as text.'), text('prescription', ['prescri'], 'What does the doctor recommend?', 'The doctor types it as text.'), v('medicine_cost', ['medicine|drug'], money, 'float', 'input', 'Which part of the bill varies?', 'The cashier enters the amount.'),
    v('discount', ['^discount( amount)?$'], money, 'float', 'derived', 'What do older patients save?', 'It is calculated from the age and the fee.'), v('total_cost', ['total'], money, 'float', 'derived', 'What is finally paid?', 'The system adds it up.'),
    konst('MAX_PATIENTS', ['max.*patient|patient.*(max|limit)'], 'What is the doctor’s daily limit?', 'The limit 15 is a fixed rule.'), konst('CONSULTATION_FEE', ['fee|consultation (cost|price)'], 'Which part of the bill never varies?', 'Rp75000 is a fixed rule.', ['int', 'real']), konst('DISCOUNT_RATE', ['rate|discount perc'], 'What fraction is taken off?', '20% is a fixed rule, and 0.20 needs a real type.', ['real']), konst('MIN_CANCEL_HOURS', ['cancel'], 'How late is too late to cancel?', 'The 2 hours are a fixed rule.')],
  ipo: [
    { name: 'registerPatient', match: ['regist'], clue: 'How does a stranger become a patient?', inputs: [m('the name is missing.', 'name'), m('the national ID is missing.', 'national|nik|identity'), m('the date of birth is missing.', 'birth|dob')], notInputs: [m('patient_id is generated, so it is an output.', 'patient id'), m('age is calculated, so it is not an input.', '\\bage\\b')], process: [m('check whether the patient already exists.', 'exist|duplicate|already|registered|unique|check'), m('save the patient.', 'save|store|insert|write')], outputs: [m('return patient_id.', 'id')], model: ['full_name, national_id, phone_number, date_of_birth', '1. Validate that no field is empty\n2. Check that national_id is not registered\n3. Save to DataPatient', 'patient_id'] },
    { name: 'bookAppointment', match: ['book|schedul|make.*appoint|create.*appoint'], clue: 'How is a place in the queue won?', inputs: [m('the patient is missing.', 'patient'), m('the doctor is missing.', 'doctor'), m('the date or slot is missing.', 'date|slot|time')], notInputs: [m('appointment_id is generated, so it is an output.', 'appointment id')], process: [m('check the limit of 15 patients.', '15|max|limit|count|full'), m('check that the slot is free.', 'slot|available|free|taken'), m('save the appointment.', 'save|store|insert|write|creat')], outputs: [m('return appointment_id or a refusal.', 'appointment|status|message')], model: ['patient_id, doctor_id, appointment_date, time_slot', '1. Count the doctor\'s patients on that date\n2. If the count is 15, refuse\n3. Check that the slot is free\n4. Save to DataAppointment', 'appointment_id'] },
    { name: 'cancelAppointment', match: ['cancel'], clue: 'How does one withdraw politely?', inputs: [m('appointment_id is missing.', 'appointment')], process: [m('check the 2-hour limit.', '2|hour|time'), m('update or delete the appointment.', 'updat|delet|remov|cancel|status|save')], outputs: [m('return the new status.', 'status|message|cancel')], model: ['appointment_id', '1. Calculate hours_until_appointment\n2. If it is less than 2, refuse\n3. Set the status to cancelled and save', 'appointment_status'] },
    { name: 'recordConsultation', match: ['record|consult|diagnos|medical'], clue: 'How is the doctor’s conclusion kept?', inputs: [m('the appointment or patient is missing.', 'appointment|patient'), m('the diagnosis is missing.', 'diagnos'), m('the prescription is missing.', 'prescri')], process: [m('check that the appointment exists.', 'check|find|valid|verif|exist'), m('save the record.', 'save|store|insert|write')], outputs: [m('return the medical record.', 'record|status|id')], model: ['appointment_id, diagnosis, prescription', '1. Check that appointment_id exists\n2. Validate that diagnosis is not empty\n3. Save to DataMedicalRecord', 'record_id'] },
    { name: 'calculateBill', match: ['bill|pay|cost|total|fee'], clue: 'How is the final sum reached?', inputs: [m('the medicine cost is missing.', 'medicine'), m('the patient or age is missing.', 'patient|age|appointment')], notInputs: [m('the total is calculated, so it is an output.', 'total')], process: [m('check whether the age is 60 or more.', '60|\\bage\\b'), m('apply 20% to the consultation only.', '20|discount'), m('add the medicine cost.', 'medicine|add|sum|total')], outputs: [m('return the total.', 'total|bill|receipt')], model: ['patient_id, medicine_cost', '1. Set fee to 75000\n2. If age is at least 60, reduce fee by 20%\n3. total_cost = fee + medicine_cost\n4. Save the payment', 'total_cost'] }],
  dfd: { entity: [{ name: 'Patient', match: ['patient'], clue: 'Who comes to be healed?' }, { name: 'Doctor', match: ['doctor'], clue: 'Who heals?' }, { name: 'Cashier', match: ['cashier'], clue: 'Who takes the money?' }],
    process: [{ name: 'Manage Registration', match: ['regist'], clue: 'Where do patients enter?' }, { name: 'Manage Appointments', match: ['appoint|schedul|book'], clue: 'Where are visits arranged?' }, { name: 'Record Consultation', match: ['consult|record|medical|diagnos'], clue: 'Where are conclusions written?' }, { name: 'Process Payment', match: ['pay|bill'], clue: 'Where is the bill settled?' }],
    store: [{ name: 'DataPatient', match: ['patient'], clue: 'Where are people kept?' }, { name: 'DataAppointment', match: ['appoint|schedul'], clue: 'Where are visits kept?' }, { name: 'DataMedicalRecord', match: ['medical|record|history'], clue: 'Where is history kept?' }, { name: 'DataPayment', match: ['pay|bill|transaction'], clue: 'Where are payments kept?' }],
    model: `ENTITY Patient
ENTITY Doctor
ENTITY Cashier
PROCESS 1 Manage Registration
PROCESS 2 Manage Appointments
PROCESS 3 Record Consultation
PROCESS 4 Process Payment
STORE D1 DataPatient
STORE D2 DataAppointment
STORE D3 DataMedicalRecord
STORE D4 DataPayment

Patient -> 1: personal details
1 -> Patient: patient_id
1 -> D1: patient record
Patient -> 2: chosen doctor, date and slot
D2 -> 2: existing bookings
2 -> D2: appointment
2 -> Patient: appointment status
2 -> Doctor: daily schedule
Doctor -> 3: diagnosis and prescription
D2 -> 3: appointment data
3 -> D3: medical record
D3 -> 3: past records
3 -> Patient: medical history
Cashier -> 4: medicine cost
D1 -> 4: date of birth
4 -> D4: payment record
4 -> Cashier: total cost
4 -> Patient: receipt` } },
];

export const studioNotes = {
  variables: { prose: 'Hunt the nouns, for they become variables; hunt the numbers, for they become constants. {{irony|The variables most often forgotten are those the case never mentions}}: the *derived* ones, [[latent]] in every rule. A limit on age presupposes an age.', plain: 'Nouns → variables. Fixed numbers in rules → constants. For each rule ask “what must the system calculate to check this?” Those are the derived variables.' },
  ipo: { prose: 'Hunt the verbs, for they become functions. Each deserves {{metaphor|a contract of three clauses}}: what enters, what happens, what leaves. An identifier in the input of a registration is a [[telltale]] flaw. {{paradox|You cannot arrive already holding the key you came to collect.}}', plain: 'Verbs → functions. Inputs come from the caller, outputs go back. Generated IDs and calculated values are never inputs. Write one step per line.' },
  dfd: { prose: 'A flowchart asks *when*; a data flow diagram asks *what* and *whither*. {{antithesis|One is a story, the other is a map.}} Its laws are few and [[inviolable]]: data may touch a store or an outsider only through a process. {{alliteration|Processes pass, produce and preserve.}}', plain: 'No decisions and no loops in a DFD. Every arrow must have a process at one end or both. Every process needs data going in and coming out. Label arrows with data (nouns), not actions.' },
};
