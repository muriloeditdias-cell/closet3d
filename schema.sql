-- Meu Closet 3D: rode este arquivo inteiro no SQL Editor do Supabase. Pode ser executado mais de uma vez.
-- Cada linha guarda a ficha completa em "data"; só a dona da conta lê ou altera as próprias linhas.

create table if not exists public.pieces (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  data jsonb not null,
  category text generated always as (data ->> 'category') stored,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table if not exists public.looks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.pieces enable row level security;
alter table public.looks enable row level security;
revoke all on public.pieces, public.looks from anon;
grant select, insert, update, delete on public.pieces, public.looks to authenticated;

drop policy if exists "pieces da dona" on public.pieces;
create policy "pieces da dona" on public.pieces for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "looks da dona" on public.looks;
create policy "looks da dona" on public.looks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Fotos: bucket privado, uma pasta por usuária (closet/<user_id>/<arquivo>)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('closet', 'closet', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "closet fotos da dona" on storage.objects;
create policy "closet fotos da dona" on storage.objects for all to authenticated
  using (bucket_id = 'closet' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'closet' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Contador diário da IA. Só a função use_ai mexe nele; ninguém consegue zerar a própria contagem pelo app.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  n int not null default 1,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

create or replace function public.use_ai(max_per_day int) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return false; end if;
  insert into public.ai_usage as u (user_id, day) values (auth.uid(), (now() at time zone 'America/Sao_Paulo')::date)
  on conflict (user_id, day) do update set n = u.n + 1 where u.n < max_per_day;
  return found;
end $$;
revoke all on function public.use_ai(int) from public, anon;
grant execute on function public.use_ai(int) to authenticated;
