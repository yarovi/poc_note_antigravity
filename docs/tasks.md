# Tareas de implementación — Notes Manager

Descomposición incremental del plan aprobado (`docs/plan.md` v1.2.0 — incluye **CR-01**: sustitución de Cloud Firestore por Supabase PostgreSQL) para ejecutarse en la fase `IMPLEMENT`.

---

### TASK-01 — Verificar entorno e inicializar el proyecto base en la raíz

- **Descripción:** Verificar la disponibilidad de Node.js `26.13.1` y npm `11.20.0`, inicializar Next.js en la raíz del repositorio conservando `docs/`, `AGENTS.md`, `README.md` y `.git`, instalar exactamente las 16 dependencias aprobadas (actualizadas por CR-01 con `@supabase/supabase-js@2.120.0` en lugar de `firebase-admin`) sin usar `--force` ni `--legacy-peer-deps`, y crear la configuración base (`.gitignore` excluyendo `.env.local`, `.env.example`, `supabase/init.sql`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`).
- **Requisito funcional asociado:** Base técnica (`P13`, `CT-01`, `CT-02`, `CT-05`, `CT-08`, `CR-01`).
- **Dependencias con otras tareas:** Ninguna.
- **Resultado esperado:** Proyecto Next.js (App Router + TypeScript + Tailwind CSS + ESLint + Vitest + Playwright) operativo en la raíz con las 16 dependencias exactas fijadas en `package.json` y `package-lock.json`, `supabase/init.sql` con esquema y RLS denegando acceso directo a `anon`/`authenticated`, y `.gitignore` protegiendo `.env.local`.
- **Criterios de aceptación:**
  - Las versiones instaladas coinciden exactamente con las 16 aprobadas en `docs/plan.md` Sección 8.
  - `docs/`, `AGENTS.md`, `README.md` y el historial Git permanecen intactos.
  - `.env.local` está excluido en `.gitignore`.
  - `supabase/init.sql` habilita RLS y revoca permisos a `anon` y `authenticated`.
- **Validaciones requeridas:**
  - `node -v` y `npm -v` (`26.13.1` y `11.20.0`).
  - `npm exec tsc -- --noEmit` sin errores.
  - `npm run lint` sin errores.
  - `npm run build` compilación satisfactoria.
- **Estado:** `COMPLETED`

---

### TASK-02 — Implementar modelo de dominio, esquemas Zod estrictos y respuestas RFC 9457

- **Descripción:** Crear `src/lib/notes/types.ts`, `src/lib/notes/constants.ts`, `src/lib/notes/schemas.ts` y `src/lib/http/responses.ts` definiendo el modelo `Note`, categorías, estados (`ACTIVE`, `ARCHIVED`), validación con `.trim()` previo a longitud (`1..100` y `1..5000`), rechazo de campos no autorizados mediante `.strict()`, validación de filtros de consulta y serialización de errores conforme a RFC 9457 (`Content-Type: application/problem+json`, `type: "about:blank"`, `title`, `status`, `detail`, `instance`, `errors: Record<string, string>`).
- **Requisito funcional asociado:** `RF-01` a `RF-09`, `RN-01` a `RN-06`, `CA-02` a `CA-04`, `CA-10`, `CT-03`, `CT-06`.
- **Dependencias con otras tareas:** `TASK-01`.
- **Resultado esperado:** Esquemas Zod compartibles cliente/servidor, utilidad uniforme de respuestas HTTP (`200`, `201`, `204` vacío, `400`, `401`, `404`, `500`) y pruebas unitarias en `tests/unit/schemas.test.ts` y `tests/unit/responses.test.ts` sin conexión a base de datos.
- **Criterios de aceptación:**
  - `title` y `content` se recortan con `trim()` antes de evaluar longitud mínima/máxima y persistir.
  - Cualquier campo no autorizado en `POST`, `PUT` o `PATCH` falla validación para devolver `400`.
  - Las respuestas de error incluyen `Content-Type: application/problem+json`, `type: "about:blank"` y `errors: Record<string, string>` en errores de validación.
  - Las respuestas `204` no incluyen cuerpo.
- **Validaciones requeridas:**
  - `npx vitest run tests/unit/schemas.test.ts tests/unit/responses.test.ts` (sin conexión a base de datos).
  - `npm exec tsc -- --noEmit`.
- **Estado:** `COMPLETED`

---

### TASK-03 — Implementar acceso a Supabase en servidor y repositorio PostgreSQL (CR-01)

- **Descripción:** Implementar `src/lib/supabase/admin.ts` (cargando `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` exclusivamente en el servidor) y `src/lib/notes/repository.ts` (`SupabaseNoteRepository` con operaciones CRUD sobre `public.notes`, conversión ISO 8601, validación UUID para devolver `null`/`false` ante IDs inválidos y ordenamiento `updated_at` descendente + `id` descendente). Crear `tests/integration/supabase-repository.test.ts`.
- **Requisito funcional asociado:** `RF-01` a `RF-09`, `RN-01`, `RN-07` a `RN-09`, `RN-14`, `RN-15`, `CA-21`, `CT-07`, `CT-08`, `CR-01`.
- **Dependencias con otras tareas:** `TASK-02`.
- **Resultado esperado:** Persistencia funcional contra Supabase PostgreSQL real sin exponer credenciales al cliente y pruebas de integración con datos `[TEST-INT]` que registran los IDs creados y eliminan exclusivamente esos registros al finalizar, incluso si falla una prueba o cambia el título.
- **Criterios de aceptación:**
  - El resto de la aplicación consume `NoteRepository` sin acoplarse al cliente Supabase.
  - No se utilizan variables `NEXT_PUBLIC_` para credenciales ni acceso directo de cliente.
  - Cada prueba de integración registra sus IDs creados y los elimina selectivamente en `afterEach`.
- **Validaciones requeridas:**
  - `npx vitest run tests/integration/supabase-repository.test.ts` contra Supabase PostgreSQL real (requiere `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y haber ejecutado `supabase/init.sql`).
  - `npm exec tsc -- --noEmit`.
