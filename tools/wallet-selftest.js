// Self-check of the grade formula in shared/kidlearn-wallet.js. Run: node tools/wallet-selftest.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../shared/kidlearn-wallet.js'), 'utf8');

function load(grade) {
  const store = {};
  const el = () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {} });
  const window = { addEventListener() {} };
  const document = { readyState: 'complete', cookie: grade ? 'studentGrade=' + grade : '', head: el(), body: el(), createElement: el };
  const localStorage = { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } };
  new Function('window', 'document', 'localStorage', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', src)(
    window, document, localStorage, () => 0, () => {}, () => 0, () => {});
  return window.KidLearnWallet;
}

let W = load('second');
assert.strictEqual(W.reward(1, 'first'), 0, 'below grade pays nothing');
assert.strictEqual(W.reward(2, 'second'), 2, 'at grade pays the amount');
assert.strictEqual(W.reward(2, 'third'), 3, 'one grade above x1.5');
assert.strictEqual(W.reward(2, 'fifth'), 4, 'two+ above x2');
assert.strictEqual(W.reward(2, 'fourth', { flat: true }), 2, 'flat is not boosted');
assert.strictEqual(W.reward(2, 'fourth', { play: true }), 2, 'play is not boosted');
assert.strictEqual(W.reward(1, 'first', { play: true }), 0, 'play below grade pays nothing');

W = load('first');
let total = 0; for (let i = 0; i < 200; i++) total += W.reward(1, 'first');
assert.strictEqual(total, 200, 'no daily cap: every at-grade answer pays');
W.earn(5); assert.strictEqual(W.balance(), 205, 'refunds (earn) pay as is');
assert.strictEqual(W.REWARDS.answer, 1, 'price unit matches 1 coin per answer');

assert.strictEqual(W.rewardOnce('fact:x', 1, 'first'), 1, 'once pays the first time');
assert.strictEqual(W.rewardOnce('fact:x', 1, 'first'), 0, 'once never pays twice');

W = load('');
assert.strictEqual(W.reward(3, 'first'), 0, 'no grade known: pays nothing');
assert.strictEqual(W.reward(3, 'twelfth', { play: true }), 0, 'no grade known: play pays nothing');
W.earn(2);
assert.strictEqual(W.balance(), 2, 'no grade: refunds still work');
console.log('wallet self-test passed');
