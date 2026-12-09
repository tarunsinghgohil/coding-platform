import css from './css';
import html from './html';
import javascript from './javascript';
import python from './python';
import react from './react';
import sql from './sql';
import typescript from './typescript';

/** Built-in problem bank. Server-only: hidden tests and solutions must never reach the client bundle. */
export const BUILTIN_PROBLEMS = [...javascript, ...typescript, ...react, ...html, ...css, ...python, ...sql];