- **Estado:** `BLOCKED` (Código migrado a Supabase PostgreSQL y verificado con `tsc --noEmit`; ejecución de `tests/integration/supabase-repository.test.ts` bloqueada por ausencia de `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` del proyecto Supabase.)

---

### TASK-04 — Implementar servicio de negocio de notas y pruebas unitarias

- **Descripción:** Implementar `src/lib/notes/service.ts` encapsulando las reglas de negocio sobre una interfaz de repositorio desacoplada: creación con `ACTIVE` y timestamps de servidor, listado por defecto `ACTIVE`, filtrado combinado por `status` (`ACTIVE | ARCHIVED`), `category` opcional y `q` opcional case-insensitive en `title`/`content`, ordenamiento por `updatedAt` descendente + `id` descendente, edición preservando `createdAt` y `status`, cambio de estado idempotente (devuelve la nota sin modificar `updatedAt` si ya tiene el estado solicitado) y borrado definitivo. Crear `tests/unit/service.test.ts`.
- **Requisito funcional asociado:** `RF-01` a `RF-09`, `RN-01` a `RN-15`, `CA-01` a `CA-20`, `CT-03`.
- **Dependencias con otras tareas:** `TASK-02`, `TASK-03`.
- **Resultado esperado:** Capa de servicio verificada con repositorio simulado en memoria, completamente aislada de la base de datos.
- **Criterios de aceptación:**
  - `GET` sin `status` filtra por `ACTIVE`.
  - `PATCH` al mismo estado no modifica `updatedAt`.
  - En empate de `updatedAt`, ordena por `id` descendente.
  - `PUT` no altera `createdAt` ni `status`.
- **Validaciones requeridas:**
  - `npx vitest run tests/unit/service.test.ts` (sin conexión a base de datos).
  - `npm exec tsc -- --noEmit`.
- **Estado:** `COMPLETED`

---

### TASK-05 — Implementar autenticación HTTP Basic Auth compartida y `src/proxy.ts`

- **Descripción:** Implementar `src/lib/auth/basicAuth.ts` y `src/proxy.ts` aplicando HTTP Basic Auth mediante `BASIC_AUTH_USER` y `BASIC_AUTH_PASSWORD`. Activar la protección en local cuando ambas variables estén configuradas, impedir el acceso en producción si falta cualquiera de ellas, proteger tanto páginas como API compartiendo la misma función de autenticación con los Route Handlers, y responder `401` con cabecera `WWW-Authenticate` y cuerpo RFC 9457 (`application/problem+json`) en rutas `/api/*`. Crear `tests/unit/basicAuth.test.ts`.
- **Requisito funcional asociado:** Seguridad mínima (`P07`, `CT-06`, `CT-08`, `CT-09`).
- **Dependencias con otras tareas:** `TASK-02`.
- **Resultado esperado:** Protección uniforme de páginas y endpoints mediante `src/proxy.ts` y lógica compartida verificada con pruebas unitarias sin conexión a base de datos.
- **Criterios de aceptación:**
  - Existe exclusivamente `src/proxy.ts` (sin `middleware.ts`).
  - La misma función de autenticación de `basicAuth.ts` es reutilizada por `src/proxy.ts` y los Route Handlers.
  - En producción, la ausencia de `BASIC_AUTH_USER` o `BASIC_AUTH_PASSWORD` impide el acceso.
  - En local, si ambas variables están configuradas exige Basic Auth; si no están configuradas permite acceso local.
  - Las respuestas `401` incluyen `WWW-Authenticate` y, en API, `application/problem+json`.
