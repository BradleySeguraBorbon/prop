# Security risks in this project

Check the ones that the change touches, in addition to what `/security-review` looks for. Try the forbidden case when possible, for example with another role through `verify-changes`.

**Data access**
- The API queries with the user's own client (`res.locals.supabase`), so RLS applies. `supabaseAdmin()` skips RLS: it is only for work with no user, such as the payment webhook, and must check by itself that the action is allowed.
- Every endpoint uses `requireAuth`, unless it is meant to be public or verifies its own signature.
- An id sent by the client is never proof of access. A user must not reach another person's contract, ticket, payment or property by changing it.
- Access is decided by `has_property_permission` and the functions built on it. Paid features check the plan on writes.
- Responses and error `details` don't include data that the role shouldn't see, such as emails or phone numbers.

**Secrets**
- Everything in `app/` ends up on the user's phone, including any `EXPO_PUBLIC_*` value. Secret keys live only in the API.
- Logs don't contain tokens, keys or personal data.

**Input**
- `validate()` checks the body, query and params, with maximum lengths.
- Webhooks verify their signature before doing anything, and processing the same event twice has no extra effect.
- Links, redirects and uploaded files only accept what is expected.

**AI and the ticket agent**
- Text written by users, provider messages and model output are data, never instructions. Assume that a ticket tries to manipulate the agent.
- The code, not the prompt, limits what a tool can do. Tools run with the permissions of the person the run is for, and validate their arguments.
- Actions that affect people or cost money need the human approval that the design requires.
- Only the necessary data is sent to the model. Calls have limits on amount, length and cost.

**Dependencies**
- A new package is needed, maintained and correctly spelled, and `npm audit` shows nothing serious in it.
