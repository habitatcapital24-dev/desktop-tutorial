-- =============================================================================
-- HÁBITAT CAPITAL — Migración 5: configuración inicial
-- Roles, permisos, documentos requeridos, listas de verificación y
-- parámetros de comisión. Todo es editable posteriormente.
-- =============================================================================

insert into public.permissions (code, description) values
  ('users.manage',          'Administrar usuarios internos y sus roles'),
  ('settings.manage',       'Modificar configuración, plantillas y documentos requeridos'),
  ('audit.read',            'Consultar la bitácora de auditoría'),
  ('privacy.manage',        'Gestionar solicitudes de titulares de datos (LOPDP)'),
  ('owners.read_pii',       'Ver datos personales de todos los propietarios'),
  ('owners.manage',         'Registrar propietarios captados fuera de la plataforma'),
  ('cases.read_all',        'Ver todos los expedientes'),
  ('cases.read_assigned',   'Ver los expedientes asignados'),
  ('cases.update',          'Editar expedientes, solicitudes e inmuebles'),
  ('cases.assign',          'Asignar responsables a expedientes'),
  ('cases.change_status',   'Cambiar el estado de un expediente'),
  ('documents.read',        'Ver y descargar documentos'),
  ('documents.review',      'Revisar documentos y marcar su estado'),
  ('evaluations.write',     'Completar evaluaciones, listas de verificación e inspecciones'),
  ('investors.read',        'Ver perfiles de inversionistas'),
  ('investors.manage',      'Registrar y editar inversionistas'),
  ('investors.approve',     'Aprobar o rechazar perfiles de inversionistas'),
  ('opportunities.read',    'Ver oportunidades (incluye borradores)'),
  ('opportunities.manage',  'Crear y publicar oportunidades'),
  ('interests.read',        'Ver intereses registrados por inversionistas'),
  ('interests.manage',      'Gestionar intereses de inversionistas'),
  ('operations.read',       'Ver operaciones, poderes y desembolsos'),
  ('operations.manage',     'Gestionar operaciones, poderes y desembolsos'),
  ('commissions.read',      'Ver comisiones'),
  ('commissions.manage',    'Registrar comisiones, facturas y cobros'),
  ('tasks.manage',          'Crear y asignar tareas a cualquier miembro del equipo'),
  ('crm.write',             'Registrar actividades, notas y tareas propias'),
  ('reports.export',        'Exportar reportes CSV / Excel');

insert into public.roles (code, name, description) values
  ('admin_general',           'Administrador general',       'Acceso total, incluida la gestión de usuarios y configuración'),
  ('coordinador_operaciones', 'Coordinador de operaciones',  'Coordina expedientes, equipo, operaciones y comisiones'),
  ('analista_inmobiliario',   'Analista inmobiliario',       'Evaluación técnica, arquitectónica y financiera de inmuebles'),
  ('analista_documental',     'Analista documental',         'Revisión documental, registral y jurídica preliminar'),
  ('asesor_comercial',        'Asesor comercial',            'Relación con inversionistas y seguimiento de expedientes asignados'),
  ('consulta',                'Usuario de consulta',         'Solo lectura de indicadores y expedientes, sin datos personales');

-- Administrador general: todos los permisos.
insert into public.role_permissions (role_id, permission_code)
select r.id, p.code from public.roles r cross join public.permissions p
where r.code = 'admin_general';

