# FinanceFlow AI™ — Track 4C concept demo

AI lead capture, qualification and booking for mortgage brokers and insurance agencies.
Built by Pen Technologies (Team 4) as a **concept demonstration with sample data only**.
Every person, firm (“Meridale Home & Insurance Advisors”), phone number and figure is fictional.

> The assistant never gives personal financial advice, never quotes interest rates or premiums,
> and never implies loan or policy approval. All email and SMS is simulated in the browser.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5176
npm run build      # production build in dist/
npm run preview    # serve the build on :5176
```

Node 20+ is required. No accounts, keys or backend are needed. There is no login wall: use the
role switcher in the top bar to move between the **Visitor** views and the **Team** views.

Deploying: any static host works. `public/_redirects` (Netlify) and `vercel.json` (Vercel)
send every route to `index.html`.

## Views

| View | Module | What it shows |
|---|---|---|
| AI Chat Widget `/` | 4C.1 + bonus | Chat with quick replies, typing indicator, reset, live summary and score panel, approved FAQ answers, “Talk to an advisor” handoff, guardrail replies |
| Mortgage Flow `/mortgage` | 4C.2 | 6-step prescreen with progress, validation, disclaimer, review and advisor brief |
| Insurance Flow `/insurance` | 4C.3 | Auto / Home / Life / Health with fields that change per type, review, “a licensed advisor will prepare a formal quote” |
| Appointment Booking `/booking` | 4C.4 | Advisor picker, calendar, free slots, no double booking, confirm, reschedule, cancel, .ics download |
| CRM Pipeline `/crm` | 4C.5 + bonus | Drag-and-drop board and searchable table, filters, lead drawer (score and reason, summary, transcript, booking, documents checklist, consent, opt-out, sequences, activity, notes) |
| Automation Flows `/automation` | 4C.6 | Sequences with enable/pause, editable templates, preview and test send, message log, queue, workflow run log, demo clock |
| Analytics `/analytics` | 4C.7 | The 6 KPIs, trend, breakdowns by source, score and channel, date range filter |

## The end-to-end loop (coded)

`processEnquiry()` in `src/store.js` runs for the chat, both forms and direct bookings:

1. **New enquiry received**
2. **AI qualifies and scores**: `src/lib/scoring.js` gives Hot / Warm / Cold with a plain-English reason
3. **Saved to the CRM** with stage, category, advisor and estimated value
4. **Appointment offered** (Hot/Warm), or **human handoff flagged**
5. **Follow-up sequence started**: the instant reply goes out at once if consent allows
6. **Team notified and logged**: bell notification and a run entry in *Automation → Workflow runs*

Booking (`book()`) then sets the stage to *Booked*, stops the “Not yet booked” sequence and
starts “Booked: confirmation and reminder”.

## How the automations are structured

- Templates live in `src/data/seed.js` (`TEMPLATES`): one entry per sequence, steps with delay,
  channel, subject and body. Merge tags: `{{first_name}} {{firm}} {{topic}} {{advisor}}
  {{booking_link}} {{unsubscribe_link}} {{slot}} {{missing_docs}}`.
- `startSequence()` queues steps with due times. `runDue()` sends every due step and checks,
  in order: **opt-out** (stopped), **sequence paused** (held, sent on resume),
  **consent per channel** (skipped without consent).
- The app calls `tick()` every 15 seconds. Use **+1 day / +3 days** on the Automation page to move
  the demo clock and watch Day 1 and Day 3 messages go out.
- Every message includes an opt-out (“Reply STOP” or an unsubscribe link). The template
  editor will not save a message without one. The opt-out switch in a lead record halts every
  remaining message at once.
- In production, `runDue()` moves to a scheduled server job, and the message log is written by
  the email and SMS provider callbacks (see `.env.example`).

## How the AI prompts and guardrails are structured

`src/lib/bot.js` is a coded conversation engine:

- **Slots** asked in order: category, type, budget/cover, location, timeline, name, contact, consent.
  Free text is parsed first (`extract()`), so one sentence can fill several slots.
- **Guardrail**: a pattern check (`GUARD`) catches questions about rates, premiums, payments,
  approval or advice, and answers with `GUARDRAIL_REPLY`, offering a licensed advisor instead.
- **FAQ**: answers come only from the approved list in `FAQS` (seed.js).
- **Handoff**: “Talk to an advisor” sets `handoff`, asks only for name and contact, and flags the lead.

If a language model is added later, it should only extract slots and choose replies from approved
text. The guardrail check stays in front of it.

## Triggering test flows

1. **Chat**: type “I want to refinance my house in Raleigh worth 450k within a month”, then a
   name, an email, tick consent. Watch the run panel, then book.
2. **Guardrail**: ask “What interest rate can I get?”
3. **Handoff**: tap “Talk to an advisor” at any point.
4. **Forms**: complete Mortgage Flow or Insurance Flow, then use “See it in the CRM”.
5. **Follow-up**: Automation → +1 day / +3 days; pause a sequence first to see “Paused”.
6. **Opt-out**: open a lead → Follow-up → Opted out. Remaining messages show “Stopped”.
7. **Documents**: lead → Documents → Send missing-document reminder.
8. **Test email**: Automation → Preview → Send test.

## Sign-in (switchable)

The Team 4 spec asks for **no login wall** on the QA demo link, so sign-in is controlled by one setting:

| `VITE_REQUIRE_LOGIN` | What happens |
|---|---|
| `true` (or unset under `npm run dev`) | Sign-in is on for advisors and the office administrator (the team views).  |
| `false` | No login. The role switcher opens every view straight away, exactly as the spec requires. |

- If the setting isn't set, `npm run dev` has sign-in **on**.
- `npm run build` and Vercel leave it **off**, unless you add `VITE_REQUIRE_LOGIN=true` to the Vercel environment variables.
- Every person's email and password is listed in **`CREDENTIALS.md`**. There are no client accounts: every visitor view (AI chat, mortgage and insurance flows, booking) stays open to everyone.

How it works:
- Code lives in `src/auth.js`, `src/pages/Login.jsx` and `src/components/Auth.jsx`. Accounts are in `src/data/accounts.js`, stored as SHA-256 hashes of `email|password`.
- Opening a protected view while signed out goes to `/login` and returns to that view afterwards. Staff land on `/crm`.
- Five wrong passwords pause sign-in for 30 seconds.
- "Keep me signed in" keeps the session for 30 days. Without it, the session lasts until the browser tab closes, up to 12 hours.
- Reset demo restores the data and leaves you signed in.
- This is a front-end demo sign-in for the concept build. A real deployment needs server-side authentication.

### Who sees what (data isolation)

| Account | Sees |
|---|---|
| Advisor | Only their own leads only: the CRM pipeline, the automation log, queued messages and workflow runs, and the analytics are all worked out from the leads assigned to them. They can't filter by another advisor, move the demo clock, pause a flow or edit a template, and they don't see the visitor pages (chat, forms, booking) in the bar. A note at the top of each page says so. |
| Firm administrator | Everything: Visitor pages, every advisor's leads, the advisor filter, flow and template settings, the demo clock and Reset demo. |
| Client | Not used in this app. |

The rules live in `src/auth.js` (`canSee`, `useViewer`) and `src/scope.js`, which hands each firm page only the signed-in person's records. Opening another person's record by link shows nothing. Store actions, such as workflow runs and reminders, still run on the full data. With sign-in off, everyone sees everything, as the spec's role switcher requires.

## Seed and reset

Sample data is generated from a fixed seed in `src/data/seed.js` (64 leads over about 3 months,
placed relative to today). **Reset demo** in the top bar restores it. State is kept in
`localStorage` under `financeflow-ai-v1`.

## QA checklist (spec)

- [x] Every screen shows “Concept Demonstration: Sample Data Only” and the footer disclaimer
- [x] No real client data, logos, testimonials or security claims
- [x] Chat → CRM → booking → follow-up → analytics works end to end
- [x] Assistant refuses rates, premiums, approval and advice
- [x] Consent captured on every intake; opt-out stops all remaining messages
- [x] No double booking; reschedule and cancel update the CRM and reminders
- [x] Analytics reflect new test leads straight away
- [x] Works on desktop, tablet and mobile with no horizontal scrolling; no console errors
