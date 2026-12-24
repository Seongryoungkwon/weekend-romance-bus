-- One row per booking, with a live status. Stamps have no separate reward value
-- and automatically disappear on cancellation or a corrected roll call.
create view public.travel_booking_state as
select b.*,r.reservation_number,r.boarding_point,r.hold_expires_at,r.total_price,
  case when f.reservation_id is not null then 'refunding'
       when r.payment_status='paid' then 'paid' else 'pending' end as state,
  (r.payment_status='paid' and f.reservation_id is null and t.status<>'cancelled'
   and r.checked_in_at is not null and (r.checked_in_at at time zone 'Asia/Seoul')::date=t.depart_date
   and k.reservation_id is not null) as stamped
from travel_bookings b join reservations r on r.id=b.reservation_id
join tours t on t.id=r.tour_id
left join travel_refunds f on f.reservation_id=r.id
left join travel_checkpoints k on k.reservation_id=r.id and k.leg='return'
where r.status<>'cancelled' and (r.payment_status='paid' or r.hold_expires_at is null or r.hold_expires_at>=now());

create view public.travel_group_counts as
select c.id campaign_id,g.id group_id,g.name,g.channel,
  v.a,v.b,v.both_days,v.responses,v.bupyeong,v.songnae,
  m.members,s.paid,s.pending,s.refunding,s.stamps,s.gapyeong,s.gongju,
  coalesce(p.hold_allowed,false) as allowed,
  case when p.hold_until>now() then p.held else 0 end held,p.hold_until
from travel_groups g cross join travel_campaigns c
left join travel_plans p on p.group_id=g.id and p.campaign_id=c.id
cross join lateral (select count(*) filter(where days=1) a,count(*) filter(where days=2) b,
  count(*) filter(where days=3) both_days,count(*) responses,
  count(*) filter(where days>0 and pickup='부평') bupyeong,
  count(*) filter(where days>0 and pickup='송내') songnae
  from travel_votes where campaign_id=c.id and group_id=g.id) v
cross join lateral (select count(*) members from travel_members where group_id=g.id and approved) m
cross join lateral (select count(*) filter(where state='paid') paid,count(*) filter(where state='pending') pending,
  count(*) filter(where state='refunding') refunding,count(*) filter(where stamped) stamps,
  count(*) filter(where stamped and next_city='가평') gapyeong,
  count(*) filter(where stamped and next_city='공주') gongju
  from travel_booking_state where campaign_id=c.id and group_id=g.id) s;
revoke all on public.travel_booking_state,public.travel_group_counts from public,anon,authenticated;
grant select on public.travel_booking_state,public.travel_group_counts to service_role;

