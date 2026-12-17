alter table public.vehicle_diagrams alter column connector_code set not null;
revoke all on function public.zol_wire_next_connector_code() from public, anon, authenticated;
revoke all on function public.zol_wire_assign_diagram_code() from public, anon, authenticated;
revoke all on function public.reserve_vehicle_diagram_code() from public;
grant execute on function public.reserve_vehicle_diagram_code() to authenticated;