- **Validaciones requeridas:**
  - `npx vitest run tests/unit/basicAuth.test.ts` (sin conexión a base de datos).
  - `npm exec tsc -- --noEmit`.
- **Estado:** `COMPLETED`

---

### TASK-06 — Implementar Route Handlers REST `/api/notes`

- **Descripción:** Implementar `src/app/api/notes/route.ts`, `src/app/api/notes/[id]/route.ts` y `src/app/api/notes/[id]/status/route.ts` cubriendo `GET /api/notes` (devolviendo `Note[]` directamente), `POST /api/notes` (`201`), `GET /api/notes/[id]` (`200`/`404`), `PUT /api/notes/[id]` (`200`/`400`/`404`), `DELETE /api/notes/[id]` (`204` vacío/`404`) y `PATCH /api/notes/[id]/status` (`200`/`400`/`404`). Integrar la verificación compartida de `basicAuth.ts` y respuestas de error RFC 9457. Crear `tests/unit/routes.test.ts`.
- **Requisito funcional asociado:** `RF-01` a `RF-09`, `CA-01` a `CA-20`, `CT-03`, `CT-06`.
- **Dependencias con otras tareas:** `TASK-04`, `TASK-05`.
- **Resultado esperado:** API REST completa conforme a los contratos aprobados en `docs/architecture.md` y verificada con pruebas unitarias con dependencias simuladas.
- **Criterios de aceptación:**
  - `GET /api/notes` devuelve `Note[]` directamente y usa `ACTIVE` como `status` por defecto.
  - JSON malformado o campos extra en `POST`/`PUT`/`PATCH` devuelven `400` con RFC 9457 (`type: "about:blank"`, `errors: Record<string, string>`).
  - Recursos inexistentes devuelven `404` con RFC 9457.
  - `DELETE` devuelve `204` sin cuerpo.
- **Validaciones requeridas:**
  - `npx vitest run tests/unit/routes.test.ts` (sin conexión a base de datos).
  - `npm exec tsc -- --noEmit` y `npm run lint`.
- **Estado:** `COMPLETED`

---

### TASK-07 — Implementar cliente HTTP RFC 9457 y pantalla principal de listado, búsqueda y filtros

- **Descripción:** Implementar `src/lib/api/client.ts` (parseo de respuestas `Note[]`/`Note` y errores RFC 9457 `application/problem+json` con `errors: Record<string, string>` en `ApiProblemError`), `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/components/StatusFeedback.tsx`, `src/components/NotesToolbar.tsx`, `src/components/NoteList.tsx`, `src/components/NoteCard.tsx` y la estructura base de `src/components/NotesManager.tsx`.
- **Requisito funcional asociado:** `RF-02`, `RF-06`, `RF-07`, `RN-12`, `RN-13`, `RN-15`, `CA-05`, `CA-06`, `CA-13` a `CA-18`, `CA-23`, `CA-24`, `CA-25`.
- **Dependencias con otras tareas:** `TASK-06`.
- **Resultado esperado:** Interfaz principal responsiva en español que carga notas `ACTIVE` por defecto, permite buscar por texto y filtrar por categoría y estado (`ACTIVE` / `ARCHIVED`), comunica estados de carga, estados vacíos diferenciados y errores RFC 9457 sin confirmaciones falsas.
- **Criterios de aceptación:**
  - Al cargar la pantalla inicial se consultan y muestran las notas `ACTIVE` ordenadas por última modificación descendente.
  - Se diferencian visualmente el estado sin notas registradas (`CA-06`) y el estado sin resultados de búsqueda/filtro (`CA-15`).
  - Los errores del backend (`401`, `404`, `500` o fallo de red) se informan claramente mediante `detail`/`title` sin mostrar éxito falso.
  - La interfaz es usable en escritorio y móvil.