create function public.travel_room(p_user uuid,p_group uuid,p_campaign uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare result jsonb; g travel_groups; leader boolean; c travel_campaigns; p travel_plans;
begin
  select jsonb_build_object(
    'groups',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,
      'approved',m.approved,'leader',a.owner_id=p_user) order by a.created_at desc)
      from travel_members m join travel_groups a on a.id=m.group_id where m.user_id=p_user),'[]'),
    'campaigns',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,
      'first',first_day,'second',second_day,'price',price,'tourId',tour_id) order by created_at desc)
      from travel_campaigns),'[]'),
    'stamps',coalesce((select jsonb_agg(jsonb_build_object('id',b.reservation_id,'title',t.title,
       'region',t.region,'date',t.depart_date) order by t.depart_date desc)
      from travel_booking_state b join travel_campaigns x on x.id=b.campaign_id
      join tours t on t.id=x.tour_id where b.user_id=p_user and b.stamped),'[]'),
    'room',null) into result;
  if p_group is null or p_campaign is null then return result; end if;
  select * into g from travel_groups where id=p_group;
  if not found or not exists(select 1 from travel_members where group_id=p_group and user_id=p_user and approved)
    then raise exception 'GROUP_DENIED'; end if;
  leader := g.owner_id=p_user;
  select * into c from travel_campaigns where id=p_campaign;
  if not found then raise exception 'CAMPAIGN_MISSING'; end if;
  select * into p from travel_plans where group_id=p_group and campaign_id=p_campaign;
  return result || jsonb_build_object('room',jsonb_build_object(
    'leader',leader,'invite',case when leader then g.invite end,'size',g.party_size,
    'monthly',case when leader then g.monthly end,'preference',g.preference,
    'prepared',case when leader then coalesce(p.prepared,0) end,
    'installments',case when leader then coalesce(p.installments,1) end,
    'notice',coalesce(p.notice,''),'reminder',p.remind_at,'announcement',c.announcement,
    'approved',c.approved_at is not null and exists(select 1 from tours where id=c.tour_id and status<>'cancelled'),
    'date',(select depart_date from tours where id=c.tour_id),
    'status',(select status from tours where id=c.tour_id),
    'vote',(select jsonb_build_object('days',days,'pickup',pickup) from travel_votes
        where group_id=p_group and user_id=p_user and campaign_id=p_campaign),
    'counts',(select to_jsonb(v) from travel_group_counts v where group_id=p_group and campaign_id=p_campaign),
    'members',coalesce((select jsonb_agg(jsonb_build_object('name',nickname,'approved',approved,
        'id',case when leader then user_id end,'me',user_id=p_user) order by nickname)
      from travel_members where group_id=p_group and (leader or approved)),'[]'),
    'expenses',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label,'amount',amount,
        'people',participants) order by created_at desc) from travel_expenses
      where group_id=p_group and campaign_id=p_campaign),'[]'),
    'posts',coalesce((select jsonb_agg(msg order by msg.sent_at) from (
      select b.id,m.nickname,b.body,b.sent_at,b.user_id=p_user as mine from travel_posts b
      join travel_members m using(group_id,user_id)
      where b.campaign_id=p_campaign and b.group_id=p_group order by b.sent_at desc limit 50) msg),'[]'),
    'mine',(select jsonb_build_object('number',reservation_number,'state',state,
      'pickup',boarding_point,'expiry',hold_expires_at,'amount',total_price,'stamp',stamped,'city',next_city)
      from travel_booking_state where group_id=p_group and campaign_id=p_campaign and user_id=p_user limit 1)
  ));
end $$;

create function public.travel_member_action(p_user uuid,p_data jsonb)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  a text:=p_data->>'action'; gid uuid:=(p_data->>'groupId')::uuid;
  cid uuid:=(p_data->>'campaignId')::uuid; g travel_groups; c travel_campaigns;
  t tours; n int; available_seats int; today date:=(now() at time zone 'Asia/Seoul')::date;
