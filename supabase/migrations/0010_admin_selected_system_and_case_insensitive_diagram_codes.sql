alter table public.community_submissions alter column system_name drop not null;
drop index if exists public.vehicle_diagrams_connector_code_uidx;
create unique index vehicle_diagrams_connector_code_uidx on public.vehicle_diagrams (upper(connector_code)) where connector_code is not null;