- **Validaciones requeridas:**
  - `npm exec tsc -- --noEmit`, `npm run lint` y `npm run build`.
- **Estado:** `COMPLETED`

---

### TASK-08 — Implementar modales accesibles de creación, edición, detalle y eliminación

- **Descripción:** Implementar `src/components/NoteFormModal.tsx`, `src/components/NoteDetailModal.tsx` y `src/components/DeleteConfirmModal.tsx`, e integrarlos completamente en `src/components/NotesManager.tsx` para habilitar creación (`RF-01`), consulta completa (`RF-03`), edición (`RF-04`), archivado/restauración (`RF-08`, `RF-09`) y eliminación con confirmación (`RF-05`), mapeando los errores RFC 9457 (`errors: Record<string, string>`) directamente a cada campo del formulario.
- **Requisito funcional asociado:** `RF-01`, `RF-03`, `RF-04`, `RF-05`, `RF-08`, `RF-09`, `RN-02` a `RN-11`, `CA-01` a `CA-04`, `CA-07` a `CA-12`, `CA-19`, `CA-20`, `CA-22`, `CA-23`, `CA-24`.
- **Dependencias con otras tareas:** `TASK-07`.
- **Resultado esperado:** Flujo CRUD completo e interactivo mediante modales accesibles (roles ARIA, foco/tecla Escape, botones cancelar sin persistir cambios y bloqueo visual durante envío).
- **Criterios de aceptación:**
  - Los errores `400` con `errors: Record<string, string>` se muestran junto al campo correspondiente sin cerrar el modal.
  - Cancelar creación, edición o eliminación no persiste ni altera datos.
  - Archivar o restaurar actualiza el listado y conserva la información de la nota.
- **Validaciones requeridas:**
  - `npm exec tsc -- --noEmit`, `npm run lint` y `npm run build`.
- **Estado:** `COMPLETED`

---

### TASK-09 — Implementar pruebas funcionales E2E (Playwright), documentación operativa y verificación integral

- **Descripción:** Implementar `tests/e2e/notes.spec.ts` cubriendo todos los escenarios `CA-01` a `CA-25` en escritorio y móvil contra Supabase PostgreSQL real (utilizando prefijo `[TEST-E2E]`, registrando los IDs creados por cada prueba y eliminando exclusivamente esos registros en `afterEach` incluso ante fallo o cambio de título), además de pruebas de HTTP Basic Auth cuando `BASIC_AUTH_USER` y `BASIC_AUTH_PASSWORD` estén configuradas. Actualizar `README.md` con instrucciones reales de instalación, inicialización SQL, configuración, ejecución y pruebas.
- **Requisito funcional asociado:** `CA-01` a `CA-25`, `CT-01` a `CT-08`, `P10`, `CR-01`.
- **Dependencias con otras tareas:** `TASK-08`.
- **Resultado esperado:** Suite completa de pruebas unitarias, de integración y E2E en verde y documentación operativa actualizada, dejando la aplicación lista para la fase `VALIDATE`.
- **Criterios de aceptación:**
  - Todos los escenarios `CA-01` a `CA-25` pasan en Playwright contra Supabase PostgreSQL real.
  - Los registros `[TEST-E2E]` creados se eliminan selectivamente por ID al finalizar cada prueba, sin afectar otros registros.
  - Se valida el comportamiento `401` y acceso autorizado de HTTP Basic Auth en Playwright cuando ambas variables estén configuradas.
  - `tsc`, `eslint`, `vitest` (unitarias e integración), `playwright` y `next build` finalizan sin errores.
- **Validaciones requeridas:**
  - `npm exec tsc -- --noEmit` (`CT-01`).
  - `npm run lint` (`CT-02`).
  - `npx vitest run tests/unit` (`CT-03`).
  - `npx vitest run tests/integration` (`CT-07`).
  - `npx playwright test` (sin Basic Auth y con `BASIC_AUTH_USER`/`BASIC_AUTH_PASSWORD` configuradas) (`CT-04`, `CT-08`).
  - `npm run build` (`CT-05`).
- **Estado:** `BLOCKED` (Código E2E, `README.md`, `typecheck`, `lint`, `test:unit` y `build` completados tras CR-01; ejecución de `tests/integration` y `playwright test` contra Supabase PostgreSQL real bloqueada por ausencia de `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.)

---

**Versión:** 1.1.0 (CR-01: Supabase PostgreSQL)

**Fase:** TASKS

**Estado:** Aprobado
