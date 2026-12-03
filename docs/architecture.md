# Arquitectura técnica — Notes Manager

## 1. Stack tecnológico

| Componente | Tecnología | Versión exacta aprobada |
|---|---|---|
| Runtime local | Node.js | 26.13.1 |
| Runtime de despliegue | Node.js | 26.x |
| Gestor de paquetes | npm | 11.20.0 (local) |
| Framework | Next.js — App Router | 16.4.6 |
| Lenguaje | TypeScript | 6.0.3 |
| Interfaz | React / React DOM | 19.3.1 |
| Estilos | Tailwind CSS / `@tailwindcss/postcss` | 4.3.5 |
| Validación | Zod | 4.6.7 |
| Base de datos | Supabase PostgreSQL | Servicio administrado (CR-01) |
| Acceso a datos | Supabase JS SDK (`@supabase/supabase-js`) | 2.120.0 |
| Pruebas unitarias | Vitest (`vitest` / `vite`) | 5.1.2 / 8.3.8 |
| Pruebas funcionales | Playwright (`@playwright/test`) | 1.65.1 |
| Análisis estático | ESLint / `eslint-config-next` | 9.39.5 / 16.4.6 |
| Despliegue | Vercel | Plataforma administrada |

Las versiones exactas anteriores (verificadas en el registro oficial de npm, sin versiones preliminares) quedan aprobadas y deberán mantenerse sin cambios ni uso de `--force` o `--legacy-peer-deps` sin autorización expresa.

## 2. Arquitectura

Se utilizará una aplicación full stack con Next.js.

La arquitectura estará organizada en tres responsabilidades:

- Presentación: componentes React e interfaz de usuario.
- Backend: API REST mediante Next.js Route Handlers.
- Persistencia: acceso a Supabase PostgreSQL mediante `@supabase/supabase-js` en el servidor (CR-01).

La interfaz se comunicará con el backend mediante HTTP y JSON.

El acceso a Supabase PostgreSQL se realizará exclusivamente desde el servidor.

No se utilizarán microservicios ni frameworks adicionales de backend.

## 3. Contratos REST

| Método | Endpoint | Operación | Requisito |
|---|---|---|---|
| POST | /api/notes | Crear nota | RF-01 |
| GET | /api/notes | Listar notas | RF-02 |
| GET | /api/notes/{id} | Consultar nota | RF-03 |
| PUT | /api/notes/{id} | Editar nota | RF-04 |
| DELETE | /api/notes/{id} | Eliminar nota | RF-05 |
| GET | /api/notes?q=value | Buscar notas | RF-06 |
| GET | /api/notes?category=value&status=value | Filtrar notas | RF-07 |
| PATCH | /api/notes/{id}/status | Archivar o restaurar | RF-08, RF-09 |

La búsqueda y los filtros podrán combinarse mediante parámetros de consulta:

- `status`: admite únicamente `ACTIVE` y `ARCHIVED`. Si se omite, el valor por defecto es `ACTIVE`.
- `category`: opcional; si se omite, se consultan todas las categorías.
- `q`: opcional; si se omite o queda vacío tras `trim()`, no se aplica búsqueda.
- Ordenamiento: por `updatedAt` descendente y, en caso de empate, por `id` descendente.

### Formatos de respuesta, validación y errores

- `GET /api/notes`: devuelve directamente `Note[]` (`200`).
- `POST /api/notes`: devuelve el objeto `Note` creado (`201`).
- `GET /api/notes/{id}` y `PUT /api/notes/{id}`: devuelven el objeto `Note` (`200`).
- `PATCH /api/notes/{id}/status`: recibe `{ "status": "ACTIVE" | "ARCHIVED" }` y devuelve el objeto `Note` (`200`). Si la nota ya se encuentra en el estado solicitado, devuelve `200` sin modificar `updatedAt`.
- `DELETE /api/notes/{id}`: respuesta sin cuerpo (`204`).
- `POST`, `PUT` y `PATCH` aplican `trim()` a `title` y `content` antes de validar longitud y persistir, y rechazan con HTTP `400` cualquier campo no autorizado.
- Respuestas de error (`400`, `401`, `404`, `500`): estandarizadas mediante **RFC 9457** con `Content-Type: application/problem+json`, campos `type` (`"about:blank"`), `title`, `status`, `detail`, `instance` y la extensión `errors: Record<string, string>` para validaciones de campos (`400`).

