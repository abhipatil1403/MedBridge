begin;
create table public.mb_workspace_notes(
 actor_id uuid not null references user_profiles(id), area text not null, subject uuid not null,
 revision uuid not null default gen_random_uuid(), value jsonb not null, updated_at timestamptz not null default now(),
 primary key(actor_id,area,subject), check(octet_length(value::text)<=12000));
create table public.mb_discharge(
 hospital uuid not null references hospitals(id), case_id uuid not null references cases(id),
 revision uuid not null default gen_random_uuid(), tasks jsonb not null, updated_by uuid not null references user_profiles(id),
 acknowledged_at timestamptz, primary key(hospital,case_id));
alter table mb_workspace_notes enable row level security;
alter table mb_discharge enable row level security;
revoke all on mb_workspace_notes,mb_discharge from anon,authenticated,public;
grant select(status,finished_at) on public.agent_ops_jobs to service_role;
grant select(outcome,happened_at) on public.mb_push_log to service_role;
grant select,insert,update,delete on mb_workspace_notes,mb_discharge to service_role;
create function public.mb_workspace(actor uuid,p jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare a user_profiles; k uuid:=(p->>'id')::uuid; op text:=p->>'op'; val jsonb:=p->'value'; rec mb_workspace_notes; hand mb_discharge; h uuid; patient uuid;
begin
 select * into strict a from user_profiles where id=actor and is_active for share;
 if op='insights' and a.role='admin' then
 return jsonb_build_object(
 'health',jsonb_build_object('failedJobs',(select count(*) from agent_ops_jobs where status='failed' and finished_at>=now()-interval '24 hours'),
 'running',(select count(*) from agent_ops_jobs where status='running'),
 'queued',(select count(*) from agent_ops_jobs where status='queued'),
 'failedPush',(select count(*) from mb_push_log where outcome='failed' and happened_at>=now()-interval '24 hours'),
 'acceptedPush',(select count(*) from mb_push_log where outcome='accepted' and happened_at>=now()-interval '24 hours')),
 'stages',(select coalesce(jsonb_agg(r),'[]') from (select kind,count(*) cases from (select distinct on(case_id) case_id,kind from journey_events where kind in ('scheduled','admitted','treatment','discharged','follow_up') order by case_id,created_at desc) e group by kind) r),
 'hospitals',(select coalesce(jsonb_agg(r),'[]') from (select h.name,h.city,count(q.id) offers,count(q.id) filter(where q.status='accepted') accepted,h.retrieved_at checked,m.lat,m.lon from hospitals h left join quotes q on q.hospital_id=h.id and q.is_verified and q.status in ('sent','accepted') left join mb_points m on m.hospital_id=h.id where h.is_active and h.deleted_at is null group by h.id,m.lat,m.lon order by count(q.id) desc,h.name) r),
 'unquoted',(select count(*) from cases c where not exists(select from quotes q where q.case_id=c.id and q.is_verified and q.status in ('sent','accepted'))),
 'alerts',(select count(*) from mb_openings where state='offered' and deadline>now()));
 end if;
 if op='handover' then
 select patient_id into strict patient from cases where id=k for share;
 if a.role='provider_owner' then h:=a.affiliated_hospital_id;
 elsif a.role='patient' and patient=actor then h:=(p->>'hospital')::uuid;
 else raise exception 'Denied';end if;
 perform 1 from hospitals where id=h and is_active and deleted_at is null for share;
 if not found then raise exception 'Hospital unavailable';end if;
 perform 1 from quotes where case_id=k and hospital_id=h and status='accepted' and is_verified for share;
 if not found then raise exception 'Assignment changed';end if;
 perform pg_advisory_xact_lock(hashtextextended(k::text,123));
 select * into hand from mb_discharge where case_id=k and hospital=h for update;
 if p?'value' then
 if hand.revision is distinct from (p->>'version')::uuid then raise exception 'Refresh';end if;
 if a.role='patient' then
 if hand.case_id is null or val is distinct from 'true'::jsonb or hand.acknowledged_at is not null then raise exception 'Denied';end if;
 update mb_discharge set acknowledged_at=now(),revision=gen_random_uuid() where case_id=k and hospital=h returning * into hand;
 insert into notifications(user_id,title,body,link_url) select id,'Checklist received','Review the acknowledged checklist.','/workspace/journey?case='||k from user_profiles where affiliated_hospital_id=h and role='provider_owner' and is_active;
 else
 if jsonb_typeof(val)<>'array' or jsonb_array_length(val)>5 or exists(select from jsonb_array_elements(val) v where v not in ('"documents"','"billing"','"prescriptions"','"transport"','"follow-up"')) then raise exception 'Invalid';end if;
 if hand.tasks=val then raise exception 'No change';end if;
 insert into mb_discharge(hospital,case_id,tasks,updated_by) values(h,k,val,actor) on conflict(hospital,case_id) do update set revision=gen_random_uuid(),tasks=excluded.tasks,updated_by=actor,acknowledged_at=null returning * into hand;
 insert into notifications(user_id,title,body,link_url) values(patient,'Discharge checklist updated','Review your care journey.','/workspace/journey?case='||k);
 end if;
 end if;
 return jsonb_build_object('version',hand.revision,'tasks',hand.tasks,'ack',hand.acknowledged_at);
 end if;
 if op='travel' and a.role='patient' then
 perform 1 from cases where id=k and patient_id=actor for share;
 if not found then raise exception 'Denied';end if;
 elsif op='template' and a.role='provider_owner' and a.affiliated_hospital_id is not null then k:=a.affiliated_hospital_id;
 elsif op='preferences' and a.role='patient' then k:=actor;
 else raise exception 'Denied';end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,124));
 select * into rec from mb_workspace_notes where actor_id=actor and subject=k and area=op for update;
 if p?'value' then
 if rec.revision is distinct from (p->>'version')::uuid then raise exception 'Refresh';end if;
 if val='null' then delete from mb_workspace_notes where actor_id=actor and subject=k and area=op;return '{}'::jsonb; end if;
 if jsonb_typeof(val)<>'object' or exists(select from jsonb_each(val) v where jsonb_typeof(v.value)<>'string' or v.key<>all(case op when 'travel' then array['departure','return','passport','visa','insurance','hotel','pickup'] when 'preferences' then array['city','budget','stay','language'] else array['procedure','inclusions','exclusions','amount','days','icu'] end)) then raise exception 'Invalid';end if;
 insert into mb_workspace_notes(actor_id,area,subject,value) values(actor,op,k,val) on conflict(actor_id,area,subject) do update set value=excluded.value,revision=gen_random_uuid(),updated_at=now() returning * into rec;
 end if;
 return jsonb_build_object('version',rec.revision,'value',rec.value);
