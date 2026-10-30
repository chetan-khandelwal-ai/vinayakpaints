-- Roles
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- Owner 2-step sessions (server-only)
create table public.owner_sessions (
  session_id uuid primary key,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
grant all on public.owner_sessions to service_role;
alter table public.owner_sessions enable row level security;

create table public.phone_verifications (
  id uuid primary key default gen_random_uuid(),
  nonce_hash text not null unique,
  phone text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
grant all on public.phone_verifications to service_role;
alter table public.phone_verifications enable row level security;

create table public.otp_rate_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  key text not null,
  created_at timestamptz not null default now()
);
create index otp_rate_events_idx on public.otp_rate_events (kind, key, created_at);
grant all on public.otp_rate_events to service_role;
alter table public.otp_rate_events enable row level security;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.owner_sessions os on os.user_id = ur.user_id
    where ur.user_id = auth.uid()
      and ur.role = 'admin'
      and os.session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      and os.expires_at > now()
  )
$$;
grant execute on function public.is_owner() to anon, authenticated;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

-- Catalogue
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  parent_id uuid references public.categories(id) on delete cascade,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  logo_url text,
  created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  brand_id uuid references public.brands(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  description text,
  specifications jsonb not null default '[]'::jsonb,
  variants text[] not null default '{}',
  availability text not null default 'in_stock',
  images text[] not null default '{}',
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text,
  cta_label text,
  cta_link text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text,
  valid_till date,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.shop_settings (
  id int primary key default 1 check (id = 1),
  shop_name text not null,
  owner_name text not null,
  address text not null,
  phone text not null,
  whatsapp text not null,
  email text not null,
  maps_url text not null,
  opening_time text not null default '08:00',
  closing_time text not null default '20:00',
  hours_note text,
  holidays text,
  hero_tagline text,
  intro_text text,
  about_history text,
  about_owner text,
  specialities text[] not null default '{}',
  commitment text,
  shop_photos text[] not null default '{}',
  instagram_url text,
  facebook_url text,
  updated_at timestamptz not null default now()
);
create trigger shop_settings_touch before update on public.shop_settings for each row execute function public.touch_updated_at();

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  message text not null,
  product_name text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- Grants
grant select on public.categories, public.brands, public.products, public.banners, public.offers, public.shop_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.brands, public.products, public.banners, public.offers to authenticated;
grant update on public.shop_settings to authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select, update, delete on public.enquiries to authenticated;
grant all on public.categories, public.brands, public.products, public.banners, public.offers, public.shop_settings, public.enquiries to service_role;

alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.banners enable row level security;
alter table public.offers enable row level security;
alter table public.shop_settings enable row level security;
alter table public.enquiries enable row level security;

create policy "Public read categories" on public.categories for select to anon, authenticated using (true);
create policy "Owner insert categories" on public.categories for insert to authenticated with check (public.is_owner());
create policy "Owner update categories" on public.categories for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "Owner delete categories" on public.categories for delete to authenticated using (public.is_owner());

create policy "Public read brands" on public.brands for select to anon, authenticated using (true);
create policy "Owner insert brands" on public.brands for insert to authenticated with check (public.is_owner());
create policy "Owner update brands" on public.brands for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "Owner delete brands" on public.brands for delete to authenticated using (public.is_owner());

create policy "Public read products" on public.products for select to anon, authenticated using (true);
create policy "Owner insert products" on public.products for insert to authenticated with check (public.is_owner());
create policy "Owner update products" on public.products for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "Owner delete products" on public.products for delete to authenticated using (public.is_owner());

create policy "Public read active banners" on public.banners for select to anon, authenticated using (is_active or public.is_owner());
create policy "Owner insert banners" on public.banners for insert to authenticated with check (public.is_owner());
create policy "Owner update banners" on public.banners for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "Owner delete banners" on public.banners for delete to authenticated using (public.is_owner());

create policy "Public read active offers" on public.offers for select to anon, authenticated using (is_active or public.is_owner());
create policy "Owner insert offers" on public.offers for insert to authenticated with check (public.is_owner());
create policy "Owner update offers" on public.offers for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "Owner delete offers" on public.offers for delete to authenticated using (public.is_owner());

create policy "Public read shop settings" on public.shop_settings for select to anon, authenticated using (true);
create policy "Owner update shop settings" on public.shop_settings for update to authenticated using (public.is_owner()) with check (public.is_owner());

create policy "Anyone can send enquiry" on public.enquiries for insert to anon, authenticated
  with check (status = 'new' and char_length(name) between 1 and 100 and char_length(phone) between 6 and 20 and char_length(message) between 1 and 2000);
create policy "Owner read enquiries" on public.enquiries for select to authenticated using (public.is_owner());
create policy "Owner update enquiries" on public.enquiries for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "Owner delete enquiries" on public.enquiries for delete to authenticated using (public.is_owner());

-- Seed data
insert into public.shop_settings (id, shop_name, owner_name, address, phone, whatsapp, email, maps_url, opening_time, closing_time, hours_note, holidays, hero_tagline, intro_text, about_history, about_owner, specialities, commitment)
values (1, 'Vinayak Paints & Hardware', 'Nemi Chand Gupta',
 'Jaipur Road, Pratapgarh, Near New SBI Bank, Alwar, Rajasthan, India - 301027',
 '9001455177', '9001455177', 'nemirawat@gmail.com', 'https://maps.app.goo.gl/nnPiMrfKrZfgELKw6',
 '08:00', '20:00', 'Roz subah 8 baje se shaam 8 baje tak', 'Har Amavasya aur Purnima ko dukaan band rehti hai',
 'Paint, Polish, Hardware aur Sanitary — sab kuch ek hi chhat ke neeche.',
 'Vinayak Paints & Hardware mein aapko ghar, dukaan aur project ke liye paint, polish, hardware aur sanitary ka saamaan milta hai. Product ki jaankari aur rate ke liye humein seedha WhatsApp ya call karein.',
 'Yahan dukaan ka itihaas likhein — owner dashboard ke "Shop Info" section se is text ko badla ja sakta hai.',
 'Nemi Chand Gupta Vinayak Paints & Hardware ke owner hain. Owner dashboard se apna parichay yahan update karein.',
 array['Paint','Polish','Hardware','Sanitary'],
 'Har customer aur painter ko sahi product, sahi salah aur imaandaar service dena humari zimmedari hai.');

insert into public.categories (name, slug, description, image_url, sort_order) values
 ('Paint', 'paint', 'Interior, exterior, enamel aur primer — har deewar ke liye rang.', '/images/cat-paint.jpg', 1),
 ('Polish', 'polish', 'Wood polish, PU, melamine aur finishing products.', '/images/cat-polish.jpg', 2),
 ('Hardware', 'hardware', 'Hinges, locks, handles, tools aur fittings.', '/images/cat-hardware.jpg', 3),
 ('Sanitary', 'sanitary', 'Taps, faucets, showers aur bathroom fittings.', '/images/cat-sanitary.jpg', 4);

insert into public.banners (title, subtitle, image_url, cta_label, cta_link, sort_order) values
 ('Rangon ki duniya, ek hi dukaan mein', 'Paint, Polish, Hardware aur Sanitary — Pratapgarh, Alwar', '/images/hero-shop.jpg', 'Products Dekhein', '/products', 1);

insert into public.products (name, slug, category_id, description, specifications, variants, availability, images, is_featured)
select v.name, v.slug, c.id, v.description, v.specs::jsonb, v.variants, 'in_stock', v.images, true
from (values
 ('Interior Emulsion Paint', 'interior-emulsion-paint', 'paint', 'Ghar ki andar ki deewaron ke liye smooth finish wala emulsion. (Sample product — dashboard se update karein)', '[{"label":"Finish","value":"Matt / Satin"},{"label":"Use","value":"Interior walls"}]', array['1 L','4 L','10 L','20 L'], array['/images/cat-paint.jpg']),
 ('Exterior Weatherproof Emulsion', 'exterior-weatherproof-emulsion', 'paint', 'Baahar ki deewaron ke liye dhoop aur baarish se suraksha. (Sample product — dashboard se update karein)', '[{"label":"Use","value":"Exterior walls"}]', array['4 L','10 L','20 L'], array['/images/cat-paint.jpg']),
 ('PU Wood Polish', 'pu-wood-polish', 'polish', 'Furniture aur darwazon ke liye glossy, tikau finish. (Sample product — dashboard se update karein)', '[{"label":"Finish","value":"Gloss / Matt"}]', array['1 L','4 L'], array['/images/cat-polish.jpg']),
 ('Melamine Polish', 'melamine-polish', 'polish', 'Lakdi ke kaam ke liye clear melamine finish. (Sample product — dashboard se update karein)', '[{"label":"Use","value":"Wood furniture"}]', array['1 L','4 L'], array['/images/cat-polish.jpg']),
 ('Door Hinges', 'door-hinges', 'hardware', 'Darwaze aur almirah ke liye mazboot steel hinges. (Sample product — dashboard se update karein)', '[{"label":"Material","value":"Stainless Steel"}]', array['3 inch','4 inch','5 inch'], array['/images/cat-hardware.jpg']),
 ('Tower Bolt', 'tower-bolt', 'hardware', 'Darwaze aur khidki ke liye tower bolt. (Sample product — dashboard se update karein)', '[{"label":"Material","value":"Steel / Brass"}]', array['4 inch','6 inch','8 inch'], array['/images/cat-hardware.jpg']),
 ('Wall Mixer Tap', 'wall-mixer-tap', 'sanitary', 'Bathroom ke liye hot-cold wall mixer. (Sample product — dashboard se update karein)', '[{"label":"Finish","value":"Chrome"}]', array['Standard'], array['/images/cat-sanitary.jpg']),
 ('Health Faucet', 'health-faucet', 'sanitary', 'Hose aur holder ke saath health faucet set. (Sample product — dashboard se update karein)', '[{"label":"Finish","value":"Chrome"}]', array['With 1 m hose','With 1.5 m hose'], array['/images/cat-sanitary.jpg'])
) as v(name, slug, cat, description, specs, variants, images)
join public.categories c on c.slug = v.cat;

-- Storage policies (bucket created separately)
create policy "Public read product images" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
create policy "Owner upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.is_owner());
create policy "Owner update product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and public.is_owner());
create policy "Owner delete product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.is_owner());