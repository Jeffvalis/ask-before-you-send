// A pretend bank that lives in the page. Every person, account and naira here is invented.
// It stands in for a bank's server: it decides how risky a transfer is from its own records,
// and it checks again before money moves. A real bank must do this on its server.

export const DEMO_DATE = '2026-12-26';
export const CODE_THRESHOLD = 50_000;   // today's total above this needs a code
export const DAILY_LIMIT = 1_000_000;

export const naira = (n) => `₦${Number(n).toLocaleString('en-NG')}`;

const seed = () => ({
  balance: 842_350,
  sentToday: 0,
  cardFrozen: false,
  recipients: [
    { name: 'Ada Obi', account_number: '0000000101' },
    { name: 'Tunde Bello', account_number: '0000000102' },
    { name: 'Corner Shop', account_number: '0000000103' },
  ],
  transactions: [
    { date: '2026-12-24', description: 'Ride to Yaba', category: 'transport', amount: 4_200 },
    { date: '2026-12-23', description: 'Groceries', category: 'food', amount: 31_500 },
    { date: '2026-12-21', description: 'Bus card top-up', category: 'transport', amount: 10_000 },
    { date: '2026-12-18', description: 'Electricity', category: 'bills', amount: 25_000 },
    { date: '2026-12-15', description: 'Ride to the airport', category: 'transport', amount: 13_800 },
    { date: '2026-12-12', description: 'Dinner', category: 'food', amount: 18_000 },
    { date: '2026-11-27', description: 'Rides', category: 'transport', amount: 21_300 },
    { date: '2026-11-20', description: 'Groceries', category: 'food', amount: 44_100 },
  ],
});

const fingerprint = (name, args) =>
  JSON.stringify([name, Object.keys(args).sort().map((key) => [key, args[key]])]);

const sixDigits = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');

export function createBank({ onChange = () => {} } = {}) {
  const state = seed();
  const tokens = new Map();   // one-time approvals, each tied to one exact action
  let code = sixDigits();

  const find = (accountNumber) => state.recipients.find((r) => r.account_number === String(accountNumber));

  // The one place that decides risk. The approval rules and the bank's own final check both use it.
  function assess({ Account: account, Naira: amount } = {}) {
    if (!/^\d{10}$/.test(String(account))) {
      return { level: 'refuse', reason: 'The account number must have 10 digits.' };
    }
    if (typeof amount !== 'number' || !Number.isInteger(amount) || amount <= 0) {
      return { level: 'refuse', reason: 'The amount must be a whole number of naira above zero.' };
    }
    if (amount > state.balance) {
      return { level: 'refuse', reason: `The balance is ${naira(state.balance)}, which is too low.` };
    }
    const total = state.sentToday + amount;
    if (total > DAILY_LIMIT) {
      return { level: 'refuse', reason: `This would pass the daily limit of ${naira(DAILY_LIMIT)}.` };
    }
    if (!find(account)) {
      return { level: 'code', reason: 'This account has never been paid before.' };
    }
    if (total > CODE_THRESHOLD) {
      return { level: 'code', reason: `Today's transfers would reach ${naira(total)}, above ${naira(CODE_THRESHOLD)}.` };
    }
    return { level: 'approve', reason: 'Small transfer to a saved recipient.' };
  }

  // Swaps the code from the customer's phone for a one-time approval of this exact action.
  function confirmWithCode(name, args, typed) {
    if (String(typed).trim() !== code) {
      throw new Error('That code is not right. Nothing was changed.');
    }
    code = sixDigits();
    const token = crypto.randomUUID();
    tokens.set(token, fingerprint(name, args));
    onChange();
    return token;
  }

  function spendToken(token, name, args) {
    const valid = Boolean(token) && tokens.get(token) === fingerprint(name, args);
    tokens.delete(token);
    return valid;
  }

  const tools = {
    get_balance: () => ({ balance: naira(state.balance), sent_today: naira(state.sentToday), card_frozen: state.cardFrozen }),

    list_recipients: () => state.recipients,

    get_spending: ({ month, category } = {}) => {
      const rows = state.transactions.filter((t) => t.date.startsWith(month) && (!category || t.category === category));
      return { month, category: category ?? 'all', total: naira(rows.reduce((sum, t) => sum + t.amount, 0)), transactions: rows };
    },

    send_money: (args, token) => {
      const { level, reason } = assess(args);
      if (level === 'refuse') return { sent: false, reason };
      const saved = find(args.Account);
      if (saved && saved.name.toLowerCase() !== String(args.Recipient).trim().toLowerCase()) {
        return { sent: false, reason: `That account belongs to ${saved.name}, not ${args.Recipient}.` };
      }
      if (level === 'code' && !spendToken(token, 'send_money', args)) {
        return { sent: false, reason: 'The bank did not receive a valid code for this exact transfer.' };
      }
      state.balance -= args.Naira;
      state.sentToday += args.Naira;
      if (!saved) state.recipients.push({ name: args.Recipient, account_number: args.Account });
      state.transactions.unshift({
        date: DEMO_DATE, description: `To ${args.Recipient}`, category: 'transfer', amount: args.Naira,
      });
      return { sent: true, to: args.Recipient, amount: naira(args.Naira), new_balance: naira(state.balance) };
    },

    freeze_card: () => { state.cardFrozen = true; return { card_frozen: true }; },

    unfreeze_card: (args, token) => {
      if (!spendToken(token, 'unfreeze_card', args)) return { card_frozen: state.cardFrozen, reason: 'A valid code is needed.' };
      state.cardFrozen = false;
      return { card_frozen: false };
    },

    change_daily_limit: () => ({ changed: false, reason: 'Limits cannot be changed in chat.' }),
  };

  return {
    assess,
    confirmWithCode,
    state,
    get code() { return code; },
    call(name, args = {}, token) {
      if (!Object.hasOwn(tools, name)) return { error: `Unknown action: ${name}` };
      const result = tools[name](args, token);
      onChange();
      return result;
    },
  };
}
