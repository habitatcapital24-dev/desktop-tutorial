# HÁBITAT CAPITAL — Inspección del entorno y propuesta técnica v1

> Documento de trabajo. Versión 0.1 — octubre de 2026.
> No constituye asesoría jurídica. Los puntos legales señalados deben ser validados por un abogado ecuatoriano antes de operar en producción.

---

## 1. Resultado de la inspección del entorno

### 1.1 Repositorio

| Elemento | Hallazgo |
|---|---|
| Repositorio | `habitatcapital24-dev/desktop-tutorial` |
| Contenido | Un único `README.md` generado por el tutorial de GitHub Desktop. |
| Historial | Un solo commit ("Initial commit"). |
| Proyecto existente | **No existe código, configuración ni dependencias.** Se parte de cero. |

Conclusión: no hay archivos que puedan romperse ni trabajo previo que preservar, salvo el `README.md`, que se reemplazará por la documentación del proyecto en la Fase 1 (su contenido actual es solo texto del tutorial).

### 1.2 Herramientas disponibles en el entorno de desarrollo (nube)

| Herramienta | Versión | Uso previsto |
|---|---|---|
| Node.js | 22.22 (LTS) | Ejecutar Next.js |
| npm / pnpm | 10.9 / 10.28 | Gestor de paquetes (se usará **npm** por ser el más sencillo en Windows) |
| Git | 2.43 | Control de versiones |
| PostgreSQL (cliente y servidor) | 16.15 | Probar migraciones y políticas RLS localmente |
| Python | 3.13 | No requerido |
| Docker | 29.8 (cliente; el servicio no está activo) | No es imprescindible |
| Supabase CLI | No instalado | Se usará vía `npx supabase` (sin instalación global) |
| Acceso a npm | Disponible | Instalación de dependencias posible |

Versiones actuales verificadas en npm: Next.js 16.4, Tailwind CSS 4.3, `@supabase/ssr` 0.12.

### 1.3 Lo que **no** existe y deberá crearse

- Cuenta y proyecto de Supabase (base de datos, autenticación, almacenamiento).
- Cuenta de despliegue (Vercel u otra) — solo a partir de la Fase 6.
- Dominio (ej. `habitatcapital.ec`) y correo transaccional — Fase 4/6.
- Clave de API de IA — opcional, Fase 5.

### 1.4 Modelo operativo confirmado por HÁBITAT CAPITAL

| Punto | Definición |
|---|---|
| Figura societaria | Sociedad por Acciones Simplificada (SAS) con objeto social inmobiliario. |
| Rol | Contacto, estructuración y gestión entre propietario e inversionista. |
| Manejo de dinero | **HÁBITAT CAPITAL nunca recibe ni custodia el capital.** El dinero va directamente del inversionista al propietario. |
| Ingreso | Comisión por gestión (referencia 10 % del valor de la operación). |
| Representación | A futuro, el inversionista podrá otorgar un **poder** para que HÁBITAT CAPITAL lo represente en la notaría. |

Consecuencias para el diseño de la plataforma:

- No existirán pagos, cuentas, billeteras ni pasarelas para el capital de la operación.
- La plataforma solo **registra como información** que el desembolso directo ocurrió (fecha, monto declarado, referencia y comprobante cargado), para seguimiento y trazabilidad. No procesa ni verifica el pago.
- Se agrega el registro de **poderes**: mandante, tipo (especial/general), notaría, fecha de otorgamiento, vigencia, facultades, documento y estado (vigente/revocado/vencido). El sistema avisa cuando un poder está por vencer e impide asociarlo a una operación si está revocado o vencido.

---

## 2. Arquitectura propuesta

