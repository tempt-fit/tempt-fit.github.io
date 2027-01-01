-- TEMPT PT: 상품을 회원권(횟수제·기간제)과 대여권으로 나누기, 대여권 연결, 매출 인정. supabase/schema.sql의 바뀐 부분만. 다시 실행해도 안전
begin;
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'product_categories' and column_name = 'kind') then
    alter table public.product_categories add column kind text not null default 'pass' check (kind in ('pass', 'rental'));
    drop index if exists public.product_categories_name_idx;
    perform set_config('app.seed_rental', '1', false);
  end if;
end $$;
create unique index if not exists product_categories_name_idx on public.product_categories(center_id, kind, lower(trim(name)));
create or replace function public.seed_rental_cats(c uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.product_categories (id, center_id, name, kind)
    select 'r' || left(md5(c::text || x.n), 12), c, x.n, 'rental' from (values ('운동복', 1), ('락커', 2), ('대여 용품', 3)) x(n, o) order by x.o on conflict do nothing;
$$;
revoke all on function public.seed_rental_cats(uuid) from public, anon, authenticated;
do $$ begin
  if coalesce(current_setting('app.seed_rental', true), '') = '1' then perform public.seed_rental_cats(id) from public.centers; perform set_config('app.seed_rental', '', false); end if;
end $$;
create or replace function public.center_rental_cats() returns trigger
language plpgsql security definer set search_path = public as $$ begin perform public.seed_rental_cats(new.id); return null; end $$;
revoke all on function public.center_rental_cats() from public, anon, authenticated;
drop trigger if exists centers_rental_cats on public.centers;
create trigger centers_rental_cats after insert on public.centers for each row execute function public.center_rental_cats();
-- 상품 종류. 횟수제만 total이 있음. 예전 상품은 모두 횟수제
alter table public.products add column if not exists kind text not null default 'count' check (kind in ('count', 'period', 'rental'));
alter table public.products alter column total drop not null;
alter table public.products drop constraint if exists products_kind_total;
alter table public.products add constraint products_kind_total check ((kind = 'count') = (total is not null));
alter table public.products add column if not exists bookable boolean not null default false;      -- 기간제만: 수업 예약에 쓰기 (횟수 차감 없음)
alter table public.products add column if not exists counts_sales boolean not null default true;  -- 매출 인정: 켜진 상품의 판매 금액만 강사 판매 금액(인센티브)에 넣음
alter table public.products add column if not exists rentals jsonb not null default '[]'::jsonb;    -- 회원권에 연결한 대여권 [{id, own}]. own = 대여권에 적힌 기간을 씀, 아니면 회원권과 같은 기간
-- 판 때의 상품 종류·수업 예약·매출 인정을 그대로 남김(상품을 고치거나 지워도 안 바뀜). 앱에서 직접 못 적고 package_product가 채움
alter table public.packages add column if not exists kind text not null default 'count' check (kind in ('count', 'period', 'rental'));
alter table public.packages alter column total drop not null;
alter table public.packages drop constraint if exists packages_kind_total;
alter table public.packages add constraint packages_kind_total check ((kind = 'count') = (total is not null));
alter table public.packages add column if not exists bookable boolean not null default false;
alter table public.packages add column if not exists counts_sales boolean not null default true;
-- 회원권에 포함된 대여권: 어느 회원권의 것인지. 회원권을 지우면 같이 지워지고, bundle_same이면 회원권 기간을 따라감(package_bundle)
alter table public.packages add column if not exists bundle_id text references public.packages(id) on delete cascade;
alter table public.packages add column if not exists bundle_same boolean not null default false;
create index if not exists packages_bundle_idx on public.packages(bundle_id);
create or replace function public.product_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.name := trim(new.name);
  if tg_op = 'INSERT' then new.created_at := clock_timestamp(); else new.id := old.id; new.center_id := old.center_id; new.created_at := old.created_at; end if;
  if tg_table_name = 'products' then
    if tg_op = 'UPDATE' and new.kind <> old.kind and exists (select 1 from public.packages where product_id = old.id) then raise exception 'sold_kind'; end if;
    if new.kind = 'count' then
      new.valid_days := coalesce(new.valid_days, least(3650, new.total * new.per_days));
      new.per_days := greatest(1, least(365, round(new.valid_days::numeric / new.total)));
    else
      new.total := null; new.per_days := 7; new.valid_days := coalesce(new.valid_days, 30);
      if new.kind = 'rental' or new.share = 'session' then new.share := ''; new.share_count := null; end if;
    end if;
    if new.kind <> 'period' then new.bookable := false; end if;
    if new.category_id is not null and not exists (select 1 from public.product_categories c where c.id = new.category_id and c.center_id = new.center_id and (c.kind = 'rental') = (new.kind = 'rental')) then raise exception 'bad_category'; end if;
    -- 연결한 대여권: 같은 센터의 대여권만, 한 번씩
    new.rentals := case when new.kind = 'rental' or jsonb_typeof(new.rentals) is distinct from 'array' then '[]'::jsonb else
      coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'own', x.own) order by x.o) from (select e->>'id' as id, bool_or(coalesce(e->>'own', '') = 'true') as own, min(o) as o from jsonb_array_elements(new.rentals) with ordinality a(e, o) group by 1) x
        join public.products g on g.id = x.id and g.center_id = new.center_id and g.kind = 'rental'), '[]'::jsonb) end;
  elsif tg_op = 'UPDATE' then new.kind := old.kind;
  end if;
  return new;
