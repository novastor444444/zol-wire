-- ZOL WIRE: community connector photo intake and admin review

-- Contributors may submit only pending items; review decisions are admin-only.
drop policy if exists "users create own submissions" on public.community_submissions;
drop policy if exists "users create own pending submissions" on public.community_submissions;
create policy "users create own pending submissions" on public.community_submissions
 for insert to authenticated
 with check (auth.uid()=user_id and status='pending');

alter table public.community_submissions
 add column if not exists engine text,
 add column if not exists market text,
 add column if not exists component_name text,
 add column if not exists source_note text,
 add column if not exists front_image_path text,
 add column if not exists rear_image_path text;

drop policy if exists "admins read all community submissions" on public.community_submissions;
create policy "admins read all community submissions" on public.community_submissions
 for select to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin');

drop policy if exists "admins update community submissions" on public.community_submissions;
create policy "admins update community submissions" on public.community_submissions
 for update to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin')
 with check ((auth.jwt()->'app_metadata'->>'role')='admin');

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('community-submissions','community-submissions',false,8388608,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=8388608,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "contributors upload own connector photos" on storage.objects;
create policy "contributors upload own connector photos" on storage.objects
 for insert to authenticated
 with check (
  bucket_id='community-submissions'
  and (storage.foldername(name))[1]=auth.uid()::text
 );

drop policy if exists "contributors read own connector photos" on storage.objects;
create policy "contributors read own connector photos" on storage.objects
 for select to authenticated
 using (
  bucket_id='community-submissions'
  and (
   (storage.foldername(name))[1]=auth.uid()::text
   or (auth.jwt()->'app_metadata'->>'role')='admin'
  )
 );

drop policy if exists "contributors delete own pending connector photos" on storage.objects;
create policy "contributors delete own pending connector photos" on storage.objects
 for delete to authenticated
 using (
  bucket_id='community-submissions'
  and (storage.foldername(name))[1]=auth.uid()::text
  and not exists (
   select 1 from public.community_submissions s
   where s.front_image_path=name or s.rear_image_path=name
  )
 );