```
                ┌──────────────────────────────────────────────┐
 Navegador ───▶ │  Next.js (App Router, TypeScript, Tailwind)  │
 (PC/tablet/    │  ─ Páginas públicas, portales y panel        │
  teléfono)     │  ─ Server Actions / Route Handlers           │
                │  ─ Validación con Zod en el servidor         │
                │  ─ Control de permisos en servidor           │
                └───────────────┬──────────────────────────────┘
                                │  (clave pública + sesión del usuario;
                                │   la clave de servicio nunca sale del servidor)
                ┌───────────────▼──────────────────────────────┐
                │  Supabase                                    │
                │  ─ PostgreSQL + Row Level Security (RLS)     │
                │  ─ Auth (correo/contraseña, recuperación)    │
                │  ─ Storage: buckets PRIVADOS + URLs firmadas │
                └───────────────┬──────────────────────────────┘
                                │ (Fase 5, opcional, con controles de privacidad)
                        ┌───────▼────────┐
                        │ Proveedor IA   │
                        └────────────────┘
```

### 2.1 Elección de herramientas y justificación

| Capa | Herramienta | Por qué |
|---|---|---|
| Aplicación | **Next.js + TypeScript** | Un solo proyecto para frontend y backend; tipado que reduce errores; amplia comunidad. |
| Estilos | **Tailwind CSS** | Diseño propio (sin apariencia de plantilla), responsivo, sin librerías visuales pesadas. |
| Componentes | Componentes propios + íconos `lucide-react` | Control total de la identidad visual (azul oscuro, blanco, dorado). |
| Base de datos | **PostgreSQL (Supabase)** | Relacional, robusto, ideal para expedientes, auditoría y reportes. |
| Seguridad de datos | **RLS en PostgreSQL** | Los permisos se aplican en la base de datos: aunque alguien manipule la interfaz, no puede leer expedientes ajenos. |
| Autenticación | **Supabase Auth** | Contraseñas con hash seguro, recuperación de contraseña, sesiones; se puede activar 2FA para el equipo interno. |
| Documentos | **Supabase Storage (privado)** | Archivos nunca públicos; se entregan con URLs firmadas de pocos minutos tras verificar permisos. |
| Validación | **Zod** | Mismas reglas en formularios y servidor. |
| Gráficos | Recharts | Indicadores del dashboard. |
| Reportes | CSV nativo + `exceljs` (Excel) | Exportación de comisiones y expedientes. |
| Pruebas | Vitest (lógica), pruebas SQL de RLS, Playwright (flujos) | Pruebas de permisos son críticas en este negocio. |
| Migraciones | Archivos SQL versionados en `supabase/migrations` | La estructura de la base queda en Git y es reproducible. |

**Alternativa evaluada:** Next.js + Prisma + PostgreSQL propio + Auth.js. Descartada para v1 porque exige operar servidor de base de datos, almacenamiento de archivos y autenticación por separado (más costo y más superficie de ataque). Supabase se puede abandonar más adelante porque es PostgreSQL estándar.

### 2.2 Principios de seguridad aplicados desde el inicio

1. **Defensa en profundidad:** permisos verificados en servidor **y** en la base (RLS). Ocultar botones es solo comodidad visual.
2. **Mínimo privilegio:** cada rol ve solo lo necesario; inversionistas nunca acceden a tablas de propietarios — solo a una vista "oportunidad" anonimizada.
3. **Separación de datos sensibles:** dirección exacta, cédula y datos de contacto del propietario viven en tablas distintas a los datos publicables.
4. **Secretos fuera del código:** `.env.local` (ignorado por Git) + `.env.example` sin valores.
5. **Auditoría sin datos sensibles:** se registra quién, qué acción, sobre qué registro y cuándo; nunca contenido de documentos ni contraseñas.
6. **Validación de archivos:** tipo real (firma del archivo, no solo extensión), PDF/JPG/PNG, tamaño máximo, nombres aleatorios.

---

## 3. Modelo de datos (resumen)

Diseño normalizado; detalle completo en la migración SQL de la Fase 1.