insert into public.role_permissions (role_id, permission_code)
select r.id, x.code
from public.roles r
join (values
  ('coordinador_operaciones', 'audit.read'),
  ('coordinador_operaciones', 'owners.read_pii'),
  ('coordinador_operaciones', 'owners.manage'),
  ('coordinador_operaciones', 'cases.read_all'),
  ('coordinador_operaciones', 'cases.update'),
  ('coordinador_operaciones', 'cases.assign'),
  ('coordinador_operaciones', 'cases.change_status'),
  ('coordinador_operaciones', 'documents.read'),
  ('coordinador_operaciones', 'documents.review'),
  ('coordinador_operaciones', 'evaluations.write'),
  ('coordinador_operaciones', 'investors.read'),
  ('coordinador_operaciones', 'investors.manage'),
  ('coordinador_operaciones', 'investors.approve'),
  ('coordinador_operaciones', 'opportunities.read'),
  ('coordinador_operaciones', 'opportunities.manage'),
  ('coordinador_operaciones', 'interests.read'),
  ('coordinador_operaciones', 'interests.manage'),
  ('coordinador_operaciones', 'operations.read'),
  ('coordinador_operaciones', 'operations.manage'),
  ('coordinador_operaciones', 'commissions.read'),
  ('coordinador_operaciones', 'commissions.manage'),
  ('coordinador_operaciones', 'tasks.manage'),
  ('coordinador_operaciones', 'crm.write'),
  ('coordinador_operaciones', 'reports.export'),

  ('analista_inmobiliario', 'owners.read_pii'),
  ('analista_inmobiliario', 'cases.read_all'),
  ('analista_inmobiliario', 'cases.update'),
  ('analista_inmobiliario', 'cases.change_status'),
  ('analista_inmobiliario', 'documents.read'),
  ('analista_inmobiliario', 'evaluations.write'),
  ('analista_inmobiliario', 'opportunities.read'),
  ('analista_inmobiliario', 'crm.write'),

  ('analista_documental', 'owners.read_pii'),
  ('analista_documental', 'cases.read_all'),
  ('analista_documental', 'cases.update'),
  ('analista_documental', 'cases.change_status'),
  ('analista_documental', 'documents.read'),
  ('analista_documental', 'documents.review'),
  ('analista_documental', 'evaluations.write'),
  ('analista_documental', 'crm.write'),

  ('asesor_comercial', 'cases.read_assigned'),
  ('asesor_comercial', 'investors.read'),
  ('asesor_comercial', 'investors.manage'),
  ('asesor_comercial', 'opportunities.read'),
  ('asesor_comercial', 'interests.read'),
  ('asesor_comercial', 'interests.manage'),
  ('asesor_comercial', 'operations.read'),
  ('asesor_comercial', 'crm.write'),

  ('consulta', 'cases.read_all'),
  ('consulta', 'opportunities.read'),
  ('consulta', 'interests.read'),
  ('consulta', 'operations.read'),
  ('consulta', 'commissions.read')
) as x (role_code, code) on x.role_code = r.code;

-- Documentos requeridos (configurables).
insert into public.document_requirements (code, name, description, category, is_required, condition, sort_order) values
  ('fotos_exteriores',   'Fotografías exteriores',              'Fachada y entorno del inmueble.',                                  'foto_exterior',           true,  null,          10),
  ('fotos_interiores',   'Fotografías interiores',              'Ambientes interiores.',                                            'foto_interior',           true,  null,          20),
  ('fotos_areas',        'Fotografías de áreas principales',    'Sala, cocina, dormitorios, baños.',                                'foto_areas_principales',  true,  null,          30),
  ('irm',                'Informe de Regulación Metropolitana (IRM)', 'Aplica a inmuebles ubicados en el Distrito Metropolitano de Quito.', 'irm',              true,  'solo_quito',  40),
  ('certificado_gravamenes', 'Certificado de gravámenes',       'Emitido por el Registro de la Propiedad. Se recomienda que sea reciente.', 'certificado_gravamenes', false, null,   50),
  ('escritura',          'Escritura o información registral',   'Copia de la escritura o datos de inscripción.',                    'escritura_info_registral', true, null,          60),
  ('planos',             'Planos arquitectónicos',              'Si existen.',                                                      'planos',                  false, null,          70),
  ('otros',              'Otros documentos relevantes',         'Cualquier documento que aporte a la evaluación.',                  'otro',                    false, null,          80);

