-- Disposable Postgres only. Run after the complete migrations in a clean database.
begin;
do $$
declare
  t uuid:=gen_random_uuid(); r reservations; p payments; first_hold timestamptz; k text;
  tomorrow date:=(now() at time zone 'Asia/Seoul')::date+1;
begin
  assert not has_table_privilege('anon','payment_settings','select');
  assert not has_table_privilege('authenticated','admin_action_logs','select');
  assert not has_function_privilege('anon','confirm_bank_deposit(text,int,text)','execute');
  assert not has_function_privilege('authenticated','report_bank_deposit(text,text)','execute');
  insert into tours(id,title,region,theme,depart_date,price,meeting_place,total_seats,remaining_seats,min_departure_count)
    values(t,'테스트','가평','힐링',tomorrow+10,45000,'부평',10,10,5);

  -- Default mode keeps the 30-minute card hold.
  r:=create_reservation(t,'카드','01000000001',1,'부평','');
  assert r.payment_method='toss' and r.hold_expires_at=now()+interval '30 minutes';
  begin
    perform confirm_bank_deposit(r.reservation_number,45000,'a@b.c');raise exception 'card confirmed by hand';
  exception when others then if sqlerrm<>'DEPOSIT_CLOSED' then raise; end if; end;

  begin
    update payment_settings set mode='bank_transfer';raise exception 'mode without account';
  exception when check_violation then null; end;
  update payment_settings set mode='bank_transfer',bank_name='은행',account_number='1-2',account_holder='재미로';

  r:=create_reservation(t,'이체','01000000002',2,'부평','');
  assert r.payment_method='bank_transfer' and r.hold_expires_at=now()+interval '24 hours';
  first_hold:=r.hold_expires_at;
  update reservations set hold_expires_at=now()+interval '1 hour' where id=r.id;
  assert report_bank_deposit(r.reservation_number,' 홍길동 ')=first_hold;
  update reservations set hold_expires_at=now()+interval '2 hours' where id=r.id;
  assert report_bank_deposit(r.reservation_number,'홍길동')=now()+interval '2 hours','only the first report extends';

  begin
    perform confirm_bank_deposit(r.reservation_number,1,'a@b.c');raise exception 'wrong amount';
  exception when others then if sqlerrm<>'AMOUNT_MISMATCH' then raise; end if; end;
  perform confirm_bank_deposit(r.reservation_number,90000,'a@b.c');
  select * into r from reservations where id=r.id;
  assert r.status='confirmed' and r.payment_status='paid' and r.hold_expires_at is null;
  select * into p from payments where reservation_id=r.id;
  assert p.method='계좌이체' and p.amount=90000 and p.payment_key like 'bank\_%';
  begin
    perform confirm_bank_deposit(r.reservation_number,90000,'a@b.c');raise exception 'double confirm';
  exception when others then if sqlerrm<>'DEPOSIT_CLOSED' then raise; end if; end;

  -- A paid transfer that is cancelled with a refund waits for a manual transfer.
  begin
    perform cancel_bank_reservation(r.reservation_number,r.phone,false,0,0,'');raise exception 'refund lost';
  exception when others then if sqlerrm<>'PAYMENT_CHANGED' then raise; end if; end;
  r:=cancel_bank_reservation(r.reservation_number,r.phone,true,45000,50,'고객 취소');
  assert r.refund_transfer='needed' and r.refund_amount=45000;
  assert (select remaining_seats=9 from tours where id=t);
  perform complete_bank_refund(r.reservation_number,'a@b.c');
  select refund_transfer into k from reservations where id=r.id; assert k='done';
  begin
    perform complete_bank_refund(r.reservation_number,'a@b.c');raise exception 'double refund';
  exception when others then if sqlerrm<>'REFUND_STALE' then raise; end if; end;
  assert (select count(*)=2 from admin_action_logs where reservation_number=r.reservation_number);

  -- Nothing to send back: unpaid cancellation and a zero refund.
  r:=create_reservation(t,'미입금','01000000003',1,'부평','');
  r:=cancel_reservation_with_refund(r.reservation_number,r.phone,0,0,'');
  assert r.refund_transfer is null;
  r:=create_reservation(t,'무환불','01000000004',1,'부평','');
  perform confirm_bank_deposit(r.reservation_number,45000,'a@b.c');
  r:=cancel_reservation_with_refund(r.reservation_number,r.phone,0,0,'당일');
  assert r.refund_transfer is null;

  -- The deadline never passes 23:59 (KST) on the day before departure.
  update tours set depart_date=tomorrow where id=t;
  r:=create_reservation(t,'전날','01000000005',1,'부평','');
  assert r.hold_expires_at=(tomorrow::timestamp at time zone 'Asia/Seoul')-interval '1 minute';
  update reservations set hold_expires_at=now()-interval '1 second' where id=r.id;
  begin
    perform report_bank_deposit(r.reservation_number,'늦음');raise exception 'late report';
  exception when others then if sqlerrm<>'DEPOSIT_CLOSED' then raise; end if; end;
end $$;
rollback;
