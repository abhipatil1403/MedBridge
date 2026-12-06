-- SQL NULL must never turn a denied permission into an accepted branch.
do $$ declare definition text; begin
 select pg_get_functiondef('public.mb_workspace_action(uuid,text,jsonb)'::regprocedure) into definition;
 definition:=replace(definition,'manager:=staff or','manager:=coalesce(staff or');
 definition:=replace(definition,'b.owner_id=a.id));
  if p_action=', 'b.owner_id=a.id)),false);
  if p_action=');
 execute definition;
end $$;
