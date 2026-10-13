-- =============================================================================
-- HÁBITAT CAPITAL — Migración 1: fundamentos
-- Tipos enumerados, usuarios, roles, permisos, funciones de autorización,
-- auditoría y utilidades comunes.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Tipos enumerados
-- -----------------------------------------------------------------------------

-- Tipo de cuenta. 'interno' solo se asigna al otorgar un rol del equipo;
-- 'sin_asignar' es el valor para cuentas creadas sin tipo (p. ej. invitaciones).
create type public.user_kind as enum ('propietario', 'inversionista', 'interno', 'sin_asignar');

create type public.contact_channel as enum ('telefono', 'whatsapp', 'correo');

create type public.case_status as enum (
  'solicitud_recibida',
  'pendiente_documentacion',
  'en_revision_documental',
  'en_evaluacion_tecnica',
  'en_evaluacion_financiera',
  'requiere_informacion_adicional',
  'en_analisis_viabilidad',
  'aprobada_para_gestion',
  'en_busqueda_inversionistas',
  'en_negociacion',
  'en_formalizacion',
  'operacion_concluida',
  'no_viable',
  'cancelada'
);

create type public.application_status as enum ('borrador', 'enviada');

create type public.property_type as enum (
  'casa', 'departamento', 'terreno', 'local_comercial', 'oficina', 'bodega', 'otro'
);

create type public.property_condition as enum ('excelente', 'bueno', 'regular', 'requiere_mejoras');

create type public.occupancy_status as enum ('ocupado_por_propietario', 'arrendado', 'desocupado', 'otro');

-- Modalidad de ocupación durante la anticresis.
create type public.occupancy_mode as enum (
  'propietario_necesita_ocupar',
  'disponible_para_inversionista',
  'a_convenir'
);

create type public.document_category as enum (
  'foto_exterior',
  'foto_interior',
  'foto_areas_principales',
  'irm',
  'certificado_gravamenes',
  'escritura_info_registral',
  'planos',
  'identificacion',
  'poder',
  'comprobante_desembolso',
  'otro'
);

create type public.document_status as enum ('pendiente', 'recibido', 'observado', 'revisado');

create type public.investor_status as enum (
  'perfil_incompleto', 'en_revision', 'aprobado', 'rechazado', 'suspendido'
);

create type public.person_type as enum ('natural', 'juridica');

create type public.checklist_type as enum (
  'revision_documental',
  'evaluacion_registral',
  'inspeccion_fisica',
  'analisis_arquitectonico',
  'evaluacion_financiera',
  'revision_juridica',
  'viabilidad'
);

create type public.evaluation_status as enum ('pendiente', 'en_progreso', 'completada');

create type public.evaluation_conclusion as enum ('favorable', 'con_observaciones', 'desfavorable');

create type public.checklist_item_result as enum ('pendiente', 'cumple', 'no_cumple', 'observado', 'no_aplica');

create type public.inspection_status as enum ('programada', 'realizada', 'reprogramada', 'cancelada');

create type public.opportunity_status as enum ('borrador', 'publicada', 'pausada', 'cerrada');

create type public.interest_status as enum ('registrado', 'en_contacto', 'descartado', 'convertido', 'retirado');

create type public.operation_status as enum ('en_negociacion', 'en_formalizacion', 'concluida', 'cancelada');

create type public.poa_type as enum ('especial', 'general');

create type public.poa_status as enum ('vigente', 'revocado', 'vencido');

create type public.commission_payer as enum ('propietario', 'inversionista');

create type public.commission_status as enum ('estimada', 'acordada', 'facturada', 'cobrada', 'anulada');

create type public.commission_movement_kind as enum ('factura', 'cobro');

create type public.task_status as enum ('pendiente', 'en_progreso', 'completada', 'cancelada');

create type public.task_priority as enum ('baja', 'media', 'alta');

create type public.activity_type as enum (
  'captacion',
  'primer_contacto',
  'documentacion_solicitada',
  'documentacion_recibida',
  'evaluacion',
  'inspeccion_programada',
  'inversionista_contactado',
  'interes_recibido',
  'negociacion',
  'revision_juridica',
  'formalizacion',
  'cierre',
  'seguimiento_posterior',
  'nota'
);

create type public.consent_type as enum ('aviso_privacidad', 'terminos_uso', 'comunicaciones_comerciales');

create type public.dsr_type as enum (
  'acceso', 'rectificacion', 'eliminacion', 'oposicion', 'portabilidad', 'suspension'
);

