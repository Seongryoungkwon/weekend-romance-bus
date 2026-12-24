-- The application authenticates members with Supabase Auth. Only server functions
-- can supply actor IDs. No room, invitation, ledger or reservation table is public.
create table public.travel_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  name text not null check (length(name) between 1 and 36),
  invite uuid not null unique default gen_random_uuid(),
  channel text not null check (channel in ('밴드','카페','교회','지인','기타')),
  party_size int not null check (party_size between 1 and 100),
  monthly int not null check (monthly between 0 and 10000000),
  preference text not null default '',
  created_at timestamptz not null default now()
);
create table public.travel_members (
  group_id uuid references public.travel_groups on delete cascade,
  user_id uuid references auth.users on delete cascade,
  nickname text not null check (length(nickname) between 1 and 16),
  approved boolean not null default false,
  primary key(group_id,user_id),
  unique(group_id,nickname)
);
create index travel_members_user_idx on public.travel_members(user_id);
create table public.travel_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 50),
  first_day date not null, second_day date not null check(second_day>first_day),
  price int not null check(price between 1000 and 10000000),
  tour_id uuid unique references public.tours on delete restrict,
  bus int not null default 850000 check(bus between 1 and 100000000),
  marketing int not null default 60000 check(marketing between 0 and 100000000),
  overhead int not null default 200000 check(overhead between 0 and 100000000),
  preparation int not null default 150000 check(preparation between 0 and 100000000),
  per_seat int not null default 8500 check(per_seat between 0 and 1000000),
  fee_bps int not null default 300 check(fee_bps between 0 and 10000),
  approved_at timestamptz, approved_by uuid,
  announcement text not null default '',
  created_at timestamptz not null default now()
);
-- An interest survey only. No published tour, payment, or departure is created here.
insert into public.travel_campaigns(title,first_day,second_day,price)
values ('군산에서 친구와 남기는 새해 사진 한 장','2027-01-23','2027-01-30',59000);

create table public.travel_plans (
  campaign_id uuid references public.travel_campaigns on delete cascade,
  group_id uuid references public.travel_groups on delete cascade,
  prepared int not null default 0 check(prepared between 0 and 100000000),
  installments int not null default 1 check(installments between 1 and 24),
  notice text not null default '',
  remind_at timestamptz,
  hold_allowed boolean not null default false,
  held int not null default 0 check (held between 0 and 6),
  hold_until timestamptz,
  primary key(campaign_id,group_id)
);
create table public.travel_votes (
  campaign_id uuid not null references public.travel_campaigns on delete cascade,
  group_id uuid not null, user_id uuid not null,
  -- Bit mask: 1 = first only, 2 = second only, 3 = both, 0 = neither.
  days int not null check(days between 0 and 3),
  pickup text not null default '',
  primary key(campaign_id,user_id),
  foreign key(group_id,user_id) references public.travel_members on delete cascade
);
create index travel_votes_group_idx on public.travel_votes(campaign_id,group_id);
create table public.travel_offline (
  campaign_id uuid references public.travel_campaigns on delete cascade,
  code text check (code ~ '^G[0-9]{2,5}$'),
  channel text not null check(channel in ('밴드','카페','교회','지인','기타')),
  a int not null check(a between 0 and 999),
  b int not null check(b between 0 and 999),
  both_days int not null check(both_days between 0 and 999),
  primary key(campaign_id,code)
);
create table public.travel_posts (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.travel_campaigns on delete cascade,
  group_id uuid not null, user_id uuid not null,
  body text not null check(length(body) between 1 and 300),
  sent_at timestamptz not null default clock_timestamp(),
  foreign key(group_id,user_id) references public.travel_members on delete cascade
);
create index travel_posts_room_idx on public.travel_posts(campaign_id,group_id,sent_at desc);
create table public.travel_expenses (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.travel_campaigns on delete cascade,
  group_id uuid not null references public.travel_groups on delete cascade,
  label text not null check(length(label) between 1 and 32),
  amount int not null check(amount between 1 and 100000000),
  participants int not null check(participants between 1 and 100),
  created_at timestamptz not null default now()
);
create index travel_expenses_room_idx on public.travel_expenses(campaign_id,group_id);
create table public.travel_bookings (
  reservation_id uuid primary key references public.reservations on delete cascade,
  campaign_id uuid not null references public.travel_campaigns,
  group_id uuid not null, user_id uuid not null,
  next_city text check(next_city in ('가평','공주')),
  foreign key(group_id,user_id) references public.travel_members
);
create index travel_bookings_campaign_idx on public.travel_bookings(campaign_id,group_id,user_id);
create table public.travel_refunds (
  reservation_id uuid primary key references public.reservations on delete cascade,
  amount int not null check(amount>=0),
  rate int not null check(rate between 0 and 100),
  reason text not null,
  requested_at timestamptz not null default now()
);
create table public.travel_checkpoints (
  reservation_id uuid references public.reservations on delete cascade,
  leg text check(leg in ('south1','south2','return','north1','north2')),
  checked_at timestamptz not null default now(),
  primary key(reservation_id,leg)
);
do $$
declare t text;
begin
  foreach t in array array['travel_groups','travel_members','travel_campaigns','travel_plans',
    'travel_votes','travel_offline','travel_posts','travel_expenses','travel_bookings',
    'travel_refunds','travel_checkpoints']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
  end loop;
