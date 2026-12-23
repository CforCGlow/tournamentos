-- Additive. No change to existing production tournaments or tenant policies.
create table public.plan_offers (
  id uuid primary key default gen_random_uuid(),
  scope text not null check(scope in ('preview','production','local')),
  code text not null check(code ~ '^[A-Z0-9_-]{3,32}$'),
  plan text not null check(plan in ('all','single','monthly','yearly')),
  kind text not null check(kind in ('percent','fixed')),
  amount int not null check(amount between 1 and 99999999 and (kind <> 'percent' or amount < 100)),
  expires_on date, enabled boolean not null default true,
  created_at timestamptz not null default now(), unique(scope,code)
);
create table public.plan_orders (
  id uuid primary key default gen_random_uuid(),
  scope text not null check(scope in ('preview','production','local')),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  plan text not null check(plan in ('single','monthly','yearly')),
  price int not null check(price between 1 and 99999999),
  total int not null check(total between 1 and price),
  promo text, created_at timestamptz not null default now(),
  paid_at timestamptz, payment_ref text, valid_until timestamptz, tournament_id uuid,
  unique(scope,payment_ref),
  check((paid_at is null) = (payment_ref is null))
);
create index plan_order_lookup on public.plan_orders(scope,tenant_id,paid_at);
alter table public.plan_orders enable row level security;
alter table public.plan_offers enable row level security;
revoke all on public.plan_orders, public.plan_offers from public, anon, authenticated;
grant select,insert,update on public.plan_orders, public.plan_offers to service_role;

-- Called only after the merchant adapter verifies a settled payment.
create function public.settle_plan(p_scope text,p_order uuid,p_reference text,p_total int)
returns uuid language plpgsql set search_path='' as $$
declare o public.plan_orders; start_at timestamptz;
begin
  select * into strict o from public.plan_orders where id=p_order and scope=p_scope for update;
  if p_total is distinct from o.total or coalesce(length(trim(p_reference)),0)=0 then
    raise exception 'Payment mismatch';
  end if;
  if o.paid_at is not null then
    if o.payment_ref=p_reference then return o.id; end if;
    raise exception 'Order already settled';
  end if;
  perform 1 from public.tenants where id=o.tenant_id for update;
  select greatest(now(),max(valid_until)) into start_at from public.plan_orders
    where tenant_id=o.tenant_id and scope=p_scope and paid_at is not null;
  update public.plan_orders set paid_at=now(),payment_ref=p_reference,
    valid_until=case o.plan when 'monthly' then start_at+interval '1 month'
      when 'yearly' then start_at+interval '1 year' end where id=o.id;
  return o.id;
end $$;

-- Lock one purchase and consume its credit in the same transaction as creation.
create function public.create_paid_tournament(p_scope text,p_details jsonb)
returns uuid language plpgsql set search_path='' as $$
declare t public.tournaments; o public.plan_orders; created uuid;
begin
  t := jsonb_populate_record(null::public.tournaments,p_details);
  perform 1 from public.tenants where id=t.tenant_id and status in ('active','trial')
    and valid_until>now() for update;
  if not found then raise exception 'Workspace unavailable'; end if;
  select * into o from public.plan_orders where scope=p_scope and tenant_id=t.tenant_id
    and paid_at is not null and (valid_until>now() or (plan='single' and tournament_id is null))
    order by valid_until asc nulls last,paid_at limit 1 for update;
  if not found then raise exception 'Subscribe to a plan before creating a tournament.'; end if;
  insert into public.tournaments(tenant_id,name,slug,format,status,start_date,end_date,
    registration_fee,max_teams,min_squad_size,max_squad_size,points_per_win,points_per_draw,
    points_per_loss,yellow_cards_for_suspension,tiebreaker_order,rules_md,banner_url)
  values(t.tenant_id,t.name,t.slug,t.format,t.status,t.start_date,t.end_date,
    t.registration_fee,t.max_teams,t.min_squad_size,t.max_squad_size,t.points_per_win,
    t.points_per_draw,t.points_per_loss,t.yellow_cards_for_suspension,t.tiebreaker_order,
    t.rules_md,t.banner_url) returning id into created;
  if o.plan='single' then update public.plan_orders set tournament_id=created where id=o.id; end if;
  return created;
end $$;
revoke all on function public.settle_plan(text,uuid,text,int), public.create_paid_tournament(text,jsonb) from public,anon,authenticated;
grant execute on function public.settle_plan(text,uuid,text,int), public.create_paid_tournament(text,jsonb) to service_role;
