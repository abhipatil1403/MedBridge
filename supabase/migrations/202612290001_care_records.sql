begin;
create table public.mb_care_records (
 id uuid primary key default gen_random_uuid(),
 scope text not null check(scope in ('billing','rehab')),
 source uuid not null, actor_id uuid not null references public.user_profiles(id),
 action text not null check(action in ('deposit','instalment','payment','refund','increase','credit','attended','missed','excused')),
 day date not null, cents bigint not null check(cents between 0 and 9999999999),
 detail text not null check(length(detail) between 1 and 160),
 created_at timestamptz not null default clock_timestamp()
);
create unique index mb_one_attendance on public.mb_care_records(source,day) where scope='rehab';
create unique index mb_unique_reference on public.mb_care_records(source,lower(detail)) where scope='billing';
alter table public.mb_care_records enable row level security;
revoke all on public.mb_care_records from public,anon,authenticated;

create function public.mb_record(actor uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
 a user_profiles%rowtype; src uuid:=(p->>'source')::uuid;
 area text:=p->>'scope'; op text:=p->>'action'; target uuid;
 base bigint; due bigint; paid bigint; planned bigint; value bigint:=0;
 d date:=(p->>'day')::date; today date:=(now() at time zone 'Asia/Kolkata')::date;
 ref text:=trim(p->>'detail'); writable boolean:=false; link text;
begin
 select * into a from user_profiles where id=actor and is_active for share;
 if not found then raise exception 'Access denied';end if;
 if area='billing' then
   select c.patient_id,round(q.total_amount_usd::numeric*100),'/workspace/journey?case='||c.id::text into target,base,link
   from quotes q join cases c on c.id=q.case_id
   where q.id=src and q.is_verified and q.status='accepted' and
    ((a.role='patient' and c.patient_id=actor) or (a.role='provider_owner' and a.affiliated_hospital_id=q.hospital_id))
   for update of q,c;
   writable:=a.role='provider_owner';
 elsif area='rehab' then
   select w.recipient,w.state='active' and a.role='doctor','/workspace/care-services' into target,writable,link
   from mb_work w join teleconsultations t on t.id=w.source and t.patient_id=w.recipient
   where w.id=src and w.kind='programme' and t.status='completed' and
    ((a.role='patient' and w.recipient=actor) or (a.role='doctor' and w.author=actor and t.doctor_id=a.affiliated_doctor_id))
   for update of w,t;
 end if;
 if target is null then raise exception 'Access denied';end if;
 if op='list' then
   return (select jsonb_build_object('writable',writable,'base',base,'rows',
     coalesce(jsonb_agg(jsonb_build_object('id',r.id,'action',r.action,'day',r.day,'cents',r.cents,'detail',r.detail)
       order by r.day,r.created_at),'[]'::jsonb)) from mb_care_records r where r.scope=area and r.source=src);
 end if;
 if writable is not true then raise exception 'Access denied';end if;
 if d is null or d<today-365 or d>today+730 or (d>today and op not in ('deposit','instalment'))
   or coalesce(length(ref),0) not between 1 and 160 then raise exception 'Check date and reference';end if;
 if area='billing' then
   if op not in ('deposit','instalment','payment','refund','increase','credit') or base is null
     or coalesce(p->>'amount','') !~ '^[0-9]{1,8}([.][0-9]{1,2})?$' then raise exception 'Invalid entry';end if;
   value:=((p->>'amount')::numeric*100)::bigint;
   if value<=0 then raise exception 'Enter a positive amount';end if;
   select base+coalesce(sum(case action when 'increase' then cents when 'credit' then -cents end),0),
    coalesce(sum(case action when 'payment' then cents when 'refund' then -cents end),0),
    coalesce(sum(cents) filter(where action in ('deposit','instalment')),0)
    into due,paid,planned from mb_care_records where scope=area and source=src;
   if (op='credit' and value>due) or (op='refund' and value>paid) or (op='payment' and paid+value>due)
      or (op in ('deposit','instalment') and planned+value>due) then raise exception 'Entry exceeds available balance';end if;
 elsif op not in ('attended','missed','excused') or not exists(select 1 from mb_work where id=src and (created_at at time zone 'Asia/Kolkata')::date<=d)
   then raise exception 'Invalid attendance';end if;
 insert into mb_care_records(scope,source,actor_id,action,day,cents,detail) values(area,src,actor,op,d,value,ref);
 insert into notifications(user_id,title,body,link_url) values(target,case when area='billing' then 'Statement updated' else 'Attendance updated' end,'Open your workspace to review the entry.',link);
 return 'true'::jsonb;
end $$;
revoke all on function public.mb_record(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_record(uuid,jsonb) to service_role;
create table public.mb_push_choices(
 owner_id uuid primary key references user_profiles(id) on delete cascade,
 muted text[] not null default '{}',
 check(muted <@ array['billing','attendance','schedule','other']::text[])
);
create table public.mb_push_log(
 owner_id uuid not null references user_profiles(id) on delete cascade,
 outcome text not null check(outcome in ('accepted','failed','expired')),
 happened_at timestamptz not null default clock_timestamp()
);
create index mb_push_log_recent on mb_push_log(owner_id,happened_at desc);
alter table public.mb_push_choices enable row level security;
alter table public.mb_push_log enable row level security;
revoke all on public.mb_push_choices,public.mb_push_log from public,anon,authenticated;
grant select,insert,update on public.mb_push_choices to service_role;
grant insert,select on public.mb_push_log to service_role;
create or replace function public.mb_queue_push() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare category text:=case new.title when 'Statement updated' then 'billing' when 'Attendance updated' then 'attendance' when 'Hospital schedule updated' then 'schedule' else 'other' end;
begin
 if not exists(select 1 from mb_push_choices where owner_id=new.user_id and category=any(muted)) then
   update mb_push set pending=clock_timestamp(),attempts=0 where owner_id=new.user_id;
 end if;
 return new;
end $$;
create function public.mb_bound_push_log() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 delete from mb_push_log where owner_id=new.owner_id and happened_at < (select happened_at from mb_push_log where owner_id=new.owner_id order by happened_at desc offset 49 limit 1);
 return new;
end $$;
revoke all on function public.mb_bound_push_log() from public,anon,authenticated;
create trigger mb_bound_push after insert on public.mb_push_log for each row execute function public.mb_bound_push_log();
commit;
select to_regclass('public.mb_care_records') is not null as records,
has_function_privilege('service_role','public.mb_record(uuid,jsonb)','EXECUTE') as worker,
not has_function_privilege('authenticated','public.mb_record(uuid,jsonb)','EXECUTE') as isolated;
