-- Run once as the database owner. Reapplying preserves the singleton and its
-- revision. Leave sister_village out of the PostgREST exposed schema list.
begin;

create schema if not exists sister_village;
revoke all on schema sister_village from public, anon, authenticated, service_role;
grant usage on schema sister_village to service_role;

create table if not exists sister_village.world (
  singleton boolean primary key default true check (singleton),
  revision bigint not null check (revision between 0 and 9007199254740991),
  save jsonb,
  constraint valid_save check (
    (revision = 0 and save is null)
    or (revision > 0 and save is not null and coalesce(
      jsonb_typeof(save) = 'object'
      and save->'version' = to_jsonb(revision)
      and jsonb_typeof(save->'receipts') = 'array'
      and jsonb_typeof(save #> '{players,jules}') = 'object'
      and jsonb_typeof(save #> '{players,nora}') = 'object'
      and octet_length(save::text) <= 163840,
      false
    ))
  )
);

-- No policies authorize any browser role. Both RPCs run as the caller.
-- Supabase's service_role bypasses RLS but still needs these SQL grants.
alter table sister_village.world enable row level security;
revoke all on table sister_village.world from public, anon, authenticated, service_role;
grant select, update (revision, save) on table sister_village.world to service_role;

insert into sister_village.world (singleton, revision, save) values (true, 0, null)
on conflict (singleton) do nothing;

create or replace function public.sister_village_read()
returns jsonb language plpgsql stable security invoker set search_path = ''
as $$
declare
  snapshot jsonb;
begin
  -- A missing row is an error. Only a new, revision-zero world returns null.
  select save into strict snapshot from sister_village.world where singleton;
  return snapshot;
end;
$$;

create or replace function public.sister_village_cas(expected_version bigint, next_save jsonb)
returns boolean language plpgsql volatile security invoker set search_path = ''
as $$
begin
  -- The row lock and version predicate protect the entire world, including
  -- both inventories, their trade confirmations and the retry receipts.
  update sister_village.world
    set revision = revision + 1, save = next_save
    where singleton and revision = expected_version
      and next_save->'version' = to_jsonb(revision + 1);
  return found;
end;
$$;

revoke all on function public.sister_village_read() from public, anon, authenticated;
revoke all on function public.sister_village_cas(bigint, jsonb) from public, anon, authenticated;
grant execute on function public.sister_village_read() to service_role;
grant execute on function public.sister_village_cas(bigint, jsonb) to service_role;

notify pgrst, 'reload schema';
commit;
