-- Disposable Postgres only. Run after the complete migrations in a clean database.
begin;
do $$
declare
  u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); g uuid; c uuid; t uuid:=gen_random_uuid();
  a jsonb; b jsonb; res reservations; st travel_performance; dummy reservations;
  d date:=(now() at time zone 'Asia/Seoul')::date+20;
begin
  assert not has_table_privilege('anon','travel_members','select');
  assert not has_function_privilege('authenticated','travel_room(uuid,uuid,uuid)','execute');
  assert not has_function_privilege('anon','create_travel_booking(uuid,uuid,uuid,jsonb)','execute');
  insert into auth.users(id) values(u),(v);
  g:=travel_member_action(u,'{"action":"create","name":"시험 모임","nickname":"총무","channel":"밴드","size":6,"monthly":30000,"preference":"사진"}');
  c:=travel_admin_action(u,jsonb_build_object('action','campaign','first',d,'second',d+7,'price',59000,'title','모객 검증'));
  a:=jsonb_build_object('groupId',g,'campaignId',c);
  perform travel_member_action(v,jsonb_build_object('action','join','invite',(select invite from travel_groups where id=g),'nickname','동행'));
  begin
    perform travel_room(v,g,c); raise exception 'unauthorized room';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;
  perform travel_member_action(u,a||jsonb_build_object('action','accept','member',v));
  perform travel_member_action(u,a||'{"action":"fund","prepared":180000,"installments":2}');
  perform travel_member_action(v,a||'{"action":"vote","days":1,"pickup":"부평"}');
  perform travel_member_action(v,a||'{"action":"vote","days":3,"pickup":"송내"}');
  perform travel_member_action(v,a||'{"action":"post","text":"어디서 만날까요?"}');
  assert travel_room(v,g,c)#>>'{room,invite}' is null;
  assert travel_room(v,g,c)#>>'{room,prepared}' is null;
  assert travel_room(u,g,c)#>>'{room,counts,both_days}'='1';
  assert travel_room(u,g,c)#>>'{room,counts,a}'='0';
  assert jsonb_array_length(travel_room(u,g,c)#>'{room,posts}')=1;
  begin
    perform travel_member_action(v,a||'{"action":"notice","text":"거부"}');raise exception 'not owner';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;
  insert into tours(id,title,region,theme,depart_date,price,meeting_place,total_seats,remaining_seats,min_departure_count)
    values(t,'테스트','군산','사진',d,59000,'부평',27,27,24);
  perform travel_admin_action(u,a||jsonb_build_object('action','link','tourId',t));
  perform travel_admin_action(u,a||'{"action":"allow","enable":true}');
  perform travel_member_action(u,a||'{"action":"hold","seats":6}');
  assert (select available=21 and paid=0 from travel_inventory(array[t]));
  begin
    perform travel_member_action(u,a||'{"action":"hold","seats":1}');raise exception 'double hold';
  exception when others then if sqlerrm<>'HOLD_UNAVAILABLE' then raise; end if; end;
  dummy:=create_reservation_with_consents(t,'일반','01011112222',20,'부평','',false,'{}','50s','na',0,true,true);
  perform mark_reservation_paid(dummy.reservation_number,'test-a',dummy.reservation_number,1180000,'test',now());
  begin
    perform create_reservation_with_consents(t,'일반','01011112222',2,'부평','',false,'{}','50s','na',0,true,true);
    raise exception 'hold stolen';
  exception when others then if sqlerrm<>'NOT_ENOUGH_SEATS' then raise; end if; end;
  b:='{"p_headcount":1,"p_name":"동행","p_phone":"01012345678","p_boarding_point":"부평","p_age_group":"50s","p_gender":"na","p_marketing_consent":false,"p_seats":[],"p_terms_agreed":true,"p_privacy_agreed":true,"p_note":""}';
  begin
    perform create_travel_booking(v,g,t,b||'{"p_terms_agreed":false}');raise exception 'consent';
  exception when others then if sqlerrm<>'REQUIRED_CONSENT_MISSING' then raise; end if; end;
  assert travel_held(t)=6;
  res:=create_travel_booking(v,g,t,b);
  assert res.policy_agreed_at is not null and res.privacy_agreed_at=res.policy_agreed_at;
  assert travel_held(t)=5;
  assert (select available=1 and paid=20 from travel_inventory(array[t]));
  begin
    perform create_travel_booking(v,g,t,b);raise exception 'duplicate';
  exception when others then if sqlerrm<>'GROUP_DUPLICATE' then raise; end if; end;
  perform mark_reservation_paid(res.reservation_number,'test-b',res.reservation_number,59000,'test',now());
  assert (select paid=21 from travel_inventory(array[t]));
  assert travel_room(u,g,c)#>>'{room,mine}' is null;
  assert travel_room(v,g,c)#>>'{room,mine,state}'='paid';
  assert travel_begin_refund(res.id,59000,100,'검증');
  assert (select available=1 and paid=20 from travel_inventory(array[t]));
  assert travel_console(c)#>>'{stats,refunding}'='1';
  begin
    perform travel_begin_refund(res.id,59000,100,'검증');raise exception 'duplicate refund';
  exception when others then if sqlerrm<>'REFUND_PENDING' then raise; end if; end;
  perform cancel_reservation_with_refund(res.reservation_number,res.phone,59000,100,'검증');
  assert (select available=2 and paid=20 from travel_inventory(array[t]));
  assert not exists(select from travel_refunds where reservation_id=res.id);
  update travel_plans set hold_until=now()-interval '1 minute' where campaign_id=c;
  assert (select available=7 from travel_inventory(array[t]));
  begin
    perform travel_admin_action(u,a||'{"action":"approve"}');raise exception 'early departure';
  exception when others then if sqlerrm<>'DEPARTURE_NOT_READY' then raise; end if; end;
  res:=create_travel_booking(v,g,t,b);
  perform mark_reservation_paid(res.reservation_number,'test-c',res.reservation_number,59000,'test',now());
  dummy:=create_reservation_with_consents(t,'일반','01011112222',3,'부평','',false,'{}','50s','na',0,true,true);
  perform mark_reservation_paid(dummy.reservation_number,'test-d',dummy.reservation_number,177000,'test',now());
  select * into st from travel_performance where id=c;
  assert st.paid=24 and st.balance=59520;
  perform travel_admin_action(u,a||'{"action":"approve"}');
  assert (select approved from travel_inventory(array[t]));
  -- Move the isolated fixture to departure day without changing production rules.
  update travel_campaigns set tour_id=null where id=c;
  update tours set depart_date=d-20 where id=t;
  update travel_campaigns set tour_id=t where id=c;
  perform travel_roll(t,res.id,'outbound',true);
  assert jsonb_array_length(travel_room(v,g,c)->'stamps')=0;
  perform travel_roll(t,res.id,'return',true);
  perform travel_roll(t,res.id,'return',true);
  assert jsonb_array_length(travel_room(v,g,c)->'stamps')=1;
  perform travel_member_action(v,a||'{"action":"next","city":"가평"}');
  perform travel_member_action(v,a||'{"action":"next","city":"공주"}');
  assert travel_room(u,g,c)#>>'{room,counts,gongju}'='1';
  assert travel_room(u,g,c)#>>'{room,counts,gapyeong}'='0';
  perform travel_roll(t,res.id,'outbound',false);
  assert jsonb_array_length(travel_room(v,g,c)->'stamps')=0;
end $$;
rollback;
