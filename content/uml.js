// UML material: guidance, a drill, and the expected parts of each case study's three diagrams.
export const umlNotes = {
  usecase: { prose: 'A use case diagram answers one question: who wants what? Its ovals are goals, never steps. {{antithesis|An include is a duty; an extend is a whim.}} The first is [[obligatory]], the second [[contingent]] upon circumstance. An actor is a role and not a person, and to call one merely “Actor” is {{simile|like signing a letter “Human”}}: true, but [[nebulous]].',
    plain: 'Actors are named roles outside the box. Use cases start with a verb. INCLUDES: always happens, arrow from the main use case to the part. EXTENDS: happens only sometimes, arrow from the extra to the main use case. Both arrows are dashed and labelled. Actor lines are solid.' },
  class: { prose: 'A class diagram is {{metaphor|a portrait of the system standing still}}. Nothing moves; everything simply *is*. Each class [[encompasses|encompass]] what a thing knows and what it can do, and the numbers at the ends of a line reveal its [[inherent]] rules. {{chiasmus|One donor may have many visits, but many visits cannot share one donor’s slot.}} With composition, the parts [[perish]] with the whole.',
    plain: 'Attributes are private (-), operations are public (+), and both need types. Write multiplicity at both ends: read “one Donor has 0..* Appointments”, then put 0..* next to Appointment. Composition (*--): the part cannot exist alone. Aggregation (o--): it can. EXTENDS: “is a kind of”.' },
  activity: { prose: 'An activity diagram follows one errand from [[inception]] to end. {{metaphor|Its swimlanes are corridors, and each party keeps to its own.}} Paths [[diverge]] at a diamond, where only one is taken, or at a bar, where all are taken at once; later they [[converge]]. {{irony|The most forgotten symbol is the very first: the black dot that says “begin here”.}}',
    plain: 'Begin with START and finish with END. Put each action in the lane of whoever does it. A decision (diamond) picks one path, and each arrow leaving it needs a label such as [Yes]. A fork (bar) runs several paths at the same time, and a join waits for all of them.' },
};

export const umlDialect = {
  usecase: `SYSTEM Kafe Fajar
ACTOR Barista, Guest
USECASE Order Coffee, Check Menu Stock
USECASE Add Syrup, Prepare Coffee

Guest -- Order Coffee
Barista -- Prepare Coffee
Order Coffee INCLUDES Check Menu Stock
Add Syrup EXTENDS Order Coffee
// Member IS A Guest   (a special kind)`,
  class: `CLASS Guest
  - name: string
  + order(): bool
CLASS Order
  - total: float
  + pay(): bool
CLASS OrderLine
  - quantity: int
  + subtotal(): float

Guest 1 -- 0..* Order : places
Order 1 *-- 1..* OrderLine   // composition
// Club 1 o-- 0..* Guest     (aggregation)
// Member EXTENDS Guest      (inheritance)`,
  activity: `START
Guest: Choose a drink
Barista: IF in stock THEN
  FORK
    Barista: Brew coffee
  AND
    Guest: Pay the bill
  END FORK
ELSE
  Barista: Apologise
END IF
END
// WHILE … DO … END WHILE
// REPEAT … UNTIL …`,
};

