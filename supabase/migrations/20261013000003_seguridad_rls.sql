-- =============================================================================
-- HÁBITAT CAPITAL — Migración 3: seguridad
-- Row Level Security (RLS), privilegios y funciones de apoyo.
--
-- Principio: los permisos se aplican en la base de datos. La interfaz puede
-- ocultar botones, pero la protección real está aquí.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Funciones de apoyo para políticas
-- -----------------------------------------------------------------------------
create or replace function public.try_uuid(p text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p::uuid;
exception when others then
  return null;
end;
$$;

create or replace function public.current_owner_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select o.id from public.owners o
  join public.profiles p on p.id = o.profile_id
  where o.profile_id = auth.uid() and p.is_active;
$$;

create or replace function public.current_investor_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select i.id from public.investors i
  join public.profiles p on p.id = i.profile_id
  where i.profile_id = auth.uid() and p.is_active;
$$;

create or replace function public.is_approved_investor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.investors i
    join public.profiles p on p.id = i.profile_id
    where i.profile_id = auth.uid() and p.is_active and i.status = 'aprobado'
  );
$$;

-- ¿Puede el usuario interno leer este expediente?
create or replace function public.can_read_case(p_case_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_permission('cases.read_all')
      or (public.has_permission('cases.read_assigned')
          and exists (select 1 from public.case_files c
                      where c.id = p_case_id and c.assigned_to = auth.uid()));
$$;

create or replace function public.owns_application(p_application_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.applications a
    where a.id = p_application_id and a.owner_id = public.current_owner_id()
  );
$$;

create or replace function public.can_read_application(p_application_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.owns_application(p_application_id)
      or public.has_permission('cases.read_all')
      or exists (
        select 1 from public.case_files c
        where c.application_id = p_application_id and public.can_read_case(c.id)
      );
$$;

create or replace function public.can_read_property(p_property_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.properties pr
                 where pr.id = p_property_id and pr.owner_id = public.current_owner_id())
      or public.has_permission('cases.read_all')
      or exists (select 1 from public.case_files c
                 where c.property_id = p_property_id and public.can_read_case(c.id));
$$;

-- El propietario solo edita el inmueble mientras ninguna solicitud vinculada haya sido enviada.
create or replace function public.owner_can_edit_property(p_property_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.properties pr
                 where pr.id = p_property_id and pr.owner_id = public.current_owner_id())
     and not exists (select 1 from public.applications a
                     where a.property_id = p_property_id and a.status <> 'borrador');
$$;

-- Datos personales del propietario: permiso general o expediente asignado.
create or replace function public.can_read_owner_pii(p_owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_owner_id = public.current_owner_id()
      or public.has_permission('owners.read_pii')
      or (public.has_permission('cases.read_assigned')
          and exists (select 1 from public.case_files c
                      where c.owner_id = p_owner_id and c.assigned_to = auth.uid()));
$$;

-- -----------------------------------------------------------------------------
-- Protecciones adicionales sobre expedientes
-- -----------------------------------------------------------------------------
create or replace function public.guard_case_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.code is distinct from old.code
     or new.application_id is distinct from old.application_id
     or new.owner_id is distinct from old.owner_id
     or new.received_at is distinct from old.received_at then
    raise exception 'Campos de identificación del expediente no modificables'
      using errcode = 'insufficient_privilege';
  end if;
  if new.status is distinct from old.status and not public.has_permission('cases.change_status') then
    raise exception 'No tiene permiso para cambiar el estado' using errcode = 'insufficient_privilege';
  end if;
  if new.assigned_to is distinct from old.assigned_to and not public.has_permission('cases.assign') then
    raise exception 'No tiene permiso para asignar responsables' using errcode = 'insufficient_privilege';
  end if;
  if new.assigned_to is distinct from old.assigned_to and new.assigned_to is not null
     and not exists (select 1 from public.user_roles where user_id = new.assigned_to) then
    raise exception 'El responsable debe ser un miembro del equipo' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger case_files_guard before update on public.case_files
  for each row execute function public.guard_case_update();

-- Administración de usuarios: activar / desactivar cuentas.
create or replace function public.admin_set_user_active(p_user uuid, p_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_permission('users.manage') then
    raise exception 'No autorizado' using errcode = 'insufficient_privilege';
  end if;
  if p_user = auth.uid() and not p_active then
    raise exception 'No puede desactivar su propia cuenta' using errcode = 'check_violation';
  end if;
  update public.profiles set is_active = p_active where id = p_user;
end;
$$;

-- -----------------------------------------------------------------------------
-- Privilegios base
-- Supabase concede por defecto todos los privilegios a 'anon' y
-- 'authenticated'; aquí se restringen. 'anon' (visitante sin sesión) no accede
-- a ninguna tabla.
-- -----------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;

-- Funciones internas: no invocables desde la API.
revoke execute on function public.notify_user(uuid, text, text, text) from public, anon, authenticated;
revoke execute on function public.bootstrap_first_admin(text) from public, anon, authenticated;
revoke execute on function public.submit_application(uuid) from public, anon;
revoke execute on function public.change_case_status(uuid, public.case_status, text) from public, anon;
revoke execute on function public.admin_set_user_active(uuid, boolean) from public, anon;

-- Columnas editables por usuarios (la RLS decide sobre qué filas).
revoke update on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

revoke update on public.owners from authenticated;
grant update (full_name, id_number, email, phone, province, city, preferred_contact) on public.owners to authenticated;

revoke update on public.investors from authenticated;
grant update (
  person_type, legal_name, id_number, email, phone, city, capital_available, min_ticket, max_ticket,
  preferred_term_months, preferred_provinces, experience, preferences, additional_info,
  status, review_notes
) on public.investors to authenticated;

-- Bitácora: solo lectura para quien tenga permiso; nadie la modifica por API.
revoke insert, update, delete, truncate on public.audit_logs from authenticated;
revoke insert, update, delete, truncate on public.case_status_history from authenticated;

-- Autor por defecto = usuario de la sesión.
alter table public.tasks alter column created_by set default auth.uid();
alter table public.case_notes alter column author_id set default auth.uid();
alter table public.activities alter column actor_id set default auth.uid();
alter table public.documents alter column uploaded_by set default auth.uid();
alter table public.consents alter column user_id set default auth.uid();
alter table public.data_subject_requests alter column user_id set default auth.uid();

-- -----------------------------------------------------------------------------
-- Activar RLS en TODAS las tablas del esquema público
-- -----------------------------------------------------------------------------
do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- Políticas
-- -----------------------------------------------------------------------------

-- PERFILES
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid()
         or has_permission('users.manage')
         or (kind = 'interno' and is_staff()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ROLES Y PERMISOS
create policy roles_select on public.roles for select to authenticated using (is_staff());
create policy permissions_select on public.permissions for select to authenticated using (is_staff());
create policy role_permissions_select on public.role_permissions for select to authenticated using (is_staff());
create policy role_permissions_insert on public.role_permissions for insert to authenticated
  with check (has_permission('users.manage'));
create policy role_permissions_delete on public.role_permissions for delete to authenticated
  using (has_permission('users.manage'));

create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = auth.uid() or is_staff());
create policy user_roles_insert on public.user_roles for insert to authenticated
  with check (has_permission('users.manage'));
create policy user_roles_delete on public.user_roles for delete to authenticated
  using (has_permission('users.manage'));

-- CONFIGURACIÓN
create policy app_settings_select on public.app_settings for select to authenticated using (is_staff());
create policy app_settings_update on public.app_settings for update to authenticated
  using (has_permission('settings.manage')) with check (has_permission('settings.manage'));

-- AUDITORÍA
create policy audit_logs_select on public.audit_logs for select to authenticated
  using (has_permission('audit.read'));

-- PROPIETARIOS
create policy owners_select on public.owners for select to authenticated
  using (can_read_owner_pii(id));
create policy owners_insert on public.owners for insert to authenticated
  with check (has_permission('owners.manage') and profile_id is null);
create policy owners_update on public.owners for update to authenticated
  using (id = current_owner_id() or has_permission('owners.manage'))
  with check (id = current_owner_id() or has_permission('owners.manage'));

-- INVERSIONISTAS
create policy investors_select on public.investors for select to authenticated
  using (id = current_investor_id() or has_permission('investors.read'));
create policy investors_insert on public.investors for insert to authenticated
  with check (has_permission('investors.manage') and profile_id is null);
create policy investors_update on public.investors for update to authenticated
  using (id = current_investor_id() or has_permission('investors.manage') or has_permission('investors.approve'))
  with check (id = current_investor_id() or has_permission('investors.manage') or has_permission('investors.approve'));

-- INMUEBLES
create policy properties_select on public.properties for select to authenticated
  using (owner_id = current_owner_id()
         or has_permission('cases.read_all')
         or exists (select 1 from public.case_files c
                    where c.property_id = properties.id and can_read_case(c.id)));
create policy properties_insert on public.properties for insert to authenticated
  with check (owner_id = current_owner_id() or has_permission('cases.update'));
create policy properties_update on public.properties for update to authenticated
  using (owner_can_edit_property(id) or has_permission('cases.update'))
  with check (owner_id = current_owner_id() or has_permission('cases.update'));

create policy property_private_select on public.property_private_details for select to authenticated
  using (exists (select 1 from public.properties p
                 where p.id = property_id and can_read_owner_pii(p.owner_id)));
create policy property_private_insert on public.property_private_details for insert to authenticated
  with check (owner_can_edit_property(property_id) or has_permission('cases.update'));
create policy property_private_update on public.property_private_details for update to authenticated
  using (owner_can_edit_property(property_id) or has_permission('cases.update'))
  with check (owner_can_edit_property(property_id) or has_permission('cases.update'));

-- SOLICITUDES
create policy applications_select on public.applications for select to authenticated
  using (owner_id = current_owner_id()
         or has_permission('cases.read_all')
         or exists (select 1 from public.case_files c
                    where c.application_id = applications.id and can_read_case(c.id)));
create policy applications_insert on public.applications for insert to authenticated
  with check ((owner_id = current_owner_id() and status = 'borrador') or has_permission('cases.update'));
create policy applications_update on public.applications for update to authenticated
  using ((owner_id = current_owner_id() and status = 'borrador') or has_permission('cases.update'))
  with check ((owner_id = current_owner_id() and status = 'borrador') or has_permission('cases.update'));
create policy applications_delete on public.applications for delete to authenticated
  using (owner_id = current_owner_id() and status = 'borrador');

-- EXPEDIENTES
create policy case_files_select on public.case_files for select to authenticated
  using (owner_id = current_owner_id() or can_read_case(id));
create policy case_files_insert on public.case_files for insert to authenticated
  with check (has_permission('cases.update'));
create policy case_files_update on public.case_files for update to authenticated
  using (can_read_case(id) and (has_permission('cases.update') or has_permission('cases.assign')))
  with check (can_read_case(id));

create policy case_status_history_select on public.case_status_history for select to authenticated
  using (exists (select 1 from public.case_files c
                 where c.id = case_file_id
                   and (c.owner_id = current_owner_id() or can_read_case(c.id))));

create policy case_notes_select on public.case_notes for select to authenticated
  using (is_staff() and can_read_case(case_file_id));
create policy case_notes_insert on public.case_notes for insert to authenticated
  with check (author_id = auth.uid() and has_permission('crm.write') and can_read_case(case_file_id));

-- DOCUMENTOS
create policy document_requirements_select on public.document_requirements for select to authenticated
  using (true);
create policy document_requirements_write on public.document_requirements for all to authenticated
  using (has_permission('settings.manage')) with check (has_permission('settings.manage'));

create policy documents_select on public.documents for select to authenticated
  using ((application_id is not null and owns_application(application_id))
         or (investor_id is not null and investor_id = current_investor_id())
         or has_permission('documents.read'));
create policy documents_insert on public.documents for insert to authenticated
  with check (
    (uploaded_by = auth.uid() and status = 'recibido' and reviewed_by is null and (
       (application_id is not null and owns_application(application_id))
       or (investor_id is not null and investor_id = current_investor_id())))
    or has_permission('documents.review')
  );
create policy documents_update on public.documents for update to authenticated
  using (has_permission('documents.review')) with check (has_permission('documents.review'));
create policy documents_delete on public.documents for delete to authenticated
  using (uploaded_by = auth.uid() and application_id is not null
         and exists (select 1 from public.applications a
                     where a.id = application_id and a.status = 'borrador'
                       and a.owner_id = current_owner_id()));

-- LISTAS DE VERIFICACIÓN Y EVALUACIONES
create policy checklist_templates_select on public.checklist_templates for select to authenticated using (is_staff());
create policy checklist_templates_write on public.checklist_templates for all to authenticated
  using (has_permission('settings.manage')) with check (has_permission('settings.manage'));
create policy checklist_items_select on public.checklist_template_items for select to authenticated using (is_staff());
create policy checklist_items_write on public.checklist_template_items for all to authenticated
  using (has_permission('settings.manage')) with check (has_permission('settings.manage'));

create policy evaluations_select on public.evaluations for select to authenticated
  using (can_read_case(case_file_id));
create policy evaluations_insert on public.evaluations for insert to authenticated
  with check (has_permission('evaluations.write') and can_read_case(case_file_id));
create policy evaluations_update on public.evaluations for update to authenticated
  using (has_permission('evaluations.write') and can_read_case(case_file_id))
  with check (has_permission('evaluations.write') and can_read_case(case_file_id));

create policy evaluation_items_select on public.evaluation_items for select to authenticated
  using (exists (select 1 from public.evaluations e where e.id = evaluation_id and can_read_case(e.case_file_id)));
create policy evaluation_items_insert on public.evaluation_items for insert to authenticated
  with check (has_permission('evaluations.write')
              and exists (select 1 from public.evaluations e where e.id = evaluation_id and can_read_case(e.case_file_id)));
create policy evaluation_items_update on public.evaluation_items for update to authenticated
  using (has_permission('evaluations.write')
         and exists (select 1 from public.evaluations e where e.id = evaluation_id and can_read_case(e.case_file_id)))
  with check (has_permission('evaluations.write'));

create policy inspections_select on public.inspections for select to authenticated
  using (can_read_case(case_file_id));
create policy inspections_write on public.inspections for all to authenticated
  using (has_permission('evaluations.write') and can_read_case(case_file_id))
  with check (has_permission('evaluations.write') and can_read_case(case_file_id));

-- OPORTUNIDADES (solo inversionistas APROBADOS ven las PUBLICADAS)
create policy opportunities_select on public.opportunities for select to authenticated
  using (has_permission('opportunities.read')
         or has_permission('opportunities.manage')
         or (status = 'publicada' and is_approved_investor()));
create policy opportunities_write on public.opportunities for all to authenticated
  using (has_permission('opportunities.manage')) with check (has_permission('opportunities.manage'));

create policy opportunity_photos_select on public.opportunity_photos for select to authenticated
  using (exists (select 1 from public.opportunities o where o.id = opportunity_id
                 and (has_permission('opportunities.read') or has_permission('opportunities.manage')
                      or (o.status = 'publicada' and is_approved_investor()))));
create policy opportunity_photos_write on public.opportunity_photos for all to authenticated
  using (has_permission('opportunities.manage')) with check (has_permission('opportunities.manage'));

-- INTERESES
create policy interests_select on public.investor_interests for select to authenticated
  using (investor_id = current_investor_id() or has_permission('interests.read') or has_permission('interests.manage'));
create policy interests_insert on public.investor_interests for insert to authenticated
  with check (investor_id = current_investor_id()
              and is_approved_investor()
              and status = 'registrado'
              and exists (select 1 from public.opportunities o where o.id = opportunity_id and o.status = 'publicada'));
create policy interests_update on public.investor_interests for update to authenticated
  using (investor_id = current_investor_id() or has_permission('interests.manage'))
  with check (investor_id = current_investor_id() or has_permission('interests.manage'));

-- OPERACIONES, PODERES Y DESEMBOLSOS
create policy operations_select on public.operations for select to authenticated
  using (has_permission('operations.read') or has_permission('operations.manage'));
create policy operations_write on public.operations for all to authenticated
  using (has_permission('operations.manage')) with check (has_permission('operations.manage'));

create policy operation_investors_select on public.operation_investors for select to authenticated
  using (has_permission('operations.read') or has_permission('operations.manage'));
create policy operation_investors_write on public.operation_investors for all to authenticated
  using (has_permission('operations.manage')) with check (has_permission('operations.manage'));

create policy poa_select on public.powers_of_attorney for select to authenticated
  using (has_permission('operations.read') or has_permission('operations.manage')
         or (investor_id is not null and investor_id = current_investor_id())
         or (owner_id is not null and owner_id = current_owner_id()));
create policy poa_write on public.powers_of_attorney for all to authenticated
  using (has_permission('operations.manage')) with check (has_permission('operations.manage'));

create policy disbursements_select on public.direct_disbursements for select to authenticated
  using (has_permission('operations.read') or has_permission('operations.manage'));
create policy disbursements_write on public.direct_disbursements for all to authenticated
  using (has_permission('operations.manage')) with check (has_permission('operations.manage'));

-- COMISIONES
create policy commissions_select on public.commissions for select to authenticated
  using (has_permission('commissions.read') or has_permission('commissions.manage'));
create policy commissions_write on public.commissions for all to authenticated
  using (has_permission('commissions.manage')) with check (has_permission('commissions.manage'));

create policy commission_movements_select on public.commission_movements for select to authenticated
  using (has_permission('commissions.read') or has_permission('commissions.manage'));
create policy commission_movements_write on public.commission_movements for all to authenticated
  using (has_permission('commissions.manage')) with check (has_permission('commissions.manage'));

-- TAREAS Y ACTIVIDADES
create policy tasks_select on public.tasks for select to authenticated
  using (is_staff() and (assigned_to = auth.uid() or created_by = auth.uid() or has_permission('tasks.manage')));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (created_by = auth.uid() and has_permission('crm.write')
              and (assigned_to = auth.uid() or has_permission('tasks.manage')));
create policy tasks_update on public.tasks for update to authenticated
  using (is_staff() and (assigned_to = auth.uid() or has_permission('tasks.manage')))
  with check (is_staff() and (assigned_to = auth.uid() or has_permission('tasks.manage')));
create policy tasks_delete on public.tasks for delete to authenticated
  using (has_permission('tasks.manage'));

create policy activities_select on public.activities for select to authenticated
  using (is_staff() and (
    (case_file_id is not null and can_read_case(case_file_id))
    or (case_file_id is null and (has_permission('operations.read') or has_permission('investors.read')))));
create policy activities_insert on public.activities for insert to authenticated
  with check (actor_id = auth.uid() and has_permission('crm.write')
              and (case_file_id is null or can_read_case(case_file_id)));

-- NOTIFICACIONES
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- PROTECCIÓN DE DATOS
create policy consents_select on public.consents for select to authenticated
  using (user_id = auth.uid() or has_permission('privacy.manage'));
create policy consents_insert on public.consents for insert to authenticated
  with check (user_id = auth.uid());

create policy dsr_select on public.data_subject_requests for select to authenticated
  using (user_id = auth.uid() or has_permission('privacy.manage'));
create policy dsr_insert on public.data_subject_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'recibida' and handled_by is null and response is null);
create policy dsr_update on public.data_subject_requests for update to authenticated
  using (has_permission('privacy.manage')) with check (has_permission('privacy.manage'));
