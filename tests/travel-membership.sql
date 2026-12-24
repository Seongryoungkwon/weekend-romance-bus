-- Disposable Postgres only. Run after the complete migrations in a clean database.
begin;
do $$
declare
  u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); w uuid:=gen_random_uuid(); g uuid; h uuid; c uuid;
  t uuid:=gen_random_uuid(); a jsonb; res reservations; r jsonb; k uuid; inv uuid; post uuid;
  d date:=(now() at time zone 'Asia/Seoul')::date+20;
  b jsonb:='{"p_headcount":1,"p_name":"동행","p_phone":"01012345678","p_boarding_point":"부평","p_age_group":"50s","p_gender":"na","p_marketing_consent":false,"p_seats":[],"p_terms_agreed":true,"p_privacy_agreed":true,"p_note":""}';
begin
  assert not has_function_privilege('authenticated','travel_membership_action(uuid,jsonb)','execute');
  assert not has_function_privilege('anon','travel_invite_preview(uuid,uuid)','execute');
  insert into auth.users(id) values(u),(v),(w);
  g:=travel_member_action(u,'{"action":"create","name":"시험 모임","nickname":"총무","channel":"밴드","size":6,"monthly":0,"preference":""}');
  a:=jsonb_build_object('groupId',g);
  select invite into inv from travel_groups where id=g;
  c:=travel_admin_action(u,jsonb_build_object('action','campaign','first',d,'second',d+7,'price',59000,'title','나가기 검증'));

  -- Preview
  r:=travel_invite_preview(inv,c);
  assert r->>'name'='시험 모임' and r->>'leader'='총무' and r->>'members'='1' and r#>>'{trip,price}'='59000';
  assert travel_invite_preview(inv,null)->'trip'='null'::jsonb;
  assert travel_invite_preview(gen_random_uuid(),c) is null;

  -- Withdraw a request, then join again
  perform travel_member_action(v,jsonb_build_object('action','join','invite',inv,'nickname','동행'));
  perform travel_membership_action(v,a||'{"action":"cancelJoin"}');
  assert not exists(select from travel_members where group_id=g and user_id=v);
  perform travel_member_action(v,jsonb_build_object('action','join','invite',inv,'nickname','동행'));
  begin perform travel_membership_action(v,a||'{"action":"leave"}'); raise exception 'pending leave';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;
  perform travel_member_action(u,a||jsonb_build_object('action','accept','member',v));
  begin perform travel_membership_action(v,a||'{"action":"cancelJoin"}'); raise exception 'approved withdraw';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;
  perform travel_member_action(w,jsonb_build_object('action','join','invite',inv,'nickname','셋째'));
  perform travel_member_action(u,a||jsonb_build_object('action','accept','member',w));

  -- Permissions
  begin perform travel_membership_action(u,a||'{"action":"leave"}'); raise exception 'leader left';
  exception when others then if sqlerrm<>'LEADER_STAYS' then raise; end if; end;
  begin perform travel_membership_action(v,a||jsonb_build_object('action','remove','member',w)); raise exception 'not leader';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;
  begin perform travel_membership_action(v,a||'{"action":"disband"}'); raise exception 'not leader';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;

  -- Posts: own or leader only
  perform travel_member_action(v,a||jsonb_build_object('action','post','campaignId',c,'text','안녕'));
  select id into post from travel_posts where group_id=g;
  begin perform travel_membership_action(w,a||jsonb_build_object('action','removePost','id',post)); raise exception 'other post';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;
  perform travel_membership_action(v,a||jsonb_build_object('action','removePost','id',post));
  assert not exists(select from travel_posts where group_id=g);

  -- An upcoming booking blocks leaving, removal and closing, until cancelled
  insert into tours(id,title,region,theme,depart_date,price,meeting_place,total_seats,remaining_seats,min_departure_count)
    values(t,'테스트','군산','사진',d,59000,'부평',27,27,24);
  perform travel_admin_action(u,a||jsonb_build_object('action','link','campaignId',c,'tourId',t));
  assert (travel_invite_preview(inv,c)#>>'{trip,date}')::date=d;
  res:=create_travel_booking(v,g,t,b);
  begin perform travel_membership_action(v,a||'{"action":"leave"}'); raise exception 'left with a booking';
  exception when others then if sqlerrm<>'BOOKING_ACTIVE' then raise; end if; end;
  perform mark_reservation_paid(res.reservation_number,'m-a',res.reservation_number,59000,'test',now());
  begin perform travel_membership_action(u,a||jsonb_build_object('action','remove','member',v)); raise exception 'removed with a booking';
  exception when others then if sqlerrm<>'BOOKING_ACTIVE' then raise; end if; end;
  begin perform travel_membership_action(u,a||'{"action":"disband"}'); raise exception 'closed with a booking';
  exception when others then if sqlerrm<>'GROUP_BOOKED' then raise; end if; end;
  perform cancel_reservation_with_refund(res.reservation_number,res.phone,59000,100,'검증');

  -- Money records keep the nickname, everything else goes
  select club_key into k from travel_members where group_id=g and user_id=v;
  perform club_commit(u,g,0,jsonb_build_object('guests','[]'::jsonb,'staff',jsonb_build_array(k),
    'bills',jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'member',k,'month','2027-01','amount',30000))),null);
  perform travel_membership_action(v,a||'{"action":"leave"}');
  begin perform travel_room(v,g,c); raise exception 'still inside';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;
  r:=club_read(u,g);
  assert r->>'revision'='2' and r#>>'{payload,guests,0,name}'='동행' and jsonb_array_length(r->'people')=2;
  assert exists(select from travel_bookings where reservation_id=res.id and user_id=v);
  begin perform create_travel_booking(v,g,t,b); raise exception 'booked after leaving';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;
  begin insert into travel_bookings(reservation_id,campaign_id,group_id,user_id) values(res.id,c,g,v); raise exception 'trigger';
  exception when others then if sqlerrm<>'GROUP_DENIED' then raise; end if; end;

  -- No money record: no trace in the club
  res:=create_travel_booking(w,g,t,b||'{"p_phone":"01099998888"}');
  perform mark_reservation_paid(res.reservation_number,'m-b',res.reservation_number,59000,'test',now());
  -- Hand over to a member who was paused in the club
  select club_key into k from travel_members where group_id=g and user_id=w;
  perform club_commit(u,g,2,club_read(u,g)->'payload'||jsonb_build_object('paused',jsonb_build_array(k)),null);
  perform travel_membership_action(u,a||jsonb_build_object('action','transfer','member',w));
  assert (travel_room(w,g,c)#>>'{room,leader}')::bool and not (travel_room(u,g,c)#>>'{room,leader}')::bool;
  assert club_read(w,g)#>'{payload,paused}'='[]'::jsonb;
  perform travel_membership_action(u,a||'{"action":"leave"}');
  assert jsonb_array_length(club_read(w,g)#>'{payload,guests}')=1;
  delete from auth.users where id=u;

  -- After the trip the group can close; the stamp stays with the traveller
  update travel_campaigns set tour_id=null where id=c;
  update tours set depart_date=d-20 where id=t;
  update travel_campaigns set tour_id=t where id=c;
  perform travel_roll(t,res.id,'outbound',true);
  perform travel_roll(t,res.id,'return',true);
  update tours set status='finished' where id=t;
  perform travel_membership_action(w,a||'{"action":"disband"}');
  assert not exists(select from travel_groups where id=g) and not exists(select from club_workspaces where group_id=g);
  assert jsonb_array_length(travel_room(w,null,null)->'stamps')=1;
end $$;
rollback;
