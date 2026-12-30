# Assize

A local practice judge for C and Program Design Methods. Every story and explanation also teaches advanced English.

![The front page: a terminal showing the compiler status, and four cards for the parts of the app](docs/home.jpg)

**[Open the web version](https://statuesque-amira.github.io/assize/)**. It works in any browser, saves progress there, and has everything except the C compiler.

## Run the full version on your computer

The full version runs locally, because it compiles and runs your C programs. It was built and tested on Windows 11.

1. Install [Node.js](https://nodejs.org). Assize was tested with version 26.
2. Install gcc through [MSYS2](https://www.msys2.org), then run `pacman -S mingw-w64-ucrt-x86_64-gcc` in the MSYS2 terminal. Without gcc, the design, vocabulary and trace table parts still work.
3. Download the code: `git clone https://github.com/statuesque-amira/assize.git`, or use Code > Download ZIP on GitHub.
4. Double-click `start.cmd`, or run `npm start`. Open http://localhost:4177.

There are no packages to install.

![A find-the-bug task: the case on the left, the answer form and code editor on the right](docs/find-the-bug.jpg)

## What is inside

| Part | What it does |
|---|---|
| Docket | 8 trace tables, 8 bug hunts, and 20 C problems, compiled with gcc and tested, with explained errors |
| Atelier | 6 pseudocode tasks with live flowcharts; 3 case studies (variables, IPO, structure chart, Level 0 DFD, and UML use case, class and activity diagrams); a drill |
| Lexicon | the advanced words used in the app, with English definitions, examples and spaced review; the Indonesian is hidden until you ask for it |
| Rhetoric | 11 literary devices, with a quiz drawn from the app's own sentences |
| Tribunal | timed mock exams (40, 75, 90 or 100 minutes) that mix reading code, C, pseudocode and design, marked out of 100 with a report |

## Good to know

- Your progress is in `data/progress.json`. Delete it to begin again.
- Add C problems in `content/problems.js`, trace and bug tasks in `content/inquests.js` (gcc checks every row), design tasks in `content/design.js`, UML in `content/uml.js`, structure charts in `content/structure.js`, words in `content/lexicon.js`, exam papers in `content/exam.js`.
- `npm test` checks every reference answer, proves that plausible mistakes are caught, and finds undefined words.
- It runs the code you submit with your own permissions, so only submit code you trust. The server accepts connections from this computer only.
- `node web/build.js` builds the web version in `dist/`. Every push to `main` tests it and publishes it to GitHub Pages. It shares all content and marking with the full version; only `web/backend.js` and `web/judge.js` differ.