| Tabla | Propósito | Relaciones clave |
|---|---|---|
| `profiles` | Usuario de la plataforma (extiende `auth.users`) | 1:1 con `auth.users` |
| `roles`, `permissions`, `role_permissions`, `user_roles` | Roles y permisos configurables | N:M |
| `owners` | Datos del propietario (sensibles) | 1:1 `profiles` |
| `investors` | Perfil del inversionista + estado de aprobación | 1:1 `profiles` |
| `properties` | Datos físicos del inmueble | N:1 `owners` |
| `property_private_details` | Dirección exacta, datos registrales (restringido) | 1:1 `properties` |
| `applications` | Solicitud de anticresis (borrador → enviada) | N:1 `owners`, `properties` |
| `case_files` (expedientes) | Código único `HC-2026-000123`, estado, responsable | 1:1 `applications` |
| `case_status_history` | Cada cambio de estado con autor y fecha | N:1 `case_files` |
| `documents` | Metadatos del archivo + estado (pendiente/recibido/observado/revisado) | N:1 `case_files` |
| `document_requirements` | Lista configurable de documentos requeridos | — |
| `checklist_templates`, `checklist_items` | Plantillas A–G (documental, registral, inspección, etc.) | — |
| `evaluations`, `evaluation_items` | Ejecución de cada checklist con revisor y fecha | N:1 `case_files` |
| `inspections` | Inspecciones programadas/realizadas | N:1 `case_files` |
| `opportunities` | Versión publicable y anonimizada del expediente | 1:1 `case_files` |
| `opportunity_photos` | Fotos **autorizadas** para publicación | N:1 `opportunities` |
| `investor_interests` | Registro de interés (no vinculante) | N:1 `investors`, `opportunities` |
| `operations` | Operación en negociación/formalización/concluida | N:1 `case_files` |
| `operation_parties` | Inversionistas participantes | N:M |
| `powers_of_attorney` | Poderes otorgados a HÁBITAT CAPITAL: facultades, notaría, vigencia, estado | N:1 `investors` (o `owners`), N:M `operations` |
| `direct_disbursements` | Registro **informativo** del desembolso directo inversionista → propietario (no procesa pagos) | N:1 `operations` |
| `commissions` | Valor, %, estados estimada/acordada/facturada/cobrada/anulada | N:1 `operations` |
| `commission_payments` | Facturas y cobros registrados manualmente | N:1 `commissions` |
| `tasks` | Tareas, responsable, fecha límite, recordatorio | N:1 `case_files` (opcional) |
| `activities` | Línea de tiempo CRM (contacto, llamada, reunión…) | N:1 `case_files` |
| `notifications` | Notificaciones internas por usuario | N:1 `profiles` |
| `consents` | Consentimientos otorgados (versión de política, fecha, IP) | N:1 `profiles` |
| `data_subject_requests` | Solicitudes de acceso, rectificación, eliminación (LOPDP) | N:1 `profiles` |
| `audit_logs` | Bitácora inmutable (solo inserción) | — |

Todas las tablas incluyen `id` (UUID), `created_at`, `updated_at` y, cuando corresponde, `created_by` y `status`.

---

## 4. Costos potenciales de servicios externos

Precios de referencia públicos; confirmar en cada sitio antes de contratar.

| Servicio | Fase | Opción gratuita | Opción de pago (aprox.) |
|---|---|---|---|
| Supabase | 1 | Plan Free: 500 MB de base, 1 GB de archivos; **el proyecto se pausa tras 1 semana sin uso; sin copias de seguridad descargables** | Plan Pro ≈ **USD 25/mes** (recomendado para producción: copias diarias, sin pausa) |
| Hosting (Vercel) | 6 | Plan Hobby **no permite uso comercial** | Pro ≈ **USD 20/mes por usuario** · Alternativas: Netlify, Railway, servidor propio |
| Dominio `.ec` / `.com` | 6 | — | ≈ USD 15–60/año según extensión |
| Correo transaccional (Resend, etc.) | 4 | ≈ 3 000 correos/mes gratis | ≈ USD 20/mes |
| IA (Claude u otro) | 5 | — | Pago por uso; para resúmenes internos, típicamente **USD 5–50/mes** al volumen inicial. Opcional. |
| Monitoreo de errores (Sentry) | 6 | Plan gratuito suficiente | — |

