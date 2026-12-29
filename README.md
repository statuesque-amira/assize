# Assize

A local practice judge for C and Program Design Methods. Every story and explanation also teaches advanced English.

Start it by double-clicking `start.cmd`, then open http://localhost:4177. It needs Node and gcc (MSYS2 ucrt64). Nothing to install.

| Part | What it does |
|---|---|
| Docket | 8 trace tables, 8 bug hunts, and 20 C problems, compiled with gcc and tested, with explained errors |
| Atelier | 6 pseudocode tasks with live flowcharts; 3 case studies (variables, IPO, structure chart, Level 0 DFD, and UML use case, class and activity diagrams); a drill |
| Lexicon | the advanced words used in the app, with Indonesian meanings and spaced review |
| Rhetoric | 11 literary devices, with a quiz drawn from the app's own sentences |
| Tribunal | timed mock exams (40, 90 or 100 minutes) that mix reading code, C, pseudocode and design, marked out of 100 with a report |

- Your progress is in `data/progress.json`. Delete it to begin again.
- Add C problems in `content/problems.js`, trace and bug tasks in `content/inquests.js` (gcc checks every row), design tasks in `content/design.js`, UML in `content/uml.js`, structure charts in `content/structure.js`, words in `content/lexicon.js`, exam papers in `content/exam.js`.
- `npm test` checks every reference answer, proves that plausible mistakes are caught, and finds undefined words.
- It runs the code you submit with your own permissions, so only submit code you trust. The server accepts connections from this computer only.
