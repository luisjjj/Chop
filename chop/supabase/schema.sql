-- Chop Supabase schema — recipe-template model
create table profiles (
  id uuid primary key references auth.users(id),
  display_name text, sex text, age int, height_cm int, weight_kg numeric,
  activity numeric default 1.375, goal text default 'maintain',
  kcal_target int, protein_target int, carbs_target int, fat_target int,
  created_at timestamptz default now()
);
create table food_templates (
  id text primary key, name text not null, kcal int, protein int, carbs int, fat int, tag text,
  components jsonb not null, verified boolean default false, created_at timestamptz default now()
);
create table meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id), eaten_at date default current_date,
  name text, kcal int, protein int, carbs int, fat int, source text, meta jsonb,
  created_at timestamptz default now()
);
create table prep_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id), week_start date,
  days jsonb default '{}'::jsonb, -- { "2026-08-17": [ {template_id, kcal...} ] }
  created_at timestamptz default now(), unique(user_id, week_start)
);
create table chop_kits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id), name text, items jsonb, created_at timestamptz default now()
);
create table weight_logs (id uuid primary key default gen_random_uuid(), user_id uuid references profiles(id), logged_on date, weight_kg numeric);
create table water_logs (id uuid primary key default gen_random_uuid(), user_id uuid references profiles(id), logged_on date, glasses int default 0);

alter table profiles enable row level security;
alter table meal_logs enable row level security;
alter table prep_plans enable row level security;
alter table chop_kits enable row level security;

create policy "own profile" on profiles for all using (auth.uid()=id);
create policy "own meals" on meal_logs for all using (auth.uid()=user_id);
create policy "own prep" on prep_plans for all using (auth.uid()=user_id);
create policy "own kits" on chop_kits for all using (auth.uid()=user_id);
create policy "read templates" on food_templates for select using (true);