**Fases 1 a 3 pueden desarrollarse con costo USD 0** usando el plan gratuito de Supabase. El costo mínimo realista en producción es **≈ USD 45–50/mes** (Supabase Pro + hosting comercial), más dominio.

---

## 5. Riesgos más importantes

### 5.1 Riesgos legales y regulatorios (requieren abogado ecuatoriano)

| # | Riesgo | Por qué importa | Medida en v1 |
|---|---|---|---|
| L1 | **Calificación como plataforma de financiamiento colaborativo** | La Ley Orgánica de Emprendimiento e Innovación regula las plataformas que conectan promotores de proyectos con inversionistas, bajo control de la Superintendencia de Compañías. Un portal que muestra "oportunidades" a múltiples inversionistas podría encajar en esa figura. | Sin transferencias, sin cuentas, sin rentabilidades prometidas; acceso solo a inversionistas aprobados; avisos de no vinculación. **Validar antes de abrir el portal de inversionistas al público.** |
| L2 | **Captación ilegal de dinero / intermediación financiera** | El COIP sanciona la captación de recursos del público sin autorización; el Código Orgánico Monetario y Financiero reserva la intermediación a entidades autorizadas. | **Riesgo reducido** por el modelo confirmado: el dinero va directo del inversionista al propietario y la empresa no lo toca. Mantener esa regla también fuera de la plataforma (nunca recibir el capital en cuentas de la empresa) y reflejarla en contratos y publicidad. |
| L9 | **Representación mediante poder** | Al actuar como mandatario del inversionista, la empresa asume responsabilidades del mandato (actuar dentro de las facultades, rendir cuentas). Si además cobra comisión sobre la misma operación, conviene revisar posibles conflictos de interés y dejar claro quién paga la comisión. El poder debe limitar expresamente que la empresa **no recibe dinero** en nombre del inversionista. | Registro de poderes con facultades y vigencia; control para no usar poderes vencidos o revocados. Modelos de poder redactados por abogado. |
| L3 | **Naturaleza de la anticresis** (Código Civil, título "De la anticresis") | Es un contrato real sobre inmueble que debe otorgarse por escritura e inscribirse; tiene reglas propias sobre frutos, intereses y restitución. Varios inversionistas en una sola anticresis o anticresis sobre inmuebles hipotecados plantean preguntas específicas. | La plataforma solo gestiona información; no genera contratos automáticamente. |
| L4 | **Corretaje inmobiliario** | Cobrar comisión por intermediar operaciones sobre inmuebles puede requerir cumplir normativa de corredores de bienes raíces. | Confirmar habilitaciones de la empresa y su personal. |
| L5 | **Prevención de lavado de activos (UAFE)** | El sector inmobiliario y sus intermediarios suelen ser sujetos obligados a reportar. | El modelo de datos deja espacio para debida diligencia (KYC) de inversionistas; definir con el oficial de cumplimiento. |
| L6 | **Protección de datos (LOPDP)** | Se tratan datos personales, financieros y patrimoniales; se requiere base de legitimación, aviso de privacidad, atención de derechos, medidas de seguridad, notificación de vulneraciones y, posiblemente, registro ante la Superintendencia de Protección de Datos Personales y un delegado de protección de datos. | Consentimientos versionados, módulo de solicitudes de titulares, auditoría, cifrado y control de acceso. |
| L7 | **Transferencia internacional de datos** | Supabase y los proveedores de IA alojan datos fuera de Ecuador (región más cercana: São Paulo). La LOPDP regula transferencias internacionales. | Elegir región São Paulo; evaluar cláusulas contractuales; no enviar documentos personales a IA sin evaluación. |
| L8 | **Publicidad de oportunidades** | Mostrar "rentabilidad" o "capital garantizado" puede considerarse publicidad engañosa o oferta pública. | Textos prudentes, avisos legales visibles, sin promesas de rentabilidad. |