end $$;
create or replace function public.package_product() returns trigger
language plpgsql security definer set search_path = public as $$
declare p public.products; b public.packages;
begin
  if tg_op = 'UPDATE' then
    if coalesce(current_setting('app.admin', true), '') <> '1' then new.product_name := old.product_name; end if;
    if new.product_id is not null then new.product_id := old.product_id; end if;  -- 상품이 지워질 때 비는 것만 허용
    new.kind := old.kind; new.bookable := old.bookable; new.counts_sales := old.counts_sales; new.bundle_id := old.bundle_id; new.bundle_same := old.bundle_same;
    if new.kind <> 'count' then new.total := null; end if;
    if new.bundle_id is not null then new.price := 0; end if;
    return new;
  end if;
  new.product_name := ''; new.kind := 'count'; new.bookable := false; new.counts_sales := true;
  if new.product_id is null then new.bundle_id := null; new.bundle_same := false; return new; end if;
  select * into p from public.products where id = new.product_id;
  if p.id is null or (auth.uid() is not null and not public.is_center_staff(p.center_id))
    or not exists (select 1 from public.center_members c where c.center_id = p.center_id and c.member_id = new.member_id) then raise exception 'bad_product'; end if;
  new.product_name := p.name; new.kind := p.kind; new.bookable := p.bookable; new.counts_sales := p.counts_sales;
  if new.kind <> 'count' then new.total := null; new.per_days := 7; end if;
  if new.kind <> 'rental' then new.bundle_id := null; end if;
  if new.bundle_id is null then new.bundle_same := false; return new; end if;
  -- 포함된 대여권: 같은 회원의 회원권에만, 금액은 회원권에 들어 있음
  select * into b from public.packages where id = new.bundle_id;
  if b.id is null or b.member_id <> new.member_id or b.kind = 'rental' or b.trainer_id <> new.trainer_id then raise exception 'bad_product'; end if;
  new.price := 0; new.counts_sales := false; new.bundle_same := coalesce(new.bundle_same, false);
  if new.bundle_same then new.starts_on := b.starts_on; new.expires_on := b.expires_on; end if;
  return new;
end $$;
drop trigger if exists packages_product on public.packages;
create trigger packages_product before insert or update on public.packages for each row execute function public.package_product();
-- 회원권 기간을 고치면 같은 기간으로 연결한 대여권도 같이
create or replace function public.package_bundle() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.packages set starts_on = new.starts_on, expires_on = new.expires_on where bundle_id = new.id and bundle_same;
  return null;
