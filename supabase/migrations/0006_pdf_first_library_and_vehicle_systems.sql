-- ZOL WIRE: PDF-first catalog and editable vehicle electrical systems
create table if not exists public.vehicle_systems (
 id uuid primary key default gen_random_uuid(),
 name text not null unique,
 active boolean not null default true,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
alter table public.vehicle_systems enable row level security;
drop policy if exists "public read active vehicle systems" on public.vehicle_systems;
create policy "public read active vehicle systems" on public.vehicle_systems for select using(active);
drop policy if exists "admins manage vehicle systems" on public.vehicle_systems;
create policy "admins manage vehicle systems" on public.vehicle_systems for all to authenticated using((auth.jwt()->'app_metadata'->>'role')='admin') with check((auth.jwt()->'app_metadata'->>'role')='admin');
insert into public.vehicle_systems(name) values
('نظام كهرباء الهيكل Body Electrical'),('نظام كهرباء المحرك Engine Electrical'),('نظام الطاقة والتغذية والأرضي Power & Ground'),('نظام البطارية والشحن Battery & Charging'),('نظام بدء التشغيل Starting'),('نظام الإنارة والإشارات Lighting & Signals'),('نظام المحرك وحقن الوقود ECU/EFI'),('نظام التشغيل Starter'),('نظام الشحن والدينمو Charging'),('نظام الإشعال Ignition'),('نظام الوقود Fuel Pump'),('نظام التبريد والمراوح Cooling'),('نظام الإنارة Headlamps'),('الإشارات والانتظار Turn Signals'),('الفرامل ABS/EBD'),('الوسائد الهوائية SRS/Airbag'),('ناقل الحركة TCM/Transmission'),('مانع التشغيل Immobilizer'),('قفل الدركسون ESCL'),('التكييف HVAC'),('النوافذ الكهربائية Power Windows'),('الأبواب والأقفال Central Locking'),('المرايا الكهربائية Mirrors'),('المقاعد الكهربائية Seats'),('المساحات والغسيل Wipers'),('البوق Horn'),('الصوت والشاشة Audio/Infotainment'),('الشبكة CAN/LIN'),('نظام الشحن الذكي والبطارية'),('الفيوزات والريليهات Fuse/Relay'),('المقطورة والملحقات Trailer/Accessories')
on conflict(name) do nothing;
alter table public.community_submissions add column if not exists rights_grant_accepted boolean not null default false;
alter table public.vehicle_diagrams add column if not exists source_submission_id uuid references public.community_submissions(id) on delete set null;
create unique index if not exists vehicle_diagrams_source_submission_uidx on public.vehicle_diagrams(source_submission_id) where source_submission_id is not null;
update storage.buckets set file_size_limit=26214400,allowed_mime_types=array['application/pdf'] where id='vehicle-diagrams';