create type public.dsr_status as enum ('recibida', 'en_proceso', 'atendida', 'rechazada');

-- -----------------------------------------------------------------------------
-- Utilidad: mantener updated_at
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Perfiles (1:1 con auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  kind        public.user_kind not null default 'sin_asignar',
  full_name   text not null default '' check (char_length(full_name) <= 200),
  email       text not null default '',
  phone       text check (char_length(phone) <= 30),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Roles y permisos
-- -----------------------------------------------------------------------------
create table public.roles (
  id          smallint generated always as identity primary key,
  code        text not null unique,
  name        text not null,
  description text not null default '',
  created_at  timestamptz not null default now()
);

create table public.permissions (
  code        text primary key,
  description text not null
);

create table public.role_permissions (
  role_id          smallint not null references public.roles (id) on delete cascade,
  permission_code  text not null references public.permissions (code) on delete cascade,
  primary key (role_id, permission_code)
);

create table public.user_roles (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role_id     smallint not null references public.roles (id) on delete restrict,
  granted_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  primary key (user_id, role_id)
);

create index user_roles_role_idx on public.user_roles (role_id);

-- -----------------------------------------------------------------------------
-- Funciones de autorización (usadas por las políticas RLS).
-- SECURITY DEFINER para poder consultar tablas protegidas sin recursión;
-- search_path vacío y nombres calificados para evitar secuestro de funciones.
-- -----------------------------------------------------------------------------
create or replace function public.has_permission(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = auth.uid()
      and p.is_active
      and rp.permission_code = p_code
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = auth.uid() and p.is_active
  );
$$;

create or replace function public.current_user_kind()
returns public.user_kind
language sql
stable
security definer
set search_path = ''
as $$
  select kind from public.profiles where id = auth.uid();
$$;

create or replace function public.my_permissions()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select distinct rp.permission_code
  from public.user_roles ur
  join public.role_permissions rp on rp.role_id = ur.role_id
  join public.profiles p on p.id = ur.user_id
  where ur.user_id = auth.uid() and p.is_active;
$$;

-- -----------------------------------------------------------------------------
-- Configuración general (comisiones de referencia, etc.)
-- -----------------------------------------------------------------------------
create table public.app_settings (
  key         text primary key,
  value       jsonb not null,
  description text not null default '',
  updated_by  uuid references public.profiles (id) on delete set null,
  updated_at  timestamptz not null default now()
);

create trigger app_settings_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Auditoría
-- Solo se registran NOMBRES de campos modificados y metadatos no sensibles.
-- Nunca contenido de documentos, contraseñas ni valores de datos personales.
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id              bigint generated always as identity primary key,
  occurred_at     timestamptz not null default now(),
  actor_id        uuid,
  action          text not null,
  table_name      text not null,
  record_id       text,
  changed_fields  text[] not null default '{}',
  metadata        jsonb not null default '{}'
);

create index audit_logs_record_idx on public.audit_logs (table_name, record_id);
create index audit_logs_actor_idx on public.audit_logs (actor_id, occurred_at desc);

-- Columnas cuyo valor anterior/nuevo SÍ puede guardarse en metadata
-- (estados y asignaciones, no datos personales).
create or replace function public.audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_changed text[] := '{}';
  v_meta jsonb := '{}';
  v_key text;
  v_safe text[] := array['status', 'assigned_to', 'kind', 'is_active', 'role_id', 'rate_percent'];
  v_record_id text;
begin
  if tg_op = 'INSERT' then
    v_new := to_jsonb(new);
    v_record_id := coalesce(v_new ->> 'id', v_new ->> 'user_id');
  elsif tg_op = 'UPDATE' then
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    v_record_id := coalesce(v_new ->> 'id', v_new ->> 'user_id');
    for v_key in select jsonb_object_keys(v_new) loop
      if v_key not in ('updated_at') and (v_old -> v_key) is distinct from (v_new -> v_key) then
        v_changed := v_changed || v_key;
        if v_key = any (v_safe) then
          v_meta := v_meta || jsonb_build_object(v_key, jsonb_build_object('de', v_old -> v_key, 'a', v_new -> v_key));
        end if;
      end if;
    end loop;
    if array_length(v_changed, 1) is null then
      return new;
    end if;
  else
    v_old := to_jsonb(old);
    v_record_id := coalesce(v_old ->> 'id', v_old ->> 'user_id');
  end if;

  if tg_op = 'INSERT' and v_new ? 'role_id' then
    v_meta := jsonb_build_object('role_id', v_new -> 'role_id');
  elsif tg_op = 'DELETE' and v_old ? 'role_id' then
    v_meta := jsonb_build_object('role_id', v_old -> 'role_id');
  end if;

  insert into public.audit_logs (actor_id, action, table_name, record_id, changed_fields, metadata)
  values (auth.uid(), tg_op, tg_table_name, v_record_id, v_changed, v_meta);

  return coalesce(new, old);
