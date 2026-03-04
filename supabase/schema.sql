-- ============================================================
-- バイクツーリングアプリ Supabase スキーマ
-- Supabase SQL Editor で実行してください
-- ============================================================

-- ----------------------------------------
-- profiles (Supabase Auth の users と 1:1)
-- ----------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------
-- spots (ツーリングスポット)
-- ----------------------------------------
create type public.spot_category as enum (
  'scenic_road',   -- 絶景ロード
  'rest_area',     -- 道の駅・SA・PA
  'food',          -- グルメ
  'camp',          -- キャンプ場
  'shrine_temple', -- 神社・寺
  'nature',        -- 自然・公園
  'other'          -- その他
);

create table if not exists public.spots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  category public.spot_category not null default 'other',
  latitude double precision not null,
  longitude double precision not null,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists spots_user_id_idx on public.spots(user_id);
create index if not exists spots_category_idx on public.spots(category);

-- ----------------------------------------
-- spot_images (スポット写真)
-- ----------------------------------------
create table if not exists public.spot_images (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.spots(id) on delete cascade,
  storage_url text not null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists spot_images_spot_id_idx on public.spot_images(spot_id);

-- ----------------------------------------
-- reviews (レビュー)
-- ----------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references public.spots(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(spot_id, user_id) -- 1スポットにつき1ユーザー1レビュー
);

create index if not exists reviews_spot_id_idx on public.reviews(spot_id);
create index if not exists reviews_user_id_idx on public.reviews(user_id);

-- ----------------------------------------
-- 平均レーティングを返すビュー
-- ----------------------------------------
create or replace view public.spots_with_stats as
  select
    s.*,
    p.username as author_username,
    p.display_name as author_display_name,
    p.avatar_url as author_avatar_url,
    coalesce(avg(r.rating)::numeric(3,1), 0) as avg_rating,
    count(r.id)::int as review_count,
    (
      select storage_url
      from public.spot_images si
      where si.spot_id = s.id and si.is_primary = true
      limit 1
    ) as primary_image_url
  from public.spots s
  join public.profiles p on p.id = s.user_id
  left join public.reviews r on r.spot_id = s.id
  group by s.id, p.username, p.display_name, p.avatar_url;

-- ----------------------------------------
-- RLS (Row Level Security) ポリシー
-- ----------------------------------------

-- profiles
alter table public.profiles enable row level security;

create policy "profiles: 誰でも閲覧可能"
  on public.profiles for select using (true);

create policy "profiles: 自分のみ更新可能"
  on public.profiles for update using (auth.uid() = id);

-- spots
alter table public.spots enable row level security;

create policy "spots: 誰でも閲覧可能"
  on public.spots for select using (true);

create policy "spots: 認証済みユーザーのみ投稿可能"
  on public.spots for insert with check (auth.uid() = user_id);

create policy "spots: 自分のスポットのみ更新可能"
  on public.spots for update using (auth.uid() = user_id);

create policy "spots: 自分のスポットのみ削除可能"
  on public.spots for delete using (auth.uid() = user_id);

-- spot_images
alter table public.spot_images enable row level security;

create policy "spot_images: 誰でも閲覧可能"
  on public.spot_images for select using (true);

create policy "spot_images: スポットオーナーのみ追加可能"
  on public.spot_images for insert with check (
    auth.uid() = (select user_id from public.spots where id = spot_id)
  );

create policy "spot_images: スポットオーナーのみ削除可能"
  on public.spot_images for delete using (
    auth.uid() = (select user_id from public.spots where id = spot_id)
  );

-- reviews
alter table public.reviews enable row level security;

create policy "reviews: 誰でも閲覧可能"
  on public.reviews for select using (true);

create policy "reviews: 認証済みユーザーのみ投稿可能"
  on public.reviews for insert with check (auth.uid() = user_id);

create policy "reviews: 自分のレビューのみ更新可能"
  on public.reviews for update using (auth.uid() = user_id);

create policy "reviews: 自分のレビューのみ削除可能"
  on public.reviews for delete using (auth.uid() = user_id);

-- ----------------------------------------
-- 新規ユーザー登録時に profiles を自動作成するトリガー
-- ----------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------
-- Storage バケット: spot-images
-- (Supabase Dashboard > Storage から作成するか、以下のSQLを実行)
-- ----------------------------------------
insert into storage.buckets (id, name, public)
values ('spot-images', 'spot-images', true)
on conflict (id) do nothing;

create policy "spot-images: 誰でも閲覧可能"
  on storage.objects for select
  using (bucket_id = 'spot-images');

create policy "spot-images: 認証済みユーザーのみアップロード可能"
  on storage.objects for insert
  with check (bucket_id = 'spot-images' and auth.role() = 'authenticated');

create policy "spot-images: 自分のファイルのみ削除可能"
  on storage.objects for delete
  using (bucket_id = 'spot-images' and auth.uid()::text = (storage.foldername(name))[1]);
