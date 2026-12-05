# Consultation activation

The workflow is implemented. Supabase migration `202612050007_consultation_system.sql` has been applied. Actual checkout, email delivery and video calls require your service credentials. They have not been tested against external services without those credentials.

## Vercel environment variables

Add these to Production, then redeploy. Use separate values for Preview if needed.

| Variable                   | Value                                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`      | `https://medbridge-five-eta.vercel.app`                                                              |
| `RAZORPAY_KEY_ID`          | Razorpay test Key ID beginning `rzp_test_`                                                           |
| `RAZORPAY_KEY_SECRET`      | Matching test secret                                                                                 |
| `RAZORPAY_WEBHOOK_SECRET`  | A separate webhook secret, also entered in Razorpay                                                  |
| `SMTP_USER`                | Your Gmail sender address                                                                            |
| `SMTP_APP_PASSWORD`        | Its Google app password, not the regular account password                                            |
| `LIVEKIT_URL`              | Public WebSocket URL, such as `wss://your-project.livekit.cloud`                                     |
| `LIVEKIT_API_KEY`          | Key for the same LiveKit server                                                                      |
| `LIVEKIT_API_SECRET`       | Matching LiveKit secret                                                                              |
| `CONSULTATION_CRON_SECRET` | Copy the generated value from ignored local `.env.local`; it is already configured in Supabase Vault |

Keep the existing Supabase and Groq settings. Payment and LiveKit secrets remain server-only.

## Razorpay

Configure a test webhook at `https://medbridge-five-eta.vercel.app/api/payments/razorpay/webhook` with the same webhook secret. Subscribe to `payment.authorized`, `payment.captured`, `order.paid` and `refund.processed`.

The server creates an order from the stored consultation fee, converts USD to INR with the platform rate, and stores its exact paise amount. An offline fallback rate cannot create a charge. Checkout shows the final amount before approval. The callback signature is verified against the server-stored order; the server also fetches the payment and checks its amount, currency and captured status. Duplicate capture events are idempotent. Late payments for changed/cancelled schedules require a refund rather than confirming another time. Refunds use the original captured INR amount.

## Gmail

Enable Google 2-Step Verification and generate an app password for the sender mailbox. Some organisation accounts disallow app passwords. SMTP uses `smtp.gmail.com:465` with TLS. The sender is exactly `SMTP_USER`. Recipients come from verified Supabase Auth emails, not typed booking details or editable profile emails. Messages contain appointment logistics and authenticated links without medical questions or reports. Gmail sending limits apply.

In **Admin → Appointments → Specialist accounts**, **Check email connection** tests Gmail authentication without sending a message. An authentication rejection identifies the sender credential problem; check that `SMTP_USER` is the full address of the same Google account that generated `SMTP_APP_PASSWORD`. Redeploy after changing Production environment variables. Whitespace and wrapping quotes are normalised for both invitations and reminders. `SMTP_PORT=587` optionally selects mandatory STARTTLS; otherwise the connection check tries 465 and falls back to 587 only on connection failures. TLS certificate checks remain enabled.

The invitation route verifies the mail connection before creating or changing a specialist account, awaits delivery and reports a safe SMTP error code if it fails. Google authentication errors are not retried across ports. A successful connection check confirms connection/authentication, not receipt by a recipient's inbox.

The sender mailbox does not replace recipient addresses. Patients, doctors and hospital providers must sign in with real, monitored email accounts to receive reminders. Existing demo addresses are not forwarded to your Gmail sender.

## LiveKit

Use LiveKit Cloud's available free tier or the open-source server with a public TLS WebSocket endpoint and correctly configured media/TURN ports. Free-tier availability and limits are controlled by LiveKit. Vercel hosts the website and token endpoint; the LiveKit server handles media.

Tokens bind the authenticated account to the consultation and schedule version. Attached reports are available through short-lived signed links to the authorised appointment participants; unrelated accounts cannot preview them. The patient enters a waiting room without publish/subscribe/chat privileges. An assigned doctor or hospital host admits the patient. The interface supports camera/mic controls, screen sharing, participants, meeting chat, reconnect and leave. There is no recording feature or claim of end-to-end encryption.

