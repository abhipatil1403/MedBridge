# Catalogue and partner applications

Administrators can open **Hospital catalogue**, **Specialists**, or **Treatments & prices** in the Admin sidebar. The management screen has four catalogues: hospitals, specialists, procedures, and hospital-specific prices. Provider users cannot access its read or write API.

New records start hidden. Edit their details, save, then choose **Show** to publish them. Hidden and removed records are excluded from public directories, detail pages, search, comparison results and new enquiries. Existing case history stays available. Compliance blocks remain independent of visibility and cannot be bypassed by showing a record.

**Delete** requires typing the record's name. It removes the entry from the catalogue and retains the underlying record for patient-history references. Removed entries are available in the Admin visibility filter. Concurrent edits use a record version; a stale save is rejected rather than overwriting a newer change. Successful management actions enter the activity log.

The procedure directory is separate from hospital prices. Its eight initial procedures contain no invented hospital prices or outcome claims. Administrators may edit, publish or remove procedures, and add hospital-specific price ranges with a source. The old 145 synthetic prices remain blocked. A procedure without a published price still has a working quote-request flow.

Partner applications are under **Partner applications** in Admin. Click an organization to view the applicant, contact information, location, partner type, full service description, status, submission time and consent time. Filter by partner type or status and sort by date or type. Approval records a review decision; account provisioning and hospital publication remain explicit actions.

Schema migration: `supabase/migrations/202612050001_catalogue_administration.sql`. This adds visibility and deletion fields, record versions, database guards, and the procedure directory. It is additive and was applied to the configured Supabase project before deploying the application code. It does not delete or rewrite patient records.

Languages: see `public/locales/README.md`. The interface selector uses local dictionaries, stores the preference in a cookie, and supports Arabic RTL. Names, messages and clinical records retain their original content.
