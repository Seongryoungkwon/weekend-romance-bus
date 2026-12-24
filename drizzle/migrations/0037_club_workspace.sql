-- Club identities are scoped to a membership, never an auth UID in the member UI.
alter table public.travel_members add column club_key uuid not null default gen_random_uuid() unique;
--> statement-breakpoint
create table public.club_workspaces (
  group_id uuid primary key references public.travel_groups(id) on delete cascade,
  revision integer not null check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=2097152),
  updated_at timestamptz not null default now()
);
alter table public.club_workspaces enable row level security;
revoke all on public.club_workspaces from public,anon,authenticated;
--> statement-breakpoint
-- Server-only raw read. The server builds a role-specific projection before returning.
create function public.club_read(p_actor uuid, p_group uuid)
returns jsonb language plpgsql stable security definer set search_path = pg_catalog, public as $$
declare g public.travel_groups; k uuid; w public.club_workspaces;
begin
  select * into g from public.travel_groups where id=p_group;
  select club_key into k from public.travel_members where group_id=p_group and user_id=p_actor and approved;
  if k is null then raise exception 'CLUB_DENIED'; end if;
  select * into w from public.club_workspaces where group_id=p_group;
  return jsonb_build_object('me',k, 'leader',g.owner_id=p_actor, 'name',g.name, 'monthly',g.monthly,
    'invite',case when g.owner_id=p_actor then g.invite end,
    'people',(select jsonb_agg(jsonb_build_object('id',m.club_key,'name',m.nickname,
      'owner',m.user_id=g.owner_id) order by (m.user_id=g.owner_id) desc,m.nickname)
      from public.travel_members m where m.group_id=p_group and m.approved),
    'waiting',case when g.owner_id=p_actor then (select coalesce(jsonb_agg(
      jsonb_build_object('id',m.user_id, 'name',m.nickname) order by m.nickname),'[]'::jsonb)
      from public.travel_members m where m.group_id=p_group and not m.approved) else '[]'::jsonb end,
    'revision',coalesce(w.revision,0), 'payload',w.payload);
end $$;
revoke all on function public.club_read(uuid,uuid) from public,anon,authenticated;
grant execute on function public.club_read(uuid,uuid) to service_role;
--> statement-breakpoint
-- The authenticated server reducer, never the browser, supplies the new snapshot.
-- Serialize by group even for the first write. Stale forms cannot post money twice.
create function public.club_commit(p_actor uuid,p_group uuid,p_revision int,p_payload jsonb,p_settings jsonb)
returns int language plpgsql security definer set search_path = pg_catalog, public as $$
declare g public.travel_groups; w public.club_workspaces; k uuid; section text;
begin
  select * into g from public.travel_groups where id=p_group for update;
  select club_key into k from public.travel_members where group_id=p_group and user_id=p_actor and approved;
  if k is null then raise exception 'CLUB_DENIED'; end if;
  select * into w from public.club_workspaces where group_id=p_group;
  if p_revision is distinct from coalesce(w.revision,0) then raise exception 'CLUB_STALE'; end if;
  if g.owner_id<>p_actor then
    if p_settings is not null then raise exception 'CLUB_DENIED'; end if;
    foreach section in array array['staff','guests','bills','entries','splits','locks','goal'] loop
      if coalesce(p_payload->section,'[]'::jsonb) is distinct from coalesce(w.payload->section,'[]'::jsonb)
        then raise exception 'CLUB_DENIED'; end if;
    end loop;
  elsif p_settings is not null then
    update public.travel_groups set name=p_settings->>'name', monthly=(p_settings->>'monthly')::int
      where id=p_group;
  end if;
  insert into public.club_workspaces(group_id,revision,payload)
    values(p_group,p_revision+1,p_payload)
    on conflict(group_id) do update set revision=excluded.revision,payload=excluded.payload,updated_at=now();
  return p_revision+1;
end $$;
revoke all on function public.club_commit(uuid,uuid,int,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.club_commit(uuid,uuid,int,jsonb,jsonb) to service_role;