begin
  if p_user is null then raise exception 'GROUP_DENIED'; end if;
  if a='create' then
    insert into travel_groups(owner_id,name,party_size,channel,monthly,preference)
    values(p_user,p_data->>'name',(p_data->>'size')::int,p_data->>'channel',
      (p_data->>'monthly')::int,p_data->>'preference') returning id into gid;
    insert into travel_members values(gid,p_user,p_data->>'nickname',true);
    return gid;
  elsif a='join' then
    select id into gid from travel_groups where invite=(p_data->>'invite')::uuid;
    if not found then raise exception 'INVITE_INVALID'; end if;
    insert into travel_members values(gid,p_user,p_data->>'nickname',false)
      on conflict (group_id,user_id) do nothing;
    return gid;
  end if;
  select * into g from travel_groups where id=gid for update;
  if not found or not exists(select 1 from travel_members where group_id=gid and user_id=p_user and approved)
    then raise exception 'GROUP_DENIED'; end if;
  if a not in ('vote','post','next') and g.owner_id<>p_user then raise exception 'GROUP_DENIED'; end if;
  if a='accept' then
    update travel_members set approved=true where group_id=gid and user_id=(p_data->>'member')::uuid;
    return gid;
  elsif a='reject' then
    delete from travel_members where group_id=gid and user_id=(p_data->>'member')::uuid and not approved;
    return gid;
  elsif a='rotate' then
    update travel_groups set invite=gen_random_uuid() where id=gid;
    delete from travel_members where group_id=gid and not approved;
    return gid;
  end if;
  select * into c from travel_campaigns where id=cid;
  if not found then raise exception 'CAMPAIGN_MISSING'; end if;
  if a='vote' then
    if c.tour_id is not null or today>=c.first_day then raise exception 'POLL_CLOSED'; end if;
    insert into travel_votes values(cid,gid,p_user,(p_data->>'days')::int,p_data->>'pickup')
    on conflict(campaign_id,user_id) do update set days=excluded.days,pickup=excluded.pickup
      where travel_votes.group_id=excluded.group_id;
    if not found then raise exception 'ALREADY_VOTED'; end if;
  elsif a='post' then
    insert into travel_posts(campaign_id,group_id,user_id,body) values(cid,gid,p_user,p_data->>'text');
  elsif a='next' then
    update travel_bookings set next_city=p_data->>'city' where reservation_id in
      (select reservation_id from travel_booking_state where user_id=p_user and group_id=gid
       and campaign_id=cid and stamped);
    if not found then raise exception 'STAMP_REQUIRED'; end if;
  elsif a='expense' then
    insert into travel_expenses(campaign_id,group_id,label,amount,participants)
      values(cid,gid,p_data->>'label',(p_data->>'amount')::int,(p_data->>'people')::int);
  elsif a='removeExpense' then
    delete from travel_expenses where id=(p_data->>'id')::uuid and group_id=gid and campaign_id=cid;
  elsif a='fund' then
    insert into travel_plans(campaign_id,group_id,prepared,installments)
      values(cid,gid,(p_data->>'prepared')::int,(p_data->>'installments')::int)
      on conflict(campaign_id,group_id) do update set prepared=excluded.prepared,installments=excluded.installments;
  elsif a='notice' then
    insert into travel_plans(campaign_id,group_id,notice) values(cid,gid,p_data->>'text')
      on conflict(campaign_id,group_id) do update set notice=excluded.notice;
  elsif a='remind' then
    insert into travel_plans(campaign_id,group_id,remind_at) values(cid,gid,now())
      on conflict(campaign_id,group_id) do update set remind_at=now();
  elsif a='hold' then
    n:=(p_data->>'seats')::int;
    select * into t from tours where id=c.tour_id for update;
    if not found or t.status not in ('open','closed') or today>=t.depart_date
      or c.approved_at is not null or n not between 1 and least(6,g.party_size)
      then raise exception 'HOLD_UNAVAILABLE'; end if;
    select available into available_seats from travel_inventory(array[t.id]);
    if available_seats<n then raise exception 'NOT_ENOUGH_SEATS'; end if;
    update travel_plans set held=n,hold_until=least(now()+interval '24 hours',
        t.depart_date::timestamp at time zone 'Asia/Seoul')
      where campaign_id=cid and group_id=gid and hold_allowed and hold_until is null
      and not exists(select 1 from travel_campaigns where id=cid and approved_at is not null);
    if not found then raise exception 'HOLD_UNAVAILABLE'; end if;
  elsif a='release' then
    update travel_plans set held=0 where group_id=gid and campaign_id=cid;
  else raise exception 'INVALID_ACTION';
  end if;
  return gid;
end $$;

-- Financials use the amount after discounts, not list price times seats.
create view public.travel_performance as
select c.id,c.tour_id,i.paid,i.available,t.min_departure_count,t.depart_date,t.status,
  travel_held(t.id) held, s.pending,s.refunding,s.revenue,s.boarded,
  (s.revenue-round(s.revenue*c.fee_bps/10000.0)-c.per_seat::bigint*i.paid-c.bus-c.marketing-c.overhead)::bigint as balance
from travel_campaigns c join tours t on t.id=c.tour_id
cross join lateral travel_inventory(array[t.id]) i
cross join lateral (
  select coalesce(sum(r.total_price) filter(where r.payment_status='paid' and f.reservation_id is null),0) revenue,
    coalesce(sum(r.headcount) filter(where r.payment_status<>'paid' and
      (r.hold_expires_at is null or r.hold_expires_at>=now())),0) pending,
    coalesce(sum(r.headcount) filter(where f.reservation_id is not null),0) refunding,
    coalesce(sum(r.headcount) filter(where r.payment_status='paid' and f.reservation_id is null
          and r.checked_in_at is not null),0) boarded
  from reservations r left join travel_refunds f on r.id=f.reservation_id
  where r.tour_id=c.tour_id and r.status<>'cancelled'
) s;
revoke all on public.travel_performance from public,anon,authenticated;
grant select on public.travel_performance to service_role;

