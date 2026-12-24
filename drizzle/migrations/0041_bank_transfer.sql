-- Bank transfer payments: account settings, manual deposit confirmation, manual
-- refund tracking and an admin audit log. Existing bookings stay on 'toss'.
create table public.payment_settings (
  id boolean primary key default true check(id),
  mode text not null default 'toss' check(mode in ('toss','bank_transfer')),
  bank_name text not null default '' check(length(bank_name)<=30),
  account_number text not null default '' check(length(account_number)<=40),
  account_holder text not null default '' check(length(account_holder)<=40),
  updated_at timestamptz not null default now(),
  -- Bookings must never wait for a deposit without an account to send it to.
  check(mode='toss' or (bank_name<>'' and account_number<>'' and account_holder<>''))
);
insert into public.payment_settings default values;

-- Production already has this table, created outside the migrations, with this exact shape.
create table if not exists public.admin_action_logs (
  id uuid primary key default gen_random_uuid(),
  admin_email text not null,
  action text not null,
  reservation_number text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_action_logs_created_idx on public.admin_action_logs(created_at desc);

alter table public.payment_settings enable row level security;
alter table public.admin_action_logs enable row level security;
revoke all on public.payment_settings, public.admin_action_logs from public, anon, authenticated;
grant select, insert, update on public.payment_settings to service_role;
grant select, insert on public.admin_action_logs to service_role;

alter table public.reservations
  add column payment_method text not null default 'toss' check(payment_method in ('toss','bank_transfer')),
  add column depositor_name text not null default '',
  add column deposit_reported_at timestamptz,
  add column refund_transfer text check(refund_transfer in ('needed','done')),
  add column refund_transferred_at timestamptz;
create index reservations_refund_transfer_idx on public.reservations(cancelled_at)
  where refund_transfer='needed';

-- A deposit is accepted for 24 hours, but never past 23:59 (KST) on the day before departure.
create function public.bank_deposit_deadline(p_depart date) returns timestamptz
language sql stable set search_path=public as $$
  select least(now()+interval '24 hours',
    p_depart::timestamp at time zone 'Asia/Seoul' - interval '1 minute')
$$;

-- Same as 0028 except that the payment method and the hold follow payment_settings.
CREATE OR REPLACE FUNCTION public.create_reservation(p_tour_id uuid, p_name text, p_phone text, p_headcount integer, p_boarding_point text, p_note text)
 RETURNS reservations
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_tour public.tours;
  v_number TEXT;
  v_res public.reservations;
  v_method TEXT;
BEGIN
  IF p_headcount IS NULL OR p_headcount < 1 OR p_headcount > 20 THEN
    RAISE EXCEPTION 'INVALID_HEADCOUNT';
  END IF;

  PERFORM public.expire_unpaid_reservations();

  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'TOUR_NOT_FOUND';
  END IF;
  -- 예약은 출발 전날 23:59(한국시간)까지만 받습니다.
  IF (now() AT TIME ZONE 'Asia/Seoul')::date >= v_tour.depart_date THEN
    RAISE EXCEPTION 'BOOKING_CLOSED';
  END IF;
  IF v_tour.status <> 'open' THEN
    RAISE EXCEPTION 'TOUR_NOT_OPEN';
  END IF;
  IF v_tour.remaining_seats < p_headcount THEN
    RAISE EXCEPTION 'NOT_ENOUGH_SEATS';
  END IF;

  v_number := public.generate_reservation_number();
  SELECT mode INTO v_method FROM public.payment_settings;
  v_method := coalesce(v_method, 'toss');

  UPDATE public.tours
     SET remaining_seats = remaining_seats - p_headcount,
         status = CASE WHEN remaining_seats - p_headcount = 0 THEN 'closed'::public.tour_status ELSE status END
   WHERE id = p_tour_id;

  INSERT INTO public.reservations (
    tour_id, reservation_number, customer_name, phone, headcount,
    boarding_point, note, total_price, status, payment_method, hold_expires_at
  ) VALUES (
    p_tour_id, v_number, p_name, p_phone, p_headcount,
    p_boarding_point, coalesce(p_note, ''), v_tour.price * p_headcount, 'pending', v_method,
    CASE WHEN v_method = 'bank_transfer' THEN public.bank_deposit_deadline(v_tour.depart_date)
         ELSE now() + interval '30 minutes' END
  ) RETURNING * INTO v_res;

  RETURN v_res;
END;
$function$;

-- The customer says the money was sent. The first report keeps the seat for up to 24 more
-- hours so that a deposit is not lost while an admin checks the bank account.
create function public.report_bank_deposit(p_reservation_number text, p_depositor text)
returns timestamptz language plpgsql security definer set search_path=public as $$
declare r reservations; d date;
begin
  select * into r from reservations where reservation_number=p_reservation_number for update;
  if not found then raise exception 'RESERVATION_NOT_FOUND'; end if;
  if r.payment_method<>'bank_transfer' or r.status<>'pending' or r.payment_status='paid'
     or r.hold_expires_at<now() then raise exception 'DEPOSIT_CLOSED'; end if;
  select depart_date into d from tours where id=r.tour_id;
  update reservations set depositor_name=left(trim(p_depositor),30),
    deposit_reported_at=coalesce(deposit_reported_at,now()),
    hold_expires_at=case when deposit_reported_at is null
      then greatest(hold_expires_at,bank_deposit_deadline(d)) else hold_expires_at end
    where id=r.id returning * into r;
  return r.hold_expires_at;
end $$;

-- Only an admin confirms a deposit. The amount seen on screen must still be the amount due.
create function public.confirm_bank_deposit(p_reservation_number text, p_amount int, p_admin text)
returns void language plpgsql security definer set search_path=public as $$
declare r reservations;
begin
  select * into r from reservations where reservation_number=p_reservation_number for update;
  if not found then raise exception 'RESERVATION_NOT_FOUND'; end if;
  if r.payment_method<>'bank_transfer' or r.status<>'pending' or r.payment_status='paid'
    then raise exception 'DEPOSIT_CLOSED'; end if;
  if exists(select 1 from tours where id=r.tour_id and status in ('cancelled','finished'))
    then raise exception 'TOUR_NOT_OPEN'; end if;
  perform mark_reservation_paid(r.reservation_number,'bank_'||gen_random_uuid(),
    r.reservation_number,p_amount,'계좌이체',now());
  insert into admin_action_logs(admin_email,action,reservation_number,detail)
    values(p_admin,'deposit_confirmed',r.reservation_number,jsonb_build_object('amount',p_amount));
end $$;

-- Every cancellation path (customer, admin, whole tour, group reconciliation) ends in this
-- status change, so the pending refund transfer is recorded here and cannot be forgotten.
create function public.flag_bank_refund() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.refund_amount>0 then new.refund_transfer:='needed'; end if;
  return new;
end $$;
create trigger reservations_flag_bank_refund before update of status on public.reservations
for each row when (new.status='cancelled' and old.status<>'cancelled'
  and old.payment_method='bank_transfer' and old.payment_status='paid')
execute function public.flag_bank_refund();

create function public.complete_bank_refund(p_reservation_number text, p_admin text)
returns void language plpgsql security definer set search_path=public as $$
declare r reservations;
begin
  update reservations set refund_transfer='done',refund_transferred_at=now()
    where reservation_number=p_reservation_number and refund_transfer='needed' returning * into r;
  if not found then raise exception 'REFUND_STALE'; end if;
  insert into admin_action_logs(admin_email,action,reservation_number,detail)
    values(p_admin,'refund_transferred',r.reservation_number,jsonb_build_object('amount',r.refund_amount));
end $$;

-- The refund was calculated from the payment state read earlier. If a deposit was confirmed
-- in between, stop instead of cancelling a paid booking without a refund.
create function public.cancel_bank_reservation(p_reservation_number text, p_phone text,
  p_expected_paid boolean, p_refund_amount int, p_refund_rate int, p_reason text)
returns reservations language plpgsql security definer set search_path=public as $$
declare r reservations;
begin
  select * into r from reservations where reservation_number=p_reservation_number
    and phone=normalize_phone(p_phone) for update;
  if not found or r.payment_method<>'bank_transfer' then raise exception 'RESERVATION_NOT_FOUND'; end if;
  if r.status<>'cancelled' and (r.payment_status='paid')<>p_expected_paid
    then raise exception 'PAYMENT_CHANGED'; end if;
  return cancel_reservation_with_refund(p_reservation_number,p_phone,p_refund_amount,p_refund_rate,p_reason);
end $$;

revoke all on function public.bank_deposit_deadline(date),public.report_bank_deposit(text,text),
  public.confirm_bank_deposit(text,int,text),public.flag_bank_refund(),
  public.cancel_bank_reservation(text,text,boolean,int,int,text),
  public.complete_bank_refund(text,text) from public,anon,authenticated;
grant execute on function public.bank_deposit_deadline(date),public.report_bank_deposit(text,text),
  public.confirm_bank_deposit(text,int,text),public.cancel_bank_reservation(text,text,boolean,int,int,text),
  public.complete_bank_refund(text,text) to service_role;
