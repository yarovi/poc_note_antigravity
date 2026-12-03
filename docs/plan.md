# Plan de implementación — Notes Manager

> [!NOTE]
> **Trazabilidad CR-01:** Plan actualizado para sustituir completamente Firebase Cloud Firestore por **Supabase PostgreSQL** (plan gratuito) mediante `@supabase/supabase-js` `2.120.0`, manteniendo sin cambios todos los requisitos funcionales, reglas de negocio, contratos REST, RFC 9457, HTTP Basic Auth, interfaz y demás versiones del stack.

## 1. Objetivo de la implementación

Planificar el desarrollo de **Notes Manager**, una aplicación web full stack con Next.js (App Router), TypeScript, Tailwind CSS y Supabase PostgreSQL, que permita crear, listar, consultar, editar, buscar, filtrar, archivar, restaurar y eliminar notas personales, cumpliendo los requisitos de `docs/specification.md`, las decisiones de `docs/architecture.md`, los criterios de `docs/acceptance.md` y los principios de `docs/constitution.md` (KISS, YAGNI, presupuesto USD 0 y desarrollo incremental).

---

## 2. Interpretación de los requisitos

### 2.1. Alcance funcional (`RF-01` a `RF-09`)

1. **Gestión del ciclo de vida de notas (`RF-01`, `RF-03`, `RF-04`, `RF-05`, `RF-08`, `RF-09`)**:
   - Una nota consta de `id`, `title`, `content`, `category` (`PERSONAL`, `WORK`, `STUDY`, `OTHER`), `status` (`ACTIVE`, `ARCHIVED`), `createdAt` y `updatedAt`.
   - Al crearse (`RF-01`), se genera un `id` único (`uuid`), el estado inicial es `ACTIVE` (`RN-06`) y las fechas `createdAt` y `updatedAt` se generan en el servidor (`RN-07`).
   - Al consultarse (`RF-03`), se muestran todos sus campos y las acciones disponibles según su estado mediante un modal accesible.
   - Al editarse (`RF-04`), solo se modifican `title`, `content` y `category`; `createdAt` permanece inmutable (`RN-08`) y `updatedAt` se actualiza (`RN-09`).
   - Al archivarse (`RF-08`) o restaurarse (`RF-09`), cambia `status` entre `ACTIVE` y `ARCHIVED`, se conserva el contenido (`RN-11`) y se actualiza `updatedAt` (`RN-09`). Si la nota ya posee el estado destino, la operación devuelve `200` sin modificar `updatedAt`.
   - Al eliminarse (`RF-05`), se solicita confirmación explícita al usuario y la eliminación en base de datos es definitiva (`RN-10`).

2. **Listado, búsqueda y filtrado (`RF-02`, `RF-06`, `RF-07`)**:
   - La pantalla principal y `GET /api/notes` (cuando se omite `status`) devuelven por defecto las notas con estado `ACTIVE`, ordenadas por `updatedAt` descendente y, en empate, por `id` descendente (`RN-15`, `CA-05`).
   - El filtro `status` admite únicamente `ACTIVE` y `ARCHIVED`.
   - Si se omite `category`, se consultan todas las categorías.
   - Si se omite `q` o queda vacío tras `trim()`, no se aplica búsqueda; en caso contrario, se buscan coincidencias parciales en `title` o `content` sin distinguir mayúsculas/minúsculas (`RN-12`).
   - La búsqueda y los filtros pueden combinarse (`RN-13`, `CA-18`).

3. **Experiencia de usuario, errores y seguridad**:
   - Creación, edición, consulta de detalle y confirmación de eliminación implementadas mediante modales accesibles.
   - Feedback claro para operaciones exitosas, errores de validación (interpretando RFC 9457), errores del servidor, estados de carga, listado vacío sin notas y listado vacío por falta de coincidencias (`CA-06`, `CA-15`, `CA-23`, `CA-24`).
   - Diseño responsivo para escritorio y móvil (`CA-25`).
   - Interfaz visible en español (`P10`), manteniendo en inglés los identificadores técnicos, endpoints y valores del modelo (`ACTIVE`, `ARCHIVED`, `PERSONAL`, `WORK`, `STUDY`, `OTHER`).
   - Protección mínima mediante **HTTP Basic Auth** en `src/proxy.ts` y los Route Handlers sobre HTTPS, más Row Level Security (RLS) y revocación de permisos a `anon`/`authenticated` en `supabase/init.sql`.