create function public.travel_console(p_campaign uuid) returns jsonb
language sql stable security definer set search_path=public as $$
 select jsonb_build_object(
  'campaigns',(select coalesce(jsonb_agg(c order by created_at desc),'[]') from travel_campaigns c),
  'groups',(select coalesce(jsonb_agg(x order by x.name),'[]') from travel_group_counts x where campaign_id=p_campaign),
  'offline',(select coalesce(jsonb_agg(x order by code),'[]') from travel_offline x where campaign_id=p_campaign),
  'tours',(select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'date',t.depart_date,
    'price',t.price,'seats',t.total_seats,'minimum',t.min_departure_count) order by t.depart_date),'[]')
    from tours t join travel_campaigns c on c.id=p_campaign and t.depart_date in(c.first_day,c.second_day)
    where t.status='open' and t.seat_layout='free' and t.depart_date>(now() at time zone 'Asia/Seoul')::date
      and not exists(select 1 from travel_campaigns linked where linked.tour_id=t.id)),
  'stats',(select to_jsonb(s) from travel_performance s where id=p_campaign),
  'refunds',(select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'number',r.reservation_number,
    'amount',f.amount,'at',f.requested_at)),'[]') from travel_refunds f join reservations r on f.reservation_id=r.id
      join travel_campaigns c on c.tour_id=r.tour_id where c.id=p_campaign)
 )
$$;

create function public.travel_admin_action(p_admin uuid,p_data jsonb)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  a text:=p_data->>'action'; cid uuid:=(p_data->>'campaignId')::uuid;
  c travel_campaigns; t tours; s travel_performance; r reservations; f travel_refunds;
  today date:=(now() at time zone 'Asia/Seoul')::date;
begin
  if a='campaign' then
    insert into travel_campaigns(title,first_day,second_day,price) values
      (p_data->>'title',(p_data->>'first')::date,(p_data->>'second')::date,(p_data->>'price')::int)
      returning id into cid;
    return cid;
  end if;
  select * into c from travel_campaigns where id=cid for update;
  if not found then raise exception 'CAMPAIGN_MISSING'; end if;
  if a='offline' then
    if c.tour_id is not null or today>=c.first_day then raise exception 'POLL_CLOSED'; end if;
    insert into travel_offline values(cid,p_data->>'code',p_data->>'channel',
      (p_data->>'a')::int,(p_data->>'b')::int,(p_data->>'both')::int)
    on conflict(campaign_id,code) do update set channel=excluded.channel,a=excluded.a,b=excluded.b,both_days=excluded.both_days;
  elsif a='removeOffline' then
    delete from travel_offline where campaign_id=cid and code=p_data->>'code';
  elsif a='budget' then
    update travel_campaigns set bus=(p_data->>'bus')::int,marketing=(p_data->>'marketing')::int,
      overhead=(p_data->>'overhead')::int,preparation=(p_data->>'preparation')::int,
      per_seat=(p_data->>'perSeat')::int,fee_bps=(p_data->>'feeBps')::int where id=cid;
  elsif a='link' then
    select * into t from tours where id=(p_data->>'tourId')::uuid for update;
    -- The pilot sells 27 free seats on a 28-seat bus. The last seat is for the guide.
    if not found or c.tour_id is not null or t.status<>'open' or t.depart_date<=today
       or t.depart_date not in (c.first_day,c.second_day) or t.price<>c.price
       or t.total_seats<>27 or t.min_departure_count<>24 or t.seat_layout<>'free'
      then raise exception 'INVALID_ROUND'; end if;
    if ((c.price-c.per_seat)*24-round(c.price::numeric*24*c.fee_bps/10000)-c.bus-c.marketing-c.overhead)<50000
      then raise exception 'LOW_MARGIN'; end if;
    update travel_campaigns set tour_id=t.id where id=cid;
  elsif a='allow' then
    insert into travel_plans(campaign_id,group_id,hold_allowed)
      values(cid,(p_data->>'groupId')::uuid,(p_data->>'enable')::boolean)
    on conflict(campaign_id,group_id) do update set hold_allowed=excluded.hold_allowed,
      held=case when excluded.hold_allowed then travel_plans.held else 0 end;
  elsif a='announce' then
    update travel_campaigns set announcement=p_data->>'text' where id=cid;
  elsif a='approve' then
    perform 1 from tours where id=c.tour_id for update;
    select * into s from travel_performance where id=cid;
    if not found or s.status not in ('open','closed') or s.depart_date<today or s.paid<s.min_departure_count
       or s.refunding>0 or s.balance<50000 or c.approved_at is not null then raise exception 'DEPARTURE_NOT_READY'; end if;
    update travel_plans set held=0 where campaign_id=cid;
    update travel_campaigns set approved_at=now(),approved_by=p_admin where id=cid;
  elsif a='reconcile' then
    -- Do not send another PG request. The admin has checked the original transaction.
    select * into r from reservations where id=(p_data->>'reservationId')::uuid and tour_id=c.tour_id for update;
    select * into f from travel_refunds where reservation_id=r.id for update;
    if not found or f.requested_at>now()-interval '5 minutes' then raise exception 'REFUND_STALE'; end if;
    if p_data->>'result'='cancelled' then
      perform cancel_reservation_with_refund(r.reservation_number,r.phone,f.amount,f.rate,f.reason);
      perform release_reward_code(r.reservation_number);
    elsif p_data->>'result'='paid' then
      delete from travel_refunds where reservation_id=r.id;
    else raise exception 'INVALID_ACTION'; end if;
  else raise exception 'INVALID_ACTION'; end if;
  return cid;
