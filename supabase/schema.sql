-- 섬꾸 Supabase 테이블 만들기
-- 사용법: Supabase 대시보드 > SQL Editor > New query 에 이 파일 전체를 붙여넣고 Run

-- 1) 기억 테이블
create table if not exists public.memories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 40),
  note        text not null default '' check (char_length(note) <= 500),
  photo_path  text not null,                       -- Storage 안의 사진 경로 (user_id/파일명)
  blueprint   jsonb not null,                      -- 건물 설계도 JSON (종류·지붕·층수·색·이름)
  is_demo     boolean not null default false,      -- 데모 건물이면 true
  slot        smallint check (slot between 0 and 24), -- 섬 칸 번호 (5x5=25칸). 비어 있으면 아직 설치 전
  created_at  timestamptz not null default now()
);

-- 한 사람이 같은 칸에 건물 두 개를 놓지 못하게
create unique index if not exists memories_user_slot_uniq
  on public.memories (user_id, slot) where slot is not null;

create index if not exists memories_user_created_idx
  on public.memories (user_id, created_at desc);

-- 2) 행 단위 보안(RLS): 내 기억만 읽고 쓰기
alter table public.memories enable row level security;

drop policy if exists "memories_select_own" on public.memories;
drop policy if exists "memories_insert_own" on public.memories;
drop policy if exists "memories_update_own" on public.memories;
drop policy if exists "memories_delete_own" on public.memories;

create policy "memories_select_own" on public.memories
  for select to authenticated using (user_id = auth.uid());
create policy "memories_insert_own" on public.memories
  for insert to authenticated with check (user_id = auth.uid());
create policy "memories_update_own" on public.memories
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "memories_delete_own" on public.memories
  for delete to authenticated using (user_id = auth.uid());

-- 2-1) 로그인한 사용자만 이 테이블을 쓸 수 있게 허락 (Data API 접근 권한)
--      새 Supabase 프로젝트는 이 허락이 자동으로 주어지지 않아서 꼭 필요해요.
--      실제로 어떤 행을 볼 수 있는지는 위의 RLS 정책이 다시 걸러 줘요.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.memories to authenticated;

-- 3) 사진 저장소(Storage): 비공개 버킷, 내 폴더만 접근
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "photos_select_own" on storage.objects;
drop policy if exists "photos_insert_own" on storage.objects;
drop policy if exists "photos_delete_own" on storage.objects;

create policy "photos_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
