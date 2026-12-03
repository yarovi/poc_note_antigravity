# Incidencias de despliegue local — Notes Manager

**Proyecto:** `poc_notes_gravity`  
**Cambio:** CR-01 — Firebase → Supabase PostgreSQL  
**Fecha:** 3 de diciembre de 2026  
**Estado:** bloqueo de acceso a persistencia resuelto según confirmación del usuario; pruebas de integración y E2E pendientes de evidencia.

## 1. Contexto

La aplicación Next.js utiliza `@supabase/supabase-js` exclusivamente en el servidor. Se decidió sustituir `public.notes` por `notes_manager.notes` para separar los objetos del laboratorio de otros esquemas del proyecto Supabase Cloud. El entorno local utiliza Node.js 26.13.1 y npm 11.20.0. Se mantiene HTTP Basic Auth, RLS y el presupuesto USD 0.

## 2. Registro de incidencias

| ID | Síntoma | Causa identificada | Solución |
|---|---|---|---|
| INC-01 | `Invalid schema: notes_manager` y HTTP 500 | El esquema no estaba disponible para la Data API efectiva. | Crear el esquema, comprobar Exposed schemas y recargar PostgREST. |
| INC-02 | `42P01: relation "notes_manager.notes" does not exist` | Existía el esquema, pero no la tabla. Next.js no ejecuta `supabase/init.sql` al arrancar. | Aplicar el SQL de inicialización mediante una migración. |
| INC-03 | Migración registrada sin crear objetos | `supabase migration new` generó un archivo vacío; se ejecutó sin copiar el SQL. | Conservar el historial y crear una nueva migración con contenido verificado. |
| INC-04 | `Missing script: "db:migrate"` | Se invocó un alias npm que aún no existía en `package.json`. | Registrar `db:migrate` y `db:status` mediante `npm pkg set`. |
| INC-05 | Persistencia del error `Invalid schema` pese a existir la tabla y estar seleccionado el esquema | La configuración efectiva de PostgREST no reflejaba el acceso esperado. No se encontró `pgrst.db_schemas` en `authenticator.rolconfig`. | Solicitar recarga de configuración y caché; aislar la Data API con una prueba Node.js. La prueba posterior ya reconoció el esquema. |
| INC-06 | HTTP 403, código `42501`, `permission denied for schema notes_manager` | Se confirmó que `service_role` carecía de USAGE y de SELECT, INSERT, UPDATE y DELETE. | Aplicar una migración específica de permisos mínimos. |

**Errores de procedimiento:** se adelantó el arranque antes de inicializar la base de datos, se aplicó una migración vacía y se indicó un alias npm sin comprobar su existencia. No se ha demostrado un defecto en la lógica de negocio.

## 3. Configuración local

En la raíz del proyecto (`~/Documents/dev/projectnode/poc_notes_gravity`), crear `.env.local` a partir de `.env.example` si aún no existe:

```bash
cp .env.example .env.local
git check-ignore -v .env.local
```

```dotenv
BASIC_AUTH_USER=admin
BASIC_AUTH_PASSWORD=<contraseña propia>
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<clave secreta de servidor>
SUPABASE_SCHEMA=notes_manager
```

No sobrescribir un `.env.local` existente ni versionar credenciales. Basic Auth protege la aplicación; la clave Supabase permite el acceso del backend. Next.js carga `.env.local` automáticamente; la carga en Vitest y Playwright debe verificarse por separado.

En `src/lib/supabase/admin.ts`, conservar la inicialización existente e incorporar:

```typescript
const schema = process.env.SUPABASE_SCHEMA?.trim() || "notes_manager";
// Dentro de las opciones de createClient:
// db: { schema },
```

El repositorio puede mantener `supabase.from("notes")`.

## 4. Alineación de Supabase CLI y migraciones

### 4.1 Preparación (una sola vez)

```bash
npm install --save-dev --save-exact supabase
npx supabase --version
npx supabase init
npx supabase login
npx supabase link --project-ref <project-ref>
```

