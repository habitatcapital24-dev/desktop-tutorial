# HÁBITAT CAPITAL — Plataforma de gestión de operaciones inmobiliarias y anticresis

Aplicación web para gestionar el proceso de anticresis de punta a punta: propietarios que necesitan capital,
inversionistas y el equipo interno que evalúa, estructura y acompaña cada operación.

> **Estado: Fase 1 (fundamentos) completada.** Ver [docs/02-fase-1-informe.md](docs/02-fase-1-informe.md).
> Propuesta técnica y riesgos legales: [docs/01-propuesta-tecnica.md](docs/01-propuesta-tecnica.md).

| Tecnología | Uso |
|---|---|
| Next.js 16 + TypeScript | Aplicación web (páginas y lógica de servidor) |
| Tailwind CSS 4 | Diseño |
| Supabase (PostgreSQL, Auth, Storage) | Base de datos, inicio de sesión y archivos privados |
| Vitest | Pruebas automáticas |

---

## Cómo ejecutarla en Windows

### 1. Instalar los programas necesarios (una sola vez)

1. **Node.js 22 LTS**: descargue el instalador "Windows Installer (.msi)" desde <https://nodejs.org> y
   ejecútelo con las opciones por defecto.
2. **GitHub Desktop** (ya lo tiene) o Git for Windows.
3. Opcional: **Visual Studio Code** (<https://code.visualstudio.com>) para ver y editar el código.

Verifique en **PowerShell** (menú Inicio → escriba "PowerShell"):

```powershell
node --version   # debe mostrar v22.x
npm --version
```

> Si PowerShell muestra *"npm.ps1 no se puede cargar porque la ejecución de scripts está deshabilitada"*,
> ejecute una vez: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y responda **S**.

### 2. Descargar el código

En GitHub Desktop: **File → Clone repository** → elija este repositorio → **Clone**.
Luego seleccione la rama `claude/nice-cori-i97hon` (o `main`, cuando se haya integrado).

Abra PowerShell en la carpeta del proyecto (en GitHub Desktop: **Repository → Open in Command Prompt / PowerShell**) y ejecute:

```powershell
npm install
```

En este punto ya puede ver la página de presentación con `npm run dev` y abrir <http://localhost:3000>.
Para registrarse e iniciar sesión necesita completar los pasos 3 a 6.

### 3. Crear el proyecto en Supabase (gratis)

1. Cree una cuenta en <https://supabase.com> y pulse **New project**.
2. Nombre: `habitat-capital-dev`. Elija una contraseña de base de datos segura y **guárdela**.
3. Región: **South America (São Paulo)**.
4. Espere a que el proyecto termine de crearse (1–2 minutos).

> El plan gratuito sirve para desarrollo y pruebas. **No cargue datos reales de clientes** hasta pasar al plan
> Pro (≈ USD 25/mes, con copias de seguridad diarias) y completar la revisión jurídica.

### 4. Crear las tablas y las reglas de seguridad

**Opción A (recomendada), desde PowerShell en la carpeta del proyecto:**

```powershell
npx supabase login                             # abre el navegador para autorizar
npx supabase link --project-ref SU_REFERENCIA  # la referencia está en la URL del proyecto: supabase.com/dashboard/project/SU_REFERENCIA
npx supabase db push                           # aplica las migraciones de supabase/migrations
```

**Opción B, manual:** en Supabase abra **SQL Editor** y ejecute, uno por uno y **en orden**, los archivos de
`supabase/migrations/` (del `..._fundamentos.sql` al `..._indicadores.sql`).

### 5. Configurar la autenticación en Supabase

En el panel de Supabase:

1. **Authentication → URL Configuration**
   - *Site URL*: `http://localhost:3000`
   - *Redirect URLs*: agregue `http://localhost:3000/**`
2. **Authentication → Emails → Templates**: copie el contenido de cada archivo de `supabase/templates/`:
   - *Confirm signup* ← `confirmacion.html` (asunto: "Confirme su cuenta en HÁBITAT CAPITAL")
   - *Reset password* ← `recuperacion.html`
   - *Invite user* ← `invitacion.html`
3. **Authentication → Providers → Email**: deje activado *Confirm email*. En la política de contraseñas,
   use un mínimo de **10 caracteres** con **letras y números**.

> **Correos:** el servicio de correo incluido en Supabase es solo para pruebas y envía a pocos destinatarios
> (normalmente, solo a los miembros de su equipo en Supabase). Para enviar correos a clientes reales hay que
> configurar un proveedor SMTP (p. ej. Resend, con plan gratuito). Esto está previsto para la Fase 4.

### 6. Conectar la aplicación con Supabase

1. Copie el archivo `.env.example` y renombre la copia como `.env.local`.
2. En Supabase: **Project Settings → API Keys** (o el botón **Connect**). Copie:
   - la **Project URL** en `NEXT_PUBLIC_SUPABASE_URL`;
   - la **Publishable key** (empieza con `sb_publishable_`) en `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. **No copie la "secret key" ni la "service_role"**: la aplicación no la necesita. Nunca la comparta.

```powershell
npm run dev
```

Abra <http://localhost:3000>.

### 7. Crear el primer administrador

1. En Supabase: **Authentication → Users → Add user → Send invitation** con su correo.
   (Alternativa: *Create new user* con contraseña y *Auto Confirm User* activado.)
2. Acepte la invitación desde su correo y cree su contraseña.
3. En **SQL Editor** ejecute (con su correo):

   ```sql
   select public.bootstrap_first_admin('su-correo@ejemplo.com');
   ```

   Esta función solo funciona mientras no exista ningún administrador y no puede llamarse desde la aplicación.
4. Ingrese en <http://localhost:3000/ingresar>. Desde **Equipo y permisos** podrá asignar roles a las demás
   personas del equipo (invítelas primero desde Supabase como en el punto 1).

---

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Inicia la aplicación en modo desarrollo (<http://localhost:3000>) |
| `npm run build` y `npm start` | Compila y ejecuta la versión optimizada |
| `npm test` | Pruebas unitarias (validaciones, estados, comisiones) |
| `npm run test:db` | Pruebas de seguridad de la base de datos (requiere PostgreSQL local; ver abajo) |
| `npm run lint` | Revisión de estilo y errores comunes |
| `npm run typecheck` | Verificación de tipos de TypeScript |

### Pruebas de seguridad de la base de datos (opcional)

Comprueban con 41 casos que cada rol solo vea lo que le corresponde. Requieren PostgreSQL 16 instalado
localmente (<https://www.postgresql.org/download/windows/>). Luego, en PowerShell:

```powershell
$env:TEST_DATABASE_URL="postgresql://postgres:SU_CLAVE@localhost:5432/postgres"
npm run test:db
```

La prueba crea y borra su propia base `habitat_rls_test`; no toca Supabase.

---

## Estructura del proyecto

```
src/
  app/                    Páginas
    page.tsx              Página de presentación
    (auth)/               Ingresar, registro, recuperar y restablecer contraseña
    auth/                 Confirmación de correo y cierre de sesión
    propietario/          Portal de propietarios
    inversionista/        Portal de inversionistas
    admin/                Panel administrativo, equipo y permisos, bitácora
    cuenta/               Datos personales, consentimientos y derechos LOPDP
    privacidad/, terminos/  Textos legales (BORRADORES)
  components/             Componentes visuales reutilizables
  lib/
    auth.ts               Verificación de sesión y permisos en el servidor
    domain/               Estados del expediente, roles, comisiones
    validation/           Validación de formularios
    supabase/             Conexión con Supabase
  proxy.ts                Refresco de sesión y protección de rutas privadas
supabase/
  migrations/             Estructura de la base de datos, reglas RLS y configuración inicial
  templates/              Correos en español
tests/
  unit/                   Pruebas de lógica
  db/                     Pruebas de permisos (RLS)
docs/                     Propuesta técnica, informes de fase y capturas
```

## Seguridad: principios aplicados

- **Los permisos se aplican en la base de datos (RLS)**, no solo ocultando botones. Todas las tablas tienen RLS.
- Los visitantes sin sesión no pueden leer ninguna tabla.
- Los inversionistas solo ven oportunidades **publicadas** y solo si su perfil está **aprobado**; nunca acceden
  a nombres, cédulas, teléfonos, direcciones ni documentos de propietarios.
- Los documentos se guardan en almacenamiento **privado**.
- La bitácora registra quién cambió qué y cuándo, **sin guardar valores personales**.
- Ninguna clave secreta está en el código. `.env.local` está excluido de Git.
- El registro público no puede crear cuentas del equipo interno.

> **Aviso:** esta plataforma no ha sido sometida aún a una revisión jurídica ni a una auditoría de seguridad
> independiente. No debe afirmarse que cumple íntegramente la normativa hasta completar esas revisiones.
