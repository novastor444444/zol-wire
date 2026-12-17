alter table public.community_submissions add column if not exists image_paths jsonb not null default '[]'::jsonb;
drop trigger if exists vehicle_diagrams_assign_code on public.vehicle_diagrams;
create unique index if not exists vehicle_diagrams_connector_code_uidx on public.vehicle_diagrams (upper(connector_code));
