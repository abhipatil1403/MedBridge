alter table public.case_documents add column if not exists revoked_at timestamptz;
create or replace function public.mb_privacy_claim(p_actor uuid,p_id uuid,p_version integer,p_lease uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare w workspace_items; begin
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role in ('admin','compliance_reviewer')) then raise exception 'Reviewer access required'; end if;
 select * into w from workspace_items where id=p_id for update;
 if w.id is null or w.kind<>'privacy' or w.status<>'ready' or w.version<>p_version or coalesce((w.data->>'leaseUntil')::timestamptz,'epoch')>now() then raise exception 'Refresh the approved request or wait for the running deletion to finish'; end if;
 update workspace_items set data=data||jsonb_build_object('lease',p_lease,'leaseUntil',now()+interval '2 minutes') where id=w.id returning * into w;
 return to_jsonb(w);
end $$;
create or replace function public.mb_privacy_finish(p_actor uuid,p_id uuid,p_lease uuid,p_note text,p_count integer) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare w workspace_items; begin
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role in ('admin','compliance_reviewer')) then raise exception 'Reviewer access required'; end if;
 select * into w from workspace_items where id=p_id for update;
 if w.id is null or w.data->>'lease' is distinct from p_lease::text or w.status<>'ready' then raise exception 'Deletion lease lost'; end if;
 if exists(select 1 from patient_vault_documents where owner_id=w.owner_id) then raise exception 'Vault deletion has not finished'; end if;
 update caregiver_grants set revoked_at=now() where patient_id=w.owner_id and revoked_at is null;
 update workspace_items set status='completed',version=version+1,updated_at=now(),data=data||jsonb_build_object('executionReceipt',p_lease,'personalVaultFilesRemoved',p_count,'completedBy',p_actor,'completedAt',now(),'scope','personal_vault_only','retained','Case copies, clinical/payment records and backup retention require separate review') where id=w.id returning * into w;
 insert into workspace_events(item_id,actor_id,from_status,to_status,note,version) values(w.id,p_actor,'ready','completed',p_note||' Personal vault files removed; case copies and retained clinical/payment records are outside this execution scope.',w.version);
 insert into notifications(user_id,title,body,link_url) values(w.owner_id,'Personal vault deletion completed','Your personal vault files were removed. See the privacy request for the retained-record scope.','/workspace/privacy?item='||w.id);
end $$;
revoke all on function public.mb_privacy_claim(uuid,uuid,integer,uuid),public.mb_privacy_finish(uuid,uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.mb_privacy_claim(uuid,uuid,integer,uuid),public.mb_privacy_finish(uuid,uuid,uuid,text,integer) to service_role;