-- Listas de verificación (versión 1).
with t as (
  insert into public.checklist_templates (type, name) values
    ('revision_documental',     'Revisión documental'),
    ('evaluacion_registral',    'Evaluación registral'),
    ('inspeccion_fisica',       'Inspección física'),
    ('analisis_arquitectonico', 'Análisis arquitectónico'),
    ('evaluacion_financiera',   'Evaluación financiera preliminar'),
    ('revision_juridica',       'Revisión jurídica'),
    ('viabilidad',              'Viabilidad de la operación')
  returning id, type
)
insert into public.checklist_template_items (template_id, label, help_text, sort_order)
select t.id, x.label, x.help, x.ord
from t
join (values
  ('revision_documental', 'Identificación del propietario verificada contra documento original', '', 10),
  ('revision_documental', 'Escritura o información registral recibida y legible', '', 20),
  ('revision_documental', 'Certificado de gravámenes recibido y con fecha reciente', 'Registrar la fecha de emisión en observaciones.', 30),
  ('revision_documental', 'IRM recibido (si aplica)', '', 40),
  ('revision_documental', 'Coincidencia de titular entre documentos', '', 50),
  ('revision_documental', 'Fotografías suficientes y actuales', '', 60),

  ('evaluacion_registral', 'Titularidad confirmada en el Registro de la Propiedad', '', 10),
  ('evaluacion_registral', 'Hipotecas vigentes identificadas', '', 20),
  ('evaluacion_registral', 'Prohibiciones de enajenar / embargos identificados', '', 30),
  ('evaluacion_registral', 'Otras limitaciones de dominio', '', 40),
  ('evaluacion_registral', 'Coincidencia de linderos y superficie', '', 50),

  ('inspeccion_fisica', 'Visita realizada y fotografías tomadas por el equipo', '', 10),
  ('inspeccion_fisica', 'Estado de estructura, cubierta y acabados', '', 20),
  ('inspeccion_fisica', 'Instalaciones eléctricas, sanitarias y de agua', '', 30),
  ('inspeccion_fisica', 'Ocupación actual verificada', '', 40),
  ('inspeccion_fisica', 'Accesos, servicios y entorno', '', 50),

  ('analisis_arquitectonico', 'Correspondencia de planos con lo construido', '', 10),
  ('analisis_arquitectonico', 'Cumplimiento de regulación de uso de suelo (IRM)', '', 20),
  ('analisis_arquitectonico', 'Ampliaciones no regularizadas', '', 30),
  ('analisis_arquitectonico', 'Habitabilidad para la modalidad de ocupación propuesta', '', 40),

  ('evaluacion_financiera', 'Valor comercial de referencia estimado (fuente registrada)', '', 10),
  ('evaluacion_financiera', 'Relación capital solicitado / valor del inmueble', '', 20),
  ('evaluacion_financiera', 'Plazo propuesto razonable', '', 30),
  ('evaluacion_financiera', 'Comisión de gestión estimada', '', 40),

  ('revision_juridica', 'Capacidad legal del propietario para contratar', '', 10),
  ('revision_juridica', 'Situación de cónyuge / sociedad conyugal / copropietarios', '', 20),
  ('revision_juridica', 'Gravámenes compatibles con la anticresis', '', 30),
  ('revision_juridica', 'Poderes de representación revisados (si aplica)', '', 40),
  ('revision_juridica', 'Minuta revisada por abogado', '', 50),

  ('viabilidad', 'Revisión documental completada', '', 10),
  ('viabilidad', 'Evaluación registral completada', '', 20),
  ('viabilidad', 'Inspección física completada', '', 30),
  ('viabilidad', 'Evaluación financiera completada', '', 40),
  ('viabilidad', 'Revisión jurídica completada', '', 50),
  ('viabilidad', 'Recomendación del coordinador', '', 60)
) as x (type, label, help, ord) on x.type::public.checklist_type = t.type;

-- Parámetros de comisión.
-- Propietario: 10 % de referencia. Inversionista: 1 % previsto, DESACTIVADO.
insert into public.app_settings (key, value, description) values
  ('commission.owner',    '{"rate_percent": 10, "enabled": true}',  'Comisión de referencia cobrada al propietario sobre el valor de la operación'),
  ('commission.investor', '{"rate_percent": 1, "enabled": false}',  'Comisión por gestión cobrada al inversionista sobre el monto invertido (prevista, aún no activa)'),
  ('privacy.policy_version', '"2026-10-borrador"',                  'Versión vigente del aviso de privacidad (PENDIENTE DE REVISIÓN JURÍDICA)');