end $$;

-- Quantities are separate from numbered seats. The existing reservation functions
-- own remaining_seats. Expiry is evaluated on read, with no cron dependency.
create function public.travel_held(p_tour uuid) returns int language sql stable
security definer set search_path=public as $$
  select coalesce(sum(p.held),0)::int from travel_plans p join travel_campaigns c on c.id=p.campaign_id
  where c.tour_id=p_tour and p.hold_until>now()
$$;

-- Guard the row every booking path already locks and updates. It also covers
-- admin capacity edits. A member consumes one hold inside the same transaction.
create function public.protect_travel_capacity() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from travel_campaigns c where c.tour_id=new.id) then
    if new.remaining_seats < old.remaining_seats and new.remaining_seats < travel_held(new.id) then raise exception 'NOT_ENOUGH_SEATS'; end if;
    if new.total_seats<>old.total_seats or new.price<>old.price or new.depart_date<>old.depart_date
       or new.min_departure_count<>old.min_departure_count or new.seat_layout<>old.seat_layout then
      raise exception 'CAMPAIGN_LOCKED';
    end if;
  end if;
  return new;
end $$;
create trigger protect_group_capacity before update on public.tours
for each row execute function public.protect_travel_capacity();

-- Public callers receive numbers and a decision flag only. Neither a pending
-- payment nor a refund in progress may count towards minimum departure.
create function public.travel_inventory(p_tours uuid[])
returns table(tour_id uuid,available int,paid int,managed boolean,approved boolean)
language sql stable security definer set search_path=public as $$
  select t.id,
    greatest(0,least(t.total_seats,t.remaining_seats+coalesce(s.expired,0))-travel_held(t.id))::int,
    coalesce(s.paid,0)::int,c.id is not null,c.approved_at is not null and t.status<>'cancelled'
  from tours t left join travel_campaigns c on c.tour_id=t.id
  left join lateral (
    select sum(r.headcount) filter (where r.status='pending' and r.payment_status<>'paid'
      and r.hold_expires_at<now()) expired,
      sum(r.headcount) filter (where r.status<>'cancelled' and r.payment_status='paid'
        and f.reservation_id is null) paid
    from reservations r left join travel_refunds f on f.reservation_id=r.id where r.tour_id=t.id
  ) s on true where t.id=any(p_tours)
$$;
revoke all on function public.travel_inventory(uuid[]) from public;
grant execute on function public.travel_inventory(uuid[]) to anon, authenticated, service_role;