Ejecutar `init` únicamente si todavía no existe `supabase/config.toml`. Confirmar que el proyecto vinculado coincide con `SUPABASE_URL`. No se requiere levantar Supabase local ni Docker para este flujo remoto.

```bash
npm pkg set 'scripts.db:migrate=supabase db push --remote'
npm pkg set 'scripts.db:status=supabase migration list --remote'
npm pkg get scripts
```

### 4.2 Historial del laboratorio

```text
supabase/
├── config.toml
├── init.sql                         # origen SQL; evitar mantenerlo duplicado
└── migrations/
    ├── 20261203230423_create_notes_schema.sql  # vacío durante la incidencia
    ├── <timestamp>_initialize_notes_tables.sql
    └── <timestamp>_grant_notes_permissions.sql
```

Los timestamps de las dos últimas migraciones no se han aportado. Confirmarlos con `npm run db:status`. No editar ni eliminar migraciones ya aplicadas; la migración vacía se conserva si figura en el historial remoto.

### 4.3 Crear una migración con contenido

Para una inicialización nueva, trasladar el SQL revisado a una migración antes de aplicarla. No repetir este paso sobre el entorno ya inicializado.

```bash
npx supabase migration new initialize_notes_tables
cp supabase/init.sql "$(ls -t supabase/migrations/*_initialize_notes_tables.sql | head -1)"
cat supabase/migrations/*_initialize_notes_tables.sql
```

Verificar que el archivo no esté vacío y que todas las referencias correspondan a `notes_manager.notes`, no a `public.notes`. El SQL debe crear el esquema, tabla, restricciones, índice, RLS y permisos. No se ha inspeccionado el archivo final del repositorio; el siguiente SQL representa el modelo acordado, no una copia certificada del archivo real.

```sql
CREATE SCHEMA IF NOT EXISTS notes_manager;
CREATE TABLE IF NOT EXISTS notes_manager.notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 100),
    content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 5000),
    category TEXT NOT NULL CHECK (category IN ('PERSONAL','WORK','STUDY','OTHER')),
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','ARCHIVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notes_status_updated_id
    ON notes_manager.notes (status, updated_at DESC, id DESC);
ALTER TABLE notes_manager.notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON SCHEMA notes_manager FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE notes_manager.notes FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA notes_manager TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes_manager.notes TO service_role;
```

### 4.4 Aplicar y comprobar

```bash
npx supabase db push --remote --dry-run
npm run db:migrate
npm run db:status
```

Confirmar el proyecto remoto y las migraciones pendientes antes de seleccionar Yes. Las versiones aplicadas deben aparecer tanto en LOCAL como en REMOTE. El historial por sí solo no demuestra que una migración contuviera SQL válido.

## 5. Data API y diagnóstico

En Supabase Dashboard → Data API → Exposed schemas, seleccionar `notes_manager` y guardar, conservando los demás esquemas. Habilitar Data API no equivale a exponer todos los esquemas. La exposición tampoco concede permisos SQL.

Consultas de diagnóstico utilizadas en SQL Editor (no son pasos habituales de despliegue):

```sql
SELECT schema_name FROM information_schema.schemata
WHERE schema_name = 'notes_manager';

SELECT to_regclass('notes_manager.notes');

SELECT rolname, rolconfig FROM pg_roles
WHERE rolname = 'authenticator';
```

El rol `authenticator` no mostraba `pgrst.db_schemas`; no se modificó. Se solicitó la recarga de PostgREST:

```sql
NOTIFY pgrst, 'reload config';
NOTIFY pgrst, 'reload schema';
```

La siguiente prueba devolvió HTTP 403 en lugar de `Invalid schema`, permitiendo identificar el bloqueo de permisos.

## 6. Corrección de permisos

Consulta utilizada:

