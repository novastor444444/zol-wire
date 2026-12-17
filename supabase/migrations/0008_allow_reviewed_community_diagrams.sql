alter table public.vehicle_diagrams drop constraint if exists vehicle_diagrams_confidence_check;
alter table public.vehicle_diagrams add constraint vehicle_diagrams_confidence_check check (confidence in ('unverified','partial','verified','community_submitted'));
alter table public.vehicle_diagrams drop constraint if exists approved_diagram_must_be_cleared;
alter table public.vehicle_diagrams add constraint approved_diagram_must_be_cleared check (
 review_status <> 'approved' or
 (rights_status in ('original','licensed','permission_granted','public_domain') and confidence in ('verified','community_submitted'))
);