end;
$$;

-- -----------------------------------------------------------------------------
-- Alta automática de perfil al registrarse.
-- El tipo de cuenta solo puede ser 'propietario' o 'inversionista' desde el
-- registro público. Nunca se acepta 'interno' desde metadatos del cliente.
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind public.user_kind;
  v_requested text := new.raw_user_meta_data ->> 'kind';
begin
  if v_requested in ('propietario', 'inversionista') then
    v_kind := v_requested::public.user_kind;
  else
    v_kind := 'sin_asignar';
  end if;

  insert into public.profiles (id, kind, full_name, email, phone)
  values (
    new.id,
    v_kind,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 200),
    coalesce(new.email, ''),
    left(new.raw_user_meta_data ->> 'phone', 30)
  );

  -- Consentimientos otorgados en el formulario de registro.
  if coalesce(new.raw_user_meta_data ->> 'privacy_version', '') <> '' then
    insert into public.consents (user_id, consent_type, policy_version, granted)
    values
      (new.id, 'aviso_privacidad', left(new.raw_user_meta_data ->> 'privacy_version', 20), true),
      (new.id, 'terminos_uso', left(new.raw_user_meta_data ->> 'privacy_version', 20), true),
      (new.id, 'comunicaciones_comerciales', left(new.raw_user_meta_data ->> 'privacy_version', 20),
       coalesce((new.raw_user_meta_data ->> 'accepts_marketing')::boolean, false));
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mantener el correo del perfil sincronizado con auth.users.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- -----------------------------------------------------------------------------
-- Asignar un rol interno convierte la cuenta en 'interno'.
-- Se impide dar roles internos a cuentas de propietarios o inversionistas
-- para mantener separados los datos de clientes y del equipo.
-- -----------------------------------------------------------------------------
create or replace function public.guard_user_roles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind public.user_kind;
begin
  select kind into v_kind from public.profiles where id = new.user_id;
  if v_kind in ('propietario', 'inversionista') then
    raise exception 'No se puede asignar un rol interno a una cuenta de %', v_kind
      using errcode = 'check_violation';
  end if;
  if v_kind = 'sin_asignar' then
    update public.profiles set kind = 'interno' where id = new.user_id;
  end if;
  new.granted_by := coalesce(new.granted_by, auth.uid());
  return new;
end;
$$;

create trigger user_roles_guard before insert on public.user_roles
  for each row execute function public.guard_user_roles();

-- Impedir que se elimine el último administrador general.
create or replace function public.guard_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_role smallint;
begin
  select id into v_admin_role from public.roles where code = 'admin_general';
  if old.role_id = v_admin_role
     and not exists (
       select 1 from public.user_roles
       where role_id = v_admin_role and user_id <> old.user_id
     ) then
    raise exception 'No se puede retirar el último administrador general'
      using errcode = 'check_violation';
  end if;
  return old;
end;
$$;

create trigger user_roles_last_admin before delete on public.user_roles
  for each row execute function public.guard_last_admin();

-- -----------------------------------------------------------------------------
-- Creación del primer administrador.
-- Solo funciona si aún no existe ningún administrador general, y solo puede
-- ejecutarse desde el editor SQL de Supabase (no desde la aplicación).
-- -----------------------------------------------------------------------------
create or replace function public.bootstrap_first_admin(p_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_role smallint;
begin
  select id into v_role from public.roles where code = 'admin_general';
  if exists (select 1 from public.user_roles where role_id = v_role) then
    raise exception 'Ya existe un administrador general. Use el panel para asignar roles.';
  end if;

  select id into v_user from public.profiles where lower(email) = lower(p_email);
  if v_user is null then
    raise exception 'No existe una cuenta con el correo %. Regístrela primero.', p_email;
  end if;

  update public.profiles set kind = 'interno' where id = v_user and kind <> 'interno';
  delete from public.owners where profile_id = v_user;
  delete from public.investors where profile_id = v_user;
  insert into public.user_roles (user_id, role_id, granted_by) values (v_user, v_role, v_user);
  return 'Administrador general asignado a ' || p_email;
end;
$$;