const q = (question, options, why, plain) => ({ question, options, why, plain });
// The first option is always the right one. The screen shuffles them.
export const drill = [
  q('Every time a customer checks out, the system must calculate the total. “Check Out” … “Calculate Total”.', ['includes', 'extends', 'is a kind of', 'is a plain line to'], 'The calculation is [[obligatory]]. {{antithesis|No total, no checkout.}}', 'It always happens, so it is an include. The arrow goes from Check Out to Calculate Total.'),
  q('While viewing an order, a customer may sometimes ask for a refund. “Request Refund” … “View Order”.', ['extends', 'includes', 'is composed of', 'generalises'], 'The refund is [[contingent]]: {{metaphor|a side door that most visitors walk past}}.', 'It is optional, so it is an extend. The arrow goes from the optional use case to the main one.'),
  q('How is the arrow of «include» or «extend» drawn?', ['Dashed, with an open arrowhead', 'Solid, with a filled arrowhead', 'Solid, with a diamond', 'Dashed, without a label'], 'The dashes mark a dependency, and [[conspicuous]] labels tell the two apart. {{epigram|An unlabelled arrow points at everything and explains nothing.}}', 'Both are dashed arrows and both need their label. A solid line joins an actor to a use case.'),
  q('Which name suits an actor?', ['Librarian', 'Actor', 'Budi Santoso', 'The system itself'], '“Actor” is [[nebulous]] and “Budi” is too particular. {{paradox|A good role belongs to everyone who plays it and to no one by name.}}', 'Use a role outside the system. Never use the word “Actor”, one person’s name, or the system you are describing.'),
  q('Which of these is a good use case?', ['Borrow Book', 'Press the blue button', 'Book database', 'Payment'], 'A use case is a goal worth walking to the library for. {{hyperbole|Nobody has ever crossed a city to press a blue button.}} Clicks are too [[superficial]].', 'A use case is a goal that starts with a verb. Clicks are too small, and nouns are not goals.'),
  q('A house and its rooms: if the house is demolished, the rooms are gone.', ['Composition', 'Aggregation', 'Inheritance', 'A plain association'], 'The rooms [[perish]] with the house. {{personification|They loyally refuse to outlive it.}}', 'The part cannot exist without the whole: composition, a filled diamond at the House end.'),
  q('A football team and its players: if the team dissolves, the players remain.', ['Aggregation', 'Composition', 'Inheritance', 'Include'], 'A player’s [[affiliation]] may end while the player endures. {{metaphor|The team is a bus, not a body.}}', 'The part survives without the whole: aggregation, a hollow diamond at the Team end.'),
  q('A savings account is a special kind of bank account.', ['Inheritance', 'Composition', 'Aggregation', 'A decision'], 'Whatever is true of the parent is [[inherent]] in the child. {{simile|Like a family nose, the attributes pass down.}}', '“Is a kind of” means inheritance: a hollow triangle pointing at BankAccount, the general class.'),
  q('One order contains at least one item. What stands at the OrderItem end?', ['1..*', '0..*', '0..1', '1'], 'An empty order is {{metaphor|an envelope without a letter}}. The rule demands a [[constituent]].', 'At least one, with no upper limit: 1..*. The number goes next to the class being counted.'),
  q('A new customer who has not yet bought anything must be allowed. What stands at the Order end?', ['0..*', '1..*', '1', '1..1'], 'Write 1..* and nobody could register before buying. {{irony|The shop would admit only those who had already been inside.}} Zero is the [[conspicuous]] choice here.', 'Zero is possible, so begin with 0. Ask “can there be none?” for every line.'),
  q('In a class diagram, what does “- balance: float” say?', ['balance is a private attribute', 'balance is negative', 'balance is a public operation', 'balance is optional'], 'The minus sign grants the class [[autonomy]]. {{personification|The object guards its own purse}} and hands out money only through its operations.', '- means private, + means public, # means protected. Attributes are normally private.'),
  q('Payment succeeded. The system emails a receipt and the warehouse packs the box at the same time.', ['Fork', 'Decision', 'Loop', 'Merge'], 'The two are [[concurrent]]. {{antithesis|A diamond chooses one road; a bar walks them all.}}', 'All paths happen, so it is a fork (thick bar). A decision takes only one path.'),
  q('Both parallel tasks must finish before the parcel leaves. Which symbol waits for them?', ['Join', 'Merge', 'Decision', 'Swimlane'], 'The join is {{metaphor|a patient host who will not serve until every guest is seated}}. Only when the paths [[converge]] may the story continue.', 'A join (bar) waits for every path. A merge (diamond) lets any single path continue at once.'),
  q('What does a swimlane show?', ['Who performs each action', 'The order of priority', 'How long an action takes', 'Which data is stored'], 'Lanes assign responsibility. {{epigram|Work that belongs to everybody is done by nobody.}} To [[adhere]] to them is to answer “who?” before “what?”.', 'One lane for each person or system. Put every action in the lane of whoever does it.'),
  q('What is missing if a reader cannot tell where an activity diagram begins?', ['The initial node, a filled circle', 'A class', 'An actor', 'A hollow diamond'], '{{simile|A diagram without a start is like a novel with the first page torn out.}} The omission is easy to make, because its author already knows the [[inception]] of the tale.', 'START is a filled black circle. END is a black circle inside a ring.'),
  q('You need to show the classes, their attributes and how they relate, but no behaviour over time. Which diagram?', ['Class diagram', 'Activity diagram', 'Use case diagram', 'Flowchart'], 'The three diagrams are [[disparate]] views of one system. {{anaphora|One shows who wants, one shows what is, one shows what happens.}}', 'Use case: who wants what. Class: structure. Activity: the flow of work.'),
];

