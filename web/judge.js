// Stands in for lib/judge.js in the web version, where no C program can be compiled.
import { BadRequest } from './api.js';
export const WEB = true;
export const compilerPath = null;
const refuse = async () => { throw new BadRequest('The web version cannot compile C. Install the full version for that.'); };
export const judge = refuse, compile = refuse, runOnce = refuse, cleanup = refuse;