end $$;
revoke all on function public.mb_workspace(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_workspace(uuid,jsonb) to service_role;
-- Rotate the bounded cron scan. Direct doctor-specific requests keep join order.
alter table public.mb_openings add last_scan timestamptz;
create index mb_waiting_rotation on public.mb_openings(last_scan nulls first,joined,id) where state='waiting';
create or replace function public.mb_offer_openings(doc uuid default null) returns integer language plpgsql set search_path=public,pg_temp as $$
declare q mb_openings; candidate timestamptz; offered_count int:=0;
begin
 if not pg_try_advisory_xact_lock(7182511) then return 0; end if;
 update mb_openings set state='expired' where state in ('waiting','offered') and (until_at<=now() or deadline<=now());
 update mb_openings set state='waiting',offered=null,deadline=null where state='offered' and not mb_slot_free(doctor,patient,offered);
 for q in select o.* from mb_openings o join user_profiles u on u.id=o.patient and u.is_active and u.role='patient'
 where o.state='waiting' and (doc is null or o.doctor=doc) and exists(select from doctor_availability a where a.doctor_id=o.doctor and a.kind='available' and a.ends_at>now()+interval '70 minutes' and a.starts_at<o.until_at)
 order by case when doc is null then o.last_scan end nulls first,o.joined,o.id limit 80 for update of o skip locked loop
 if doc is null then update mb_openings set last_scan=now() where id=q.id;end if;
 select t into candidate from doctor_availability a cross join lateral generate_series(a.starts_at+greatest(0,floor(extract(epoch from now()-a.starts_at)/1800)::int)*interval '30 minutes',least(a.ends_at-interval '30 minutes',now()+interval '30 days'),interval '30 minutes') t
 where a.doctor_id=q.doctor and a.kind='available' and a.ends_at>now() and t>now()+interval '40 minutes' and t<q.until_at
 and mb_slot_free(q.doctor,q.patient,t) and not exists(select 1 from mb_openings x where x.state in ('offered','requested') and x.deadline>now() and (x.doctor=q.doctor or x.patient=q.patient) and abs(extract(epoch from x.offered-t))<1800)
 order by t limit 1;
 if candidate is not null then
 update mb_openings set state='offered',offered=candidate,deadline=now()+interval '30 minutes' where id=q.id;
 insert into notifications(user_id,title,body,link_url) values(q.patient,'Consultation opening','Review the available time within 30 minutes.','/consultations?doctor='||q.doctor::text);
 offered_count:=offered_count+1;
 end if;
 end loop;
 return offered_count;
end $$;
commit;