```sql
SELECT
    has_schema_privilege('service_role','notes_manager','USAGE') AS schema_usage,
    has_table_privilege('service_role','notes_manager.notes','SELECT') AS can_select,
    has_table_privilege('service_role','notes_manager.notes','INSERT') AS can_insert,
    has_table_privilege('service_role','notes_manager.notes','UPDATE') AS can_update,
    has_table_privilege('service_role','notes_manager.notes','DELETE') AS can_delete;
```

**Resultado observado:** las cinco columnas devolvieron `false`.

Se indicó crear la migración correctiva:

```bash
npx supabase migration new grant_notes_permissions
cat > "$(ls -t supabase/migrations/*_grant_notes_permissions.sql | head -1)" <<'SQL'
GRANT USAGE ON SCHEMA notes_manager TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE notes_manager.notes TO service_role;
SQL
cat supabase/migrations/*_grant_notes_permissions.sql
npm run db:migrate
npm run db:status
```

Resultado esperado de la consulta de permisos: cinco valores `true`. Mantener RLS habilitado y no conceder acceso a `anon` ni `authenticated`. La clave administrativa puede omitir RLS y debe permanecer exclusivamente en servidor.

## 7. Prueba aislada de conexión

Desde la raíz, sin imprimir credenciales:

```bash
node --env-file=.env.local --input-type=module <<'JS'
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    db: { schema: process.env.SUPABASE_SCHEMA },
    auth: { persistSession: false, autoRefreshToken: false }
  }
);
const { data, error, status } = await supabase
  .from('notes').select('id').limit(1);
console.log(JSON.stringify({ status, data, error }, null, 2));
JS
```

| Resultado | Interpretación |
|---|---|
| HTTP 200, `error: null` | Lectura correcta; `data: []` si no existen notas. |
| `PGRST106` / Invalid schema | Revisar Exposed schemas y configuración efectiva de PostgREST. |
| `42501` / HTTP 403 | Revisar permisos del rol. |
| `PGRST205` | Revisar existencia de tabla y caché de esquema. |
| HTTP 401 | Revisar autenticación y credenciales. |

## 8. Flujo definitivo de despliegue local

1. Instalar dependencias y configurar `.env.local`.
2. Vincular Supabase CLI al proyecto remoto correcto.
3. Revisar y aplicar migraciones pendientes mediante `npm run db:migrate`.
4. Configurar Exposed schemas en el dashboard (una vez por entorno).
5. Verificar historial, permisos y conexión aislada.
6. Ejecutar `npm run dev` y acceder a `http://localhost:3000`.
7. Comprobar HTTP 200 en `GET /api/notes?status=ACTIVE` y validar CRUD, búsqueda, filtros, archivo y restauración.

En desarrollo habitual basta `npm run dev`. Ejecutar `npm run db:migrate` cuando existan nuevas migraciones, no automáticamente en cada arranque. La configuración de Exposed schemas sigue siendo un paso de infraestructura separado; no se ha automatizado.

## 9. Pendientes de cierre

- [ ] Verificar el historial remoto y registrar nombres exactos de las migraciones.
- [ ] Conservar evidencia del HTTP 200 y de los permisos efectivos. El usuario confirmó el avance, pero no aportó la salida final.
- [ ] Ejecutar `npm run typecheck`, `npm run lint`, `npm run test:unit` y `npm run build` tras los cambios manuales.
- [ ] Ejecutar `npm run test:integration` y `npm run test:e2e` con carga de entorno verificada.
- [ ] Actualizar README.md y los documentos afectados por CR-01 con el flujo de migraciones, evitando duplicar SQL.
- [ ] Cerrar IMPLEMENT y autorizar VALIDATE únicamente con evidencia suficiente.

## 10. Lecciones aprendidas

- Separar aprovisionamiento de base de datos, exposición API, permisos y arranque de aplicación.
- Verificar contenido SQL y scripts npm antes de ejecutarlos.
- Diagnosticar con el código de error real y una prueba aislada antes de modificar el código.
- Mantener migraciones versionadas y permisos mínimos; evitar cambios globales que afecten otros esquemas.
- Consolidar las correcciones manuales antes de enviar una nueva instrucción al agente, para conservar su cuota.