end $$;
revoke all on function public.package_bundle() from public, anon, authenticated;
drop trigger if exists packages_bundle on public.packages;
create trigger packages_bundle after update of starts_on, expires_on on public.packages for each row when (new.kind <> 'rental' and (new.starts_on, new.expires_on) is distinct from (old.starts_on, old.expires_on)) execute function public.package_bundle();

create or replace function public.pkg_fits(p public.packages, tid uuid, mid text) returns boolean
language sql stable security definer set search_path = public as $$
  select p.member_id = mid and (p.kind = 'count' or p.bookable) and (p.trainer_id = tid or public.teach_in(mid, tid, p.center_id));
$$;
create or replace function public.pkg_room(p public.packages, at timestamptz, skip text) returns boolean
language sql stable security definer set search_path = public as $$
  select (at at time zone 'Asia/Seoul')::date <= p.expires_on
    and case when p.kind <> 'count' then (at at time zone 'Asia/Seoul')::date >= p.starts_on else p.total > (select count(*) from public.schedules s where s.package_id = p.id and s.kind = 'lesson' and s.status <> 'canceled' and s.id is distinct from skip) end;
$$;
create or replace function public.pick_package(tid uuid, mid text, at timestamptz, skip text default null) returns text
language sql stable security definer set search_path = public as $$
  select p.id from public.packages p where p.member_id = mid and public.pkg_fits(p, tid, mid)
  order by public.pkg_room(p, at, skip) desc, (p.kind = 'count') desc, (p.trainer_id = tid) desc,
    case when public.pkg_room(p, at, skip) then p.starts_on end, case when public.pkg_room(p, at, skip) then p.created_at end, p.created_at desc limit 1;
