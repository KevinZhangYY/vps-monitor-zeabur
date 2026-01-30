create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password text not null,
  name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger app_users_set_updated_at
before update on public.app_users
for each row
execute function public.set_updated_at();

create index if not exists vps_user_id_idx on public.vps(user_id);
create index if not exists metric_points_vps_id_ts_idx on public.metric_points(vps_id, ts desc);
create index if not exists install_tokens_vps_id_idx on public.install_tokens(vps_id);
