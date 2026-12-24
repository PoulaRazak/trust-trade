begin;

-- Default deny (contracts/data-store.md). No table and no row is created here.
-- Objects created later in public grant the API roles nothing; a Spec that needs
-- access grants it explicitly, with its Row Level Security policy.
alter default privileges in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public
  revoke all on functions from anon, authenticated, service_role;
-- EXECUTE for PUBLIC is a global default: a per-schema revoke cannot remove it.
alter default privileges revoke execute on functions from public;

-- Row Level Security is switched on for every new table in public. With no policy,
-- every row is denied.
create schema if not exists internal;

create function internal.enable_rls_on_new_tables()
returns event_trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  command record;
begin
  for command in
    select * from pg_event_trigger_ddl_commands()
    where object_type in ('table', 'partitioned table') and schema_name = 'public'
  loop
    execute format('alter table %s enable row level security', command.object_identity);
  end loop;
end;
$$;

create event trigger enable_rls_on_new_tables
  on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  execute function internal.enable_rls_on_new_tables();

commit;