4. **Exclusiones estrictas (`YAGNI`)**:
   - Quedan fuera del alcance cuentas/registro de usuarios, JWT/OAuth/roles/sesiones, control de concurrencia, categorías dinámicas, adjuntos, recordatorios, compartición, colaboración, importación/exportación, historial de versiones y funciones de IA.

---

## 3. Propuesta de estructura del proyecto

```text
.
├── AGENTS.md
├── README.md
├── supabase/
│   └── init.sql                   # Esquema SQL, restricciones, índice y RLS
├── docs/
│   ├── acceptance.md
│   ├── architecture.md
│   ├── constitution.md
│   ├── plan.md
│   ├── specification.md
│   └── tasks.md
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
├── playwright.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── vitest.config.ts
├── src/
│   ├── proxy.ts                   # Protección HTTP Basic Auth (páginas y API)
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── api/
│   │       └── notes/
│   │           ├── route.ts
│   │           └── [id]/
│   │               ├── route.ts
│   │               └── status/
│   │                   └── route.ts
│   ├── components/
│   │   ├── NotesManager.tsx
│   │   ├── NotesToolbar.tsx
│   │   ├── NoteList.tsx
│   │   ├── NoteCard.tsx
│   │   ├── NoteFormModal.tsx
│   │   ├── NoteDetailModal.tsx
│   │   ├── DeleteConfirmModal.tsx
│   │   └── StatusFeedback.tsx
│   └── lib/
│       ├── api/
│       │   └── client.ts
│       ├── auth/
│       │   └── basicAuth.ts
│       ├── http/
│       │   └── responses.ts
│       ├── notes/
│       │   ├── constants.ts
│       │   ├── repository.interface.ts
│       │   ├── repository.mock.ts
│       │   ├── repository.ts
│       │   ├── schemas.ts
│       │   ├── service.ts
│       │   └── types.ts
│       └── supabase/
│           └── admin.ts
└── tests/
    ├── unit/
    │   ├── basicAuth.test.ts
    │   ├── responses.test.ts
    │   ├── routes.test.ts
    │   ├── schemas.test.ts
    │   └── service.test.ts
    ├── integration/
    │   └── supabase-repository.test.ts
    └── e2e/
        └── notes.spec.ts
```

---

## 4. Componentes necesarios

### 4.1. Capa de dominio y validación (`src/lib/notes/`)
- **`types.ts` y `constants.ts`**: Tipos TypeScript (`Note`, `NoteCategory`, `NoteStatus`, `CreateNoteInput`, `UpdateNoteInput`, `UpdateNoteStatusInput`, `NoteFilters`) y límites (`TITLE_MIN_LENGTH = 1`, `TITLE_MAX_LENGTH = 100`, `CONTENT_MIN_LENGTH = 1`, `CONTENT_MAX_LENGTH = 5000`).
- **`schemas.ts`**: Esquemas Zod compartibles entre cliente y servidor (`.trim()` previo a longitud, `.strict()` para rechazar campos no autorizados con `400`, validación de filtros).
- **`service.ts`**: Lógica de negocio desacoplada sobre `NoteRepository` (defecto `ACTIVE`, filtrado combinado, ordenamiento descendente por `updatedAt` y desempate descendente por `id`, edición inmutable de `createdAt`, cambio de estado idempotente sin alterar `updatedAt`).

