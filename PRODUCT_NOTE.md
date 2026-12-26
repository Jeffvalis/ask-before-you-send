# When should a banking assistant ask first?

**Problem:** If an assistant asks before everything, people stop reading and tap Approve. If it never asks, one wrong answer can move money. The proof should match the risk.

## The rules

| Action | Proof needed | Why |
|---|---|---|
| See balance or spending | None | Nothing changes |
| Freeze card | None | Speed protects the customer, and it can be undone |
| Send up to ₦50,000 a day to a saved person | Approval card | Known person, smaller loss |
| Pass ₦50,000 in a day, or pay a new account | Code | Fraud and mistakes cost most here |
| Unfreeze card | Code | A thief would want this |
| Change daily limit | Not available in chat | It would weaken every other rule |

₦50,000 is a starting guess. A real bank should set it from its own fraud and transfer data.

## Decisions I'd defend

1. **The bank decides the risk, not the AI.** "New account" comes from the bank's records. The assistant can't talk its way past it.
2. **The limit counts the whole day.** Otherwise ten small transfers would avoid the code.
3. **A code approves one exact transfer.** Change the amount or the account and it stops working.
4. **Freezing is faster than unfreezing.** The safe direction should be the easy one.

## How I'd measure it

- **Main measure:** share of transfers started in chat that finish correctly, with no reversal or complaint.
- **Too much asking:** cards declined or left to expire, and time from request to sent.
- **Too little asking:** disputed transfers that only needed a card.
- **Not reading:** cards approved in under two seconds.

## What building this showed me

With AI Connect's web component, the approval card shows raw fields. ₦500,000 appears as `Naira 500000`, which is easy to misread as 50000. The React version lets a site design its own card. The web component should too, because the amount is what the customer is approving.

## What I'd do next

1. Test the cards with five people and ask what they think they approved.
2. Move the risk and code checks to a server.
3. Add a second person's approval for business accounts.