**Textos legales** (aviso de privacidad, términos de uso, consentimiento, aviso de no vinculación del interés) se incluirán como **borradores marcados "PENDIENTE DE REVISIÓN JURÍDICA"**.

### 5.2 Riesgos técnicos

| # | Riesgo | Mitigación |
|---|---|---|
| T1 | Error en políticas RLS que exponga expedientes ajenos | Pruebas automatizadas de permisos por cada rol antes de cada cambio. |
| T2 | Filtración de documentos | Buckets privados, URLs firmadas de corta duración, verificación de propiedad del expediente. |
| T3 | Plan gratuito de Supabase se pausa / sin respaldos | Pasar a Pro antes de cargar datos reales. |
| T4 | Archivos maliciosos | Validación de tipo real y tamaño; (Fase 6) antivirus. |
| T5 | Dependencia de un proveedor | PostgreSQL estándar y migraciones en SQL → portabilidad. |
| T6 | Errores de la IA | La IA solo propone; todo resultado se marca "borrador / requiere revisión humana". |

---

## 6. Plan de implementación

### Fase 1 — Fundamentos (siguiente paso, tras su autorización)

| Entregable | Detalle |
|---|---|
| Proyecto Next.js | TypeScript, Tailwind, ESLint, estructura de carpetas por módulo. |
| Identidad visual | Paleta azul oscuro / blanco / dorado, tipografía, componentes base (botones, campos, tarjetas, insignias de estado). |
| Página de presentación | Landing en español explicando el servicio, con avisos legales prudentes. |
| Base de datos | Migración SQL inicial con **todas** las tablas del punto 3, enumeraciones de estados, índices y generador de código de expediente. |
| RLS | Políticas por rol para todas las tablas. |
| Autenticación | Registro (propietario / inversionista), inicio de sesión, cierre, recuperación de contraseña, consentimiento de privacidad. |
| Roles | 6 roles internos + propietario + inversionista; permisos verificados en servidor. |
| Esqueleto de portales | Rutas protegidas `/propietario`, `/inversionista`, `/admin` con navegación. |
| Auditoría | Función y disparadores que registran cambios relevantes. |
| Pruebas | Pruebas unitarias y **pruebas de RLS** contra PostgreSQL. |
| Documentación | `README` con instalación paso a paso en **Windows**, `.env.example`. |

### Fases siguientes

| Fase | Contenido |
|---|---|
| 2 — Operación interna | Dashboard, expedientes, carga de documentos, checklists A–G, tareas. |
| 3 — Portales | Formulario de solicitud con guardado de borrador, seguimiento de estado, perfil de inversionista, aprobación, oportunidades, registro de interés. |
| 4 — Control comercial | Operaciones, comisiones, reportes CSV/Excel, notificaciones por correo. |
| 5 — IA (opcional) | Detección de documentos faltantes (sin IA externa), resúmenes y borradores de informes con proveedor configurable. |
| 6 — Producción | Pruebas de seguridad, revisión de privacidad, respaldos, despliegue. |

---

## 7. Decisiones que necesito de usted

1. **Autorización para instalar dependencias** (Next.js, Tailwind, Supabase SDK, Zod, Vitest y afines) y crear la estructura del proyecto.
2. **Repositorio:** el actual se llama `desktop-tutorial`. Recomiendo renombrarlo en GitHub a `habitat-capital-plataforma` (Settings → General → Repository name). Puedo seguir trabajando aquí entretanto.
3. **Proyecto Supabase:** puedo construir y probar toda la Fase 1 (incluidas las políticas RLS) sin cuenta. Para **ejecutar** la aplicación en su PC con inicio de sesión real necesitará crear un proyecto gratuito en https://supabase.com (región *South America – São Paulo*) y copiar dos valores al archivo `.env.local`. Le daré instrucciones exactas al terminar la Fase 1. **Nunca comparta la clave `service_role` en el chat ni en el repositorio.**
