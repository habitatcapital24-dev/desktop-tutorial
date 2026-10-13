-- =============================================================================
-- HÁBITAT CAPITAL — Migración 6: indicadores del panel administrativo
-- Devuelve conteos agregados (sin datos personales). Cada indicador se
-- calcula solo si el usuario tiene el permiso correspondiente; en caso
-- contrario se devuelve null.
-- =============================================================================

create or replace function public.dashboard_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_cases boolean := public.has_permission('cases.read_all');
  v_investors boolean := public.has_permission('investors.read');
  v_opps boolean := public.has_permission('opportunities.read') or public.has_permission('opportunities.manage');
  v_interests boolean := public.has_permission('interests.read') or public.has_permission('interests.manage');
  v_ops boolean := public.has_permission('operations.read') or public.has_permission('operations.manage');
  v_comm boolean := public.has_permission('commissions.read') or public.has_permission('commissions.manage');
  v_result jsonb;
begin
  if not public.is_staff() then
    raise exception 'No autorizado' using errcode = 'insufficient_privilege';
  end if;

  select jsonb_build_object(
    'owners_total',            case when v_cases then (select count(*) from public.owners) end,
    'cases_total',             case when v_cases then (select count(*) from public.case_files) end,
    'cases_pending_docs',      case when v_cases then (select count(*) from public.case_files
                                 where status in ('pendiente_documentacion', 'requiere_informacion_adicional')) end,
    'cases_in_evaluation',     case when v_cases then (select count(*) from public.case_files
                                 where status in ('en_revision_documental', 'en_evaluacion_tecnica',
                                                  'en_evaluacion_financiera', 'en_analisis_viabilidad')) end,
    'cases_by_status',         case when v_cases then (select coalesce(jsonb_object_agg(status, n), '{}')
                                 from (select status, count(*) n from public.case_files group by status) s) end,
    'applications_draft',      case when v_cases then (select count(*) from public.applications where status = 'borrador') end,
    'investors_total',         case when v_investors then (select count(*) from public.investors) end,
    'investors_approved',      case when v_investors then (select count(*) from public.investors where status = 'aprobado') end,
    'investors_in_review',     case when v_investors then (select count(*) from public.investors where status = 'en_revision') end,
    'opportunities_published', case when v_opps then (select count(*) from public.opportunities where status = 'publicada') end,
    'interests_total',         case when v_interests then (select count(*) from public.investor_interests
                                 where status not in ('retirado', 'descartado')) end,
    'operations_negotiation',  case when v_ops then (select count(*) from public.operations where status = 'en_negociacion') end,
    'operations_formalization',case when v_ops then (select count(*) from public.operations where status = 'en_formalizacion') end,
    'operations_concluded',    case when v_ops then (select count(*) from public.operations where status = 'concluida') end,
    'commissions_generated',   case when v_comm then (select coalesce(sum(total_amount), 0) from public.commissions
                                 where status in ('acordada', 'facturada', 'cobrada')) end,
    'commissions_estimated',   case when v_comm then (select coalesce(sum(total_amount), 0) from public.commissions
                                 where status = 'estimada') end,
    'commissions_pending',     case when v_comm then (select coalesce(sum(balance_amount), 0) from public.commissions
                                 where status in ('acordada', 'facturada')) end,
    'my_open_tasks',           (select count(*) from public.tasks
                                 where assigned_to = auth.uid() and status in ('pendiente', 'en_progreso')),
    'team_open_tasks',         case when public.has_permission('tasks.manage') then (select count(*) from public.tasks
                                 where status in ('pendiente', 'en_progreso')) end
  ) into v_result;

  return v_result;
end;
$$;

revoke execute on function public.dashboard_metrics() from public, anon;