$$;
create or replace function public.pay_calc(c uuid, tid uuid, ym text, all_month boolean) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare cfg jsonb := public.pay_cfg(c, tid); k jsonb := coalesce(cfg, public.pay_clean('{}')); ls jsonb; cnt int; fee numeric; sales numeric; noprice int; inc numeric := 0; gross numeric; tax numeric := 0;
begin
  with l as (
    select s.starts_at, s.status, case when g.share = 'lesson' then g.share_count else 1 end as sz, p.id is not null and concat_ws(' ', p.product_name, g.name, pc.name) like '%체험%' as tr
    from public.schedules s left join public.packages p on p.id = s.package_id left join public.products g on g.id = p.product_id left join public.product_categories pc on pc.id = g.category_id
    where s.trainer_id = tid and s.kind = 'lesson' and s.status <> 'canceled' and to_char(s.starts_at at time zone 'Asia/Seoul', 'YYYY-MM') = ym
      and (all_month or s.starts_at + s.minutes * interval '1 minute' <= now())
      and exists (select 1 from public.center_members m where m.center_id = c and m.member_id = s.member_id)
  ), slot as (
    select count(*) filter (where (k->>'absent')::boolean or status <> 'noshow') as came, greatest(count(*), max(sz)) as size, bool_or(tr) as tr from l group by starts_at
  ), priced as (
    select case when size > 3 then coalesce('그룹 ' || (g.v->>'from') || '~' || (g.v->>'to') || '명', '그룹 (금액 없는 인원)') when tr then '체험 1:' || size else '수업 1:' || size end as label,
      case when size > 3 then coalesce((g.v->>'pay')::numeric, 0) when tr then (k#>>array['trial', size::text])::numeric else (k#>>array['priv', size::text])::numeric end as pay
    from slot left join lateral (select v from jsonb_array_elements(k->'group') v where size > 3 and came between (v->>'from')::numeric and (v->>'to')::numeric limit 1) g on true
    where came > 0
  ), r as (select label, pay, count(*) as n from priced group by label, pay)
  select coalesce(jsonb_agg(jsonb_build_object('label', label, 'pay', pay, 'n', n) order by label), '[]'::jsonb), coalesce(sum(n), 0), coalesce(sum(n * pay), 0) into ls, cnt, fee from r;
  select coalesce(sum(p.price), 0), count(*) filter (where p.price is null) into sales, noprice
    from public.packages p left join public.products g on g.id = p.product_id
    where p.trainer_id = tid and p.sold_on is null and p.counts_sales and to_char(p.created_at at time zone 'Asia/Seoul', 'YYYY-MM') = ym
      and exists (select 1 from public.center_members m where m.center_id = c and m.member_id = p.member_id)
      and (k#>>'{inc,on}' = 'all' or (g.share is not distinct from 'lesson' and g.share_count > 3) = (k#>>'{inc,on}' = 'group'));
  if k#>>'{inc,how}' <> '' and sales > (k#>>'{inc,min}')::numeric then
    inc := case when k#>>'{inc,unit}' = 'won' then (k#>>'{inc,val}')::numeric
      else floor((case when k#>>'{inc,how}' = 'over' then sales - (k#>>'{inc,min}')::numeric else sales end) * (k#>>'{inc,val}')::numeric / 100) end;
  end if;
  gross := (k->>'base')::numeric + fee + inc;
  if (k#>>'{tax,on}')::boolean then tax := floor(gross * (k#>>'{tax,rate}')::numeric / 100); end if;
  return jsonb_build_object('set', cfg is not null, 'c', k, 'lessons', ls, 'count', cnt, 'sales', sales, 'noPrice', noprice, 'inc', inc, 'gross', gross, 'tax', tax, 'net', gross - tax);
end $$;
create or replace function public.package_contract() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.contract_on := exists (select 1 from public.contract_forms f where f.center_id = new.center_id and f.active) and not exists (select 1 from public.products g where g.id = new.product_id and g.kind = 'rental');   -- 대여권은 계약서를 따로 받지 않음
  elsif new.kind = 'rental' then new.contract_on := false;
  elsif new.contract_on and not old.contract_on and not exists (select 1 from public.contract_forms f where f.center_id = new.center_id) then raise exception 'no_contract_form'; end if;
  return new;
end $$;
create or replace function public.contract_doc(pid text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('center', f.info || jsonb_build_object('center', c.name), 'body', f.body,
    'member', jsonb_build_object('name', m.name, 'phone', coalesce(m.data->>'phone', '')),
    'product', jsonb_build_object('name', coalesce(nullif(p.product_name, ''), p.total || '회 수업'), 'total', p.total, 'firstTotal', p.first_total, 'startsOn', p.starts_on, 'expiresOn', p.expires_on, 'price', p.price,
      'share', coalesce(g.share, ''), 'shareN', g.share_count) || case when p.kind = 'period' then '{"kind": "period"}'::jsonb else '{}' end
      || coalesce((select jsonb_build_object('rentals', jsonb_agg(jsonb_build_object('name', r.product_name, 'startsOn', r.starts_on, 'expiresOn', r.expires_on) order by r.product_name, r.id)) from public.packages r where r.bundle_id = p.id having count(*) > 0), '{}'), 'soldOn', coalesce(p.sold_on, (p.created_at at time zone 'Asia/Seoul')::date)) || case when p.kind = 'count' then public.contract_terms(f.rules, p.total, p.first_total) else '{}' end   -- 취소·홀딩 기준은 횟수로 정하므로 횟수제만
  from public.packages p join public.contract_forms f on f.center_id = p.center_id join public.centers c on c.id = p.center_id join public.members m on m.id = p.member_id left join public.products g on g.id = p.product_id
  where p.id = pid;
$$;
commit;
select (select count(*) from public.members) 회원, (select count(*) from public.packages) 보유상품, (select count(*) from public.packages where kind <> 'count') 횟수제아님, (select count(*) from public.products) 상품, (select count(*) from public.schedules) 일정, (select count(*) from public.product_categories where kind = 'rental') 대여종류;
