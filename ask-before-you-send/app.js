import { createBank, naira } from './bank.js';
import { createPolicy, SYSTEM, TOOLS } from './policy.js';
import { SITE_KEY } from './config.js';

const $ = (id) => document.getElementById(id);
const bank = createBank({ onChange: () => queueMicrotask(draw) });

const OUTCOMES = {
  approve: ['Approval card', 'The customer taps Approve or Decline.'],
  code: ['Code needed', 'The customer types a code from their phone.'],
  refuse: ['Refused', 'No money moves, and the assistant says why.'],
};

function row(...cells) {
  const li = document.createElement('li');
  for (const text of cells) {
    const span = document.createElement('span');
    span.textContent = text;
    li.append(span);
  }
  return li;
}

function draw() {
  const { state } = bank;
  $('balance').textContent = naira(state.balance);
  $('sent').textContent = naira(state.sentToday);
  $('card').textContent = state.cardFrozen ? 'Frozen' : 'Active';
  $('card').dataset.frozen = state.cardFrozen;
  $('code').textContent = bank.code;
  $('recipients').replaceChildren(...state.recipients.map((r) => row(r.name, r.account_number)));
  $('activity').replaceChildren(...state.transactions.slice(0, 5).map((t) => row(t.description, naira(t.amount))));
  const chosen = $('try-to').value;
  $('try-to').replaceChildren(
    ...state.recipients.map((r) => new Option(`${r.name} (saved)`, r.account_number)),
    new Option('A new account', '0000000999'),
  );
  if (chosen) $('try-to').value = chosen;
  if (!$('try-to').value) $('try-to').selectedIndex = 0;
  drawTry();
}

function drawTry() {
  const { level, reason } = bank.assess({
    Account: $('try-to').value, Naira: Number($('try-amount').value),
  });
  const [title, meaning] = OUTCOMES[level];
  $('try-result').dataset.level = level;
  $('try-title').textContent = title;
  $('try-reason').textContent = `${reason} ${meaning}`;
}

$('try-to').addEventListener('change', drawTry);
$('try-amount').addEventListener('input', drawTry);

const chat = document.querySelector('aiconnect-chat');
if (SITE_KEY) chat.setAttribute('site-key', SITE_KEY);
else $('no-key').hidden = false;
chat.setAttribute('system', SYSTEM);
chat.setAttribute('tool-labels', JSON.stringify(Object.fromEntries(TOOLS.map((t) => [t.name, t.title]))));
chat.tools = {
  listTools: async () => TOOLS,
  callTool: async (name, args, options) => JSON.stringify(bank.call(name, args, options?.approvalToken)),
};
chat.approval = createPolicy(bank);

const script = document.createElement('script');
script.src = 'https://cdn.jsdelivr.net/npm/@tensorpass/aiconnect-elements@0.1.27/dist/aiconnect-elements.js';
script.onerror = () => { $('no-chat').hidden = false; };
document.head.append(script);

draw();
