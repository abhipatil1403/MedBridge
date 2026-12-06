# Regional care, report vault and partner services

Account country and phone are captured at registration; location detection never changes them after sign-in. Country selection is searchable. Country and appointment timezone are independent because countries can contain several timezones. New appointments convert an explicitly selected IANA timezone to UTC, rejecting ambiguous/nonexistent daylight-saving times. Scheduling and appointment screens show both participant timezones. Existing appointment instants do not change when a profile display timezone changes.

The optional regional prompt uses a trusted deployment country header or the device timezone, with an explicit browser-location option during signup. Coordinates are converted to country using a local dataset and are not stored. Accepting applies the offered display currency and supported language; declining leaves them unchanged. Manual selections persist to the account. Unsupported live FX rates display as unavailable.

## Razorpay configuration

The exact server-calculated amount and charge currency are shown in a separate review before Razorpay opens. Display currency and charge currency can differ; the card issuer's conversion and fees are outside MedBridge's control. Payment signatures, captured amount and currency, schedule version, and refunds remain checked against the stored server order.

The default checkout currency is INR. To offer native-currency checkout, enable international payments and the relevant currencies for the merchant account in Razorpay, then set `RAZORPAY_CHECKOUT_CURRENCIES` in Vercel, for example `INR,USD,EUR,GBP,AED,SGD`. Redeploy after changing it. Only declare currencies enabled on that merchant account; this setting does not enable international cards by itself. Overseas-issued card acceptance requires Razorpay international activation and card-issuer support even when the charge is INR. A previously created order keeps its locked currency and amount.

Sources: [Razorpay international payments](https://github.com/razorpay/markdown-docs/blob/master/payments/international-payments.md), [currency conversion](https://github.com/razorpay/markdown-docs/blob/master/payments/international-payments/currency-conversion.md).

## Private report vault

`/profile/reports` stores names, groups, user-written notes, tags and original reports for the signed-in patient. Objects stay in private Supabase Storage. Reads, edits, deletes and attachment operations check the account owner. Sharing explicitly selected files makes independent case copies so removal of a personal original does not break a case record. Upload suggestions are optional administrative prompts for records already held, never requests to obtain new tests. Selecting a match based on saved tags or notes does not clinically classify the file.

Records can be selected in quote requests, consultation requests, existing case documents and the patient care assistant. A file is not made available to a provider merely by being saved in the vault.

## Partner flow

`/partner-with-us` replaces the old `/ccp` entry, which redirects here. Public registration creates a dedicated `local_partner` account and a private business application. Existing patient/staff accounts are never silently converted. Confirmation, if required by Auth, leads to `/partner/services` after sign-in. Hospital clinical-provider access continues to require explicit verified admin assignment; a business listing is not a grant of patient-record access.

Partners prepare services, rates, HTTPS booking links, optional offer codes with terms and expiry, availability, and consented customer enquiries in their own dashboard. Business approval and listing approval are separate checks. Editing a listing puts it back in review. Only approved, available listings from approved businesses are returned publicly. Admin review lives at `/admin/partners`; the existing admin application decision also updates the linked business atomically via a database trigger.

External booking platforms are not automatically integrated APIs or signed commercial partners. Real businesses and authorized offers must be submitted and reviewed; no branded partnership or coupon has been seeded.

## Database changes

Apply `supabase/migrations/202612060002_regional_vault_partners.sql` and `202612060003_checkout_currencies.sql` before deploying these routes. All new application tables have RLS enabled with direct anon/authenticated table access revoked. Server routes enforce ownership/role checks before using the service client.
