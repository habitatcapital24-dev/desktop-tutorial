-- =============================================================================
-- HÁBITAT CAPITAL — Migración 2: modelo de dominio
-- Propietarios, inversionistas, inmuebles, solicitudes, expedientes,
-- documentos, evaluaciones, oportunidades, operaciones, comisiones,
-- tareas, actividades, notificaciones y protección de datos.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Propietarios (datos personales: acceso restringido)
-- profile_id es opcional: el equipo puede registrar propietarios captados
-- fuera de la plataforma sin crearles cuenta.
-- -----------------------------------------------------------------------------
create table public.owners (
  id                 uuid primary key default gen_random_uuid(),
  profile_id         uuid unique references public.profiles (id) on delete set null,
  full_name          text not null check (char_length(full_name) between 1 and 200),
  id_number          text check (char_length(id_number) <= 20),
  email              text check (char_length(email) <= 254),
  phone              text check (char_length(phone) <= 30),
  province           text check (char_length(province) <= 60),
  city               text check (char_length(city) <= 80),
  preferred_contact  public.contact_channel,
  created_by         uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create trigger owners_updated_at before update on public.owners
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Inversionistas
-- -----------------------------------------------------------------------------
create table public.investors (
  id                     uuid primary key default gen_random_uuid(),
  profile_id             uuid unique references public.profiles (id) on delete set null,
  person_type            public.person_type not null default 'natural',
  legal_name             text not null check (char_length(legal_name) between 1 and 200),
  id_number              text check (char_length(id_number) <= 20),
  email                  text check (char_length(email) <= 254),
  phone                  text check (char_length(phone) <= 30),
  city                   text check (char_length(city) <= 80),
  capital_available      numeric(14, 2) check (capital_available >= 0),
  min_ticket             numeric(14, 2) check (min_ticket >= 0),
  max_ticket             numeric(14, 2) check (max_ticket >= 0),
  preferred_term_months  smallint check (preferred_term_months between 1 and 360),
  preferred_provinces    text[] not null default '{}',
  experience             text check (char_length(experience) <= 2000),
  preferences            text check (char_length(preferences) <= 2000),
  additional_info        text check (char_length(additional_info) <= 4000),
  status                 public.investor_status not null default 'perfil_incompleto',
  reviewed_by            uuid references public.profiles (id) on delete set null,
  reviewed_at            timestamptz,
  review_notes           text,
  created_by             uuid references public.profiles (id) on delete set null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  constraint investors_ticket_range check (min_ticket is null or max_ticket is null or min_ticket <= max_ticket)
);

create index investors_status_idx on public.investors (status);

create trigger investors_updated_at before update on public.investors
  for each row execute function public.set_updated_at();

-- Un inversionista no puede aprobarse a sí mismo. Solo puede pasar su perfil
-- de 'perfil_incompleto' a 'en_revision' (enviar a revisión).
create or replace function public.guard_investor_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.has_permission('investors.approve') then
    if new.status is distinct from old.status then
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
    end if;
    return new;
  end if;

  if new.reviewed_by is distinct from old.reviewed_by
     or new.reviewed_at is distinct from old.reviewed_at
     or new.review_notes is distinct from old.review_notes
     or new.profile_id is distinct from old.profile_id then
    raise exception 'Campos de revisión reservados al equipo de HÁBITAT CAPITAL'
      using errcode = 'insufficient_privilege';
  end if;

  if new.status is distinct from old.status
     and not (old.status = 'perfil_incompleto' and new.status = 'en_revision') then
    raise exception 'Cambio de estado no permitido' using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

create trigger investors_guard_review before update on public.investors
  for each row execute function public.guard_investor_review();

-- Al crear el perfil, se crea la ficha de propietario o inversionista.
create or replace function public.handle_new_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'propietario' then
    insert into public.owners (profile_id, full_name, email, phone)
    values (new.id, coalesce(nullif(new.full_name, ''), new.email, 'Sin nombre'), new.email, new.phone);
  elsif new.kind = 'inversionista' then
    insert into public.investors (profile_id, legal_name, email, phone)
    values (new.id, coalesce(nullif(new.full_name, ''), new.email, 'Sin nombre'), new.email, new.phone);
  end if;
  return new;
end;
$$;

create trigger on_profile_created after insert on public.profiles
  for each row execute function public.handle_new_profile();

-- -----------------------------------------------------------------------------
-- Inmuebles. Los datos declarados por el propietario llevan prefijo
-- "declared_" para distinguirlos de lo verificado por el equipo.
-- -----------------------------------------------------------------------------
create table public.properties (
  id                          uuid primary key default gen_random_uuid(),
  owner_id                    uuid not null references public.owners (id) on delete restrict,
  property_type               public.property_type,
  province                    text check (char_length(province) <= 60),
  canton                      text check (char_length(canton) <= 80),
  city                        text check (char_length(city) <= 80),
  sector                      text check (char_length(sector) <= 120),
  land_area_m2                numeric(12, 2) check (land_area_m2 >= 0),
  built_area_m2               numeric(12, 2) check (built_area_m2 >= 0),
  bedrooms                    smallint check (bedrooms between 0 and 100),
  bathrooms                   smallint check (bathrooms between 0 and 100),
  parking_spots               smallint check (parking_spots between 0 and 100),
  approx_age_years            smallint check (approx_age_years between 0 and 500),
  condition                   public.property_condition,
  declared_estimated_value    numeric(14, 2) check (declared_estimated_value >= 0),
  declared_has_mortgage       boolean,
  declared_has_liens          boolean,
  declared_has_seizure        boolean,
  declared_other_limitations  boolean,
  declared_limitations_detail text check (char_length(declared_limitations_detail) <= 2000),
  occupancy_status            public.occupancy_status,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

create index properties_owner_idx on public.properties (owner_id);
create index properties_city_idx on public.properties (city);

create trigger properties_updated_at before update on public.properties
  for each row execute function public.set_updated_at();

-- Datos que permiten ubicar el inmueble o identificar al propietario.
-- Nunca se publican a inversionistas.
create table public.property_private_details (
  property_id      uuid primary key references public.properties (id) on delete cascade,
  address_line     text check (char_length(address_line) <= 300),
  address_reference text check (char_length(address_reference) <= 300),
  cadastral_code   text check (char_length(cadastral_code) <= 60),
  registry_info    text check (char_length(registry_info) <= 2000),
  latitude         numeric(9, 6) check (latitude between -90 and 90),
  longitude        numeric(9, 6) check (longitude between -180 and 180),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create trigger property_private_details_updated_at before update on public.property_private_details
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Solicitudes de anticresis (permiten guardar borrador)
-- -----------------------------------------------------------------------------
create table public.applications (
  id                        uuid primary key default gen_random_uuid(),
  owner_id                  uuid not null references public.owners (id) on delete restrict,
  property_id               uuid references public.properties (id) on delete set null,
  status                    public.application_status not null default 'borrador',
  requested_amount          numeric(14, 2) check (requested_amount > 0),
  purpose                   text check (char_length(purpose) <= 1000),
  desired_term_months       smallint check (desired_term_months between 1 and 360),
  property_situation        text check (char_length(property_situation) <= 2000),
  occupancy_mode            public.occupancy_mode,
  additional_info           text check (char_length(additional_info) <= 4000),
  current_step              smallint not null default 1 check (current_step between 1 and 10),
  submitted_at              timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create index applications_owner_idx on public.applications (owner_id);

create trigger applications_updated_at before update on public.applications
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Expedientes. Código único legible: HC-AAAA-000001
-- -----------------------------------------------------------------------------
create sequence public.case_file_code_seq;

create table public.case_files (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique,
  application_id     uuid not null unique references public.applications (id) on delete restrict,
  owner_id           uuid not null references public.owners (id) on delete restrict,
  property_id        uuid references public.properties (id) on delete set null,
  status             public.case_status not null default 'solicitud_recibida',
  assigned_to        uuid references public.profiles (id) on delete set null,
  received_at        timestamptz not null default now(),
  next_follow_up_at  timestamptz,
  closed_at          timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index case_files_status_idx on public.case_files (status);
create index case_files_assigned_idx on public.case_files (assigned_to);
create index case_files_owner_idx on public.case_files (owner_id);
create index case_files_received_idx on public.case_files (received_at desc);

create or replace function public.set_case_file_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.code is null then
    new.code := 'HC-' || to_char(now(), 'YYYY') || '-'
      || lpad(nextval('public.case_file_code_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

create trigger case_files_code before insert on public.case_files
  for each row execute function public.set_case_file_code();

create trigger case_files_updated_at before update on public.case_files
  for each row execute function public.set_updated_at();

-- Historial de estados. note_for_owner es VISIBLE para el propietario.
create table public.case_status_history (
  id              uuid primary key default gen_random_uuid(),
  case_file_id    uuid not null references public.case_files (id) on delete cascade,
  from_status     public.case_status,
  to_status       public.case_status not null,
  note_for_owner  text check (char_length(note_for_owner) <= 1000),
  changed_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);

create index case_status_history_case_idx on public.case_status_history (case_file_id, created_at);

-- Observaciones internas del equipo (no visibles para el propietario).
create table public.case_notes (
  id            uuid primary key default gen_random_uuid(),
  case_file_id  uuid not null references public.case_files (id) on delete cascade,
  author_id     uuid references public.profiles (id) on delete set null,
  body          text not null check (char_length(body) between 1 and 5000),
  created_at    timestamptz not null default now()
);

create index case_notes_case_idx on public.case_notes (case_file_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Documentos. El archivo vive en Storage (bucket privado); aquí solo metadatos.
-- Un registro en estado 'pendiente' sin archivo representa un documento
-- solicitado y aún no entregado.
-- -----------------------------------------------------------------------------
create table public.document_requirements (
  id           smallint generated always as identity primary key,
  code         text not null unique,
  name         text not null,
  description  text not null default '',
  category     public.document_category not null,
  is_required  boolean not null default true,
  condition    text, -- p. ej. 'solo_quito'
  sort_order   smallint not null default 0,
  is_active    boolean not null default true
);

create table public.documents (
  id                 uuid primary key default gen_random_uuid(),
  application_id     uuid references public.applications (id) on delete cascade,
  investor_id        uuid references public.investors (id) on delete cascade,
  operation_id       uuid, -- FK agregada tras crear operations
  requirement_id     smallint references public.document_requirements (id) on delete set null,
  category           public.document_category not null,
  status             public.document_status not null default 'recibido',
  storage_bucket     text not null default 'documentos',
  storage_path       text unique,
  original_filename  text check (char_length(original_filename) <= 255),
  mime_type          text check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes         integer check (size_bytes between 1 and 20971520),
  uploaded_by        uuid references public.profiles (id) on delete set null,
  reviewed_by        uuid references public.profiles (id) on delete set null,
  reviewed_at        timestamptz,
  review_notes       text check (char_length(review_notes) <= 2000),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint documents_single_parent check (num_nonnulls(application_id, investor_id, operation_id) = 1),
  constraint documents_file_unless_pending check (status = 'pendiente' or storage_path is not null)
);

create index documents_application_idx on public.documents (application_id);
create index documents_investor_idx on public.documents (investor_id);
create index documents_operation_idx on public.documents (operation_id);

create trigger documents_updated_at before update on public.documents
  for each row execute function public.set_updated_at();

-- Solo el equipo puede cambiar el estado de revisión de un documento.
create or replace function public.guard_document_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.has_permission('documents.review') then
    if new.status is distinct from old.status and new.status in ('observado', 'revisado') then
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
    end if;
    return new;
  end if;
  if new.status is distinct from old.status
     or new.reviewed_by is distinct from old.reviewed_by
     or new.reviewed_at is distinct from old.reviewed_at
     or new.review_notes is distinct from old.review_notes then
    raise exception 'Solo el equipo puede revisar documentos' using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

create trigger documents_guard_review before update on public.documents
  for each row execute function public.guard_document_review();

-- -----------------------------------------------------------------------------
-- Listas de verificación y evaluaciones
-- -----------------------------------------------------------------------------
create table public.checklist_templates (
  id          smallint generated always as identity primary key,
  type        public.checklist_type not null,
  name        text not null,
  version     smallint not null default 1,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (type, version)
);

create table public.checklist_template_items (
  id           integer generated always as identity primary key,
  template_id  smallint not null references public.checklist_templates (id) on delete cascade,
  label        text not null,
  help_text    text not null default '',
  is_required  boolean not null default true,
  sort_order   smallint not null default 0
);

create table public.evaluations (
  id             uuid primary key default gen_random_uuid(),
  case_file_id   uuid not null references public.case_files (id) on delete cascade,
  type           public.checklist_type not null,
  template_id    smallint references public.checklist_templates (id) on delete set null,
  status         public.evaluation_status not null default 'pendiente',
  conclusion     public.evaluation_conclusion,
  summary        text check (char_length(summary) <= 5000),
  assigned_to    uuid references public.profiles (id) on delete set null,
  completed_by   uuid references public.profiles (id) on delete set null,
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (case_file_id, type),
  constraint evaluations_completed_has_conclusion
    check (status <> 'completada' or (conclusion is not null and completed_by is not null and completed_at is not null))
);

create trigger evaluations_updated_at before update on public.evaluations
  for each row execute function public.set_updated_at();

create table public.evaluation_items (
  id                uuid primary key default gen_random_uuid(),
  evaluation_id     uuid not null references public.evaluations (id) on delete cascade,
  template_item_id  integer references public.checklist_template_items (id) on delete set null,
  label             text not null,
  result            public.checklist_item_result not null default 'pendiente',
  notes             text check (char_length(notes) <= 2000),
  checked_by        uuid references public.profiles (id) on delete set null,
  checked_at        timestamptz,
  sort_order        smallint not null default 0,
  updated_at        timestamptz not null default now()
);

create index evaluation_items_eval_idx on public.evaluation_items (evaluation_id, sort_order);

-- Registrar automáticamente quién marcó cada punto y cuándo.
create or replace function public.stamp_evaluation_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.result is distinct from old.result or new.notes is distinct from old.notes then
    new.checked_by := auth.uid();
    new.checked_at := now();
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger evaluation_items_stamp before insert or update on public.evaluation_items
  for each row execute function public.stamp_evaluation_item();

create table public.inspections (
  id             uuid primary key default gen_random_uuid(),
  case_file_id   uuid not null references public.case_files (id) on delete cascade,
  scheduled_at   timestamptz not null,
  inspector_id   uuid references public.profiles (id) on delete set null,
  status         public.inspection_status not null default 'programada',
  findings       text check (char_length(findings) <= 5000),
  completed_at   timestamptz,
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index inspections_case_idx on public.inspections (case_file_id);

create trigger inspections_updated_at before update on public.inspections
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Oportunidades: versión ANONIMIZADA del expediente para inversionistas.
-- Los campos se copian explícitamente; no hay referencias a datos personales
-- accesibles para el inversionista.
-- -----------------------------------------------------------------------------
create sequence public.opportunity_code_seq;

create table public.opportunities (
  id                         uuid primary key default gen_random_uuid(),
  code                       text not null unique,
  case_file_id               uuid not null unique references public.case_files (id) on delete restrict,
  status                     public.opportunity_status not null default 'borrador',
  title                      text not null check (char_length(title) between 1 and 160),
  city                       text,
  sector                     text,
  property_type              public.property_type,
  land_area_m2               numeric(12, 2),
  built_area_m2              numeric(12, 2),
  bedrooms                   smallint,
  bathrooms                  smallint,
  parking_spots              smallint,
  estimated_value            numeric(14, 2),
  requested_capital          numeric(14, 2),
  proposed_term_months       smallint,
  occupancy_mode             public.occupancy_mode,
  preliminary_financial_info text check (char_length(preliminary_financial_info) <= 4000),
  document_review_summary    text check (char_length(document_review_summary) <= 2000),
  relevant_observations      text check (char_length(relevant_observations) <= 4000),
  general_conditions         text check (char_length(general_conditions) <= 4000),
  published_at               timestamptz,
  published_by               uuid references public.profiles (id) on delete set null,
  created_by                 uuid references public.profiles (id) on delete set null,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);

create index opportunities_status_idx on public.opportunities (status);

create or replace function public.set_opportunity_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.code is null then
    new.code := 'OP-' || to_char(now(), 'YYYY') || '-'
      || lpad(nextval('public.opportunity_code_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create trigger opportunities_code before insert on public.opportunities
  for each row execute function public.set_opportunity_code();

create trigger opportunities_updated_at before update on public.opportunities
  for each row execute function public.set_updated_at();

-- Fotos autorizadas para publicación (copias en bucket 'oportunidades').
create table public.opportunity_photos (
  id              uuid primary key default gen_random_uuid(),
  opportunity_id  uuid not null references public.opportunities (id) on delete cascade,
  storage_path    text not null unique,
  caption         text check (char_length(caption) <= 200),
  sort_order      smallint not null default 0,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);

-- Registro de interés: NO es inversión, reserva ni compromiso.
create table public.investor_interests (
  id                       uuid primary key default gen_random_uuid(),
  opportunity_id           uuid not null references public.opportunities (id) on delete cascade,
  investor_id              uuid not null references public.investors (id) on delete cascade,
  status                   public.interest_status not null default 'registrado',
  indicative_amount        numeric(14, 2) check (indicative_amount > 0),
  message                  text check (char_length(message) <= 2000),
  acknowledged_non_binding boolean not null check (acknowledged_non_binding),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (opportunity_id, investor_id)
);

create trigger investor_interests_updated_at before update on public.investor_interests
  for each row execute function public.set_updated_at();

-- El inversionista solo puede retirar su interés o editar su mensaje/monto.
create or replace function public.guard_interest_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.has_permission('interests.manage') then
    return new;
  end if;
  if new.opportunity_id is distinct from old.opportunity_id
     or new.investor_id is distinct from old.investor_id
     or (new.status is distinct from old.status and new.status <> 'retirado') then
    raise exception 'Cambio no permitido' using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

create trigger investor_interests_guard before update on public.investor_interests
  for each row execute function public.guard_interest_update();

-- -----------------------------------------------------------------------------
-- Operaciones. HÁBITAT CAPITAL NO recibe ni custodia el capital:
-- el desembolso es directo del inversionista al propietario.
-- -----------------------------------------------------------------------------
create sequence public.operation_code_seq;

create table public.operations (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique,
  case_file_id     uuid not null references public.case_files (id) on delete restrict,
  opportunity_id   uuid references public.opportunities (id) on delete set null,
  status           public.operation_status not null default 'en_negociacion',
  operation_value  numeric(14, 2) check (operation_value > 0),
  term_months      smallint check (term_months between 1 and 360),
  notary           text check (char_length(notary) <= 200),
  signed_on        date,
  start_date       date,
  end_date         date,
  notes            text check (char_length(notes) <= 5000),
  concluded_at     timestamptz,
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint operations_dates check (end_date is null or start_date is null or end_date >= start_date)
);

create index operations_case_idx on public.operations (case_file_id);
create index operations_status_idx on public.operations (status);

create or replace function public.set_operation_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.code is null then
    new.code := 'OPR-' || to_char(now(), 'YYYY') || '-'
      || lpad(nextval('public.operation_code_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create trigger operations_code before insert on public.operations
  for each row execute function public.set_operation_code();

create trigger operations_updated_at before update on public.operations
  for each row execute function public.set_updated_at();

alter table public.documents
  add constraint documents_operation_fk foreign key (operation_id)
  references public.operations (id) on delete cascade;

-- Poderes otorgados a HÁBITAT CAPITAL para representar a una parte.
create table public.powers_of_attorney (
  id                       uuid primary key default gen_random_uuid(),
  investor_id              uuid references public.investors (id) on delete restrict,
  owner_id                 uuid references public.owners (id) on delete restrict,
  poa_type                 public.poa_type not null,
  notary                   text not null check (char_length(notary) <= 200),
  granted_on               date not null,
  expires_on               date,
  powers_description       text not null check (char_length(powers_description) between 1 and 5000),
  -- El poder debe excluir expresamente la facultad de recibir dinero.
  excludes_receiving_funds boolean not null default true,
  status                   public.poa_status not null default 'vigente',
  document_id              uuid references public.documents (id) on delete set null,
  revoked_on               date,
  created_by               uuid references public.profiles (id) on delete set null,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  constraint poa_single_principal check (num_nonnulls(investor_id, owner_id) = 1),
  constraint poa_dates check (expires_on is null or expires_on >= granted_on),
  constraint poa_revoked check (status <> 'revocado' or revoked_on is not null)
);

create trigger powers_of_attorney_updated_at before update on public.powers_of_attorney
  for each row execute function public.set_updated_at();

create table public.operation_investors (
  operation_id        uuid not null references public.operations (id) on delete cascade,
  investor_id         uuid not null references public.investors (id) on delete restrict,
  amount              numeric(14, 2) check (amount > 0),
  represented_by_poa  uuid references public.powers_of_attorney (id) on delete set null,
  created_at          timestamptz not null default now(),
  primary key (operation_id, investor_id)
);

-- Un poder solo puede usarse si está vigente, no vencido y pertenece al mismo inversionista.
create or replace function public.guard_operation_poa()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_poa public.powers_of_attorney;
begin
  if new.represented_by_poa is null then
    return new;
  end if;
  select * into v_poa from public.powers_of_attorney where id = new.represented_by_poa;
  if v_poa.investor_id is distinct from new.investor_id then
    raise exception 'El poder no corresponde a este inversionista' using errcode = 'check_violation';
  end if;
  if v_poa.status <> 'vigente' or (v_poa.expires_on is not null and v_poa.expires_on < current_date) then
    raise exception 'El poder no está vigente' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger operation_investors_poa before insert or update on public.operation_investors
  for each row execute function public.guard_operation_poa();

-- Registro INFORMATIVO del desembolso directo inversionista → propietario.
-- La plataforma no procesa ni verifica pagos.
create table public.direct_disbursements (
  id                 uuid primary key default gen_random_uuid(),
  operation_id       uuid not null references public.operations (id) on delete cascade,
  investor_id        uuid not null references public.investors (id) on delete restrict,
  declared_amount    numeric(14, 2) not null check (declared_amount > 0),
  disbursed_on       date not null,
  bank_reference     text check (char_length(bank_reference) <= 120),
  proof_document_id  uuid references public.documents (id) on delete set null,
  notes              text check (char_length(notes) <= 2000),
  recorded_by        uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Comisiones. Pagador configurable (propietario o inversionista).
-- El estado NUNCA cambia a 'cobrada' automáticamente.
-- -----------------------------------------------------------------------------
create table public.commissions (
  id                uuid primary key default gen_random_uuid(),
  operation_id      uuid not null references public.operations (id) on delete restrict,
  payer_type        public.commission_payer not null,
  payer_owner_id    uuid references public.owners (id) on delete restrict,
  payer_investor_id uuid references public.investors (id) on delete restrict,
  base_amount       numeric(14, 2) not null check (base_amount >= 0),
  rate_percent      numeric(5, 2) not null check (rate_percent >= 0 and rate_percent <= 100),
  total_amount      numeric(14, 2) generated always as (round(base_amount * rate_percent / 100, 2)) stored,
  invoiced_amount   numeric(14, 2) not null default 0,
  collected_amount  numeric(14, 2) not null default 0,
  balance_amount    numeric(14, 2) generated always as (round(base_amount * rate_percent / 100, 2) - collected_amount) stored,
  status            public.commission_status not null default 'estimada',
  cancel_reason     text check (char_length(cancel_reason) <= 1000),
  notes             text check (char_length(notes) <= 2000),
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint commissions_payer_matches check (
    (payer_type = 'propietario' and payer_owner_id is not null and payer_investor_id is null)
    or (payer_type = 'inversionista' and payer_investor_id is not null and payer_owner_id is null)
  ),
  constraint commissions_invoiced_status check (status not in ('facturada', 'cobrada') or invoiced_amount > 0),
  constraint commissions_collected_status check (status <> 'cobrada' or collected_amount >= round(base_amount * rate_percent / 100, 2)),
  constraint commissions_cancel_reason check (status <> 'anulada' or cancel_reason is not null)
);

create index commissions_operation_idx on public.commissions (operation_id);
create index commissions_status_idx on public.commissions (status);

create trigger commissions_updated_at before update on public.commissions
  for each row execute function public.set_updated_at();

-- Facturas y cobros registrados manualmente.
create table public.commission_movements (
  id              uuid primary key default gen_random_uuid(),
  commission_id   uuid not null references public.commissions (id) on delete cascade,
  kind            public.commission_movement_kind not null,
  amount          numeric(14, 2) not null check (amount > 0),
  movement_date   date not null,
  reference       text check (char_length(reference) <= 120),
  notes           text check (char_length(notes) <= 1000),
  recorded_by     uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);

create index commission_movements_commission_idx on public.commission_movements (commission_id);

-- Recalcula montos facturado/cobrado. NO modifica el estado.
create or replace function public.sync_commission_totals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_commission uuid := coalesce(new.commission_id, old.commission_id);
begin
  update public.commissions c
  set invoiced_amount = coalesce((select sum(amount) from public.commission_movements m
                                  where m.commission_id = v_commission and m.kind = 'factura'), 0),
      collected_amount = coalesce((select sum(amount) from public.commission_movements m
                                   where m.commission_id = v_commission and m.kind = 'cobro'), 0)
  where c.id = v_commission;
  return null;
end;
$$;

create trigger commission_movements_sync after insert or update or delete on public.commission_movements
  for each row execute function public.sync_commission_totals();

-- -----------------------------------------------------------------------------
-- CRM: tareas y actividades (línea de tiempo)
-- -----------------------------------------------------------------------------
create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  case_file_id  uuid references public.case_files (id) on delete cascade,
  operation_id  uuid references public.operations (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 200),
  description   text check (char_length(description) <= 4000),
  assigned_to   uuid references public.profiles (id) on delete set null,
  status        public.task_status not null default 'pendiente',
  priority      public.task_priority not null default 'media',
  due_at        timestamptz,
  remind_at     timestamptz,
  completed_at  timestamptz,
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index tasks_assigned_idx on public.tasks (assigned_to, status, due_at);
create index tasks_case_idx on public.tasks (case_file_id);

create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

create table public.activities (
  id            uuid primary key default gen_random_uuid(),
  case_file_id  uuid references public.case_files (id) on delete cascade,
  operation_id  uuid references public.operations (id) on delete cascade,
  investor_id   uuid references public.investors (id) on delete cascade,
  type          public.activity_type not null,
  description   text check (char_length(description) <= 4000),
  occurred_at   timestamptz not null default now(),
  actor_id      uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  constraint activities_has_subject check (num_nonnulls(case_file_id, operation_id, investor_id) >= 1)
);

create index activities_case_idx on public.activities (case_file_id, occurred_at desc);

-- -----------------------------------------------------------------------------
-- Notificaciones internas
-- -----------------------------------------------------------------------------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  title       text not null check (char_length(title) <= 200),
  body        text check (char_length(body) <= 2000),
  link        text check (char_length(link) <= 300 and link like '/%'),
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

-- El usuario solo puede marcar como leída su notificación.
create or replace function public.guard_notification_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id or new.title is distinct from old.title
     or new.body is distinct from old.body or new.link is distinct from old.link
     or new.created_at is distinct from old.created_at then
    raise exception 'Solo se puede marcar la notificación como leída' using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

create trigger notifications_guard before update on public.notifications
  for each row execute function public.guard_notification_update();

-- -----------------------------------------------------------------------------
-- Protección de datos personales (LOPDP)
-- -----------------------------------------------------------------------------
create table public.consents (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  consent_type    public.consent_type not null,
  policy_version  text not null check (char_length(policy_version) <= 20),
  granted         boolean not null,
  user_agent      text check (char_length(user_agent) <= 400),
  created_at      timestamptz not null default now()
);

create index consents_user_idx on public.consents (user_id, consent_type, created_at desc);

create table public.data_subject_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  request_type  public.dsr_type not null,
  details       text check (char_length(details) <= 4000),
  status        public.dsr_status not null default 'recibida',
  response      text check (char_length(response) <= 4000),
  due_date      date not null default (current_date + 15),
  handled_by    uuid references public.profiles (id) on delete set null,
  resolved_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger data_subject_requests_updated_at before update on public.data_subject_requests
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Flujo: envío de solicitud y cambios de estado
-- -----------------------------------------------------------------------------

-- Notificación interna (uso desde funciones del servidor).
create or replace function public.notify_user(p_user uuid, p_title text, p_body text, p_link text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, title, body, link)
  select p_user, p_title, p_body, p_link where p_user is not null;
$$;

-- Envío de la solicitud por el propietario: valida datos mínimos,
-- cambia a 'enviada' y crea el expediente con código único.
create or replace function public.submit_application(p_application_id uuid)
returns table (case_file_id uuid, case_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_app public.applications;
  v_owner public.owners;
  v_case public.case_files;
  v_missing text[] := '{}';
begin
  select a.* into v_app from public.applications a where a.id = p_application_id for update;
  if v_app.id is null then
    raise exception 'Solicitud no encontrada' using errcode = 'no_data_found';
  end if;

  select o.* into v_owner from public.owners o where o.id = v_app.owner_id;
  if v_owner.profile_id is distinct from auth.uid() and not public.has_permission('cases.update') then
    raise exception 'No autorizado' using errcode = 'insufficient_privilege';
  end if;

  if v_app.status <> 'borrador' then
    raise exception 'La solicitud ya fue enviada' using errcode = 'check_violation';
  end if;

  if v_app.requested_amount is null then v_missing := array_append(v_missing, 'monto solicitado'); end if;
  if v_app.purpose is null or v_app.purpose = '' then v_missing := array_append(v_missing, 'finalidad'); end if;
  if v_app.desired_term_months is null then v_missing := array_append(v_missing, 'plazo'); end if;
  if v_app.occupancy_mode is null then v_missing := array_append(v_missing, 'modalidad de ocupación'); end if;
  if v_app.property_id is null then v_missing := array_append(v_missing, 'datos del inmueble'); end if;

  if array_length(v_missing, 1) is not null then
    raise exception 'Faltan datos obligatorios: %', array_to_string(v_missing, ', ')
      using errcode = 'check_violation';
  end if;

  update public.applications set status = 'enviada', submitted_at = now() where id = v_app.id;

  insert into public.case_files (application_id, owner_id, property_id)
  values (v_app.id, v_app.owner_id, v_app.property_id)
  returning * into v_case;

  insert into public.activities (case_file_id, type, description, actor_id)
  values (v_case.id, 'captacion', 'Solicitud recibida a través del portal de propietarios', auth.uid());

  perform public.notify_user(
    v_owner.profile_id,
    'Solicitud recibida',
    'Su solicitud fue registrada con el expediente ' || v_case.code
      || '. Este registro no constituye una aprobación ni garantía de financiamiento.',
    '/propietario'
  );

  return query select v_case.id, v_case.code;
end;
$$;

-- Historial y notificación en cada cambio de estado del expediente.
create or replace function public.track_case_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile uuid;
begin
  if tg_op = 'INSERT' then
    insert into public.case_status_history (case_file_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, auth.uid());
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.case_status_history (case_file_id, from_status, to_status, changed_by, note_for_owner)
    values (new.id, old.status, new.status, auth.uid(),
            nullif(current_setting('habitat.status_note', true), ''));

    if new.status in ('operacion_concluida', 'no_viable', 'cancelada') then
      new.closed_at := coalesce(new.closed_at, now());
    else
      new.closed_at := null;
    end if;

    select profile_id into v_profile from public.owners where id = new.owner_id;
    perform public.notify_user(
      v_profile,
      'Actualización de su expediente ' || new.code,
      'El estado de su solicitud cambió. Ingrese al portal para ver el detalle.',
      '/propietario'
    );
  end if;
  return new;
end;
$$;

create trigger case_files_status_insert after insert on public.case_files
  for each row execute function public.track_case_status();

create trigger case_files_status_update before update on public.case_files
  for each row execute function public.track_case_status();

-- Cambio de estado con nota visible para el propietario.
create or replace function public.change_case_status(
  p_case_id uuid,
  p_status public.case_status,
  p_note_for_owner text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.has_permission('cases.change_status') then
    raise exception 'No autorizado' using errcode = 'insufficient_privilege';
  end if;
  perform set_config('habitat.status_note', coalesce(left(p_note_for_owner, 1000), ''), true);
  update public.case_files set status = p_status where id = p_case_id;
  if not found then
    raise exception 'Expediente no encontrado o sin acceso' using errcode = 'no_data_found';
  end if;
  perform set_config('habitat.status_note', '', true);
end;
$$;

-- -----------------------------------------------------------------------------
-- Disparadores de auditoría
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_roles', 'role_permissions', 'app_settings',
    'owners', 'investors', 'properties', 'property_private_details',
    'applications', 'case_files', 'case_notes', 'documents',
    'evaluations', 'evaluation_items', 'inspections',
    'opportunities', 'opportunity_photos', 'investor_interests',
    'operations', 'operation_investors', 'powers_of_attorney', 'direct_disbursements',
    'commissions', 'commission_movements', 'tasks',
    'consents', 'data_subject_requests'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function public.audit_trigger()',
      t || '_audit', t
    );
  end loop;
end;
$$;