### Códigos HTTP

| Código | Descripción |
|---|---|
| 200 | Operación satisfactoria |
| 201 | Recurso creado |
| 204 | Recurso eliminado |
| 400 | Solicitud inválida |
| 401 | Acceso no autorizado |
| 404 | Recurso no encontrado |
| 500 | Error interno |

Las fechas se representarán en formato ISO 8601 en las respuestas JSON.

## 4. Persistencia

Se utilizará una tabla denominada `notes` en el esquema `public` de Supabase PostgreSQL (CR-01), inicializada mediante `supabase/init.sql`.

El identificador de la fila (`id` de tipo `uuid`) será el identificador de la nota.

Los campos corresponderán al modelo definido en `docs/specification.md` (`created_at` y `updated_at` en formato `timestamptz`, mapeados a `createdAt` y `updatedAt` en ISO 8601).

Para el volumen reducido de esta POC, la búsqueda parcial por título y contenido podrá realizarse en el backend, sin incorporar motores externos de búsqueda.

El script `supabase/init.sql` habilitará Row Level Security (RLS) y revocará permisos a los roles `anon` y `authenticated` para impedir cualquier acceso directo desde SDK de cliente.

## 5. Configuración

Las credenciales de Supabase se gestionarán exclusivamente en el servidor mediante variables de entorno (sin prefijo `NEXT_PUBLIC_`):

- `SUPABASE_URL`: URL del proyecto Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: clave de rol de servicio para acceso administrativo desde servidor.

Las credenciales estarán disponibles únicamente en el servidor.

Para la protección mínima de acceso antes del despliegue público sobre HTTPS, se utilizará **HTTP Basic Auth** mediante `src/proxy.ts` y las variables de entorno `BASIC_AUTH_USER` y `BASIC_AUTH_PASSWORD`, sin implementar registro de usuarios, JWT, OAuth, roles ni gestión de sesiones:

- Protege tanto páginas como endpoints de API, compartiendo la función de autenticación con los Route Handlers.
- En entorno local se activa cuando ambas variables están configuradas (si solo se define una, se deniega el acceso).
- En producción impide el acceso si falta cualquiera de las variables.
- Ante fallo de autenticación responde `401` con cabecera `WWW-Authenticate` y, en la API, cuerpo RFC 9457 (`application/problem+json`).

Se utilizará:

- `.env.local`: configuración local de variables de entorno (no versionada).
- `.env.example`: plantilla sin credenciales.
- Variables de entorno de Vercel: configuración del despliegue (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BASIC_AUTH_USER`, `BASIC_AUTH_PASSWORD`).

## 6. Infraestructura

| Servicio | Plan |
|---|---|
| Supabase | Free (CR-01) |
| Vercel | Hobby |

Cada implementación utilizará su propio proyecto Supabase y Vercel, evitando compartir datos o configuraciones.

Se aplicarán las restricciones presupuestarias establecidas en `docs/constitution.md`.

## 7. Estrategia de pruebas

- Vitest: validaciones, reglas de negocio y lógica de procesamiento, sin conexión a base de datos.
- Playwright: flujos funcionales desde la interfaz web contra Supabase PostgreSQL real (incluyendo pruebas de HTTP Basic Auth cuando ambas variables estén configuradas).
- Supabase PostgreSQL real (integración y funcionales): pruebas de persistencia con datos ficticios identificables (`[TEST-INT]`, `[TEST-E2E]`), registrando los IDs creados por cada prueba para eliminar exclusivamente esos registros al finalizar, incluso si la prueba falla o cambia el título.
- TypeScript: verificación de tipos.
- ESLint: análisis estático.
- Next.js: compilación de producción.

Los criterios funcionales de validación estarán definidos en `docs/acceptance.md`.

## 8. Estructura del proyecto

El agente deberá proponer la estructura del código fuente durante la fase PLAN, respetando las convenciones de Next.js y conservando los documentos existentes.

La aplicación deberá inicializarse en la raíz del repositorio (directamente o mediante un directorio temporal trasladando los archivos generados si existen conflictos), conservando los documentos existentes y el repositorio Git.

---

**Versión:** 1.2.0 (CR-01: sustitución de Cloud Firestore por Supabase PostgreSQL)

**Estado:** Aprobado