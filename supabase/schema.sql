create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text,
 role text not null default 'customer' check (role in ('customer','admin')),
 created_at timestamptz not null default now()
);
create table public.rates (
 code text primary key,
 name_fa text not null,
 name_ar text not null default '',
 name_en text not null default '',
 buy_toman numeric(24,4) not null check (buy_toman >= 0),
 sell_toman numeric(24,4) not null check (sell_toman >= 0),
 active boolean not null default true,
 sort_order int not null default 0,
 updated_at timestamptz not null default now(),
 constraint active_rates_must_be_positive check (not active or (buy_toman > 0 and sell_toman > 0))
);
create table public.requests (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 request_type text not null check(request_type in ('buy','sell')),
 currency_code text not null references public.rates(code),
 amount numeric(24,4) not null check(amount > 0),
 contact_phone text not null,
 contact_method text not null check(contact_method in ('whatsapp','call')),
 status text not null default 'new' check(status in ('new','contacted','completed','cancelled')),
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.rates enable row level security;
alter table public.requests enable row level security;
create policy "profiles own read" on public.profiles for select to authenticated using (auth.uid()=id);
create policy "public read active rates" on public.rates for select using (active=true);
create policy "user read own requests" on public.requests for select to authenticated using (auth.uid()=user_id);
create policy "user create own requests" on public.requests for insert to authenticated with check (auth.uid()=user_id);
-- Admins can manage rates and all requests. Assign role='admin' to a trusted profile.
create policy "admin manage rates" on public.rates for all to authenticated
 using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'))
 with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "admin read all requests" on public.requests for select to authenticated
 using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "admin update requests" on public.requests for update to authenticated
 using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'))
 with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
-- Create profile automatically after a new auth signup.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=''
as $$ begin insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')); return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
-- Seed examples: replace these values with verified live rates before publishing.
insert into public.rates(code,name_fa,name_ar,name_en,buy_toman,sell_toman,active,sort_order) values
('USD','دلار آمریکا','الدولار الأمريكي','US Dollar',0,0,false,1),
('EUR','یورو','اليورو','Euro',0,0,false,2),
('IQD','دینار عراق','الدينار العراقي','Iraqi Dinar',0,0,false,3),
('AED','درهم امارات','الدرهم الإماراتي','UAE Dirham',0,0,false,4),
('KWD','دینار کویت','الدينار الكويتي','Kuwaiti Dinar',0,0,false,5),
('OMR','ریال عمان','الريال العماني','Omani Rial',0,0,false,6)
on conflict(code) do nothing;