### 4.2. Capa de persistencia (`src/lib/supabase/`, `src/lib/notes/repository.ts` y `supabase/init.sql`)
- **`admin.ts`**: Inicialización singleton del cliente administrativo de Supabase en servidor mediante `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (sin persistencia de sesión ni exposición al cliente).
- **`repository.ts` (`SupabaseNoteRepository`)**: Operaciones CRUD contra la tabla `public.notes`, validación de formato UUID para devolver `null`/`false` (`404`) ante identificadores inválidos, conversión de `created_at`/`updated_at` a ISO 8601 y búsqueda parcial `q` insensible a mayúsculas/minúsculas en servidor.
- **`supabase/init.sql`**: Script idempotente para crear la tabla `public.notes` con restricciones `CHECK`, índice compuesto `(status, updated_at desc, id desc)`, activación de RLS y revocación de permisos a `anon` y `authenticated`.

### 4.3. Capa de seguridad mínima (`src/lib/auth/basicAuth.ts` y `src/proxy.ts`)
- **`basicAuth.ts`**: Módulo único compartido entre `src/proxy.ts` y los Route Handlers. En local activa Basic Auth si existen ambas variables (`BASIC_AUTH_USER` y `BASIC_AUTH_PASSWORD`) y deniega el acceso si solo se configura una; en producción impide el acceso si falta cualquiera.
- **`src/proxy.ts`**: Protege páginas y rutas `/api/*`, devolviendo `401` con `WWW-Authenticate` y, en API, cuerpo RFC 9457 (`application/problem+json`).

### 4.4. Capa Backend — API REST y errores RFC 9457 (`src/app/api/notes/` y `src/lib/http/`)
- Contratos REST vigentes (`GET /api/notes` devolviendo `Note[]`, `POST` `201`, `GET/{id}` `200`/`404`, `PUT` `200`/`400`/`404`, `DELETE` `204`/`404`, `PATCH /{id}/status` `200`/`400`/`404`).
- Errores estandarizados mediante RFC 9457 (`application/problem+json`, `type: "about:blank"`, `title`, `status`, `detail`, `instance`, `errors: Record<string, string>`).

### 4.5. Capa de presentación y consumo de errores (`src/app/`, `src/components/`, `src/lib/api/`)
- **`client.ts`**: Parsea `application/problem+json` en `ApiProblemError` (`status`, `title`, `detail`, `errors`) con respaldo en español ante fallos de red.
- **`NoteFormModal.tsx`**: Asigna `errors` a los campos `title`, `content`, `category` y muestra `detail` si hay error general sin cerrar el modal.
- **`NotesManager.tsx` / `StatusFeedback.tsx`**: Comunica `401`, `404`, `500` y fallos de red sin confirmaciones falsas (`CA-24`).

---

## 5. Estrategia de persistencia

1. **Tabla en Supabase PostgreSQL (`public.notes`)**:
   - `id uuid primary key default gen_random_uuid()`
   - `title text not null`, `content text not null`, `category text not null`, `status text not null default 'ACTIVE'`
   - `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`
2. **Consultas y ordenamiento**:
   - Consulta filtrada en PostgreSQL por `status` (y `category` cuando exista) ordenada por `updated_at DESC, id DESC`, aplicando filtrado parcial `q` insensible a mayúsculas/minúsculas en el backend.
3. **Aislamiento y seguridad**:
   - Credenciales `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` únicamente en el servidor (`.env.local` excluido en `.gitignore`, variables en Vercel).
   - RLS habilitado y permisos revocados a `anon` y `authenticated` en `supabase/init.sql`.

---

## 6. Estrategia de validación

- Validación con Zod en cliente/servidor (`.trim()`, longitudes, enums estrictos y `.strict()`).
- Restricciones `CHECK` en PostgreSQL como segunda línea de integridad.
- Compuertas obligatorias: `tsc --noEmit` (`CT-01`), `eslint` (`CT-02`) y `next build` (`CT-05`).

---

## 7. Estrategia de pruebas

1. **Pruebas unitarias (Vitest — `CT-03`, sin conexión a base de datos)**:
   - Esquemas Zod, respuestas RFC 9457, HTTP Basic Auth, servicio de notas con `InMemoryNoteRepository` y contratos de Route Handlers con repositorio simulado.
2. **Pruebas de integración en Supabase PostgreSQL real (`CT-07`)**:
   - Ejecutadas contra el proyecto Supabase real usando `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
   - Datos ficticios identificables con prefijo `[TEST-INT]`, registrando los IDs creados y eliminando exclusivamente esos registros en `afterEach` incluso ante fallo o cambio de título.
3. **Pruebas funcionales E2E (Playwright — `CT-04`)**:
   - Cobertura de `CA-01` a `CA-25` en escritorio y móvil + HTTP Basic Auth contra Supabase PostgreSQL real, con prefijo `[TEST-E2E]` y limpieza selectiva por IDs en `afterEach`.

---

## 8. Dependencias requeridas (aprobadas)

Se mantiene `Node.js 26.13.1` (local) / `26.x` (despliegue en Vercel Hobby) y `npm 11.20.0`.

### 8.1. Dependencias de producción (5)

| Paquete | Versión exacta | Propósito |
|---|---|---|
| `next` | `16.4.6` | Framework full stack (App Router, Route Handlers) |
| `react` | `19.3.1` | Biblioteca de interfaz |
| `react-dom` | `19.3.1` | Renderizado DOM para React |
| `zod` | `4.6.7` | Validación de esquemas y contratos |
| `@supabase/supabase-js` | `2.120.0` | Acceso de servidor a Supabase PostgreSQL (CR-01) |

### 8.2. Dependencias de desarrollo (11)

| Paquete | Versión exacta | Propósito |
|---|---|---|
| `typescript` | `6.0.3` | Verificación de tipos |
| `@types/node` | `26.6.10` | Tipos de Node.js 26 |
| `@types/react` | `19.3.3` | Tipos de React 19 |
| `@types/react-dom` | `19.3.0` | Tipos de React DOM 19 |
| `tailwindcss` | `4.3.5` | Estilos utilitarios responsivos |
| `@tailwindcss/postcss` | `4.3.5` | Integración PostCSS de Tailwind v4 |
| `eslint` | `9.39.5` | Análisis estático |
| `eslint-config-next` | `16.4.6` | Reglas ESLint oficiales de Next.js |
| `vitest` | `5.1.2` | Pruebas unitarias y de integración |
| `vite` | `8.3.8` | Peer dependency requerida por `vitest` |
| `@playwright/test` | `1.65.1` | Pruebas funcionales E2E |

---

## 9. Riesgos y restricciones

1. **Presupuesto USD 0 (`P06`) y límites de Supabase Free**:
   - El plan gratuito de Supabase tiene límites de almacenamiento (500 MB en PostgreSQL), ancho de banda y pausa tras inactividad prolongada. Las pruebas deben limpiar los registros creados por ID.
2. **Compatibilidad de `Node.js 26.x` en Vercel Hobby (`INC-01`)**:
   - Se mantiene `Node.js 26.x` como runtime objetivo; cualquier restricción al desplegar se informará como bloqueo.
3. **Seguridad de credenciales (`P07`)**:
   - `.env.local` excluido en `.gitignore`; prohibido usar prefijo `NEXT_PUBLIC_` para `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY`.

---

## 10. Orden de implementación

1. **Incremento 0**: Inicialización tecnológica y dependencias (`TASK-01`).
2. **Incremento 1**: Dominio, RFC 9457, `supabase/init.sql`, `SupabaseNoteRepository` y servicio (`TASK-02`, `TASK-03`, `TASK-04`).
3. **Incremento 2**: HTTP Basic Auth y Route Handlers REST (`TASK-05`, `TASK-06`).
4. **Incremento 3**: Interfaz de usuario, modales accesibles, pruebas E2E y `README.md` (`TASK-07`, `TASK-08`, `TASK-09`).

---

## 11. Consideraciones de despliegue

1. **Plataforma**: Vercel (plan Hobby) con `Node.js 26.x` sobre HTTPS y Supabase (plan Free).
2. **Variables de entorno en Vercel**: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BASIC_AUTH_USER` y `BASIC_AUTH_PASSWORD`.
3. **Verificaciones previas al despliegue (`DEPLOY`)**:
   - Confirmar ejecución de `supabase/init.sql` en el proyecto Supabase Free (con RLS activo).
   - Confirmar ausencia de `.env.local` en Git.
   - Verificar `CT-01` a `CT-08` en `PASS` antes de desplegar (`CT-09`, `CT-10`).

---

## 12. Mejoras futuras y limitaciones conocidas

1. **Control de concurrencia**: No implementado (*last-write-wins*); a futuro podría añadirse control optimista mediante columna `version`.
2. **Seguridad avanzada**: Autenticación de usuarios individuales, JWT/OAuth, roles (RBAC), sesiones y *rate limiting*.
3. **Optimizaciones futuras**: Paginación por cursores, búsqueda *full-text* en PostgreSQL (`tsvector`) y caché.

---

**Versión:** 1.2.0 (CR-01: sustitución de Cloud Firestore por Supabase PostgreSQL)

**Fase:** PLAN

**Estado:** Aprobado
