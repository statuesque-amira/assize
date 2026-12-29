// Structure chart material, following the notation of the course slides on procedural design.
export const structureNotes = { prose: 'A structure chart is {{metaphor|a family tree of duties}}. The module at the top does little itself; it [[orchestrates|orchestrate]] the others, each of which guards one [[discrete]] task. {{antithesis|A flowchart tells you what happens next; a structure chart tells you who answers to whom.}} Between caller and called run the couples, slender [[conduits|conduit]] of data. {{personification|A module that neither asks nor answers is sulking}}, and you should wonder why it was invited.',
  plain: 'Work top-down: break the task into subtasks, then break those down again until each does one thing. A line means “calls” and has no arrowhead. Hollow circle: data. Filled circle: a flag, such as is_valid. The diamond means “only if”, the curved arrow means “repeated”, and the double-sided box is a common module used in several places. Draw this before the flowchart.' };

export const structureDialect = `// Indent two spaces to go one level down.
Serve Breakfast
  Take Order
    UP order
  LOOP Prepare Dish
    DOWN order
    UP dish
    COMMON Fetch Ingredient
      DOWN order
      UP ingredient
    Cook Dish
      DOWN ingredient
      UP dish
  IF Wrap Leftovers
    DOWN dish
    UP FLAG is_wrapped
    COMMON Fetch Ingredient
      DOWN dish
      UP ingredient
    Seal Box
      DOWN dish, ingredient
      UP FLAG is_wrapped
// UP: given back to the caller.  DOWN: received from the caller.
// FLAG: a yes or no signal.  Neighbouring LOOPs repeat together.`;
export const structureStarter = '// Write the top module first, then indent the modules it calls.\n\n';

const q = (question, options, why, plain) => ({ question, options, why, plain });
export const structureDrill = [
  q('In a structure chart, what does a line between two modules mean?', ['The upper module calls the lower one', 'The lower module runs next', 'Data is stored', 'The two modules are the same size'], 'The line declares authority, not chronology. {{metaphor|It is a chain of command, not a clock.}} The superior may [[summon]] its subordinates in any order.', 'A line means “calls”, and it has no arrowhead. The order of steps belongs in a flowchart.'),
  q('A module sends “is_valid” back to its caller. Which symbol is right?', ['An arrow with a filled circle', 'An arrow with a hollow circle', 'A diamond', 'A curved arrow'], 'A flag [[imparts|impart]] a verdict and nothing more. {{simile|It is like a raised hand: eloquent, but empty.}}', 'A yes or no signal is a control couple: filled circle. Real data, such as a price, uses a hollow circle.'),
  q('“Print Card” should be called only when registration succeeds. What do you add?', ['A diamond on its line', 'A curved arrow over its line', 'A module named “If successful”', 'A filled circle inside the box'], 'The condition decorates the line; it never becomes a box. {{epigram|A question is not a worker.}} To give it a module is a [[rudimentary]] slip.', 'Conditional line = diamond. Modules are tasks, so “If successful” can never be a module.'),
  q('Three different modules all need “Read Customer Record”. How is it drawn?', ['As a box with double vertical sides, wherever it is called', 'Three times with three different names', 'Once, with no lines', 'As a cylinder'], 'Written once and called often, it spares you [[tedious]] repetition. {{hyperbole|A good common module works a thousand jobs and never asks for a rise.}}', 'That is a common (library) module. Same name, double-sided box, shown under every module that calls it.'),
  q('Which of these is the best module?', ['Calculate Late Fee', 'Calculate Fee and Print Receipt', 'Library', 'Fee calculated?'], 'A [[cohesive]] module does one thing well. {{irony|The module that does everything is the one nobody can repair.}}', 'One task, beginning with a verb. “And” in a name usually means there are two modules.'),
  q('A structure chart shows “DOWN days” and “UP fee” for Calculate Fee. Which heading matches?', ['calculateFee(days) returns fee', 'calculateFee(fee) returns days', 'calculateFee() with days as a global variable', 'fee(calculateFee)'], '{{chiasmus|What goes down becomes a parameter, and the parameter is what went down.}} Resist the global variable, for any module may [[tamper]] with it.', 'DOWN couples become parameters. One UP couple becomes the return value. Several UP couples can be passed by reference (Ref).'),
];

