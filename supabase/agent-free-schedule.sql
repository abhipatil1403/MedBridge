-- Run AFTER deployment and migration 202612110001_agent_free_runtime.sql.
-- In Supabase Vault, first create these secrets using the Dashboard (not this file):
-- medbridge_agents_url = https://YOUR-AGENTS-PROJECT.vercel.app
-- medbridge_agents_cron_secret = same random secret as Vercel AGENTOPS_CRON_SECRET
-- No service-role key is placed in the outgoing cron request.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
begin
 if not exists(select 1 from vault.decrypted_secrets where name='medbridge_agents_url' and decrypted_secret ~ '^https://[a-zA-Z0-9-]+\.vercel\.app$') then
   raise exception 'Create a valid medbridge_agents_url Vault secret first (production .vercel.app origin without trailing slash)';
 end if;
 if not exists(select 1 from vault.decrypted_secrets where name='medbridge_agents_cron_secret' and length(decrypted_secret)>=32) then
   raise exception 'Create the medbridge_agents_cron_secret Vault secret first';
 end if;
 perform cron.unschedule(jobid) from cron.job where jobname='medbridge-agents-free';
 perform cron.schedule('medbridge-agents-free','7,37 * * * *',$job$
   select net.http_post(
     url := (select decrypted_secret from vault.decrypted_secrets where name='medbridge_agents_url') || '/api/tick',
     headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='medbridge_agents_cron_secret')),
     body := '{}'::jsonb,
     timeout_milliseconds := 45000
   );
 $job$);
end $$;
-- Stop scheduling without deleting jobs/reviews:
-- select cron.unschedule('medbridge-agents-free');
