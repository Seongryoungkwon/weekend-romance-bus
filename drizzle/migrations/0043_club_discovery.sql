-- Explicit opt-in. Public copy is separate from the private group name, preferences and invite token.
create table public.club_listings (
 group_id uuid primary key references public.travel_groups on delete cascade,
 title text not null check(length(title) between 1 and 36),
 topic text not null check(topic in ('사진','미식','산책','친목','기타')),
 intro text not null check(length(intro) between 1 and 120)
);
create table public.club_photos (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.travel_groups on delete cascade,
 author uuid not null references auth.users on delete cascade,
 caption text not null check(length(caption)<=60),
 image text not null check(octet_length(image)<=400000 and image like 'data:image/jpeg;base64,%'),
 created_at timestamptz not null default now()
);
create index club_photos_group on public.club_photos(group_id,created_at desc);
alter table public.club_listings enable row level security;
alter table public.club_photos enable row level security;
revoke all on public.club_listings,public.club_photos from public,anon,authenticated;
--> statement-breakpoint
create function public.club_explore(p_actor uuid, p_op jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare
 kind text:=p_op->>'type';
 gid uuid:=(p_op->>'groupId')::uuid;
 owner uuid;
begin
 if p_actor is null then raise exception 'CLUB_DENIED'; end if;
 if kind='list' then
   return (select coalesce(jsonb_agg(jsonb_build_object('id',group_id,'title',title,
    'topic',topic,'intro',intro) order by title,group_id),'[]'::jsonb) from public.club_listings);
 end if;
 -- Serialize requests with unpublishing and membership changes.
 select owner_id into owner from public.travel_groups where id=gid for update;
 if kind='apply' then
   if not exists(select from public.club_listings where group_id=gid) then raise exception 'CLUB_CLOSED'; end if;
   insert into public.travel_members(group_id,user_id,nickname,approved)
   values(gid,p_actor,p_op->>'nickname',false) on conflict(group_id,user_id) do nothing;
   return 'true'::jsonb;
 end if;
 if not exists(select from public.travel_members m left join public.club_workspaces w on w.group_id=m.group_id
   where m.group_id=gid and m.user_id=p_actor and m.approved
     and not coalesce((w.payload->'paused') ? m.club_key::text,false))
 then raise exception 'CLUB_DENIED'; end if;
 if kind='publish' and owner=p_actor then
    insert into public.club_listings values(gid,p_op->>'title',p_op->>'topic',p_op->>'intro')
    on conflict(group_id) do update set title=excluded.title,topic=excluded.topic,intro=excluded.intro;
 elsif kind='hide' and owner=p_actor then
    delete from public.club_listings where group_id=gid;
 elsif kind='photos' then
    return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'image',image,'caption',caption,
       'canDelete',author=p_actor or owner=p_actor) order by created_at desc,id),'[]'::jsonb)
       from (select * from public.club_photos where group_id=gid order by created_at desc,id
           limit 4 offset ((p_op->>'page')::int*4)) photos);
 elsif kind='upload' then
    if (select count(*) from public.club_photos where group_id=gid)>=40 then raise exception 'ALBUM_FULL'; end if;
    insert into public.club_photos(group_id,author,caption,image)
      values(gid,p_actor,p_op->>'caption',p_op->>'image');
 elsif kind='remove' then
    delete from public.club_photos where group_id=gid and id=(p_op->>'id')::uuid and (author=p_actor or owner=p_actor);
    if not found then raise exception 'CLUB_DENIED'; end if;
 else raise exception 'CLUB_DENIED';
 end if;
 return 'true'::jsonb;
end $$;
revoke all on function public.club_explore(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.club_explore(uuid,jsonb) to service_role;
