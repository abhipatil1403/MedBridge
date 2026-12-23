reset role;
alter table teleconsultations add hospital_id uuid;
alter table workspace_items add created_at timestamptz default now();
alter table partner_businesses add name text;
create table agent_ops_actions(reviewed_at timestamptz,agent_id text,status text);
-- Column privileges are supplied by the migration.