const c = (name, clue, ...match) => ({ name, clue, match });
const link = (a, b, why) => ({ kind: 'link', a, b, why });
const inc = (a, b, why) => ({ kind: 'include', a, b, why });
const ext = (a, b, why) => ({ kind: 'extend', a, b, why });
const MANY = ['0..*', '1..*'], ONE = ['1'], MAYBE = ['0..1', '1'];
const rel = (a, ma, mb, b, why) => ({ a, b, ma, mb, why });
const step = (who, lane, name, clue, ...match) => ({ who, lane: [lane], name, clue, match });
const SYS = 'system|app|server|website|ruang baca|shopmate|klinik|clinic';

export const umlCases = {
'ruang-baca': {
  usecase: { brief: 'Draw the goals of the people who use Ruang Baca. Donors are its only users.',
    actors: [c('Donor', 'Who is the only kind of user?', 'donor|donatur')],
    cases: [c('Register', 'How does a stranger join?', 'regist|sign up'), c('Log In', 'How does a donor return?', 'log ?in|sign in'), c('View Drop-off Locations', 'What does a donor look at first?', '(view|see|browse|find|search).*(location|drop|place|point)'), c('Schedule Drop-off', 'What does a donor arrange?', '(schedul|book|arrange|make).*(drop|appoint|visit|donation|slot)|^schedule'), c('Check Eligibility', 'What must the system always verify before a booking?', 'eligib|(check|valid|verif).*(rule|age|donor|limit|interval)'), c('View Donation History', 'How does a donor look back?', 'histor'), c('Redeem Points', 'How are points spent?', 'redeem|exchange'), c('Claim Annual Certificate', 'What does a generous year earn?', 'certif')],
    relations: [link('Donor', 'Register', 'the donor starts it'), link('Donor', 'Schedule Drop-off', 'the donor starts it'), link('Donor', 'Redeem Points', 'the donor starts it'), inc('Schedule Drop-off', 'Check Eligibility', 'the rules are checked for every booking')],
    model: `SYSTEM Ruang Baca
ACTOR Donor
USECASE Register, Log In, View Drop-off Locations
USECASE Schedule Drop-off, Check Eligibility
USECASE View Donation History, Claim Annual Certificate
USECASE Redeem Points, Check Point Balance

Donor -- Register, Log In, View Drop-off Locations
Donor -- Schedule Drop-off, View Donation History, Redeem Points
Schedule Drop-off INCLUDES Check Eligibility
Redeem Points INCLUDES Check Point Balance
// Only donors with 25 books in a year may claim.
Claim Annual Certificate EXTENDS View Donation History` },
  class: { brief: 'Draw the things Ruang Baca must remember, with at least the donor, place, appointment, donation, reward redemption and certificate.',
    classes: [
      { ...c('Donor', 'Who gives?', '^donor|^donatur'), attrs: [c('fullName', 'What are they called?', 'name'), c('email', 'Which contact is unique?', 'email'), c('dateOfBirth', 'What decides the age?', 'birth|dob'), c('points', 'What do they collect?', 'point')] },
      { ...c('DropoffLocation', 'Where are books handed over?', 'location|drop ?off|place'), attrs: [c('address', 'Where is it?', 'address'), c('openingHours', 'When is it open?', 'hour|open|schedule')] },
      { ...c('Appointment', 'What is planned but has not happened yet?', 'appoint|booking|schedule'), attrs: [c('date', 'Which day?', 'date'), c('timeSlot', 'Which hour?', 'slot|time'), c('status', 'Is it still valid?', 'status')] },
      { ...c('Donation', 'What is recorded once books arrive?', 'donation'), attrs: [c('bookCount', 'How many books?', 'count|book|quantity|number'), c('status', 'Did it succeed?', 'status')] },
      { ...c('Redemption', 'What records points being spent?', 'redem|reward|exchange'), attrs: [c('pointsSpent', 'How much did it cost?', 'point|cost')] },
      { ...c('Certificate', 'What honours a generous year?', 'certif'), attrs: [c('year', 'For which year?', 'year')] }],
    relations: [rel('Donor', ONE, MANY, 'Appointment', 'a new donor has none yet, and every appointment has one donor'), rel('DropoffLocation', ONE, MANY, 'Appointment', 'one place receives many visits'), rel('Appointment', ONE, MAYBE, 'Donation', 'an appointment may be missed'), rel('Donor', ONE, MANY, 'Redemption', 'a donor may redeem many times'), rel('Donor', ONE, MANY, 'Certificate', 'one for each generous year')],
    model: `CLASS Donor
  - fullName: string
  - email: string
  - dateOfBirth: date
  - points: int
  + register(): bool
  + getAge(): int
CLASS DropoffLocation
  - name: string
  - address: string
  - openingHours: string
  + isOpen(d: date): bool
CLASS Appointment
  - date: date
  - timeSlot: string
  - status: string
  + cancel(): bool
CLASS Donation
  - bookCount: int
  - status: string
  + earnedPoints(): int
CLASS Redemption
  - rewardType: string
  - pointsSpent: int
  + confirm(): bool
CLASS Certificate
  - year: int
  - claimed: bool
  + claim(): bool

Donor 1 -- 0..* Appointment : makes
DropoffLocation 1 -- 0..* Appointment : hosts
Appointment 1 -- 0..1 Donation : results in
Donor 1 -- 0..* Redemption : requests
Donor 1 -- 0..* Certificate : earns` },
  activity: { brief: 'Draw how a donor schedules a drop-off, from choosing a place to the confirmation or refusal.', lanes: 2,
    steps: [step('Donor', 'donor', 'Choose a location', 'What does the donor pick first?', 'location|place|drop'), step('Donor', 'donor', 'Choose a date and slot', 'When will the visit be?', 'date|slot|time'), step('Donor', 'donor', 'Enter number of books', 'How many books are coming?', 'book'), step('System', SYS, 'Check age, books and interval', 'Who examines the three rules?', '(check|valid|verif|calcul).*(age|rule|eligib|interval|data|donor)'), step('System', SYS, 'Save appointment', 'What happens when all is well?', '(save|store|create|record|confirm).*(appoint|booking|schedule)'), step('System', SYS, 'Show the reason for refusal', 'What happens when a rule fails?', 'refus|reject|reason|error|den(y|ied)|decline')],
    decisions: [c('all rules met', 'Which question separates acceptance from refusal?', 'rule|eligib|valid|met|age|allow')],
    model: `START
Donor: Choose a location
Donor: Choose a date and slot
Donor: Enter number of books
System: Check age, books and interval
System: IF all rules met THEN
  System: Save appointment
  Donor: Receive confirmation
ELSE
  System: Show the reason for refusal
END IF
END` } },
'shopmate': {
  usecase: { brief: 'Draw the goals of customers, sellers and administrators. Mind the optional ways to do something.',
    actors: [c('Customer', 'Who buys?', 'customer|buyer'), c('Seller', 'Who sells?', 'seller|merchant'), c('Admin', 'Who approves?', 'admin')],
    cases: [c('Register', 'How does anyone join?', '^(regist|sign up|create account)(?!.*(google|facebook|social))'), c('Register With Social Account', 'Which alternative way of joining exists?', 'google|facebook|social'), c('Approve Account', 'What does the admin decide?', 'approv|verif'), c('Manage Products', 'What does the seller maintain?', '(manage|list|add|update).*(product|catalog)'), c('Search Products', 'How are goods found?', '(search|browse|find|view).*(product|catalog|item)'), c('Check Out', 'How does a cart become an order?', 'check ?out|place order'), c('Pay Order', 'What does every checkout require?', '\\bpay|payment'), c('Track Order', 'How is the parcel followed?', 'track|view.*(order|status)'), c('Update Shipment', 'Who tells the parcel’s story?', 'update.*(ship|status|deliver)'), c('Monitor Transactions', 'What does the admin watch?', 'monitor|transaction')],
    relations: [link('Customer', 'Check Out', 'the customer starts it'), link('Customer', 'Track Order', 'the customer starts it'), link('Seller', 'Manage Products', 'the seller starts it'), link('Seller', 'Update Shipment', 'the seller starts it'), link('Admin', 'Approve Account', 'the admin decides'), link('Admin', 'Monitor Transactions', 'the admin watches'), inc('Check Out', 'Pay Order', 'no checkout succeeds without payment'), ext('Register With Social Account', 'Register', 'it is an alternative that only some customers choose')],
    model: `SYSTEM ShopMate
ACTOR Customer, Seller, Admin
USECASE Search Products, Check Out, Track Order
USECASE Register, Register With Social Account
USECASE Manage Products, Update Shipment
USECASE Approve Account, Monitor Transactions
USECASE Pay Order

Customer -- Search Products, Check Out, Track Order, Register
Seller -- Register, Manage Products, Update Shipment
Admin -- Approve Account, Monitor Transactions
Check Out INCLUDES Pay Order
Register With Social Account EXTENDS Register` },
  class: { brief: 'Draw the structure of ShopMate. Customer, Seller and Admin share much, so consider a parent class.',
    classes: [
      { ...c('Customer', 'Who buys?', 'customer|buyer'), attrs: [c('name', 'What are they called?', 'name'), c('email', 'Where are they written to?', 'email'), c('address', 'Where do parcels go?', 'address')] },
      { ...c('Seller', 'Who sells?', 'seller|merchant'), attrs: [c('businessName', 'What is the shop called?', 'business|shop|store|name'), c('bankAccount', 'Where do earnings go?', 'bank')] },
      { ...c('Product', 'What is sold?', '^product$|^good$|^article$'), attrs: [c('price', 'What does it cost?', 'price'), c('stock', 'How many remain?', 'stock'), c('description', 'What persuades the buyer?', 'desc')] },
      { ...c('Order', 'What records a purchase?', '^order$|purchase'), attrs: [c('status', 'Where is it in its journey?', 'status'), c('estimatedDelivery', 'When will it arrive?', 'estimat|deliver|eta')] },
      { ...c('OrderItem', 'What is one line of a purchase?', 'order ?(item|line|detail)|line ?item'), attrs: [c('quantity', 'How many?', 'quantity|qty|amount')] },
      { ...c('Payment', 'What proves the money moved?', 'payment'), attrs: [c('method', 'Card, PayPal or transfer?', 'method|type'), c('amount', 'How much?', 'amount|total')] }],
    relations: [rel('Customer', ONE, MANY, 'Order', 'a new customer has no orders'), rel('Order', ONE, ['1..*'], 'OrderItem', 'an order without items is no order'), rel('Product', ONE, MANY, 'OrderItem', 'a product may never have been sold'), rel('Seller', ONE, MANY, 'Product', 'a new seller has listed nothing'), rel('Order', ONE, MAYBE, 'Payment', 'an order may still be unpaid')],
    model: `ABSTRACT CLASS User
  - name: string
  - email: string
  - phone: string
  + register(): bool
CLASS Customer
  - address: string
  + checkOut(): Order
CLASS Seller
  - businessName: string
  - bankAccount: string
  - license: string
  + addProduct(): bool
CLASS Product
  - description: string
  - price: float
  - stock: int
  + isAvailable(): bool
CLASS Order
  - status: string
  - estimatedDelivery: date
  + total(): float
CLASS OrderItem
  - quantity: int
  + subtotal(): float
CLASS Payment
  - method: string
  - amount: float
  + process(): bool

Customer EXTENDS User
Seller EXTENDS User
Customer 1 -- 0..* Order : places
Order 1 *-- 1..* OrderItem
Product 1 -- 0..* OrderItem : appears in
Seller 1 -- 0..* Product : lists
Order 1 -- 0..1 Payment : settled by` },
  activity: { brief: 'Draw the checkout, from reviewing the cart to the finished order. Stock may be insufficient, and payment may fail. After payment, two things can happen at once.', lanes: 2,
    steps: [step('Customer', 'customer|buyer', 'Review cart', 'What does the customer inspect first?', 'cart|review'), step('System', SYS, 'Check stock', 'What must be verified before money moves?', 'check.*stock|stock.*check|verif.*stock'), step('Customer', 'customer|buyer', 'Choose payment method', 'What does the customer select?', 'method|(choose|select).*pay'), step('System', SYS, 'Process payment', 'Who handles the money?', 'process.*pay|verif.*pay|charge'), step('System', SYS, 'Reduce stock', 'What changes in the warehouse?', '(reduce|update|decrease).*stock'), step('System', SYS, 'Send receipt', 'What does the customer receive?', 'receipt|confirm|invoice'), step('System', SYS, 'Show payment error', 'What if the money does not arrive?', 'error|fail|cancel|declin|reject')],
    decisions: [c('stock sufficient', 'Which question comes before payment?', 'stock|availab|enough'), c('payment successful', 'Which question comes after payment?', 'pay|success|approved')],
    model: `START
Customer: Review cart
System: Check stock
System: IF stock sufficient THEN
  Customer: Choose payment method
  System: Process payment
  System: IF payment successful THEN
    FORK
      System: Reduce stock
    AND
      System: Send receipt
    END FORK
  ELSE
    System: Show payment error
  END IF
ELSE
  System: Show out-of-stock message
END IF
END` } },
'klinik-senja': {
  usecase: { brief: 'Draw the goals of patients, doctors and cashiers. One use case applies only to older patients.',
    actors: [c('Patient', 'Who comes to be healed?', 'patient'), c('Doctor', 'Who heals?', 'doctor'), c('Cashier', 'Who takes the money?', 'cashier')],
    cases: [c('Register', 'How does a stranger become a patient?', 'regist|sign up'), c('Book Appointment', 'How is a visit arranged?', '(book|make|schedul).*(appoint|visit|consult)'), c('Check Doctor Availability', 'What must be verified for every booking?', '(check|verif).*(avail|slot|schedule|doctor|limit|quota)'), c('Cancel Appointment', 'How does one withdraw?', 'cancel'), c('Record Diagnosis', 'What does the doctor write?', '(record|write|enter|add).*(diagnos|consult|medical|result|prescri)'), c('View Medical History', 'How does a patient look back?', 'histor'), c('Process Payment', 'What does the cashier do?', 'pay|bill'), c('Apply Senior Discount', 'What happens only for patients of 60 or more?', 'discount')],
    relations: [link('Patient', 'Book Appointment', 'the patient starts it'), link('Patient', 'Cancel Appointment', 'the patient starts it'), link('Doctor', 'Record Diagnosis', 'the doctor concludes'), link('Cashier', 'Process Payment', 'the cashier takes the money'), inc('Book Appointment', 'Check Doctor Availability', 'the limit of 15 applies to every booking'), ext('Apply Senior Discount', 'Process Payment', 'only patients of 60 or more receive it')],
    model: `SYSTEM Klinik Senja
ACTOR Patient, Doctor, Cashier
USECASE Register, Book Appointment, Cancel Appointment
USECASE View Medical History, Record Diagnosis, Process Payment
USECASE Check Doctor Availability, Apply Senior Discount

Patient -- Register, Book Appointment, Cancel Appointment
Patient -- View Medical History
Doctor -- View Medical History, Record Diagnosis
Cashier -- Process Payment
Book Appointment INCLUDES Check Doctor Availability
Apply Senior Discount EXTENDS Process Payment` },
  class: { brief: 'Draw what the clinic must remember: people, visits, medical records and payments.',
    classes: [
      { ...c('Patient', 'Who comes to be healed?', '^patient$'), attrs: [c('fullName', 'What are they called?', 'name'), c('nationalId', 'Which official number do they bring?', 'national|nik|identity'), c('dateOfBirth', 'What decides the discount?', 'birth|dob')] },
      { ...c('Doctor', 'Who heals?', 'doctor'), attrs: [c('name', 'What are they called?', 'name')] },
      { ...c('Appointment', 'What joins a patient to a doctor?', 'appoint|booking|visit'), attrs: [c('date', 'Which day?', 'date'), c('timeSlot', 'Which hour?', 'slot|time'), c('status', 'Was it cancelled?', 'status')] },
      { ...c('MedicalRecord', 'What keeps the doctor’s conclusion?', 'medical|record|consult|diagnos'), attrs: [c('diagnosis', 'What was concluded?', 'diagnos'), c('prescription', 'What was recommended?', 'prescri')] },
      { ...c('Payment', 'What closes the visit?', 'pay|bill|invoice'), attrs: [c('medicineCost', 'Which part varies?', 'medicine|drug'), c('discount', 'What do older patients save?', 'discount')] }],
    relations: [rel('Patient', ONE, MANY, 'Appointment', 'a new patient has none'), rel('Doctor', ONE, MANY, 'Appointment', 'a doctor sees many patients'), rel('Appointment', ONE, MAYBE, 'MedicalRecord', 'a cancelled visit yields no record'), rel('Appointment', ONE, MAYBE, 'Payment', 'a cancelled visit is not paid')],
    model: `ABSTRACT CLASS Person
  - fullName: string
  - phone: string
CLASS Patient
  - nationalId: string
  - dateOfBirth: date
  + getAge(): int
CLASS Doctor
  - speciality: string
  + isAvailable(d: date): bool
CLASS Appointment
  - date: date
  - timeSlot: string
  - status: string
  + cancel(): bool
CLASS MedicalRecord
  - diagnosis: string
  - prescription: string
  + print(): string
CLASS Payment
  - medicineCost: float
  - discount: float
  + total(): float

Patient EXTENDS Person
Doctor EXTENDS Person
Patient 1 -- 0..* Appointment : books
Doctor 1 -- 0..* Appointment : attends
Appointment 1 *-- 0..1 MedicalRecord
Appointment 1 -- 0..1 Payment : settled by` },
  activity: { brief: 'Draw one visit, from the patient’s arrival to the receipt. Give each person a lane, and include the discount for patients of 60 or more.', lanes: 3,
    steps: [step('Patient', 'patient', 'Arrive at the clinic', 'How does the visit begin?', 'arriv|come|check in|visit'), step('Doctor', 'doctor', 'Examine the patient', 'What does the doctor do first?', 'examin|consult|check.*patient'), step('Doctor', 'doctor', 'Record diagnosis and prescription', 'What does the doctor write?', 'diagnos|prescri'), step('Cashier', 'cashier', 'Calculate the total', 'Who adds up the bill?', 'calculat|total|bill'), step('Cashier', 'cashier', 'Apply 20% discount', 'What changes for older patients?', 'discount|20'), step('Patient', 'patient', 'Pay the bill', 'Who hands over the money?', '\\bpays?\\b'), step('Cashier', 'cashier', 'Give the receipt', 'What ends the visit?', 'receipt')],
    decisions: [c('age is 60 or more', 'Which question decides the price?', '60|age|senior|old')],
    model: `START
Patient: Arrive at the clinic
Doctor: Examine the patient
Doctor: Record diagnosis and prescription
Cashier: IF age is 60 or more THEN
  Cashier: Apply 20% discount
END IF
Cashier: Calculate the total
Patient: Pay the bill
Cashier: Give the receipt
Patient: Receive the receipt
END` } },
};

export const umlStarters = {
  usecase: 'SYSTEM \nACTOR \nUSECASE \n\n// Join the parts below.\n',
  class: 'CLASS \n  - \n  + \n\n// Join the classes below.\n',
  activity: 'START\n\nEND\n',
};
