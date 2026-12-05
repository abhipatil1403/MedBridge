-- Match the supported report formats without changing bucket privacy or size limits.
update storage.buckets
set allowed_mime_types = array(
  select distinct mime
  from unnest(coalesce(allowed_mime_types, array['application/pdf','image/jpeg','image/png']::text[]) || array['text/plain']::text[]) as mime
)
where id = 'case-documents' and allowed_mime_types is not null;