const up = (name, clue, ...match) => ({ up: true, name, clue, match }), down = (name, clue, ...match) => ({ up: false, name, clue, match });
const upFlag = (...a) => ({ ...up(...a), flag: true });
const mod = (name, clue, match, rest = {}) => ({ name, clue, match: [match], ...rest });

export const structureCases = {
'ruang-baca': { brief: 'Chart how a drop-off is scheduled: the donor chooses from the listed locations, the rules are checked, the appointment is saved, and a confirmation is sent. The donor’s record is needed in two places.',
  modules: [
    mod('Schedule Drop-off', 'What is the whole task called?', 'schedul|drop|book|appoint|donat', { top: true }),
    mod('Get Booking Request', 'Who gathers the donor’s wishes?', '(get|take|input|receive|collect).*(request|booking|detail|input|data|info)|^input', { couples: [up('booking_request', 'what does it give back?', 'request|booking|detail|date|slot|book')] }),
    mod('Read Next Location', 'Who fetches the available places?', '(read|show|display|list|get|view).*(location|place|drop)', { marks: { loop: 'There are many locations. Which symbol shows repetition?' }, couples: [up('location', 'what does it give back?', 'location|place|drop')] }),
    mod('Check Eligibility', 'Who guards the three rules?', '(check|valid|verif|test).*(elig|rule|donor|request|booking)', { couples: [down('booking_request', 'what does it need to judge?', 'request|booking|book|donor|id'), upFlag('is_eligible', 'what verdict does it return?', 'elig|valid|allow|ok|status|accept')] }),
    mod('Read Donor Record', 'Who looks the donor up?', '(read|get|find|fetch|load).*donor', { marks: { common: 'Two modules need the donor’s record. How do you mark a shared module?' }, couples: [down('donor_id', 'which donor?', 'donor|id'), up('donor_record', 'what does it bring back?', 'record|donor|birth|data')] }),
    mod('Save Appointment', 'Who writes the booking down?', '(save|store|create|record).*(appoint|booking|schedul)', { marks: { cond: 'Should an ineligible donor’s booking be saved? Which symbol says “only if”?' }, couples: [up('appointment_id', 'what does it give back?', 'id|appoint')] }),
    mod('Send Confirmation', 'Who tells the donor?', '(send|show|print|display).*(confirm|result|message|notif|receipt)', { couples: [down('appointment_id', 'what must it announce?', 'appoint|id|booking')] })],
  model: `Schedule Drop-off
  Get Booking Request
    UP booking_request, donor_id
    LOOP Read Next Location
      UP location
    Read Donor Choice
      DOWN location
      UP booking_request, donor_id
  Check Eligibility
    DOWN booking_request, donor_id
    UP FLAG is_eligible
    COMMON Read Donor Record
      DOWN donor_id
      UP donor_record
    Apply Donor Rules
      DOWN booking_request, donor_record
      UP FLAG is_eligible
  IF Save Appointment
    DOWN booking_request
    UP appointment_id
  IF Send Confirmation
    DOWN donor_id, appointment_id
    UP FLAG is_sent
    COMMON Read Donor Record
      DOWN donor_id
      UP donor_record
    Send Email
      DOWN donor_record, appointment_id
      UP FLAG is_sent` },
'shopmate': { brief: 'Chart the checkout: add up the cart item by item, check the stock, take the payment, create the order and print a receipt.',
  modules: [
    mod('Check Out', 'What is the whole task called?', 'check ?out|order|purchase', { top: true }),
    mod('Review Cart', 'Who inspects the cart?', '(review|read|get|process).*cart(?! item)', { couples: [up('cart_items', 'what does it give back?', 'cart|item'), up('total_price', 'which sum does it give back?', 'total|price|sum')] }),
    mod('Add To Total', 'Who adds up the prices?', '(add|calculat|sum|compute).*(total|price|item|subtotal)', { marks: { loop: 'A cart holds many items. Which symbol shows repetition?' }, couples: [down('item', 'what does it add?', 'item|price|product')] }),
    mod('Check Stock', 'Who makes sure the goods exist?', '(check|verif|valid).*(stock|avail)', { couples: [down('cart_items', 'what must it look for?', 'cart|item|product'), upFlag('is_available', 'what verdict does it return?', 'avail|enough|stock|suffic|ok|valid')] }),
    mod('Process Payment', 'Who takes the money?', '(process|take|handle|make).*pay', { marks: { cond: 'Should you charge for goods you do not have? Which symbol says “only if”?' }, couples: [down('total_price', 'how much should it take?', 'total|price|amount'), upFlag('is_paid', 'what verdict does it return?', 'paid|success|status|approved')] }),
    mod('Read Payment Method', 'Who asks for card, PayPal or transfer?', '(read|get|choose|select|input).*method', { under: 'Process Payment', couples: [up('payment_method', 'what does it give back?', 'method|type')] }),
    mod('Create Order', 'Who records the purchase?', '(create|save|store|record).*order', { marks: { cond: 'Is there an order if the payment failed? Which symbol says “only if”?' }, couples: [up('order_id', 'what does it give back?', 'order|id')] }),
    mod('Print Receipt', 'Who gives the customer proof?', '(print|send|show|display).*(receipt|invoice)', { couples: [down('order_id', 'what must it print?', 'order|total|id')] })],
  model: `Check Out
  Review Cart
    UP cart_items, total_price
    LOOP Read Cart Item
      UP item
    LOOP Add To Total
      DOWN item
      UP total_price
  Check Stock
    DOWN cart_items
    UP FLAG is_available
  IF Process Payment
    DOWN total_price
    UP payment_id
    UP FLAG is_paid
    Read Payment Method
      UP payment_method
    Charge Customer
      DOWN payment_method, total_price
      UP payment_id
      UP FLAG is_paid
  IF Create Order
    DOWN cart_items, payment_id
    UP order_id
  IF Print Receipt
    DOWN order_id, total_price` },
'klinik-senja': { brief: 'Chart one clinic visit: book an appointment, record the consultation, calculate the bill and print the receipt. Patients of 60 or more receive a discount, and a prescription may list several medicines. The patient’s record is needed twice.',
  modules: [
    mod('Manage Visit', 'What is the whole task called?', 'visit|clinic|patient|consult|appoint', { top: true }),
    mod('Book Appointment', 'Who arranges the visit?', '(book|make|create|schedul).*(appoint|visit)', { couples: [up('appointment', 'what does it give back?', 'appoint|id|booking')] }),
    mod('Record Consultation', 'Who keeps the doctor’s conclusion?', '(record|write|save|enter).*(consult|diagnos|medical)', { couples: [down('appointment', 'which visit is it?', 'appoint|patient|id'), up('medicine_list', 'what does the cashier need from it?', 'medicine|prescri|drug|diagnos')] }),
    mod('Read Patient Record', 'Who looks the patient up?', '(read|get|find|fetch|load).*patient', { marks: { common: 'Two modules need the patient’s record. How do you mark a shared module?' }, couples: [up('patient_record', 'what does it bring back?', 'record|patient|age|birth|history')] }),
    mod('Calculate Bill', 'Who works out the price?', '(calculat|compute|make|prepare).*(bill|cost|total|payment|fee)', { couples: [down('medicine_list', 'which part of the price varies?', 'medicine|prescri|drug'), up('total_cost', 'what does it give back?', 'total|cost|bill|amount')] }),
    mod('Add Medicine Cost', 'Who prices the medicines?', '(add|sum|calculat|get|read).*(medicine|drug)', { under: 'Calculate Bill', marks: { loop: 'There may be several medicines. Which symbol shows repetition?' } }),
    mod('Apply Senior Discount', 'Who helps the older patients?', 'discount', { under: 'Calculate Bill', marks: { cond: 'Does everyone receive the discount? Which symbol says “only if”?' }, couples: [up('discount', 'what does it give back?', 'discount|fee|cost|total')] }),
    mod('Print Receipt', 'Who gives the patient proof?', '(print|give|show|send).*(receipt|bill|invoice)', { couples: [down('total_cost', 'what must it print?', 'total|cost|bill|amount|payment')] })],
  model: `Manage Visit
  Book Appointment
    UP appointment
    LOOP Read Free Slot
      UP time_slot
    Save Booking
      DOWN time_slot
      UP appointment
  Record Consultation
    DOWN appointment
    UP medicine_list
    COMMON Read Patient Record
      DOWN appointment
      UP patient_record
    Write Diagnosis
      DOWN patient_record
      UP medicine_list
  Calculate Bill
    DOWN appointment, medicine_list
    UP total_cost
    COMMON Read Patient Record
      DOWN appointment
      UP patient_record
    LOOP Add Medicine Cost
      DOWN medicine_list
      UP medicine_cost
    IF Apply Senior Discount
      DOWN patient_record
      UP discount
  Print Receipt
    DOWN total_cost` },
};