create function public.create_travel_booking(p_user uuid, p_group uuid, p_tour uuid, p_input jsonb)
returns public.reservations language plpgsql security definer set search_path=public as $$
declare c travel_campaigns; r reservations; t tours;
begin
  if not exists(select 1 from travel_members where group_id=p_group and user_id=p_user and approved)
  then raise exception 'GROUP_DENIED'; end if;
  perform expire_unpaid_reservations();
  select * into t from tours where id=p_tour for update;
  select * into c from travel_campaigns where tour_id=p_tour;
  if not found then raise exception 'CAMPAIGN_MISSING'; end if;
  if exists (select 1 from travel_bookings b join reservations r0 on r0.id=b.reservation_id
     where b.campaign_id=c.id and b.user_id=p_user and r0.status<>'cancelled')
    then raise exception 'GROUP_DUPLICATE'; end if;
  if (p_input->>'p_headcount')::int is distinct from 1 or
     coalesce((p_input->>'p_child_count')::int,0)<>0 then raise exception 'INVALID_HEADCOUNT'; end if;
  if not (coalesce(p_input->>'p_boarding_point','')=any(t.meeting_points)
       or p_input->>'p_boarding_point'=t.meeting_place
       or exists(select 1 from tour_boarding_points bp where bp.tour_id=p_tour
              and (bp.place=p_input->>'p_boarding_point' or bp.place||' ('||bp.depart_time||' 출발)'=p_input->>'p_boarding_point'))) then raise exception 'INVALID_PICKUP'; end if;

  update travel_plans set held=held-1
    where campaign_id=c.id and group_id=p_group and hold_until>now() and held>0;
  r := create_reservation_with_consents(p_tour,p_input->>'p_name',p_input->>'p_phone',
    1,p_input->>'p_boarding_point',p_input->>'p_note',(p_input->>'p_marketing_consent')::boolean,
    array(select jsonb_array_elements_text(p_input->'p_seats')::int),
    p_input->>'p_age_group',p_input->>'p_gender',0,(p_input->>'p_terms_agreed')::boolean,
    (p_input->>'p_privacy_agreed')::boolean);
  insert into travel_bookings(reservation_id,campaign_id,group_id,user_id)
    values(r.id,c.id,p_group,p_user);
  return r;
end $$;

-- Keep the seat occupied while the external refund is outstanding. Retain failures
-- for reconciliation, never retry a potentially successful cancellation blindly.
create function public.travel_begin_refund(p_id uuid,p_amount int,p_rate int,p_reason text)
returns boolean language plpgsql security definer set search_path=public as $$
declare r reservations;
begin
  select * into r from reservations where id=p_id for update;
  if not found or r.status='cancelled' or r.payment_status<>'paid' then raise exception 'REFUND_STALE'; end if;
  if not exists(select 1 from travel_campaigns where tour_id=r.tour_id) then return false; end if;
  perform 1 from tours where id=r.tour_id for update;
  insert into travel_refunds(reservation_id,amount,rate,reason) values(p_id,p_amount,p_rate,p_reason)
  on conflict do nothing;
  if not found then raise exception 'REFUND_PENDING'; end if;
  return true;
end $$;
create function public.travel_clear_refund() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  delete from travel_refunds where reservation_id=new.id;
  return new;
end $$;
create trigger travel_refunded after update of status on public.reservations
for each row when (new.status='cancelled') execute function public.travel_clear_refund();

-- All functions except the explicitly public aggregate are service-role only.
revoke all on function public.travel_held(uuid),public.protect_travel_capacity(),
 public.create_travel_booking(uuid,uuid,uuid,jsonb),public.travel_begin_refund(uuid,int,int,text),
 public.travel_clear_refund() from public, anon, authenticated;
grant execute on function public.travel_held(uuid),public.create_travel_booking(uuid,uuid,uuid,jsonb),
 public.travel_begin_refund(uuid,int,int,text) to service_role;
