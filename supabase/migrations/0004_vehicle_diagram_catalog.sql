-- ZOL WIRE: reviewed, rights-cleared vehicle diagram catalog
create table if not exists public.vehicle_diagrams (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 make text not null,
 model text not null,
 year integer not null check(year between 1950 and 2100),
 engine text,
 market text,
 system_name text not null,
 component_name text,
 description text,
 diagram_path text not null unique,
 source_title text not null,
 source_reference text,
 rights_status text not null check(rights_status in ('original','licensed','permission_granted','public_domain','unknown')),
 review_status text not null default 'pending' check(review_status in ('pending','reviewing','approved','rejected','needs_info')),
 confidence text not null default 'unverified' check(confidence in ('unverified','partial','verified')),
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 constraint approved_diagram_must_be_cleared check (
   review_status <> 'approved' or (rights_status in ('original','licensed','permission_granted','public_domain') and confidence='verified')
 )
);
create index if not exists vehicle_diagrams_exact_lookup_idx
 on public.vehicle_diagrams(make,model,year,system_name,engine,market)
 where review_status='approved';
alter table public.vehicle_diagrams enable row level security;
drop policy if exists "public read approved cleared diagrams" on public.vehicle_diagrams;
create policy "public read approved cleared diagrams" on public.vehicle_diagrams
 for select using (review_status='approved' and rights_status in ('original','licensed','permission_granted','public_domain'));
drop policy if exists "admins manage vehicle diagrams" on public.vehicle_diagrams;
create policy "admins manage vehicle diagrams" on public.vehicle_diagrams
 for all to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin')
 with check ((auth.jwt()->'app_metadata'->>'role')='admin');

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('vehicle-diagrams','vehicle-diagrams',false,12582912,array['image/svg+xml','image/png','image/jpeg','application/pdf'])
on conflict(id) do update set public=false;

drop policy if exists "read approved diagram files" on storage.objects;
create policy "read approved diagram files" on storage.objects
 for select to anon, authenticated
 using (
  bucket_id='vehicle-diagrams' and exists(
   select 1 from public.vehicle_diagrams d
   where d.diagram_path=name
     and d.review_status='approved'
     and d.rights_status in ('original','licensed','permission_granted','public_domain')
  )
 );
drop policy if exists "admins upload diagram files" on storage.objects;
create policy "admins upload diagram files" on storage.objects
 for insert to authenticated
 with check (bucket_id='vehicle-diagrams' and (auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "admins update diagram files" on storage.objects;
create policy "admins update diagram files" on storage.objects
 for update to authenticated
 using (bucket_id='vehicle-diagrams' and (auth.jwt()->'app_metadata'->>'role')='admin')
 with check (bucket_id='vehicle-diagrams' and (auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "admins delete diagram files" on storage.objects;
create policy "admins delete diagram files" on storage.objects
 for delete to authenticated
 using (bucket_id='vehicle-diagrams' and (auth.jwt()->'app_metadata'->>'role')='admin');
