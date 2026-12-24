-- Run in an isolated test database, after all migrations.
begin;
do $$
declare
  u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); x uuid:=gen_random_uuid();
  g uuid; r jsonb; data jsonb:='{"entries":[{"amount":30000}]}';
begin
  assert not has_table_privilege('authenticated','club_workspaces','select');
  assert not has_function_privilege('anon','club_read(uuid,uuid)','execute');
  assert not has_function_privilege('authenticated','club_commit(uuid,uuid,integer,jsonb,jsonb)','execute');
  insert into auth.users(id) values(u),(v),(x);
  g:=travel_member_action(u,'{"action":"create","name":"모임","channel":"교회","size":6,"preference":"","monthly":30000,"nickname":"총무"}');
  r:=club_read(u,g);
  assert (r->>'leader')::bool and r->>'me'<>u::text and r->>'revision'='0';
  perform travel_member_action(v,jsonb_build_object('action','join','invite',r->>'invite','nickname','친구'));
  begin perform club_read(v,g); raise exception 'pending';
  exception when others then if sqlerrm<>'CLUB_DENIED' then raise; end if; end;
  perform travel_member_action(u,jsonb_build_object('action','accept','groupId',g,'member',v));
  assert club_commit(u,g,0,data,'{"name":"산책","monthly":20000}')=1;
  r:=club_read(v,g);
  assert r->>'invite' is null and r->>'name'='산책' and r->>'monthly'='20000' and jsonb_array_length(r->'people')=2;
  begin perform club_commit(u,g,0,data,null);raise exception 'stale';
  exception when others then if sqlerrm<>'CLUB_STALE' then raise; end if; end;
  begin perform club_commit(v,g,1,'{}',null);raise exception 'money';
  exception when others then if sqlerrm<>'CLUB_DENIED' then raise; end if; end;
  begin perform club_commit(x,g,1,data,null);raise exception 'unauthorized';
  exception when others then if sqlerrm<>'CLUB_DENIED' then raise; end if; end;
  assert club_commit(v,g,1,data||'{"posts":[]}'::jsonb,null)=2;
  assert (club_read(u,g)#>>'{payload,entries,0,amount}')='30000';
end $$;
rollback;
