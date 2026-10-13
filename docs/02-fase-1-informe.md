# Informe de la Fase 1 — Fundamentos

Fecha: octubre de 2026

## 1. Qué se construyó

| Área | Entregable |
|---|---|
| Proyecto | Next.js 16 + TypeScript + Tailwind CSS 4, con cabeceras de seguridad HTTP. |
| Identidad visual | Paleta azul profundo, blanco cálido y dorado; tipografías Fraunces (títulos) y Manrope (texto); logotipo; componentes propios. |
| Página de presentación | Servicio, proceso en 4 etapas, secciones para propietarios e inversionistas, explicación de la anticresis y avisos legales prudentes. |
| Autenticación | Registro (propietario o inversionista) con consentimiento, confirmación de correo, inicio de sesión, recuperación y cambio de contraseña, cierre de sesión. |
| Roles y permisos | 6 roles internos con 28 permisos configurables, más los tipos propietario e inversionista. Se verifican en el servidor **y** en la base de datos. |
| Base de datos | 36 tablas: usuarios, roles, propietarios, inversionistas, inmuebles (datos públicos y privados separados), solicitudes, expedientes, historial de estados, notas internas, documentos, listas de verificación A–G, evaluaciones, inspecciones, oportunidades, intereses, operaciones, **poderes**, **desembolsos directos (informativos)**, comisiones y sus movimientos, tareas, actividades CRM, notificaciones, consentimientos, solicitudes LOPDP y auditoría. |
| Reglas de negocio en la base | Código único de expediente `HC-AAAA-NNNNNN`; envío de solicitud con validación; historial automático de estados con nota para el propietario; notificaciones; comisión calculada (10 % propietario / 1 % inversionista, previsto y desactivado) que **nunca** pasa a "cobrada" sola; poderes vencidos o revocados no pueden usarse; nadie puede aprobarse a sí mismo. |
| Portal de propietarios | Lista de expedientes con estado, barra de etapas, explicación sencilla, borradores y notificaciones. |
| Portal de inversionistas | Estado del perfil y oportunidades publicadas (solo si está aprobado). |
| Panel administrativo | Indicadores: propietarios, solicitudes, pendientes de documentación, en evaluación, inversionistas, aprobados, oportunidades, intereses, operaciones por etapa, comisiones y tareas. Expedientes recientes y distribución por estado. |
| Equipo y permisos | Asignar o quitar roles, desactivar cuentas y consultar la matriz de permisos. |
| Bitácora | Registro de cambios con usuario, fecha, acción y campos modificados. |
| Mi cuenta | Datos de contacto, cambio de contraseña, consentimientos otorgados y solicitudes de derechos LOPDP (acceso, rectificación, eliminación, oposición, portabilidad, suspensión). |
| Textos legales | Aviso de privacidad y términos de uso marcados como **BORRADOR PENDIENTE DE REVISIÓN JURÍDICA**. |
| Correos | Plantillas en español para confirmación, recuperación e invitación. |

## 2. Qué funciona (verificado)

Todo lo anterior se probó con un entorno equivalente a Supabase (el servicio de autenticación GoTrue y la API
PostgREST, que son los mismos componentes de Supabase) y un navegador real.

## 3. Pruebas realizadas

| Tipo | Cantidad | Resultado |
|---|---|---|
| Pruebas de seguridad de base de datos (RLS y reglas) | 41 | ✅ todas pasan |
| Pruebas unitarias (validaciones, estados, comisiones, redirecciones) | 17 | ✅ todas pasan |
| Recorrido completo en navegador (Chromium) | 32 verificaciones | ✅ todas pasan |
| Compilación de producción, tipos y lint | — | ✅ sin errores |

Las pruebas detectaron y permitieron corregir dos errores reales: la validación de la solicitud incompleta
fallaba con un error técnico, y el cálculo de la comisión no redondeaba a centavos.

Algunas verificaciones del recorrido en navegador:

- No se puede ingresar sin confirmar el correo; la confirmación lleva al portal correcto.
- Un propietario solo ve sus expedientes y es redirigido si intenta entrar al panel o al portal de inversionistas.
- Un inversionista no aprobado no ve oportunidades. Uno aprobado sí, **sin que aparezca el nombre del propietario**.
- Una cuenta invitada sin rol queda "pendiente de habilitación" hasta que un administrador le asigna un rol.
- No se puede dar un rol interno a la cuenta de un propietario.
- Credenciales incorrectas muestran un mensaje genérico, sin revelar si el correo existe.
- La página se adapta a teléfonos sin desplazamiento horizontal.

Capturas: carpeta [`capturas/`](capturas/).

## 4. Qué falta (fases siguientes)

| Fase | Pendiente |
|---|---|
| 2 | Vista completa del expediente, carga y revisión de documentos, listas de verificación A–G en pantalla, tareas, asignación de responsables, búsqueda y filtros. |
| 3 | Formulario de solicitud con guardado de borrador y carga de fotos/PDF; perfil completo del inversionista; aprobación de perfiles; publicación de oportunidades con fotos autorizadas; registro de interés. |
| 4 | Operaciones, poderes, desembolsos, comisiones en pantalla, reportes CSV/Excel, notificaciones por correo (SMTP propio). |
| 5 | Asistente de IA (opcional) con controles de privacidad. |
| 6 | Auditoría de seguridad, copias de seguridad, despliegue y dominio. |

Las tablas y reglas de seguridad de las fases 2 a 4 **ya existen y están probadas**; lo que falta es la interfaz.

## 5. Costos

La Fase 1 tiene **costo USD 0**: Supabase en plan gratuito y ejecución en su computador.
Antes de usar datos reales: Supabase Pro (≈ USD 25/mes) y, al publicar, un hosting comercial (≈ USD 20/mes).

## 6. Pendientes de revisión jurídica (antes de producción)

- [ ] Encuadre del portal de inversionistas frente a la normativa de financiamiento colaborativo (Superintendencia de Compañías).
- [ ] Confirmar que el modelo (sin manejo de dinero) no constituye captación ni intermediación financiera.
- [ ] Modelo de poder especial que excluya expresamente la facultad de recibir dinero; posible conflicto de interés al representar al inversionista y cobrar comisión.
- [ ] Habilitación como corredor de bienes raíces, si aplica.
- [ ] Obligaciones ante la UAFE (sujeto obligado, debida diligencia de inversionistas).
- [ ] Aviso de privacidad y términos: completar datos de la empresa, plazos de conservación y transferencias internacionales (Supabase aloja los datos en Brasil).
- [ ] Registro ante la Superintendencia de Protección de Datos y designación de delegado, si corresponde.
- [ ] Confirmar el plazo legal de respuesta a solicitudes de titulares (el sistema usa 15 días como referencia).
- [ ] Revisar el texto explicativo sobre la anticresis de la página de presentación.

## 7. Observaciones técnicas

- `npm install` informa 5 alertas "high" en `eslint-config-next` (herramienta de desarrollo, no se incluye en la
  aplicación publicada). Se revisarán cuando Next.js publique la actualización.
- Se desactivó a propósito el modo experimental "Cache Components" de Next.js: todas las páginas privadas se
  generan en el servidor en cada solicitud.
