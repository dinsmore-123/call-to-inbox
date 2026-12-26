# From a phone call to a follow-up email

“Could we move that to Wednesday?” makes sense if you know the caller booked Tuesday at 2 pm. If a CRM lookup picks the first sales opportunity it finds, that note can land on someone else’s record.

I built this small JavaScript demo to show how I keep the conversation with the right contact. The first deal in the sample belongs to someone else on purpose.

## Try it locally

Run these commands inside this folder with Node.js 22 or newer. There’s nothing to install beyond Node.

```sh
node demo.mjs
node --test
```

The example prints

```text
Call      | saved for blue on deal-B
Retry     | duplicate
Follow-up | Could we move that to Wednesday?
Call note | Booked Tuesday at 2 pm.
Review    | Shared email address
```

## How the decision works

| Incoming event | What the workflow does |
| --- | --- |
| A call ends | Looks for exactly one open opportunity belonging to the caller’s contact ID. Zero or multiple matches go to review. |
| The same call arrives again | Skips an exact repeat. If the same call ID arrives with different details, it keeps the original note and requests review. |
| A follow-up arrives | Looks up the sender and returns only that contact’s notes alongside the new message. |
| Two contacts share an address | Returns a review reason without exposing either person’s history. |

I put the [decision logic](./workflow.mjs), [synthetic scenario](./demo.mjs) and [tests](./workflow.test.mjs) in separate files. Try swapping the deals in the scenario. The note should still land on `deal-B`.

## Scope

I made this new, AI-assisted demonstration with entirely synthetic data. It illustrates lessons from [my deployed GoHighLevel and n8n workflows](https://deevondinsmore.pages.dev/#agents). It contains no client records or production code.

The demo assumes an upstream system has already identified the caller and verified the email sender. An address lookup alone cannot establish identity. Each run starts with an empty in-memory call log. The script prepares context for review and makes no network requests, sends no email and calls no AI service.
