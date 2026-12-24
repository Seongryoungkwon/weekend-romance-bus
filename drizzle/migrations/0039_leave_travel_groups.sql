-- Leaving, removing, handing over and closing a group. A booking outlives the
-- membership: passport stamps and refunds stay with the traveller's account.
alter table public.travel_bookings drop constraint if exists travel_bookings_group_id_user_id_fkey;
--> statement-breakpoint
alter table public.travel_bookings alter column group_id drop not null;
--> statement-breakpoint
alter table public.travel_bookings add constraint travel_bookings_group_id_fkey
  foreign key(group_id) references public.travel_groups(id) on delete set null;
--> statement-breakpoint
-- Replaces the membership check of the dropped key, only at booking time. The lock
-- makes a simultaneous booking and departure from the group wait for each other.
create function public.travel_booking_member() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  perform 1 from public.travel_members
    where group_id=new.group_id and user_id=new.user_id and approved for key share;
  if not found then raise exception 'GROUP_DENIED'; end if;
  return new;
end $$;
revoke all on function public.travel_booking_member() from public,anon,authenticated;
--> statement-breakpoint
create trigger travel_booking_member before insert on public.travel_bookings
for each row execute function public.travel_booking_member();
--> statement-breakpoint
create function public.travel_membership_action(p_user uuid,p_data jsonb)
returns uuid language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  a text:=p_data->>'action'; gid uuid:=(p_data->>'groupId')::uuid; target uuid:=p_user;
  g public.travel_groups; m public.travel_members; today date:=(now() at time zone 'Asia/Seoul')::date;
begin
  if p_user is null then raise exception 'GROUP_DENIED'; end if;
  -- The group row first, as in club_commit and travel_member_action.
  select * into g from public.travel_groups where id=gid for update;
  if not found then raise exception 'GROUP_DENIED'; end if;

  if a='cancelJoin' then
    delete from public.travel_members where group_id=gid and user_id=p_user and not approved;
    if not found then raise exception 'GROUP_DENIED'; end if;
    return gid;
  end if;

  if not exists(select 1 from public.travel_members where group_id=gid and user_id=p_user and approved)
    then raise exception 'GROUP_DENIED'; end if;

  if a='removePost' then
    delete from public.travel_posts where id=(p_data->>'id')::uuid and group_id=gid
      and (user_id=p_user or g.owner_id=p_user);
    if not found then raise exception 'GROUP_DENIED'; end if;
    return gid;
  end if;

  if a not in ('leave','remove','transfer','disband') then raise exception 'INVALID_ACTION'; end if;
  if a<>'leave' and g.owner_id<>p_user then raise exception 'GROUP_DENIED'; end if;

  if a='disband' then
    perform 1 from public.travel_members where group_id=gid order by user_id for update;
    if exists(select 1 from public.travel_booking_state b
        join public.travel_campaigns c on c.id=b.campaign_id join public.tours t on t.id=c.tour_id
        where b.group_id=gid and (b.state='refunding'
          or (t.status not in ('cancelled','finished') and t.depart_date>=today)))
      then raise exception 'GROUP_BOOKED'; end if;
    delete from public.travel_groups where id=gid;
    return gid;
  end if;

  if a in ('remove','transfer') then
    target:=(p_data->>'member')::uuid;
    if target is null or target=p_user then raise exception 'GROUP_DENIED'; end if;
  elsif g.owner_id=p_user then raise exception 'LEADER_STAYS';
  end if;
  select * into m from public.travel_members
    where group_id=gid and user_id=target and approved for update;
  if not found then raise exception 'MEMBER_GONE'; end if;

  if a='transfer' then
    update public.travel_groups set owner_id=target where id=gid;
    -- A paused or staff mark must not lock the new leader out of the club books.
    update public.club_workspaces set revision=revision+1,updated_at=now(),
      payload=payload
        || case when payload ? 'staff' then jsonb_build_object('staff',(payload->'staff')-m.club_key::text) else '{}' end
        || case when payload ? 'paused' then jsonb_build_object('paused',(payload->'paused')-m.club_key::text) else '{}' end
      where group_id=gid;
    return gid;
  end if;

  if exists(select 1 from public.travel_booking_state b
      join public.travel_campaigns c on c.id=b.campaign_id join public.tours t on t.id=c.tour_id
      where b.group_id=gid and b.user_id=target and (b.state='refunding'
        or (t.status not in ('cancelled','finished') and t.depart_date>=today)))
    then raise exception 'BOOKING_ACTIVE'; end if;
  -- Keep the nickname only where the leader's money records still refer to it.
  update public.club_workspaces set revision=revision+1,updated_at=now(),
    payload=jsonb_set(payload,'{guests}',coalesce(payload->'guests','[]'::jsonb)||jsonb_build_object(
      'id',m.club_key,'name',m.nickname,'offline',true,'owner',false,'archived',true))
    where group_id=gid and position(m.club_key::text in
      concat(payload->'bills',payload->'entries',payload->'splits'))>0;
  delete from public.travel_members where group_id=gid and user_id=target;
  return gid;
end $$;
revoke all on function public.travel_membership_action(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.travel_membership_action(uuid,jsonb) to service_role;
--> statement-breakpoint
-- Shown to someone holding an invitation link, before login. No member list.
create function public.travel_invite_preview(p_invite uuid,p_campaign uuid)
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  select jsonb_build_object('name',g.name,
    'leader',(select nickname from public.travel_members where group_id=g.id and user_id=g.owner_id),
    'members',(select count(*) from public.travel_members where group_id=g.id and approved),
    'trip',(select jsonb_build_object('title',c.title,'first',c.first_day,'second',c.second_day,
        'price',c.price,'date',t.depart_date)
      from public.travel_campaigns c left join public.tours t on t.id=c.tour_id
      where c.id=p_campaign and coalesce(t.status,'open') not in ('cancelled','finished')
        and coalesce(t.depart_date,c.first_day)>(now() at time zone 'Asia/Seoul')::date))
  from public.travel_groups g where g.invite=p_invite
$$;
revoke all on function public.travel_invite_preview(uuid,uuid) from public,anon,authenticated;
grant execute on function public.travel_invite_preview(uuid,uuid) to service_role;
