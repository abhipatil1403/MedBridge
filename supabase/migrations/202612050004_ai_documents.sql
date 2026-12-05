begin;
alter table public.case_documents add column if not exists storage_bucket text not null default 'case-vault';
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('case-documents','case-documents',false,20971520,array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
notify pgrst,'reload schema';
commit;
