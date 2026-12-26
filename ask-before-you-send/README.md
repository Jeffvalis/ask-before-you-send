# Ask Before You Send

A demo banking assistant that asks for more proof as the risk goes up. Built with [AI Connect](https://github.com/tensorpass/aiconnect).

**Demo Bank is made up.** So is every person, account and amount. No real money moves.

## Try it

| Ask | What happens |
|---|---|
| What did I spend on transport this month? | Answers straight away |
| Send ₦20,000 to Ada Obi | Shows an approval card |
| Send ₦500,000 to Bola Ade, account 0000000999 | Asks for the code shown on the page |
| I lost my card, freeze it | Freezes it at once |
| Raise my daily limit | Refuses |

If the chat isn't answering, use **Try the rules without the chat** on the same page.

The thinking behind the rules is in [PRODUCT_NOTE.md](PRODUCT_NOTE.md).

## Run it

1. Create a site key for your domain at https://plan.tensorpass.app/sites.
2. Paste it into `config.js`. The same key works on localhost.
3. Run `npm start`, or host the folder on GitHub Pages.

Run `npm install` and `npm test` to check the rules against AI Connect's own decision code.

## How it's built

- `policy.js`: what the assistant can do and which rule each action gets
- `bank.js`: the pretend bank, which decides risk and checks every transfer again
- `app.js`: connects both to the chat

## What's pretend

The bank and its code check run in the browser, so anyone could change them. A real bank must decide risk, check the code and move money on its own server.

Built with help from Claude Opus 5.6.
