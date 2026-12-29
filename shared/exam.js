// Exam helpers shared by the page and the server.
export const KIND_NAMES = { variables: 'Variables', ipo: 'Functions and IPO', structure: 'Structure chart', dfd: 'Level 0 DFD', usecase: 'Use case diagram', class: 'Class diagram', activity: 'Activity diagram' };
export function clockText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), two = n => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
const mins = s => { const m = Math.max(1, Math.round(s / 60)); return `${m} minute${m === 1 ? '' : 's'}`; };

// What the timing says, in plain words.
export function pacing(e) {
  const out = [], left = (e.deadline - e.ended) / 1000;
  const blank = e.questions.filter(q => q.blank), lost = e.questions.filter(q => !q.fault && q.percent < 85);
  e.questions.forEach((q, i) => {
    if (q.spent > q.minutes * 60 * 1.4) out.push(`Question ${i + 1} took ${mins(q.spent)}, and its share was ${q.minutes}. ${q.percent < 50 ? 'When a question resists this long, leave it and come back.' : 'It paid off, but another question went short of time.'}`);
  });
  if (blank.length && !e.expired) out.push(`You left ${blank.length === 1 ? 'one question' : `${blank.length} questions`} blank with ${mins(left)} still on the clock. Even a partial answer earns marks.`);
  else if (blank.length) out.push(`Time ran out with ${blank.length === 1 ? 'one question' : `${blank.length} questions`} blank. Write something short for every question before perfecting any of them.`);
  else if (!e.expired && left > (e.deadline - e.started) / 4000 && lost.length) out.push(`You handed in ${mins(left)} early. Use that time to test unusual inputs and reread the rules.`);
  if (!out.length) out.push('Your time was well divided.');
  return out;
}
