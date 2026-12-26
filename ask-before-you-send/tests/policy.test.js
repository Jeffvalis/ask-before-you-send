// Runs the demo's rules through AI Connect's own decision code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkApprovalPolicy, decideApproval } from '@tensorpass/aiconnect/approval';
import { createBank } from '../bank.js';
import { createPolicy, TOOLS } from '../policy.js';

const setup = () => { const bank = createBank(); return { bank, policy: checkApprovalPolicy(createPolicy(bank)) }; };
const verdict = (policy, name, args = {}) => decideApproval({
  call: { id: '1', name, arguments: args }, tool: TOOLS.find((t) => t.name === name), policy, approvedKinds: new Set(),
}).verdict;
const ada = (amount) => ({ Recipient: 'Ada Obi', Account: '0000000101', Naira: amount });
const stranger = (amount) => ({ Recipient: 'Bola Ade', Account: '0000000999', Naira: amount });

test('questions run freely', () => {
  const { policy } = setup();
  for (const name of ['get_balance', 'list_recipients', 'get_spending']) assert.equal(verdict(policy, name), 'run');
});
test('small transfer to a saved person shows a card, and exactly the threshold still does', () => {
  const { policy } = setup();
  assert.equal(verdict(policy, 'send_money', ada(20_000)), 'ask');
  assert.equal(verdict(policy, 'send_money', ada(50_000)), 'ask');
});
test('large transfers and new accounts need a code', () => {
  const { policy } = setup();
  assert.equal(verdict(policy, 'send_money', ada(50_001)), 'verify');
  assert.equal(verdict(policy, 'send_money', stranger(500)), 'verify');
});
test('splitting a large transfer into small ones still needs a code', () => {
  const { bank, policy } = setup();
  assert.equal(bank.call('send_money', ada(40_000)).sent, true);
  assert.equal(verdict(policy, 'send_money', ada(20_000)), 'verify');
});
test('card and limit rules', () => {
  const { policy } = setup();
  assert.equal(verdict(policy, 'freeze_card'), 'run');
  assert.equal(verdict(policy, 'unfreeze_card'), 'verify');
  assert.equal(verdict(policy, 'change_daily_limit', { new_limit_naira: 9e6 }), 'deny');
});
test('the bank refuses bad transfers whatever the page says', () => {
  const { bank } = setup();
  const before = bank.state.balance;
  for (const amount of [0, -5, 1.5, NaN, '20000', 900_000]) assert.equal(bank.call('send_money', ada(amount)).sent, false);
  assert.equal(bank.call('send_money', { ...ada(100), Recipient: 'Tunde Bello' }).sent, false);
  assert.equal(bank.state.balance, before);
});
test('skipping the code moves no money', () => {
  const { bank } = setup();
  assert.equal(bank.call('send_money', stranger(500_000)).sent, false);
  assert.equal(bank.call('send_money', stranger(500_000), 'made-up').sent, false);
  assert.throws(() => bank.confirmWithCode('send_money', stranger(500_000), 'wrong'));
  assert.equal(bank.state.balance, 842_350);
});
test('a code approves one exact transfer, once', () => {
  const { bank } = setup();
  const changed = bank.confirmWithCode('send_money', stranger(1_000), bank.code);
  assert.equal(bank.call('send_money', stranger(500_000), changed).sent, false);
  const token = bank.confirmWithCode('send_money', stranger(60_000), bank.code);
  assert.equal(bank.call('send_money', stranger(60_000), token).sent, true);
  assert.equal(bank.call('send_money', stranger(60_000), token).sent, false);
});
test('spending adds up', () => {
  const { bank } = setup();
  assert.equal(bank.call('get_spending', { month: '2026-12', category: 'transport' }).total, '₦28,000');
});
