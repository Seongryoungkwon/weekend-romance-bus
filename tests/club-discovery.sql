-- Run after migrations in an isolated test DB.
begin;
do $$
declare
 u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); x uuid:=gen_random_uuid();
 g uuid:=gen_random_uuid(); p jsonb:=jsonb_build_object('groupId',g);
 req jsonb:=p||'{"type":"apply","nickname":"회원"}';
 photos jsonb:=p||'{"type":"photos","page":0}';
 item jsonb;
begin
 assert not has_function_privilege('authenticated','club_explore(uuid,jsonb)','execute');
 assert not has_table_privilege('anon','club_photos','select');
 insert into auth.users(id) values(u),(v),(x);
 insert into public.travel_groups(id,owner_id,name,channel,party_size,monthly) values(g,u,'private','밴드',6,5000);
 insert into public.travel_members(group_id,user_id,nickname,approved) values(g,u,'총무',true);
 begin perform club_explore(x,req); raise exception 'private';
 exception when others then if sqlerrm<>'CLUB_CLOSED' then raise; end if; end;
 perform club_explore(u,p||'{"type":"publish","title":"공개","topic":"사진","intro":"토요일"}');
 select value into item from jsonb_array_elements(club_explore(v,'{"type":"list"}')) where value->>'id'=g::text;
 assert item=jsonb_build_object('id',g,'title','공개','topic','사진','intro','토요일');
 perform club_explore(v,req);
 assert not (select approved from travel_members where group_id=g and user_id=v);
 begin perform club_explore(v,photos); raise exception 'pending';
 exception when others then if sqlerrm<>'CLUB_DENIED' then raise; end if; end;
 update travel_members set approved=true where group_id=g and user_id=v;
 begin perform club_explore(v,p||'{"type":"hide"}'); raise exception 'owner';
 exception when others then if sqlerrm<>'CLUB_DENIED' then raise; end if; end;
 perform club_explore(u,p||'{"type":"upload","image":"data:image/jpeg;base64,/9j/AA==","caption":"추억"}');
 item:=club_explore(v,photos)->0;
 assert item->>'caption'='추억' and item->>'canDelete'='false';
 begin perform club_explore(v,p||jsonb_build_object('type','remove','id',item->>'id'));raise exception 'delete';
 exception when others then if sqlerrm<>'CLUB_DENIED' then raise; end if; end;
 insert into club_workspaces(group_id,revision,payload)
 select g,1,jsonb_build_object('paused',jsonb_build_array(club_key)) from travel_members where group_id=g and user_id=v;
 begin perform club_explore(v,photos);raise exception 'paused';
 exception when others then if sqlerrm<>'CLUB_DENIED' then raise; end if; end;
 perform club_explore(u,p||jsonb_build_object('type','remove','id',item->>'id'));
 assert club_explore(u,photos)='[]'::jsonb;
 perform club_explore(u,p||'{"type":"hide"}');
 begin perform club_explore(x,req);raise exception 'hidden';
 exception when others then if sqlerrm<>'CLUB_CLOSED' then raise; end if; end;
end $$;
rollback;
