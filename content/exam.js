// Exam papers. Points add up to 100, and the suggested minutes leave a little time for checking.
export const papers = {
  brief: { title: 'The Brief Hearing', minutes: 40, about: 'One C program and one design task.', slots: [
    { type: 'c', levels: [1, 2], points: 50, minutes: 18 },
    { type: 'case', kinds: ['variables', 'structure', 'dfd', 'usecase', 'class', 'activity'], points: 50, minutes: 18 }] },
  design: { title: 'The Drawing Board', minutes: 75, about: 'Program design without writing C: a trace table, pseudocode, and one case study.', slots: [
    { type: 'trace', levels: [2], points: 20, minutes: 14 },
    { type: 'pseudo', points: 20, minutes: 15 },
    { type: 'case', kinds: ['variables', 'ipo'], points: 20, minutes: 15 },
    { type: 'case', kinds: ['structure', 'dfd'], points: 20, minutes: 13 },
    { type: 'case', kinds: ['usecase', 'class', 'activity'], points: 20, minutes: 13 }] },
  responsi: { title: 'The Close Reading', minutes: 90, about: 'Shaped like a responsi: mostly reading code, then one program to write.', slots: [
    { type: 'trace', levels: [1], points: 10, minutes: 8 },
    { type: 'trace', levels: [2], points: 20, minutes: 15 },
    { type: 'trace', levels: [3], points: 30, minutes: 22 },
    { type: 'bug', levels: [1, 2, 3], points: 20, minutes: 15 },
    { type: 'c', levels: [1, 2], points: 20, minutes: 20 }] },
  full: { title: 'The Full Assize', minutes: 100, about: 'Two C programs, one pseudocode task, and one case study with two design tasks.', slots: [
    { type: 'c', levels: [1, 2], points: 20, minutes: 15 },
    { type: 'c', levels: [3, 4], points: 25, minutes: 25 },
    { type: 'pseudo', points: 15, minutes: 15 },
    { type: 'case', kinds: ['variables', 'ipo'], points: 20, minutes: 20 },
    { type: 'case', kinds: ['structure', 'dfd', 'usecase', 'class', 'activity'], points: 20, minutes: 20 }] },
};
export const examNotes = { prose: 'A [[tribunal]] hears no excuses, only evidence. Guard your [[composure]], for {{personification|the clock is a patient thief}}, and do not [[squander]] twenty minutes on a question worth twenty points. {{antithesis|Practice forgives; the exam remembers.}}',
  plain: 'Read every question first and start with the one you know best. There are no hints and no checking until you hand in. Your answers are saved as you type, and the clock keeps running if you close the page.' };

// The first band whose minimum is reached is shown on the report.
export const bands = [
  { min: 85, title: 'Exonerated', prose: 'The court can only [[exonerate]] you. {{simile|Your answers stood like well-built walls}}, and the examiner leaned on each of them in vain.', plain: 'Excellent. You are ready for a paper like this. Try another paper, or a harder topic.' },
  { min: 70, title: 'Commended', prose: 'A [[commendable]] performance. {{metaphor|The foundations are granite, though a few windows still rattle.}} Mend those, and little will separate you from mastery.', plain: 'Good. Most of it is right. Look at the questions below 70% and repair those first.' },
  { min: 50, title: 'Reprimanded, then released', prose: 'You pass, though the bench frowned. {{paradox|You know more than you showed, and showed more than you checked.}} What is missing is not talent but [[tenacity]].', plain: 'A pass, but not a safe one. Redo your two weakest questions without a timer, then sit another exam.' },
  { min: 0, title: 'Remanded for further study', prose: 'The court is slow to [[adjudicate]] in haste, so consider this a [[respite]] and not a sentence. {{epigram|A failed rehearsal is the cheapest lesson on sale.}}', plain: 'Not yet a pass, and that is what mock exams are for. Practise each topic below without a clock, then come back.' },
];