## Staff and patient flow

Public specialist listings are directory records, not sign-in accounts. There is no shared or default doctor password. To onboard a doctor such as Dr. Rajesh Sharma, Admin selects the exact specialist under **Appointments → Specialist accounts**, enters the doctor's own email and chooses **Invite specialist**. The invitation links that account to the specialist and hospital; the doctor sets a password and uses `/login`. Hospital providers retain their separate provider accounts. Existing doctor accounts can be linked instead of invited. The selector shows whether a profile already has a linked account.

Booking opens the form immediately. A separate, private `/api/consultations/identity` check verifies the signed-in role without querying appointment history; saving still verifies the session on the server. Assigned staff see the booker's name, email, phone when supplied, question and case reference in their appointment list. Other patients and unrelated hospitals cannot access those details.

1. A signed-in patient chooses a specialist, requests a preferred time and shares their question. The server creates one case and consultation request using an idempotency key. No payment is taken yet.
2. Patient, doctor, affiliated hospital and Admin appointment views receive the request. Admin opens **Appointments → Specialist accounts** to link an existing doctor account or invite a specialist using their work email. Gmail sends a single-use invitation; the specialist sets a password and opens their workspace. An active linked specialist account is required before scheduling.
3. The hospital or doctor offers a time. Overlapping doctor appointments are blocked transactionally. The patient reviews the time and pays; only captured, verified payment confirms the video appointment.
4. Confirmation and reminders are queued for the patient, linked doctor and active hospital providers. Calendar downloads use UTC timestamps. The room opens 15 minutes before the appointment and closes after the scheduled duration plus a 60-minute allowance. Forwarding a link does not grant another account access.
5. The specialist saves a summary to complete the visit. Cancellation, completion or rescheduling closes the old room. Cancellation marks captured payments for a full refund. The worker retries pending refunds; authorised staff can also process them from the appointment.
6. Written-opinion requests retain their specialist summary flow and do not pretend to be paid video calls.

## Reminder worker

The Supabase Cron job `medbridge-consultation-reminders` runs each minute. Its URL and bearer secret are stored in Supabase Vault as `medbridge_consultation_worker_url` and `medbridge_consultation_worker_secret`. They are configured for the current production URL. Add the matching `CONSULTATION_CRON_SECRET` to Vercel.

The outbox uses per-recipient/event/version uniqueness, leases, bounded retries and sent/skipped/failed states. It queues request updates, schedule changes, confirmation/cancellation, and 24-hour, 1-hour and 10-minute reminders. Past reminder intervals are not all sent at once; rescheduling invalidates old reminders. SMTP acceptance is not proof of inbox delivery. SMTP cannot guarantee exactly-once delivery after every network failure; stable Message-IDs and transaction claims reduce duplicates.

To configure another URL or rotate the worker secret, set `NEXT_PUBLIC_APP_URL` locally, run `npm run consultations:prepare-reminders`, and apply the generated SQL:

```powershell
npx --yes supabase@3.5.0 db query --remote=nsbkpnmdcaiuukruflbc --file .tmp/consultation-reminder-config.sql --yes
```

Update the matching Vercel variable and redeploy. Generated SQL and local environment values remain ignored.

## Verify after activation

Invite a real test specialist and accept the invitation. Request a consultation as a patient, verify doctor and hospital views, offer a time and complete Razorpay test checkout. Confirm the webhook and appointment both show captured/confirmed; cancel another test appointment and verify its test refund. Check Gmail confirmations and the 10-minute reminder in all participant mailboxes. Join from two devices/accounts within the room window, admit the patient, and check actual audio/video, screen sharing, chat and reconnect across different networks.

Automated checks: `npx tsx --test scripts/consultation-system.test.ts` and `node scripts/verify-consultation-system.mjs`. The integration creates and removes synthetic accounts. Its database settlement test explicitly simulates the gateway at a service RPC; it is not a completed external payment, Gmail delivery or camera test.

References: [Razorpay Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps), [Google app passwords](https://support.google.com/accounts/answer/185833), [LiveKit authentication](https://docs.livekit.io/home/get-started/authentication/), [LiveKit self-hosting](https://docs.livekit.io/home/self-hosting/).
