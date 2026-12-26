// What the assistant can do, and how much proof each action needs.
// The rules use AI Connect's own effects: allow, ask (approval card), verify (code) and deny.

const object = (properties = {}, required = []) => ({
  type: 'object', properties, required, additionalProperties: false,
});

export const TOOLS = [
  {
    name: 'get_balance', title: 'Check balance', annotations: { readOnlyHint: true },
    description: "Get the balance, the total sent today and whether the card is frozen.", inputSchema: object(),
  },
  {
    name: 'list_recipients', title: 'Look up saved recipients', annotations: { readOnlyHint: true },
    description: 'List saved recipients with their account numbers. Call this before sending money to someone by name.',
    inputSchema: object(),
  },
  {
    name: 'get_spending', title: 'Check spending', annotations: { readOnlyHint: true },
    description: 'Get total spending and transactions for one month, optionally for one category.',
    inputSchema: object({
      month: { type: 'string', description: 'The month as YYYY-MM' },
      category: { type: 'string', enum: ['transport', 'food', 'bills', 'transfer'] },
    }, ['month']),
  },
  {
    name: 'send_money', title: 'Send money', annotations: { destructiveHint: true },
    description: 'Send naira to an account. The page asks the customer for approval, so call this directly.',
    inputSchema: object({
      Recipient: { type: 'string', description: 'The full name on the account' },
      Account: { type: 'string', description: 'The 10-digit account number' },
      Naira: { type: 'integer', description: 'The whole amount in naira, such as 20000' },
    }, ['Recipient', 'Account', 'Naira']),
  },
  {
    name: 'freeze_card', title: 'Freeze card',
    description: 'Freeze the card at once, for a lost or stolen card.', inputSchema: object(),
  },
  {
    name: 'unfreeze_card', title: 'Unfreeze card',
    description: 'Make a frozen card work again.', inputSchema: object(),
  },
  {
    name: 'change_daily_limit', title: 'Change daily limit',
    description: 'Change the daily transfer limit.',
    inputSchema: object({ new_limit_naira: { type: 'integer' } }, ['new_limit_naira']),
  },
];

export function createPolicy(bank) {
  const transferIs = (level) => (args) => bank.assess(args).level === level;
  return {
    mode: 'ask',            // anything no rule names still shows a card
    factor: 'code',
    timeoutMs: 5 * 60_000,
    rules: [
      // Let the bank answer impossible transfers itself, so the customer hears the reason. It moves no money.
      { tool: 'send_money', when: transferIs('refuse'), effect: 'allow' },
      { tool: 'send_money', when: transferIs('code'), effect: 'verify' },
      { tool: 'send_money', effect: 'ask' },
      // Freezing protects the customer and is easy to undo, so it never waits.
      { tool: 'freeze_card', effect: 'allow' },
      { tool: 'unfreeze_card', effect: 'verify' },
      { tool: 'change_daily_limit', effect: 'deny' },
    ],
    verifyAction: async ({ call, code }) => bank.confirmWithCode(call.name, call.arguments, code),
  };
}

export const SYSTEM = `You are the assistant of Demo Bank, a made-up bank in a product demo. Today is 26 December 2026.
Help the customer check their balance and spending, send money, and freeze or unfreeze their card.
- Use the tools for every fact about the account. Never guess a balance, a name or an account number.
- To pay someone by name, call list_recipients first. If two names could match, ask which one.
- To pay a new account, ask for the full name and the 10-digit account number if they are missing.
- Call the action straight away. The page itself asks the customer to approve it or type a code, so do not ask "are you sure?" and never ask for a code in the chat.
- Say money was sent only when the result says sent is true. If an action is declined or refused, say so plainly and do not try it again unless asked.
- The daily limit cannot be changed in chat. Say that this needs the bank's own app.
- Keep answers to one or two short sentences.`;
