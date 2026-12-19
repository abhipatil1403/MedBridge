# MedBridge assistant coverage

Source review of the signed-in assistant. The floating launcher, case chat and full workspace use AiWorkspace. The patient chat tool list in src/lib/ai-engine.ts is separate from staff endpoints and scheduled agents. This is not a live acceptance test.

| Product area | Patient chat capability | What still happens elsewhere |
|---|---|---|
| Treatments, hospitals, cities, specialists | Search published profiles by clinical terms, location and available evidence. Budget filters depend on published prices. | Verify availability, individual suitability and final prices with providers. |
| Comparison and cost planning | Compare available estimates and released case quotes. Open Compare options. | Shortlist changes, quote acceptance and payments require the portal. |
| Cases and quotations | List and inspect own cases. An explicit request can create a care enquiry and request coordinator review. | Hospital dispatch, approvals and confirmed quotations require staff. |
| Appointments, video and second opinions | List appointments, explain consultations and open the relevant pages. | Choose a slot, pay, join a call or obtain a signed opinion in the service flow. |
| Medical reports | Upload PDF or image in chat, extract readable text, open the vault. | Review unreadable scans with staff. No diagnosis. |
| Visa, airport pickup, interpreter and local travel | Visa navigation and travel concierge links. | Letter requests, documents, assignment and confirmation remain in the portal. |
| Flights and accommodation | Prepare searches for Delhi, Mumbai, Pune, Chennai, Bangalore and Hyderabad. Use a supported origin and ISO dates. | Review form defaults. External providers supply inventory, prices, booking and cancellations. One date range is shared across both searches. |
| Recovery, rehab and follow-ups | Open recovery, packages or neurorehab. Workspace shows due check-ins. | Submit measurements in the recovery flow and confirm clinical services separately. |
| Family, privacy, sharing, intake, security | Open the relevant account screen. | Changes and permissions require user action. |
| Finance, support and next steps | Link to payments, support and care plan. Explicit human requests trigger coordinator handoff. | No refunds, money movement or resolution decisions in chat. |
| Stories, insights, provider sources, About and partnerships | Open the corresponding page. | Read individual stories or submit the partnership form there. |
| Language, currency, voice, notifications and profile preferences | Use existing website controls. | No general chat tool for changing preferences. |
| Hospitals, doctors, partners, compliance, operations and admin | Separate role tools include quote drafting and operations assistance. | Patient chat cannot manage staff workflows, provider credentials, listings, outreach, publishing or approvals. |

## Signed-in workspace commands

The server reads the active profile on each request. The portal and assistant share menu definitions. New and saved cards are filtered by role. The destination still enforces its own record permissions.

- “Show my tools” displays your workspace menu. “Open” navigates to a single matching page. “Show me” leaves links in chat.
- “Open my reports and payments” offers both patient links. “Open my quotes” uses the selected patient case when available.
- “My workspace summary” groups the latest 30 records per supported section by status. Counts use the account's existing scope. This does not reconcile external payments.
- “What needs my attention today?” checks recent patient recovery milestones and unresolved coordinator requests. Due dates use UTC.
- “Plan my medical trip to Pune for knee replacement from Dubai” combines hospital lookup with travel searches, visa guidance, concierge and a case action. Review booking defaults. A separate action is required to create an enquiry.

## Live acceptance checks

1. Sign in as a patient. In the launcher ask “Find the flights best for Pune and stays as well”. Expect two buttons and a request for missing details.
2. Reply “From Dubai 2028-03-01 to 2028-03-15 for 2 adults”. Open each button. Check DXB to PNQ, Pune stays, both dates and two travellers. Review provider pages without placing a booking.
3. In /ai ask “How long is the hospital stay?” and “Show hospitals in Pune”. Neither should produce flight searches.
4. Try “Open family access”, “Open my reports” and “Show me my payments”. Each should open its own page without changing any records.
5. For future rollout, test unsupported origins, natural-language dates, different hotel dates, one-way trips, other languages and destination changes before promising general travel planning.