end $$;

create function public.travel_roll(p_tour uuid,p_reservation uuid,p_leg text,p_checked boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare r reservations;
begin
  select * into r from reservations where id=p_reservation and tour_id=p_tour
     and payment_status='paid' and status<>'cancelled' for update;
  if not found or exists(select 1 from travel_refunds where reservation_id=p_reservation)
    or not exists(select 1 from tours where id=p_tour and status<>'cancelled'
      and depart_date=(now() at time zone 'Asia/Seoul')::date)
    then raise exception 'CHECKIN_DISABLED'; end if;
  if p_leg='outbound' then
    update reservations set checked_in_at=case when p_checked then coalesce(checked_in_at,now()) end
     where id=p_reservation;
    if not p_checked then delete from travel_checkpoints where reservation_id=p_reservation; end if;
  elsif p_checked then
    if r.checked_in_at is null then raise exception 'CHECKIN_FIRST'; end if;
    insert into travel_checkpoints(reservation_id,leg) values(p_reservation,p_leg) on conflict do nothing;
  else
    delete from travel_checkpoints where reservation_id=p_reservation and leg=p_leg;
  end if;
  return true;
end $$;
create function public.travel_roll_rows(p_tour uuid) returns jsonb
language sql stable security definer set search_path=public as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'refunding',f.reservation_id is not null,
    'legs',(select coalesce(jsonb_agg(leg),'[]') from travel_checkpoints k where k.reservation_id=r.id))),'[]')
 from reservations r left join travel_refunds f on r.id=f.reservation_id
 where r.tour_id=p_tour and r.payment_status='paid' and r.status<>'cancelled'
$$;
revoke all on function public.travel_room(uuid,uuid,uuid),public.travel_member_action(uuid,jsonb),
 public.travel_console(uuid),public.travel_admin_action(uuid,jsonb),public.travel_roll(uuid,uuid,text,boolean),
 public.travel_roll_rows(uuid) from public,anon,authenticated;
grant execute on function public.travel_room(uuid,uuid,uuid),public.travel_member_action(uuid,jsonb),
 public.travel_console(uuid),public.travel_admin_action(uuid,jsonb),public.travel_roll(uuid,uuid,text,boolean),
 public.travel_roll_rows(uuid) to service_role;
