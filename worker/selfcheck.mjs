// node worker/selfcheck.mjs
import assert from "node:assert";
import { stripQuoted } from "./index.js";
assert.equal(stripQuoted("תודה מתוקה!\nאוהבת\n\nOn Fri, Dec 18, 2026 at 9:00 PM Noa <noa@kidlearn.giamat13.com> wrote:\n> old"), "תודה מתוקה!\nאוהבת");
assert.equal(stripQuoted("כל הכבוד\n\nבתאריך יום ו׳, 18 בדצמ׳ 2026 ב-21:00 מאת Noa כתב/ה:\n> x"), "כל הכבוד");
assert.equal(stripQuoted("hi\r\n> quoted"), "hi");
console.log("ok");
